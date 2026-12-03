import type { MonthKey } from '../dates/dates';
import type { Cents } from '../money/money';
import { isInitialMonth, monthsBetween } from './month-dates';

/** The Simples Nacional Anexo III threshold: a fixed constant, never a setting. */
export const FATOR_R_TARGET_PERCENT = 28;

const PERCENT_DIVISOR = 100;
/** The Fator R looks at M−11 to M: twelve competências. */
const WINDOW_MONTHS = 12;

/** What the app holds for a competência that the Fator R needs. */
export interface MonthTotals {
  month: MonthKey;
  revenueCents: Cents;
  /** Gross pró-labore. */
  proLaboreCents: Cents;
}

export interface FatorR {
  revenueCents: Cents;
  proLaboreCents: Cents;
  /** Null while the revenue sum is 0, shown as "—". */
  ratio: number | null;
  /** At or above the target. Compared in integers so 28,00% exactly counts as met. */
  met: boolean;
}

/** Months M−11 to M, inclusive; months before the first competência simply have no data. */
const inWindow = (month: MonthKey, endMonth: MonthKey): boolean => {
  const behind = monthsBetween(month, endMonth);
  return behind >= 0 && behind < WINDOW_MONTHS;
};

const sumBy = (rows: readonly MonthTotals[], field: 'revenueCents' | 'proLaboreCents'): Cents =>
  rows.reduce((total, row) => total + row[field], 0);

export function computeFatorR(month: MonthKey, history: readonly MonthTotals[]): FatorR {
  const window = history.filter((row) => inWindow(row.month, month));
  const revenueCents = sumBy(window, 'revenueCents');
  const proLaboreCents = sumBy(window, 'proLaboreCents');
  return {
    revenueCents,
    proLaboreCents,
    ratio: revenueCents === 0 ? null : proLaboreCents / revenueCents,
    met: revenueCents > 0 && proLaboreCents * PERCENT_DIVISOR >= FATOR_R_TARGET_PERCENT * revenueCents,
  };
}

export type ProLaboreSuggestionReason = 'initialMonths' | 'fatorR' | 'minimumWage';

export interface ProLaboreSuggestion {
  cents: Cents;
  /** Which hint to show: the initial period, the Fator R minimum, or the floor winning over it. */
  reason: ProLaboreSuggestionReason;
}

export interface SuggestProLaboreInput {
  month: MonthKey;
  history: readonly MonthTotals[];
  firstMonth: MonthKey;
  minimumWageCents: Cents;
  initialMonths: number;
}

/**
 * The smallest gross pró-labore that keeps the accumulated Fator R at the target or above:
 * ceil((28 × revenue(M−11..M) − 100 × proLabore(M−11..M−1)) / 100), never below the minimum wage.
 */
export function suggestProLabore(input: SuggestProLaboreInput): ProLaboreSuggestion {
  const { month, history, firstMonth, minimumWageCents, initialMonths } = input;
  if (isInitialMonth(month, firstMonth, initialMonths)) {
    return { cents: minimumWageCents, reason: 'initialMonths' };
  }
  const revenueCents = sumBy(
    history.filter((row) => inWindow(row.month, month)),
    'revenueCents',
  );
  const paidCents = sumBy(
    history.filter((row) => row.month !== month && inWindow(row.month, month)),
    'proLaboreCents',
  );
  const neededCents = Math.ceil(
    (FATOR_R_TARGET_PERCENT * revenueCents - PERCENT_DIVISOR * paidCents) / PERCENT_DIVISOR,
  );
  return neededCents > minimumWageCents
    ? { cents: neededCents, reason: 'fatorR' }
    : { cents: minimumWageCents, reason: 'minimumWage' };
}
