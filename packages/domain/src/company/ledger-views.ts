import { monthOf, type MonthKey } from '../dates/dates';
import { paginate } from '../transactions/list-query';
import {
  buildTimeline,
  chartSeries,
  computeReserved,
  currentBalance,
  dueInMonth,
  freeToTransfer,
  monthTimeline,
  upcomingDues,
  type Opening,
} from './balance';
import type {
  CompanyEntriesQuery,
  CompanyEntriesResponse,
  CompanyEntryResponse,
  CompanyLedgerMonthResponse,
  CompanyOverviewResponse,
  ProLaboreSuggestionReasonResponse,
} from './ledger-request';
import {
  compareCashOrder,
  directionOf,
  isActive,
  isDerivedKind,
  openingDateOf,
  type CompanyEntry,
  type CompanyLedgerMonth,
  type CompanyLedgerSettings,
} from './ledger';
import { planLedger, type LedgerPlan } from './planner';
import { derivedEntryStatuses, type DerivedEntryStatus } from './reconcile';
import type { ProLaboreSuggestionReason } from './fator-r';

export interface LedgerSnapshot {
  settings: CompanyLedgerSettings;
  /** The stored competências. */
  months: readonly CompanyLedgerMonth[];
  /** Every stored entry, dismissed ones included. */
  entries: readonly CompanyEntry[];
}

export const openingOf = (settings: CompanyLedgerSettings): Opening => ({
  cents: settings.openingBalanceCents,
  date: openingDateOf(settings),
});

export const planOf = (snapshot: LedgerSnapshot, through?: MonthKey): LedgerPlan =>
  planLedger({
    settings: snapshot.settings,
    months: snapshot.months,
    invoices: snapshot.entries,
    through,
  });

const NO_STATUS: DerivedEntryStatus = { plannedValueCents: null, orphaned: false };

function personalOf(entry: CompanyEntry): CompanyEntryResponse['personal'] {
  if (entry.kind !== 'pro_labore' && entry.kind !== 'dividendos') return null;
  return entry.personalTransactionId === null ? 'missing' : 'linked';
}

export function toEntryResponse(
  entry: CompanyEntry,
  status: DerivedEntryStatus | undefined,
  opening: Opening,
): CompanyEntryResponse {
  const { plannedValueCents, orphaned } = status ?? NO_STATUS;
  return {
    id: entry.id,
    kind: entry.kind,
    direction: directionOf(entry.kind),
    month: entry.month,
    date: entry.date,
    issueDate: entry.issueDate,
    valueCents: entry.valueCents,
    description: entry.description,
    categoryId: entry.categoryId,
    confirmed: entry.confirmed,
    derived: entry.derived,
    complement: entry.complement,
    adjusted: entry.adjusted,
    dismissed: entry.dismissed,
    plannedValueCents,
    orphaned,
    beforeOpening: entry.date < opening.date,
    personal: personalOf(entry),
  };
}

/** Lowercase and without accents, so "honorarios" finds "Honorários". */
const searchable = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base' });

const SORTERS: Record<CompanyEntriesQuery['sort'], (a: CompanyEntry, b: CompanyEntry) => number> = {
  date: compareCashOrder,
  description: (a, b) => collator.compare(a.description, b.description) || compareCashOrder(a, b),
  value: (a, b) => a.valueCents - b.valueCents || compareCashOrder(a, b),
};

/** The latest competência the stored data reaches; pass today's month instead to plan up to it. */
const latestMonthOf = (snapshot: LedgerSnapshot): MonthKey =>
  [...snapshot.months, ...snapshot.entries].reduce(
    (latest, { month }) => (month > latest ? month : latest),
    snapshot.settings.firstMonth ?? '',
  );

/** `GET /api/company/entries`: the filters, sort and page of Lançamentos; dismissed entries never show. */
export function listCompanyEntries(
  snapshot: LedgerSnapshot,
  query: CompanyEntriesQuery,
  through: MonthKey = latestMonthOf(snapshot),
): CompanyEntriesResponse {
  const searchTerm = searchable(query.q.trim());
  const filtered = snapshot.entries
    .filter(isActive)
    .filter(
      (entry) =>
        (query.month === 'all' || monthOf(entry.date) === query.month) &&
        (query.kind === 'all' || entry.kind === query.kind) &&
        (query.status === 'all' || (query.status === 'confirmed') === entry.confirmed) &&
        (searchTerm === '' || searchable(entry.description).includes(searchTerm)),
    );
  const sign = query.dir === 'asc' ? 1 : -1;
  const sorted = [...filtered].sort((a, b) => sign * SORTERS[query.sort](a, b));
  const page = paginate(sorted, query.page, query.pageSize);
  const statuses = derivedEntryStatuses(snapshot.entries, planOf(snapshot, through).entries);
  const opening = openingOf(snapshot.settings);
  const sumOf = (direction: 'in' | 'out') =>
    filtered
      .filter((entry) => directionOf(entry.kind) === direction)
      .reduce((total, e) => total + e.valueCents, 0);
  return {
    ...page,
    items: page.items.map((entry) => toEntryResponse(entry, statuses.get(entry.id), opening)),
    total: filtered.length,
    totals: { inCents: sumOf('in'), outCents: sumOf('out') },
  };
}

