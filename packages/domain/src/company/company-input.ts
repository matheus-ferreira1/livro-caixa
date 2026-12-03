import { isIsoDate, isMonthKey, type IsoDate, type MonthKey } from '../dates/dates';
import type { Translate } from '../i18n/translate';
import type { Cents } from '../money/money';
import type { Category } from '../transactions/transaction';
import { MAX_ENTRY_CENTS } from '../transactions/transaction-input';
import {
  MAX_DAS_RATE_BPS,
  MAX_INITIAL_MONTHS,
  MAX_REVENUE_DESCRIPTION_LENGTH,
  MIN_INITIAL_MONTHS,
  type CompanyMonth,
  type CompanySettings,
} from './company';
import { inssOf } from './month-computation';
import { isMonthBefore } from './month-dates';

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

/** What a revenue entry form submits; the value is null when what was typed is not an amount. */
export interface RevenueInput {
  valueCents: Cents | null;
  description: string;
}

export function validateRevenueInput(input: RevenueInput, t: Translate): string | null {
  if (
    input.valueCents === null ||
    !Number.isSafeInteger(input.valueCents) ||
    input.valueCents <= 0 ||
    input.valueCents > MAX_ENTRY_CENTS
  ) {
    return t('form.value');
  }
  if (input.description.length > MAX_REVENUE_DESCRIPTION_LENGTH) return t('company.descriptionTooLong');
  return null;
}

/** The editable values of a competência; an amount is null when what was typed is not one. */
export interface MonthValuesInput {
  dasRateBps: number | null;
  accountingCents: Cents | null;
  proLaboreCents: Cents | null;
  irrfCents: Cents | null;
  receiptDate: IsoDate;
}

/** Returns the first problem in the order the fields appear, or null. */
export function validateMonthValues(input: MonthValuesInput, t: Translate): string | null {
  const { dasRateBps, accountingCents, proLaboreCents, irrfCents, receiptDate } = input;
  if (!isValidRate(dasRateBps)) return t('company.dasRateRange');
  if (!isValidAmount(accountingCents) || !isValidAmount(proLaboreCents) || !isValidAmount(irrfCents)) {
    return t('company.invalidValue');
  }
  if (irrfCents > proLaboreCents - inssOf(proLaboreCents)) return t('company.irrfTooHigh');
  if (!isIsoDate(receiptDate)) return t('form.date');
  return null;
}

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

export interface GenerateCheck {
  settings: CompanySettings;
  categories: readonly Category[];
  month: Pick<CompanyMonth, 'month' | 'generatedAt'>;
  netProLaboreCents: Cents;
  dividendsCents: Cents;
}

/** The stable reason "Gerar lançamentos" cannot run; the caller translates it and picks the HTTP status. */
export type GenerateProblem =
  | 'company.disabled'
  | 'company.firstMonthRequired'
  | 'company.monthBeforeFirst'
  | 'company.alreadyGenerated'
  | 'company.incomeCategoryRequired'
  | 'company.nothingToGenerate';

/** Why "Gerar lançamentos" cannot run, in the order the API checks; null when it can. */
export function validateGenerate(check: GenerateCheck): GenerateProblem | null {
  const { settings, categories, month, netProLaboreCents, dividendsCents } = check;
  if (!settings.enabled) return 'company.disabled';
  if (settings.firstMonth === null) return 'company.firstMonthRequired';
  if (isMonthBefore(month.month, settings.firstMonth)) return 'company.monthBeforeFirst';
  if (month.generatedAt !== null) return 'company.alreadyGenerated';
  if (!hasIncomeCategories(settings, categories)) return 'company.incomeCategoryRequired';
  if (netProLaboreCents <= 0 && dividendsCents <= 0) return 'company.nothingToGenerate';
  return null;
}
