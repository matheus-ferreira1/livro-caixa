import { lastDayOfMonth, monthOf, pad2, shiftMonth, type IsoDate, type MonthKey } from '../dates/dates';
import type { Cents } from '../money/money';
import { allocateCashBasis, type CostMonth } from './cash-allocation';
import {
  directionOf,
  isActive,
  signedEntryCents,
  sortedByCashOrder,
  TAX_AND_COST_KINDS,
  type CompanyEntry,
  type CompanyEntryKind,
} from './ledger';
import type { LedgerPlan } from './planner';

/** The opening balance and the date from which entries count. */
export interface Opening {
  cents: Cents;
  date: IsoDate;
}

const countsInBalance = (entry: CompanyEntry, opening: Opening): boolean =>
  isActive(entry) && entry.date >= opening.date;

/** Opening balance plus the confirmed entries on or after the opening date. */
export const currentBalance = (entries: readonly CompanyEntry[], opening: Opening): Cents =>
  entries
    .filter((entry) => countsInBalance(entry, opening) && entry.confirmed)
    .reduce((total, entry) => total + signedEntryCents(entry), opening.cents);

export interface TimelineRow {
  entry: CompanyEntry;
  signedCents: Cents;
  /** The projected balance after this row: confirmed and pending entries together. */
  balanceCents: Cents;
  belowZero: boolean;
}

/** Every entry from the opening date, in the same-date order, with the running balance after each. */
export function buildTimeline(entries: readonly CompanyEntry[], opening: Opening): TimelineRow[] {
  let balance = opening.cents;
  return sortedByCashOrder(entries.filter((entry) => countsInBalance(entry, opening))).map((entry) => {
    const signedCents = signedEntryCents(entry);
    balance += signedCents;
    return { entry, signedCents, balanceCents: balance, belowZero: balance < 0 };
  });
}

const endOfMonth = (month: MonthKey): IsoDate => `${month}-${pad2(lastDayOfMonth(month))}`;

export interface MonthTimeline {
  rows: TimelineRow[];
  /** The projected balance after the last entry on or before the month's last day. */
  projectedEndCents: Cents;
  /** The first date of the month at which the balance is below zero. */
  negativeFrom: IsoDate | null;
}

export function monthTimeline(
  rows: readonly TimelineRow[],
  month: MonthKey,
  opening: Opening,
): MonthTimeline {
  const monthRows = rows.filter((row) => monthOf(row.entry.date) === month);
  const upToMonthEnd = rows.filter((row) => row.entry.date <= endOfMonth(month));
  return {
    rows: monthRows,
    projectedEndCents: upToMonthEnd.at(-1)?.balanceCents ?? opening.cents,
    negativeFrom: monthRows.find((row) => row.belowZero)?.entry.date ?? null,
  };
}

/** "A pagar no mês": pending DAS, INSS, IRRF, honorários and despesas dated in the month. */
export function dueInMonth(
  entries: readonly CompanyEntry[],
  month: MonthKey,
  opening: Opening,
): { cents: Cents; count: number } {
  const due = entries.filter(
    (entry) =>
      countsInBalance(entry, opening) &&
      !entry.confirmed &&
      monthOf(entry.date) === month &&
      (TAX_AND_COST_KINDS as readonly CompanyEntryKind[]).includes(entry.kind),
  );
  return { cents: due.reduce((total, entry) => total + entry.valueCents, 0), count: due.length };
}

export const UPCOMING_LIMIT = 5;

/** "Próximos vencimentos": every pending outgoing entry up to the end of the viewed month, oldest first. */
export function upcomingDues(
  entries: readonly CompanyEntry[],
  month: MonthKey,
  opening: Opening,
  limit = UPCOMING_LIMIT,
): { items: CompanyEntry[]; moreCount: number } {
  const pending = sortedByCashOrder(
    entries.filter(
      (entry) =>
        countsInBalance(entry, opening) &&
        !entry.confirmed &&
        directionOf(entry.kind) === 'out' &&
        monthOf(entry.date) <= month,
    ),
  );
  return { items: pending.slice(0, limit), moreCount: Math.max(0, pending.length - limit) };
}

const PAID_KINDS: readonly CompanyEntryKind[] = ['das', 'pro_labore', 'inss', 'irrf', 'honorarios'];

