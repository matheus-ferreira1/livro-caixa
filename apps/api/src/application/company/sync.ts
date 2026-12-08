import { randomUUID } from 'node:crypto';
import {
  decideConfirmationPropagation,
  decidePersonalRemoval,
  decidePersonalSync,
  derivedDescription,
  monthOf,
  MONTHLY_RECURRENCE,
  PERSONAL_KINDS,
  planOf,
  reconcileDerived,
  type CompanyEntry,
  type CompanyLedgerMonth,
  type CompanyLedgerSettings,
  type IsoDate,
  type LedgerPlan,
  type MonthKey,
  type PersonalReceita,
  type PlannedEntry,
  type Transaction,
} from '@livro-caixa/domain';
import type { Clock, CompanyRepository, TransactionRepository, TranslateProvider } from '../ports';
import { snapshotOf } from './support';

const toReceita = (transaction: Transaction): PersonalReceita => ({
  id: transaction.id,
  date: transaction.date,
  valueCents: transaction.valueCents,
  confirmed: transaction.confirmed,
});

const hasPersonalReceita = (entry: CompanyEntry): boolean =>
  (PERSONAL_KINDS as readonly string[]).includes(entry.kind);

/**
 * A pró-labore or dividend of a month whose receitas US-15 already generated starts in the state of a deleted
 * receita (synced once, no link), so the sync does not duplicate it and "Recriar na PF" can still add it.
 */
function detachedFromPersonal(
  planned: Pick<CompanyEntry, 'kind' | 'month' | 'date' | 'valueCents'>,
  legacyMonths: ReadonlySet<MonthKey>,
): Pick<CompanyEntry, 'personalSyncedCents' | 'personalSyncedDate'> {
  const detached =
    (planned.kind === 'pro_labore' || planned.kind === 'dividendos') && legacyMonths.has(planned.month);
  return detached
    ? { personalSyncedCents: planned.valueCents, personalSyncedDate: planned.date }
    : { personalSyncedCents: null, personalSyncedDate: null };
}

/**
 * The company sync (US-16): plans the competências, reconciles the stored derived entries with the plan and
 * keeps the personal receitas of the pró-labore and the dividends in step. Callers run it inside the
 * transaction of the write that asked for it.
 */
export class LedgerSync {
  constructor(
    private readonly company: CompanyRepository,
    private readonly transactions: TransactionRepository,
    private readonly translate: TranslateProvider,
    private readonly clock: Clock,
    private readonly newId: () => string = randomUUID,
  ) {}

  /** With `today`, also creates the competências up to its month. Returns the competências it created. */
  run(today?: IsoDate): MonthKey[] {
    const settings = this.company.getSettings();
    if (!settings.enabled || settings.firstMonth === null) return [];
    const snapshot = snapshotOf(this.company);
    const plan = planOf(snapshot, today ? monthOf(today) : undefined);
    const createdMonths = this.storeMonths(snapshot.months, plan);
    this.applyReconciliation(snapshot.entries, plan.entries);
    this.company
      .listEntries()
      .filter((entry) => entry.derived && !entry.dismissed && hasPersonalReceita(entry))
      .forEach((entry) => this.syncReceita(entry, settings));
    return createdMonths;
  }

  /**
   * Unlinks a dismissed or removed entry from its receita: the receita is deleted while pending and unchanged,
   * and otherwise stays on its own. The returned entry has no link and can be created anew by "Recalcular".
   */
  release(entry: CompanyEntry): CompanyEntry {
    const receita = this.receitaOf(entry);
    if (decidePersonalRemoval(entry, receita) === 'delete' && receita) this.transactions.delete(receita.id);
    // A month US-15 generated stays detached: clearing the markers would let "Recalcular" send it again.
    const markers = detachedFromPersonal(entry, new Set(this.company.listLegacyGeneratedMonths()));
    return {
      ...entry,
      personalTransactionId: null,
      ...markers,
      personalConfirmedBySync: false,
    };
  }

