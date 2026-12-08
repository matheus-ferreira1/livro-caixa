import type { IsoDate } from '../dates/dates';
import type { MessageKey } from '../i18n/translate';
import type { Cents } from '../money/money';
import { PERSONAL_KINDS, type CompanyEntry } from './ledger';

/** The personal receita linked to a pró-labore or dividend, as the repositories read it. */
export interface PersonalReceita {
  id: string;
  date: IsoDate;
  valueCents: Cents;
  confirmed: boolean;
}

const hasPersonalReceita = (entry: Pick<CompanyEntry, 'kind'>): boolean =>
  (PERSONAL_KINDS as readonly string[]).includes(entry.kind);

/** Still what the sync last wrote, so nobody edited it in Lançamentos. */
const isUnchanged = (entry: CompanyEntry, receita: PersonalReceita): boolean =>
  receita.valueCents === entry.personalSyncedCents && receita.date === entry.personalSyncedDate;

export type PersonalSyncDecision =
  | { action: 'none' }
  | { action: 'create'; date: IsoDate; valueCents: Cents }
  | { action: 'update'; date: IsoDate; valueCents: Cents };

/**
 * What the sync does to the receita of a live (not dismissed) pró-labore or dividend. After a create or an
 * update the caller stores the written date and value as `personal_synced_*`.
 */
export function decidePersonalSync(
  entry: CompanyEntry,
  receita: PersonalReceita | null,
): PersonalSyncDecision {
  if (!hasPersonalReceita(entry)) return { action: 'none' };
  const target = { date: entry.date, valueCents: entry.valueCents };
  // Never synced: create. Synced once and now unlinked: the receita was deleted, so wait for "Recriar na PF".
  if (entry.personalTransactionId === null) {
    return entry.personalSyncedCents === null ? { action: 'create', ...target } : { action: 'none' };
  }
  if (receita === null || receita.confirmed || !isUnchanged(entry, receita)) return { action: 'none' };
  const differs = receita.date !== target.date || receita.valueCents !== target.valueCents;
  return differs ? { action: 'update', ...target } : { action: 'none' };
}

/** A dismissed or removed entry deletes its receita while pending and unchanged; otherwise the link is cleared. */
export function decidePersonalRemoval(
  entry: CompanyEntry,
  receita: PersonalReceita | null,
): 'delete' | 'unlink' | 'none' {
  if (entry.personalTransactionId === null) return 'none';
  return receita !== null && !receita.confirmed && isUnchanged(entry, receita) ? 'delete' : 'unlink';
}

export interface ConfirmationPropagation {
  /** The new `confirmed` of the receita, or null to leave it as it is. */
  receitaConfirmed: boolean | null;
  personalConfirmedBySync: boolean;
}

/**
 * Confirming the company entry confirms its receita; unconfirming returns it to pending only when the sync
 * was the one that confirmed it and it is still unchanged. Confirming the receita never touches the entry.
 */
export function decideConfirmationPropagation(
  entry: CompanyEntry,
  receita: PersonalReceita | null,
  confirmed: boolean,
): ConfirmationPropagation {
  const unchanged: ConfirmationPropagation = {
    receitaConfirmed: null,
    personalConfirmedBySync: entry.personalConfirmedBySync,
  };
  if (receita === null || entry.personalTransactionId === null) {
    return { receitaConfirmed: null, personalConfirmedBySync: false };
  }
  if (confirmed) {
    return receita.confirmed ? unchanged : { receitaConfirmed: true, personalConfirmedBySync: true };
  }
  const reverts = entry.personalConfirmedBySync && receita.confirmed && isUnchanged(entry, receita);
  return reverts ? { receitaConfirmed: false, personalConfirmedBySync: false } : unchanged;
}

export type RecreateDecision =
  { problem: Extract<MessageKey, `companyLedger.api.${string}`> } | { date: IsoDate; valueCents: Cents };

/** "Recriar na PF": only for a pró-labore or dividend whose receita was deleted. */
export function decideRecreate(entry: CompanyEntry): RecreateDecision {
  // A dismissed entry is hidden, so it has no button to ask for a receita.
  if (!hasPersonalReceita(entry) || entry.dismissed)
    return { problem: 'companyLedger.api.onlyProLaboreDividendsPersonal' };
  if (entry.personalTransactionId !== null) return { problem: 'companyLedger.api.personalAlreadyExists' };
  return { date: entry.date, valueCents: entry.valueCents };
}
