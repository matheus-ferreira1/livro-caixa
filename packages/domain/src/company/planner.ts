import { monthOf, shiftMonth, type IsoDate, type MonthKey } from '../dates/dates';
import type { Cents } from '../money/money';
import {
  allocateCashBasis,
  type AllocatedInvoice,
  type CashAllocation,
  type CostMonth,
} from './cash-allocation';
import type { DerivedDescriptionSpec } from './derived-description';
import {
  accountingDueDate,
  dasDueDate,
  dividendDueDate,
  inssDueDate,
  irrfDueDate,
  proLaboreDueDate,
} from './due-dates';
import { suggestProLabore, type MonthTotals, type ProLaboreSuggestion } from './fator-r';
import { legalFatorR, type LegalFatorR } from './fator-r-legal';
import type { CompanyEntry, CompanyLedgerMonth, CompanyLedgerSettings, DerivedEntryKind } from './ledger';
import { dasOf, inssOf } from './month-computation';
import { isMonthBefore, monthsBetween } from './month-dates';

/** A derived entry the plan wants; `key` is the identity the sync matches stored entries by. */
export interface PlannedEntry {
  key: string;
  kind: DerivedEntryKind;
  month: MonthKey;
  date: IsoDate;
  valueCents: Cents;
  complement: boolean;
  /** Only a dividend. */
  revenueId: string | null;
  description: DerivedDescriptionSpec;
}

/** The effective values of a competência: stored, or the defaults and the suggestion while unsaved. */
export interface PlannedMonthValues extends CompanyLedgerMonth {
  /** True while the competência is not stored yet. */
  unsaved: boolean;
}

export interface PlannedMonth {
  month: MonthKey;
  values: PlannedMonthValues;
  suggestion: ProLaboreSuggestion;
  revenueCents: Cents;
  dasCents: Cents;
  inssCents: Cents;
  netProLaboreCents: Cents;
  fixedCostsCents: Cents;
  /** Fixed costs (of earlier competências) charged to this competência's invoices: "Custos fixos cobertos". */
  coveredFixedCostsCents: Cents;
  /** This competência's own fixed costs no invoice has covered yet: "A cobrir pela próxima nota". */
  uncoveredFixedCostsCents: Cents;
  dividendsCents: Cents;
  toPersonalCents: Cents;
  fatorR: LegalFatorR;
}

export interface LedgerPlan {
  months: PlannedMonth[];
  entries: PlannedEntry[];
  /** Every invoice with its DAS share, charged costs and dividend. */
  invoices: AllocatedInvoice[];
  /** The Fator R input: revenue and the effective gross pró-labore of each competência. */
  totals: MonthTotals[];
  allocation: CashAllocation;
}

export interface PlanInput {
  settings: CompanyLedgerSettings;
  /** The stored competências. */
  months: readonly CompanyLedgerMonth[];
  /** Every faturamento entry, confirmed or not. */
  invoices: readonly CompanyEntry[];
  /** Also plans every competência from the first up to this one, with the defaults; the sync passes today's month. */
  through?: MonthKey;
}

const emptyPlan = (): LedgerPlan => ({
  months: [],
  entries: [],
  invoices: [],
  totals: [],
  allocation: { invoices: [], chargedByCostMonth: new Map(), uncoveredByMonth: new Map() },
});

/** Every competência from the first up to the later of today's month and the month of the last invoice. */
export function competenciaKeys(
  firstMonth: MonthKey,
  today: IsoDate,
  invoices: readonly Pick<CompanyEntry, 'month'>[],
): MonthKey[] {
  const last = invoices.reduce((latest, { month }) => (month > latest ? month : latest), monthOf(today));
  return Array.from({ length: Math.max(0, monthsBetween(firstMonth, last) + 1) }, (_, index) =>
    shiftMonth(firstMonth, index),
  );
}

