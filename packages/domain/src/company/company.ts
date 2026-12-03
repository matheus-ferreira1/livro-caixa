import type { IsoDate, MonthKey } from '../dates/dates';
import type { Cents } from '../money/money';

/** The single company of the instance (US-15): opt-in, with the defaults every new competência starts from. */
export interface CompanySettings {
  enabled: boolean;
  /** The first competência; null until the user picks it. */
  firstMonth: MonthKey | null;
  /** The pró-labore floor; the user updates it every January. */
  minimumWageCents: Cents;
  /** How many competências, counted from the first, use the minimum pró-labore. */
  initialMonths: number;
  /** Basis points: 600 is 6,00%. */
  dasRateBps: number;
  accountingCents: Cents;
  proLaboreCategoryId: string | null;
  dividendsCategoryId: string | null;
}

/** The values and flags stored for one competência. */
export interface CompanyMonth {
  month: MonthKey;
  dasRateBps: number;
  accountingCents: Cents;
  /** Gross pró-labore. */
  proLaboreCents: Cents;
  /** Typed, never computed. */
  irrfCents: Cents;
  receiptDate: IsoDate;
  dasConfirmed: boolean;
  inssConfirmed: boolean;
  irrfConfirmed: boolean;
  accountingConfirmed: boolean;
  /** Epoch ms of the generation, null while the entries were not generated. */
  generatedAt: number | null;
}

/** One revenue entry ("faturamento") of a competência. */
export interface CompanyRevenue {
  id: string;
  month: MonthKey;
  valueCents: Cents;
  description: string;
}

export const MIN_INITIAL_MONTHS = 0;
export const MAX_INITIAL_MONTHS = 12;
export const DEFAULT_INITIAL_MONTHS = 2;
export const MAX_DAS_RATE_BPS = 10_000;
export const MAX_REVENUE_DESCRIPTION_LENGTH = 200;
