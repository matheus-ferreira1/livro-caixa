import type { Cents } from '../money/money';
import type { CompanyMonth, CompanyRevenue } from './company';

const BASIS_POINTS_PER_UNIT = 10_000;
const INSS_PERCENT = 11;
const PERCENT_DIVISOR = 100;

/** Integer division of a non-negative product, rounded half up: no float math on cents. */
const roundedHalfUpDivision = (numerator: number, divisor: number): number => {
  const rounded = numerator + divisor / 2;
  // Subtracting the remainder keeps the quotient exact where a float division could land just below it.
  return (rounded - (rounded % divisor)) / divisor;
};

export const sumRevenue = (revenues: readonly Pick<CompanyRevenue, 'valueCents'>[]): Cents =>
  revenues.reduce((total, { valueCents }) => total + valueCents, 0);

/**
 * Safe-integer bound: each entry is capped at MAX_ENTRY_CENTS (1e11) and a rate is at most 1e4 bps, so one
 * entry times the rate stays far below 2^53; the API keeps a month's total in range too.
 */
/** DAS is the revenue times the effective rate the accountant gives, in basis points. */
export const dasOf = (revenueCents: Cents, dasRateBps: number): Cents =>
  roundedHalfUpDivision(revenueCents * dasRateBps, BASIS_POINTS_PER_UNIT);

/** INSS is 11% of the gross pró-labore, with no ceiling. */
export const inssOf = (proLaboreCents: Cents): Cents =>
  roundedHalfUpDivision(proLaboreCents * INSS_PERCENT, PERCENT_DIVISOR);

export interface CompanyMonthResult {
  revenueCents: Cents;
  dasCents: Cents;
  inssCents: Cents;
  netProLaboreCents: Cents;
  dividendsCents: Cents;
  /** The negative part of revenue − DAS − fee − gross pró-labore ("valor a cobrir"), shown instead of the dividends. */
  shortfallCents: Cents;
  totalToPersonalCents: Cents;
}

export function computeCompanyMonth(
  values: Pick<CompanyMonth, 'dasRateBps' | 'accountingCents' | 'proLaboreCents' | 'irrfCents'>,
  revenues: readonly Pick<CompanyRevenue, 'valueCents'>[],
): CompanyMonthResult {
  const revenueCents = sumRevenue(revenues);
  const dasCents = dasOf(revenueCents, values.dasRateBps);
  const inssCents = inssOf(values.proLaboreCents);
  const netProLaboreCents = values.proLaboreCents - inssCents - values.irrfCents;
  const balance = revenueCents - dasCents - values.accountingCents - values.proLaboreCents;
  const dividendsCents = Math.max(0, balance);
  return {
    revenueCents,
    dasCents,
    inssCents,
    netProLaboreCents,
    dividendsCents,
    shortfallCents: Math.max(0, -balance),
    totalToPersonalCents: netProLaboreCents + dividendsCents,
  };
}