/** Every key of the universe is resolved in `resolveMonths`, so a miss is a bug, not a state. */
function resolvedOf(resolved: ReadonlyMap<MonthKey, ResolvedMonth>, month: MonthKey): ResolvedMonth {
  const found = resolved.get(month);
  if (!found) throw new Error(`The competência ${month} was not resolved`);
  return found;
}

/** Contiguous: a competência between two that hold data exists too, with its fixed costs. */
function universeOf(input: PlanInput, firstMonth: MonthKey): MonthKey[] {
  const last = [...input.months, ...input.invoices]
    .map(({ month }) => month)
    .concat(input.through ? [input.through] : [])
    .reduce((latest, month) => (month > latest ? month : latest), firstMonth);
  return competenciaKeys(firstMonth, `${last}-01`, []);
}

const sumBy = <T>(rows: readonly T[], pick: (row: T) => Cents): Cents =>
  rows.reduce((total, row) => total + pick(row), 0);

interface ResolvedMonth {
  values: PlannedMonthValues;
  suggestion: ProLaboreSuggestion;
}

/**
 * The gross pró-labore of each competência in date order: frozen once confirmed, otherwise the suggestion
 * built on the earlier competências' resolved values (the sync recomputes them in this order).
 */
function resolveMonths(
  keys: readonly MonthKey[],
  stored: ReadonlyMap<MonthKey, CompanyLedgerMonth>,
  revenueByMonth: ReadonlyMap<MonthKey, Cents>,
  settings: CompanyLedgerSettings,
  firstMonth: MonthKey,
): Map<MonthKey, ResolvedMonth> {
  const resolved = new Map<MonthKey, ResolvedMonth>();
  const history: MonthTotals[] = keys.map((month) => ({
    month,
    revenueCents: revenueByMonth.get(month) ?? 0,
    proLaboreCents: 0,
  }));
  for (const [index, month] of keys.entries()) {
    const suggestion = suggestProLabore({
      month,
      history,
      firstMonth,
      minimumWageCents: settings.minimumWageCents,
      initialMonths: settings.initialMonths,
    });
    const row = stored.get(month);
    const confirmed = row?.proLaboreConfirmed === true;
    const proLaboreCents = row && confirmed ? row.proLaboreCents : suggestion.cents;
    const values: PlannedMonthValues = {
      month,
      dasRateBps: row?.dasRateBps ?? settings.dasRateBps,
      accountingCents: row?.accountingCents ?? settings.accountingCents,
      proLaboreCents,
      proLaboreConfirmed: confirmed,
      irrfCents: row?.irrfCents ?? 0,
      unsaved: row === undefined,
    };
    resolved.set(month, { values, suggestion });
    const entry = history[index];
    if (entry) entry.proLaboreCents = proLaboreCents;
  }
  return resolved;
}

export const makePlannedEntry = (
  entry: Omit<PlannedEntry, 'key' | 'description' | 'complement' | 'revenueId'> &
    Partial<Pick<PlannedEntry, 'complement' | 'revenueId'>>,
): PlannedEntry => {
  const complement = entry.complement ?? false;
  const revenueId = entry.revenueId ?? null;
  return {
    ...entry,
    complement,
    revenueId,
    key: plannedKey({ kind: entry.kind, month: entry.month, complement, revenueId }),
    description: { kind: entry.kind, complement, month: entry.month },
  };
};

/** The identity of a derived entry: (month, kind, complement), or the invoice alone for a dividend. */
export function plannedKey(entry: Pick<PlannedEntry, 'kind' | 'month' | 'complement' | 'revenueId'>): string {
  return entry.kind === 'dividendos'
    ? `dividendos:${entry.revenueId ?? ''}`
    : `${entry.month}:${entry.kind}:${entry.complement ? 1 : 0}`;
}

/**
 * Plans the competências of the company: the derived entries they call for, on a cash basis (US-16).
 * Pure: the caller keeps what already exists out of it; `reconcileDerived` compares the two.
 */
