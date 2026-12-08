import { isIsoDate, monthOf, type IsoDate, type MonthKey } from '../dates/dates';
import type { MessageKey } from '../i18n/translate';
import type { Cents } from '../money/money';
import { MAX_ENTRY_CENTS } from '../transactions/transaction-input';
import { MAX_DAS_RATE_BPS } from './company';
import {
  MAX_DAY_OF_MONTH,
  MAX_DIVIDENDS_DELAY_DAYS,
  MAX_ENTRY_DESCRIPTION_LENGTH,
  MIN_DAY_OF_MONTH,
  MIN_DIVIDENDS_DELAY_DAYS,
  type CompanyEntry,
  type CompanyLedgerSettings,
  type ManualEntryKind,
} from './ledger';
import { inssOf } from './month-computation';
import { isMonthBefore } from './month-dates';

/** The stable reason a write is refused; the caller translates it and picks the HTTP status. */
export type LedgerProblem = MessageKey;

const isWholeCents = (value: number | null | undefined): value is Cents =>
  value !== null && value !== undefined && Number.isSafeInteger(value) && value <= MAX_ENTRY_CENTS;

/** Rates, pró-labore, IRRF and accounting accept 0; a negative or malformed amount is not valid. */
const isValidAmount = (value: number | null | undefined): value is Cents => isWholeCents(value) && value >= 0;

const isValidRate = (bps: number | null | undefined): boolean =>
  bps !== null && bps !== undefined && Number.isInteger(bps) && bps >= 0 && bps <= MAX_DAS_RATE_BPS;

/** What the entry sheet submits; the value is null when what was typed is not an amount. */
export interface EntryInput {
  kind: ManualEntryKind;
  date: string;
  /** Only a faturamento. */
  issueDate: string | null;
  valueCents: Cents | null;
  description: string;
  categoryId: string | null;
}

export interface EntryContext {
  firstMonth: MonthKey | null;
  /** The resolved opening date (see `openingDateOf`). */
  openingDate: IsoDate;
  expenseCategoryIds: readonly string[];
}

const hasValidDates = (input: EntryInput): LedgerProblem | null => {
  if (input.kind === 'faturamento' && !isIsoDate(input.issueDate ?? ''))
    return 'companyLedger.validation.issueDate';
  return isIsoDate(input.date) ? null : 'companyLedger.validation.date';
};

function valueProblem(valueCents: Cents | null): LedgerProblem | null {
  if (!isWholeCents(valueCents)) return 'company.invalidValue';
  return valueCents > 0 ? null : 'companyLedger.validation.amountNotPositive';
}

/**
 * The first problem of a manual entry, in the order the sheet shows the fields (US-16), then the API's range
 * rules: the description length, a faturamento before the first competência, a date before the opening balance.
 */
export function validateEntryInput(input: EntryInput, context: EntryContext): LedgerProblem | null {
  const dateProblem = hasValidDates(input);
  if (dateProblem) return dateProblem;
  if (input.kind === 'despesa' && input.description.trim() === '')
    return 'companyLedger.validation.description';
  const problem = valueProblem(input.valueCents);
  if (problem) return problem;
  if (input.kind === 'despesa' && !context.expenseCategoryIds.includes(input.categoryId ?? '')) {
    return 'companyLedger.validation.category';
  }
  if (input.description.length > MAX_ENTRY_DESCRIPTION_LENGTH) return 'company.descriptionTooLong';
  if (
    input.kind === 'faturamento' &&
    context.firstMonth !== null &&
    isMonthBefore(monthOf(input.issueDate ?? ''), context.firstMonth)
  ) {
    return 'company.monthBeforeFirst';
  }
  return input.date < context.openingDate ? 'companyLedger.api.dateBeforeOpening' : null;
}

/** A derived entry may only change its date, value and description. */
export interface DerivedEntryInput {
  date: string;
  valueCents: Cents | null;
  description: string;
}

export function validateDerivedEntryInput(
  input: DerivedEntryInput,
  openingDate?: IsoDate,
): LedgerProblem | null {
  if (!isIsoDate(input.date)) return 'companyLedger.validation.date';
  const problem = valueProblem(input.valueCents);
  if (problem) return problem;
  if (input.description.length > MAX_ENTRY_DESCRIPTION_LENGTH) return 'company.descriptionTooLong';
  return openingDate !== undefined && input.date < openingDate ? 'companyLedger.api.dateBeforeOpening' : null;
}