  /** Writes a new pending receita for the entry; a confirmed entry gets a confirmed one, as the sync did it. */
  linkNewReceita(entry: CompanyEntry, settings: CompanyLedgerSettings): CompanyEntry {
    const categoryId =
      entry.kind === 'pro_labore' ? settings.proLaboreCategoryId : settings.dividendsCategoryId;
    const receita: Transaction = {
      id: this.newId(),
      date: entry.date,
      description: entry.description,
      note: '',
      type: 'receita',
      categoryId,
      valueCents: entry.valueCents,
      split: false,
      confirmed: entry.confirmed,
      recurring: false,
      seriesId: null,
      recurrence: MONTHLY_RECURRENCE,
    };
    this.transactions.insert(receita);
    return {
      ...entry,
      personalTransactionId: receita.id,
      personalSyncedCents: entry.valueCents,
      personalSyncedDate: entry.date,
      personalConfirmedBySync: entry.confirmed,
    };
  }

  /** Confirming the entry confirms its receita; unconfirming returns it to pending only when that is safe. */
  propagateConfirmation(entry: CompanyEntry, confirmed: boolean): CompanyEntry {
    const receita = this.receitaOf(entry);
    const propagation = decideConfirmationPropagation(entry, receita, confirmed);
    if (propagation.receitaConfirmed !== null) {
      const stored = entry.personalTransactionId
        ? this.transactions.findById(entry.personalTransactionId)
        : null;
      if (stored) this.transactions.update({ ...stored, confirmed: propagation.receitaConfirmed });
    }
    return { ...entry, confirmed, personalConfirmedBySync: propagation.personalConfirmedBySync };
  }

  private receitaOf(entry: CompanyEntry): PersonalReceita | null {
    if (entry.personalTransactionId === null) return null;
    const stored = this.transactions.findById(entry.personalTransactionId);
    return stored ? toReceita(stored) : null;
  }

  /** A new competência takes its values from the settings; an unconfirmed pró-labore follows the suggestion. */
  private storeMonths(stored: readonly CompanyLedgerMonth[], plan: LedgerPlan): MonthKey[] {
    const storedByMonth = new Map(stored.map((row) => [row.month, row]));
    const created: MonthKey[] = [];
    for (const { month, values } of plan.months) {
      const { unsaved, ...row } = values;
      const current = storedByMonth.get(month);
      if (unsaved) {
        this.company.saveMonth(row);
        created.push(month);
      } else if (current && !current.proLaboreConfirmed && current.proLaboreCents !== row.proLaboreCents) {
        this.company.saveMonth(row);
      }
    }
    return created;
  }

  private applyReconciliation(stored: readonly CompanyEntry[], planned: readonly PlannedEntry[]): void {
    const t = this.translate();
    const { creates, updates, removals } = reconcileDerived(stored, planned);
    const legacyMonths = new Set(this.company.listLegacyGeneratedMonths());
    const byId = new Map(stored.map((entry) => [entry.id, entry]));
    for (const id of removals) {
      const entry = byId.get(id);
      if (!entry) continue;
      this.release(entry);
      this.company.deleteEntry(id);
    }
    for (const update of updates) {
      const entry = byId.get(update.id);
      if (!entry) continue;
      this.company.updateEntry({
        ...entry,
        month: update.month,
        date: update.date,
        valueCents: update.valueCents,
        description: derivedDescription(update.description, t),
      });
    }
    for (const create of creates) {
      this.company.insertEntry({
        id: this.newId(),
        kind: create.kind,
        month: create.month,
        date: create.date,
        issueDate: null,
        valueCents: create.valueCents,
        description: derivedDescription(create.description, t),
        categoryId: null,
        confirmed: false,
        derived: true,
        complement: create.complement,
        revenueId: create.revenueId,
        adjusted: false,
        dismissed: false,
        personalTransactionId: null,
        ...detachedFromPersonal(create, legacyMonths),
        personalConfirmedBySync: false,
        createdAt: this.clock.now(),
      });
    }
  }

  private syncReceita(entry: CompanyEntry, settings: CompanyLedgerSettings): void {
    const decision = decidePersonalSync(entry, this.receitaOf(entry));
    if (decision.action === 'create') {
      this.company.updateEntry(this.linkNewReceita(entry, settings));
    } else if (decision.action === 'update' && entry.personalTransactionId) {
      const stored = this.transactions.findById(entry.personalTransactionId);
      if (!stored) return;
      this.transactions.update({ ...stored, date: decision.date, valueCents: decision.valueCents });
      this.company.updateEntry({
        ...entry,
        personalSyncedCents: decision.valueCents,
        personalSyncedDate: decision.date,
      });
    }
  }
}
