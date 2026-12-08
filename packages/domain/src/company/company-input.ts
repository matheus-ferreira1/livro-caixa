import { isMonthKey, type MonthKey } from '../dates/dates';
import type { Translate } from '../i18n/translate';
import type { Cents } from '../money/money';
import type { Category } from '../transactions/transaction';
import { MAX_ENTRY_CENTS } from '../transactions/transaction-input';
import { MAX_DAS_RATE_BPS, MAX_INITIAL_MONTHS, MIN_INITIAL_MONTHS, type CompanySettings } from './company';

/** An amount that is a whole number of cents from 0 up to the ledger's ceiling; null is malformed input. */
const isValidAmount = (cents: Cents | null): cents is Cents =>
  cents !== null && Number.isSafeInteger(cents) && cents >= 0 && cents <= MAX_ENTRY_CENTS;

const isValidRate = (bps: number | null): boolean =>
  bps !== null && Number.isInteger(bps) && bps >= 0 && bps <= MAX_DAS_RATE_BPS;

const isIncomeCategory = (categories: readonly Category[], id: string | null): boolean =>
  id !== null && categories.some((category) => category.id === id && category.type === 'receita');

const hasIncomeCategories = (settings: CompanySettings, categories: readonly Category[]): boolean =>
  isIncomeCategory(categories, settings.proLaboreCategoryId) &&
  isIncomeCategory(categories, settings.dividendsCategoryId);

/**
 * The company settings as saved. While the company is off nothing is required, so the section can hold
 * half-filled values; turning it on needs the first competência and both income categories.
 */
export function validateSettings(
  settings: CompanySettings,
  categories: readonly Category[],
  t: Translate,
): string | null {
  if (!isValidRate(settings.dasRateBps)) return t('company.dasRateRange');
  const initialMonthsInRange =
    Number.isInteger(settings.initialMonths) &&
    settings.initialMonths >= MIN_INITIAL_MONTHS &&
    settings.initialMonths <= MAX_INITIAL_MONTHS;
  if (
    !initialMonthsInRange ||
    !isValidAmount(settings.minimumWageCents) ||
    !isValidAmount(settings.accountingCents)
  ) {
    return t('company.invalidValue');
  }
  if (!settings.enabled) return null;
  if (settings.firstMonth === null || !isMonthKey(settings.firstMonth))
    return t('company.firstMonthRequired');
  return hasIncomeCategories(settings, categories) ? null : t('company.incomeCategoryRequired');
}

/** The first competência is the anchor of the initial months and the Fator R, so it freezes with the data. */
export function validateFirstMonthChange(
  change: { current: MonthKey | null; next: MonthKey | null; hasRecordedMonths: boolean },
  t: Translate,
): string | null {
  const changes = change.current !== change.next;
  return changes && change.hasRecordedMonths ? t('company.firstMonthLocked') : null;
}
