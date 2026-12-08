import type { IsoDate, MonthKey } from '../dates/dates';
import type { Cents } from '../money/money';
import type { CompanySettings } from './company';

/** The persisted kinds are exactly these pt-BR strings (US-16). */
export const MANUAL_ENTRY_KINDS = ['faturamento', 'aporte', 'despesa'] as const;
export const DERIVED_ENTRY_KINDS = ['das', 'inss', 'irrf', 'honorarios', 'pro_labore', 'dividendos'] as const;
export const COMPANY_ENTRY_KINDS = [...MANUAL_ENTRY_KINDS, ...DERIVED_ENTRY_KINDS] as const;

export type ManualEntryKind = (typeof MANUAL_ENTRY_KINDS)[number];
export type DerivedEntryKind = (typeof DERIVED_ENTRY_KINDS)[number];
export type CompanyEntryKind = (typeof COMPANY_ENTRY_KINDS)[number];
export type EntryDirection = 'in' | 'out';

export const isDerivedKind = (kind: CompanyEntryKind): kind is DerivedEntryKind =>
  (DERIVED_ENTRY_KINDS as readonly string[]).includes(kind);

export const directionOf = (kind: CompanyEntryKind): EntryDirection =>
  kind === 'faturamento' || kind === 'aporte' ? 'in' : 'out';

/** The kinds that pay tax or a cost of the company: what "A pagar no mês" and the chart's second bar count. */
export const TAX_AND_COST_KINDS = [
  'das',
  'inss',
  'irrf',
  'honorarios',
  'despesa',
] as const satisfies readonly CompanyEntryKind[];

/** The kinds that become a personal receita. */
export const PERSONAL_KINDS = ['pro_labore', 'dividendos'] as const satisfies readonly CompanyEntryKind[];

export const MAX_ENTRY_DESCRIPTION_LENGTH = 200;
export const MIN_DAY_OF_MONTH = 1;
export const MAX_DAY_OF_MONTH = 31;
export const MIN_DIVIDENDS_DELAY_DAYS = 0;
export const MAX_DIVIDENDS_DELAY_DAYS = 31;
export const DEFAULT_PRO_LABORE_DAY = 5;
export const DEFAULT_ACCOUNTING_DAY = 10;
export const DEFAULT_DIVIDENDS_DELAY_DAYS = 2;

/** One row of the company cash book (`company_entries`). */
export interface CompanyEntry {
  id: string;
  kind: CompanyEntryKind;
  /** The competência; of a dividend, its invoice's, and it moves with it while pending. */
  month: MonthKey;
  /** The cash date: the receipt date of a faturamento. */
  date: IsoDate;
  /** Only a faturamento has it; its month is the competência. */
  issueDate: IsoDate | null;
  valueCents: Cents;
  description: string;
  categoryId: string | null;
  confirmed: boolean;
  derived: boolean;
  /** Only a complementary DAS. */
  complement: boolean;
  /** A dividend's invoice. Kept when the invoice is deleted, so the key is never reused. */
  revenueId: string | null;
  /** Edited by hand: out of the sync until "Recalcular". */
  adjusted: boolean;
  /** Deleted while pending: hidden, and not created again until "Recalcular". */
  dismissed: boolean;
  personalTransactionId: string | null;
  personalSyncedCents: Cents | null;
  personalSyncedDate: IsoDate | null;
  personalConfirmedBySync: boolean;
  /** Epoch ms; the same-date tie-breaker. */
  createdAt: number;
}

/** The settings of US-15 plus the ledger's. */
export interface CompanyLedgerSettings extends CompanySettings {
  openingBalanceCents: Cents;
  /** Null means the first day of the first competência, derived on each read. */
  openingBalanceDate: IsoDate | null;
  proLaboreDay: number;
  accountingDay: number;
  dividendsDelayDays: number;
}

/** The values stored for one competência (`company_months`). */
export interface CompanyLedgerMonth {
  month: MonthKey;
  dasRateBps: number;
  accountingCents: Cents;
  proLaboreCents: Cents;
  proLaboreConfirmed: boolean;
  irrfCents: Cents;
}

/** The date balances start at; without a first competência nothing is counted before the beginning of time. */
export const openingDateOf = (
  settings: Pick<CompanyLedgerSettings, 'openingBalanceDate' | 'firstMonth'>,
): IsoDate =>
  settings.openingBalanceDate ?? (settings.firstMonth ? `${settings.firstMonth}-01` : '0000-01-01');

export const signedEntryCents = (entry: Pick<CompanyEntry, 'kind' | 'valueCents'>): Cents =>
  directionOf(entry.kind) === 'in' ? entry.valueCents : -entry.valueCents;

type Orderable = Pick<CompanyEntry, 'kind' | 'date' | 'createdAt' | 'id'>;

/** The same-date order of US-16: date, then incoming before outgoing, then created_at, then id. */
export function compareCashOrder(a: Orderable, b: Orderable): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const directionOrder = Number(directionOf(a.kind) === 'out') - Number(directionOf(b.kind) === 'out');
  if (directionOrder !== 0) return directionOrder;
  if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export const sortedByCashOrder = <T extends Orderable>(entries: readonly T[]): T[] =>
  [...entries].sort(compareCashOrder);

export const isActive = (entry: Pick<CompanyEntry, 'dismissed'>): boolean => !entry.dismissed;
