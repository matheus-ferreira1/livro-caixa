import type { MonthKey } from '../dates/dates';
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

export const MIN_INITIAL_MONTHS = 0;
export const MAX_INITIAL_MONTHS = 12;
export const MAX_DAS_RATE_BPS = 10_000;

/**
 * The most revenue a competência may hold. The DAS multiplies the total by a rate of up to
 * MAX_DAS_RATE_BPS, and that product has to stay a safe integer for the cents to stay exact.
 */
export const MAX_MONTH_REVENUE_CENTS = Math.floor(Number.MAX_SAFE_INTEGER / MAX_DAS_RATE_BPS);