export function planLedger(input: PlanInput): LedgerPlan {
  const { settings } = input;
  const firstMonth = settings.firstMonth;
  if (firstMonth === null) return emptyPlan();
  const keys = universeOf(input, firstMonth);
  // Nothing before the first competência is planned, even if stale data is left from an earlier first month.
  const invoices = input.invoices.filter(
    ({ kind, month }) => kind === 'faturamento' && !isMonthBefore(month, firstMonth),
  );
  const revenueByMonth = new Map<MonthKey, Cents>();
  for (const invoice of invoices) {
    revenueByMonth.set(invoice.month, (revenueByMonth.get(invoice.month) ?? 0) + invoice.valueCents);
  }
  const resolved = resolveMonths(
    keys,
    new Map(input.months.map((row) => [row.month, row])),
    revenueByMonth,
    settings,
    firstMonth,
  );

  const costs: CostMonth[] = keys.map((month) => {
    const { values } = resolvedOf(resolved, month);
    return {
      month,
      dasRateBps: values.dasRateBps,
      fixedCostsCents: values.proLaboreCents + values.accountingCents,
    };
  });
  const allocation = allocateCashBasis(costs, invoices);
  const totals: MonthTotals[] = keys.map((month) => ({
    month,
    revenueCents: revenueByMonth.get(month) ?? 0,
    proLaboreCents: resolvedOf(resolved, month).values.proLaboreCents,
  }));

  const months = keys.map((month): PlannedMonth => {
    const { values, suggestion } = resolvedOf(resolved, month);
    const revenueCents = revenueByMonth.get(month) ?? 0;
    const inssCents = inssOf(values.proLaboreCents);
    const netProLaboreCents = values.proLaboreCents - inssCents - values.irrfCents;
    const own = allocation.invoices.filter((invoice) => invoice.month === month);
    const dividendsCents = sumBy(own, (invoice) => invoice.dividendCents);
    return {
      month,
      values,
      suggestion,
      revenueCents,
      dasCents: dasOf(revenueCents, values.dasRateBps),
      inssCents,
      netProLaboreCents,
      fixedCostsCents: values.proLaboreCents + values.accountingCents,
      coveredFixedCostsCents: sumBy(own, (invoice) => invoice.chargedFixedCents),
      uncoveredFixedCostsCents: allocation.uncoveredByMonth.get(month) ?? 0,
      dividendsCents,
      toPersonalCents: netProLaboreCents + dividendsCents,
      fatorR: legalFatorR(month, totals, firstMonth),
    };
  });

  const entries: PlannedEntry[] = [
    ...months.flatMap((plannedMonth) => entriesOf(plannedMonth, settings)),
    ...allocation.invoices.map((invoice) =>
      makePlannedEntry({
        kind: 'dividendos',
        month: invoice.month,
        date: dividendDueDate(invoice.date, settings.dividendsDelayDays),
        valueCents: invoice.dividendCents,
        revenueId: invoice.id,
      }),
    ),
  ].filter((entry) => entry.valueCents > 0);

  return { months, entries, invoices: allocation.invoices, totals, allocation };
}

function entriesOf(month: PlannedMonth, settings: CompanyLedgerSettings): PlannedEntry[] {
  const key = month.month;
  return [
    makePlannedEntry({ kind: 'das', month: key, date: dasDueDate(key), valueCents: month.dasCents }),
    makePlannedEntry({ kind: 'inss', month: key, date: inssDueDate(key), valueCents: month.inssCents }),
    makePlannedEntry({
      kind: 'irrf',
      month: key,
      date: irrfDueDate(key),
      valueCents: month.values.irrfCents,
    }),
    makePlannedEntry({
      kind: 'honorarios',
      month: key,
      date: accountingDueDate(key, settings.accountingDay),
      valueCents: month.values.accountingCents,
    }),
    makePlannedEntry({
      kind: 'pro_labore',
      month: key,
      date: proLaboreDueDate(key, settings.proLaboreDay),
      valueCents: month.netProLaboreCents,
    }),
  ];
}
