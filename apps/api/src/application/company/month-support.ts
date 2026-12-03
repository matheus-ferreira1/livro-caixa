import {
  computeCompanyMonth,
  computeFatorR,
  isInitialMonth,
  isMonthBefore,
  MAX_DAS_RATE_BPS,
  monthTotalsOf,
  suggestProLabore,
  unsavedMonthDefaults,
  type CompanyMonth,
  type CompanyMonthResponse,
  type CompanyRevenue,
  type CompanySettings,
  type MonthKey,
} from '@livro-caixa/domain';
import { ApplicationError } from '../errors';
import type { CompanyRepository, TranslateProvider } from '../ports';

/**
 * The most revenue a competência may hold. The DAS multiplies the total by a rate of up to
 * MAX_DAS_RATE_BPS, and that product has to stay a safe integer for the cents to stay exact.
 */
export const MAX_MONTH_REVENUE_CENTS = Math.floor(Number.MAX_SAFE_INTEGER / MAX_DAS_RATE_BPS);

/** A competência can only be written to from the first one on, which a disabled company does not have. */
export function assertWritable(
  settings: CompanySettings,
  month: MonthKey,
  translate: TranslateProvider,
): void {
  if (settings.firstMonth === null || isMonthBefore(month, settings.firstMonth)) {
    throw new ApplicationError('validation_error', translate()('company.monthBeforeFirst'));
  }
}

const historyOf = (company: CompanyRepository, added: readonly CompanyRevenue[] = []) =>
  monthTotalsOf(company.listMonths(), [...company.listRevenues(), ...added]);

/** The stored values, or what the first write would store: the settings and the current suggestion. */
export function valuesOf(
  company: CompanyRepository,
  month: MonthKey,
  added: readonly CompanyRevenue[] = [],
): CompanyMonth {
  return (
    company.findMonth(month) ?? unsavedMonthDefaults(month, company.getSettings(), historyOf(company, added))
  );
}

/** Creates the competência's record on its first write; later writes leave the stored values alone. */
export function ensureRecord(company: CompanyRepository, month: MonthKey): CompanyMonth {
  const values = valuesOf(company, month);
  if (!company.findMonth(month)) company.saveMonth(values);
  return values;
}

export function monthResponse(company: CompanyRepository, month: MonthKey): CompanyMonthResponse {
  const settings = company.getSettings();
  const history = historyOf(company);
  const stored = company.findMonth(month);
  const values = stored ?? unsavedMonthDefaults(month, settings, history);
  const revenues = company.listRevenuesOf(month);
  const firstMonth = settings.firstMonth ?? month;
  return {
    saved: stored !== null,
    values,
    revenues,
    result: computeCompanyMonth(values, revenues),
    suggestion: suggestProLabore({
      month,
      history,
      firstMonth,
      minimumWageCents: settings.minimumWageCents,
      initialMonths: settings.initialMonths,
    }),
    fatorR: computeFatorR(month, history),
    initialPeriod: isInitialMonth(month, firstMonth, settings.initialMonths),
  };
}