export const costsOf = (plan: LedgerPlan): CostMonth[] =>
  plan.months.map((month) => ({
    month: month.month,
    dasRateBps: month.values.dasRateBps,
    fixedCostsCents: month.fixedCostsCents,
  }));

export interface Reserved {
  reservedCents: Cents;
  /** Fixed costs no received invoice has covered: shown apart, not subtracted. */
  uncoveredFixedCostsCents: Cents;
}

/**
 * The cash in hand already owed: the same allocation, re-run over the received (confirmed) invoices only.
 * Σ over competências of max(0, charged − paid), where charged is the DAS shares of the received invoices
 * plus the fixed costs they covered, and paid is what was confirmed (DAS incl. complement, net pró-labore,
 * INSS, IRRF, honorários). Entries before the opening date count in neither term.
 * `uncoveredUpToMonth` limits the uncovered costs to the competências up to the viewed month.
 */
export function computeReserved(
  entries: readonly CompanyEntry[],
  plan: LedgerPlan,
  opening: Opening,
  uncoveredUpToMonth?: MonthKey,
): Reserved {
  const counted = entries.filter((entry) => countsInBalance(entry, opening) && entry.confirmed);
  const costs = costsOf(plan);
  const allocation = allocateCashBasis(
    costs,
    counted.filter((entry) => entry.kind === 'faturamento'),
  );

  const charged = new Map<MonthKey, Cents>(allocation.chargedByCostMonth);
  for (const invoice of allocation.invoices) {
    charged.set(invoice.month, (charged.get(invoice.month) ?? 0) + invoice.dasShareCents);
  }
  const paid = new Map<MonthKey, Cents>();
  for (const entry of counted.filter(
    (candidate) => candidate.derived && PAID_KINDS.includes(candidate.kind),
  )) {
    paid.set(entry.month, (paid.get(entry.month) ?? 0) + entry.valueCents);
  }

  let reservedCents = 0;
  for (const [month, chargedCents] of charged) {
    reservedCents += Math.max(0, chargedCents - (paid.get(month) ?? 0));
  }
  let uncoveredFixedCostsCents = 0;
  for (const [month, uncovered] of allocation.uncoveredByMonth) {
    if (uncoveredUpToMonth === undefined || month <= uncoveredUpToMonth)
      uncoveredFixedCostsCents += uncovered;
  }
  return { reservedCents, uncoveredFixedCostsCents };
}

export const freeToTransfer = (balanceCents: Cents, reservedCents: Cents): Cents =>
  balanceCents - reservedCents;

export interface ChartPoint {
  month: MonthKey;
  revenueCents: Cents;
  taxesAndCostsCents: Cents;
  sentToPersonalCents: Cents;
  /** The part of each bar still pending, drawn in the lighter shade. */
  pendingRevenueCents: Cents;
  pendingTaxesAndCostsCents: Cents;
  pendingSentToPersonalCents: Cents;
}

const CHART_MONTHS = 12;

/** The 12 months ending at the viewed month, by entry date, confirmed and pending together; entries before the opening date are left out. */
export function chartSeries(
  entries: readonly CompanyEntry[],
  viewedMonth: MonthKey,
  opening: Opening,
): ChartPoint[] {
  const months = Array.from({ length: CHART_MONTHS }, (_, index) =>
    shiftMonth(viewedMonth, index - (CHART_MONTHS - 1)),
  );
  return months.map((month) => {
    const point: ChartPoint = {
      month,
      revenueCents: 0,
      taxesAndCostsCents: 0,
      sentToPersonalCents: 0,
      pendingRevenueCents: 0,
      pendingTaxesAndCostsCents: 0,
      pendingSentToPersonalCents: 0,
    };
    for (const entry of entries.filter((e) => countsInBalance(e, opening) && monthOf(e.date) === month)) {
      const pending = entry.confirmed ? 0 : entry.valueCents;
      if (entry.kind === 'faturamento') {
        point.revenueCents += entry.valueCents;
        point.pendingRevenueCents += pending;
      } else if (entry.kind === 'pro_labore' || entry.kind === 'dividendos') {
        point.sentToPersonalCents += entry.valueCents;
        point.pendingSentToPersonalCents += pending;
      } else if ((TAX_AND_COST_KINDS as readonly CompanyEntryKind[]).includes(entry.kind)) {
        point.taxesAndCostsCents += entry.valueCents;
        point.pendingTaxesAndCostsCents += pending;
      }
    }
    return point;
  });
}