/** `GET /api/company/overview`: the tiles, the cash flow of the month and the 12-month chart. */
export function buildCompanyOverview(snapshot: LedgerSnapshot, month: MonthKey): CompanyOverviewResponse {
  const { entries, settings } = snapshot;
  const opening = openingOf(settings);
  const plan = planOf(snapshot, month);
  const balanceCents = currentBalance(entries, opening);
  const reserved = computeReserved(entries, plan, opening, month);
  const timeline = monthTimeline(buildTimeline(entries, opening), month, opening);
  const due = dueInMonth(entries, month, opening);
  const upcoming = upcomingDues(entries, month, opening);
  return {
    month,
    balanceCents,
    projectedEndCents: timeline.projectedEndCents,
    dueInMonthCents: due.cents,
    dueInMonthCount: due.count,
    freeToTransferCents: freeToTransfer(balanceCents, reserved.reservedCents),
    uncoveredFixedCostsCents: reserved.uncoveredFixedCostsCents,
    fatorR: plan.months.find((planned) => planned.month === month)?.fatorR ?? {
      monthBps: null,
      projectedBps: null,
      met: null,
    },
    upcoming: {
      items: upcoming.items.map(({ id, kind, description, date, valueCents }) => ({
        id,
        kind,
        description,
        date,
        valueCents,
      })),
      moreCount: upcoming.moreCount,
    },
    timeline: timeline.rows.map(({ entry, signedCents, balanceCents: after, belowZero }) => ({
      id: entry.id,
      date: entry.date,
      kind: entry.kind,
      description: entry.description,
      signedCents,
      balanceCents: after,
      confirmed: entry.confirmed,
      belowZero,
    })),
    negativeFrom: timeline.negativeFrom,
    series: chartSeries(entries, month, opening),
  };
}

const REASONS: Record<ProLaboreSuggestionReason, ProLaboreSuggestionReasonResponse> = {
  initialMonths: 'initial',
  fatorR: 'factor',
  minimumWage: 'minimum',
};

/** `GET /api/company/months/:month` for a month at or after the first competência. */
export function buildCompanyMonthView(
  snapshot: LedgerSnapshot,
  month: MonthKey,
  firstMonth: MonthKey,
): CompanyLedgerMonthResponse {
  const opening = openingOf(snapshot.settings);
  const plan = planOf(snapshot, month);
  const planned = plan.months.find((candidate) => candidate.month === month);
  if (!planned) throw new Error(`The competência ${month} is before the first one`);
  const statuses = derivedEntryStatuses(snapshot.entries, plan.entries);
  const respond = (entry: CompanyEntry) => toEntryResponse(entry, statuses.get(entry.id), opening);
  const lastMonth = [
    ...snapshot.months.map((row) => row.month),
    ...snapshot.entries.map((e) => e.month),
    month,
  ].reduce((latest, candidate) => (candidate > latest ? candidate : latest), firstMonth);
  const { values } = planned;
  return {
    month,
    firstMonth,
    lastMonth,
    saved: !values.unsaved,
    values: {
      dasRateBps: values.dasRateBps,
      accountingCents: values.accountingCents,
      proLaboreCents: values.proLaboreCents,
      proLaboreConfirmed: values.proLaboreConfirmed,
      irrfCents: values.irrfCents,
    },
    revenues: snapshot.entries
      .filter((entry) => entry.kind === 'faturamento' && entry.month === month)
      .sort(compareCashOrder)
      .map(respond),
    computed: {
      revenueCents: planned.revenueCents,
      dasCents: planned.dasCents,
      inssCents: planned.inssCents,
      netProLaboreCents: planned.netProLaboreCents,
      coveredFixedCostsCents: planned.coveredFixedCostsCents,
      dividendsCents: planned.dividendsCents,
      toPersonalCents: planned.toPersonalCents,
      uncoveredFixedCostsCents: planned.uncoveredFixedCostsCents,
    },
    suggestion: { proLaboreCents: planned.suggestion.cents, reason: REASONS[planned.suggestion.reason] },
    fatorR: planned.fatorR,
    entries: snapshot.entries
      .filter((entry) => isDerivedKind(entry.kind) && entry.derived && entry.month === month)
      .sort(compareCashOrder)
      .map(respond),
  };
}