/** Editing a pending derived entry by hand takes it out of the sync; a confirmed one is already fixed. */
export const adjustedAfterEdit = (entry: Pick<CompanyEntry, 'adjusted' | 'confirmed'>): boolean =>
  entry.adjusted || !entry.confirmed;

/** A confirmed derived entry cannot be deleted (so `dismissed` only ever applies to pending ones). */
export function validateEntryDeletion(
  entry: Pick<CompanyEntry, 'derived' | 'confirmed'>,
): LedgerProblem | null {
  return entry.derived && entry.confirmed ? 'companyLedger.api.uncheckBeforeDelete' : null;
}

/** What `PUT /months/:month` may carry; an absent field is left as it is. */
export interface LedgerMonthValuesInput {
  dasRateBps?: number;
  accountingCents?: Cents;
  irrfCents?: Cents;
  proLaboreCents?: Cents;
}

export interface LedgerMonthContext {
  proLaboreConfirmed: boolean;
  /** The value the pró-labore has now: stored if confirmed, else the one shown. */
  currentProLaboreCents: Cents;
  currentIrrfCents: Cents;
}

export function validateLedgerMonthValues(
  input: LedgerMonthValuesInput,
  context: LedgerMonthContext,
): LedgerProblem | null {
  if (input.dasRateBps !== undefined && !isValidRate(input.dasRateBps)) return 'company.dasRateRange';
  const amounts = [input.accountingCents, input.irrfCents, input.proLaboreCents];
  if (amounts.some((amount) => amount !== undefined && !isValidAmount(amount))) return 'company.invalidValue';
  if (!context.proLaboreConfirmed) {
    if (input.proLaboreCents !== undefined) return 'companyLedger.api.confirmProLaboreToFix';
    // An IRRF of 0 is what an unconfirmed month holds anyway, so only a real value is refused.
    if ((input.irrfCents ?? 0) > 0) return 'companyLedger.api.confirmProLaboreForIrrf';
  }
  const gross = input.proLaboreCents ?? context.currentProLaboreCents;
  const irrf = input.irrfCents ?? context.currentIrrfCents;
  return irrf > gross - inssOf(gross) ? 'company.irrfTooHigh' : null;
}

export function validateProLaboreConfirmation(
  input: { proLaboreCents?: Cents },
  context: { alreadyConfirmed: boolean },
): LedgerProblem | null {
  if (context.alreadyConfirmed) return 'companyLedger.api.proLaboreAlreadyConfirmed';
  return input.proLaboreCents !== undefined && !isValidAmount(input.proLaboreCents)
    ? 'company.invalidValue'
    : null;
}

const isIntegerBetween = (value: number, min: number, max: number): boolean =>
  Number.isInteger(value) && value >= min && value <= max;

/** The settings fields US-16 adds; the US-15 ones keep `validateSettings`. */
export function validateLedgerSettingsFields(
  settings: Pick<
    CompanyLedgerSettings,
    'openingBalanceCents' | 'openingBalanceDate' | 'proLaboreDay' | 'accountingDay' | 'dividendsDelayDays'
  >,
): LedgerProblem | null {
  if (
    !Number.isSafeInteger(settings.openingBalanceCents) ||
    Math.abs(settings.openingBalanceCents) > MAX_ENTRY_CENTS
  ) {
    return 'company.invalidValue';
  }
  if (settings.openingBalanceDate !== null && !isIsoDate(settings.openingBalanceDate)) {
    return 'companyLedger.settings.invalidDate';
  }
  const daysInRange = [settings.proLaboreDay, settings.accountingDay].every((day) =>
    isIntegerBetween(day, MIN_DAY_OF_MONTH, MAX_DAY_OF_MONTH),
  );
  if (!daysInRange) return 'companyLedger.settings.dayRange';
  return isIntegerBetween(settings.dividendsDelayDays, MIN_DIVIDENDS_DELAY_DAYS, MAX_DIVIDENDS_DELAY_DAYS)
    ? null
    : 'companyLedger.settings.daysRange';
}
