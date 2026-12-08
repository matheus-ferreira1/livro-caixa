import type { IsoDate, MonthKey } from '../dates/dates';
import type { Cents } from '../money/money';
import type { DerivedDescriptionSpec } from './derived-description';
import { dasDueDate } from './due-dates';
import type { CompanyEntry } from './ledger';
import { makePlannedEntry, plannedKey, type PlannedEntry } from './planner';

/** A pending, not adjusted entry the sync recomputes (date, value, month and description). */
export interface DerivedUpdate {
  id: string;
  month: MonthKey;
  date: IsoDate;
  valueCents: Cents;
  description: DerivedDescriptionSpec;
}

export interface ReconcileResult {
  creates: PlannedEntry[];
  updates: DerivedUpdate[];
  /** Ids to delete for good (not dismiss). */
  removals: string[];
}

const keyOfStored = (entry: CompanyEntry): string =>
  plannedKey({
    kind: entry.kind as PlannedEntry['kind'],
    month: entry.month,
    complement: entry.complement,
    revenueId: entry.revenueId,
  });

const isConfirmedDas = (entry: CompanyEntry): boolean =>
  entry.derived && entry.kind === 'das' && !entry.complement && entry.confirmed;

/**
 * The complementary DAS: when the DAS of a competência is confirmed and the plan now computes more, the
 * difference is due on the original DAS date. A lower computed DAS creates nothing (it only shows the value).
 */
function plannedComplements(stored: readonly CompanyEntry[], plan: readonly PlannedEntry[]): PlannedEntry[] {
  return stored.filter(isConfirmedDas).flatMap((das) => {
    const computed = plan.find((e) => e.kind === 'das' && !e.complement && e.month === das.month);
    const difference = (computed?.valueCents ?? 0) - das.valueCents;
    return difference > 0
      ? [
          makePlannedEntry({
            kind: 'das',
            month: das.month,
            date: dasDueDate(das.month),
            valueCents: difference,
            complement: true,
          }),
        ]
      : [];
  });
}

const withComplements = (stored: readonly CompanyEntry[], plan: readonly PlannedEntry[]): PlannedEntry[] => [
  ...plan,
  ...plannedComplements(stored, plan),
];

const isPendingAndFollowingThePlan = (entry: CompanyEntry): boolean =>
  !entry.confirmed && !entry.adjusted && !entry.dismissed;

/** An invoice that no longer exists leaves its dividend orphaned; the dividend keeps its `revenue_id`. */
const invoiceIdsOf = (stored: readonly CompanyEntry[]): Set<string> =>
  new Set(stored.filter((entry) => entry.kind === 'faturamento').map((entry) => entry.id));

/**
 * What the sync does to the stored derived entries so they match the plan. A confirmed or adjusted entry is
 * never changed, a dismissed one is not created again, and a pending one whose plan vanished is removed.
 */
export function reconcileDerived(
  stored: readonly CompanyEntry[],
  plan: readonly PlannedEntry[],
): ReconcileResult {
  const wanted = withComplements(stored, plan);
  const storedByKey = new Map(
    stored.filter((entry) => entry.derived).map((entry) => [keyOfStored(entry), entry]),
  );
  const wantedKeys = new Set(wanted.map((entry) => entry.key));
  const invoiceIds = invoiceIdsOf(stored);

  const creates: PlannedEntry[] = [];
  const updates: DerivedUpdate[] = [];
  for (const entry of wanted) {
    const existing = storedByKey.get(entry.key);
    if (!existing) {
      creates.push(entry);
    } else if (
      isPendingAndFollowingThePlan(existing) &&
      (existing.date !== entry.date ||
        existing.valueCents !== entry.valueCents ||
        existing.month !== entry.month)
    ) {
      updates.push({
        id: existing.id,
        month: entry.month,
        date: entry.date,
        valueCents: entry.valueCents,
        description: entry.description,
      });
    }
  }

  const removals = [...storedByKey.values()]
    .filter((entry) => !wantedKeys.has(keyOfStored(entry)))
    .filter((entry) => {
      if (entry.confirmed) return false;
      // A dismissed entry stays so it is not created again, except a dividend whose invoice was deleted.
      if (entry.dismissed) return entry.kind === 'dividendos' && !invoiceIds.has(entry.revenueId ?? '');
      return !entry.adjusted;
    })
    .map((entry) => entry.id);

  return { creates, updates, removals };
}

/** What the lists show next to a derived entry the sync no longer changes. */
export interface DerivedEntryStatus {
  /** The plan's value when it differs from a confirmed or adjusted entry, else null: "Valor calculado". */
  plannedValueCents: Cents | null;
  /** The invoice of a dividend is gone: "Nota excluída". */
  orphaned: boolean;
}

export function derivedEntryStatuses(
  stored: readonly CompanyEntry[],
  plan: readonly PlannedEntry[],
): Map<string, DerivedEntryStatus> {
  const plannedByKey = new Map(withComplements(stored, plan).map((entry) => [entry.key, entry]));
  const invoiceIds = invoiceIdsOf(stored);
  const statuses = new Map<string, DerivedEntryStatus>();
  for (const entry of stored.filter((candidate) => candidate.derived && !candidate.dismissed)) {
    const orphaned = entry.kind === 'dividendos' && !invoiceIds.has(entry.revenueId ?? '');
    const computed = plannedByKey.get(keyOfStored(entry))?.valueCents ?? 0;
    const followsPlan = isPendingAndFollowingThePlan(entry);
    statuses.set(entry.id, {
      plannedValueCents: orphaned || followsPlan || computed === entry.valueCents ? null : computed,
      orphaned,
    });
  }
  return statuses;
}

/** "Recalcular": the pending derived entries of a competência go back under the sync. */
export const recalculationResets = (stored: readonly CompanyEntry[], month: MonthKey): string[] =>
  stored
    .filter(
      (entry) =>
        entry.derived && entry.month === month && !entry.confirmed && (entry.adjusted || entry.dismissed),
    )
    .map((entry) => entry.id);
