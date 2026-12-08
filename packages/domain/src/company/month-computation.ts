import type { Cents } from '../money/money';

const BASIS_POINTS_PER_UNIT = 10_000;
const INSS_PERCENT = 11;
const PERCENT_DIVISOR = 100;

/** Integer division of a non-negative product, rounded half up: no float math on cents. */
export const roundedHalfUpDivision = (numerator: number, divisor: number): number => {
  const rounded = numerator + divisor / 2;
  // Subtracting the remainder keeps the quotient exact where a float division could land just below it.
  return (rounded - (rounded % divisor)) / divisor;
};

/**
 * DAS is the revenue times the effective rate the accountant gives, in basis points. Each entry is capped at
 * MAX_ENTRY_CENTS, so one entry times the rate stays below 2^53; keeping a month's total in range is the
 * API's job in wave 3.
 */
export const dasOf = (revenueCents: Cents, dasRateBps: number): Cents =>
  roundedHalfUpDivision(revenueCents * dasRateBps, BASIS_POINTS_PER_UNIT);

/** INSS is 11% of the gross pró-labore, with no ceiling. */
export const inssOf = (proLaboreCents: Cents): Cents =>
  roundedHalfUpDivision(proLaboreCents * INSS_PERCENT, PERCENT_DIVISOR);
