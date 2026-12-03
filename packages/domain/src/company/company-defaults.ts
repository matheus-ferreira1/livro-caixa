import type { MonthKey } from '../dates/dates';
import type { CompanyMonth, CompanyRevenue, CompanySettings } from './company';
import { suggestProLabore, type MonthTotals } from './fator-r';
import { sumRevenue } from './month-computation';
import { defaultReceiptDate } from './month-dates';

/** The Fator R input: every competência with stored values or revenue, with its revenue and gross pró-labore. */
export function monthTotalsOf(
  months: readonly CompanyMonth[],
  revenues: readonly CompanyRevenue[],
): MonthTotals[] {
  const revenueByMonth = new Map<MonthKey, CompanyRevenue[]>();
  for (const revenue of revenues) {
    revenueByMonth.set(revenue.month, [...(revenueByMonth.get(revenue.month) ?? []), revenue]);
  }
  const stored = months.map((month) => ({
    month: month.month,
    revenueCents: sumRevenue(revenueByMonth.get(month.month) ?? []),
    proLaboreCents: month.proLaboreCents,
  }));
  const storedKeys = new Set(months.map((month) => month.month));
  const revenueOnly = [...revenueByMonth]
    .filter(([month]) => !storedKeys.has(month))
    .map(([month, entries]) => ({ month, revenueCents: sumRevenue(entries), proLaboreCents: 0 }));
  return [...stored, ...revenueOnly];
}

/** What GET returns for a competência nobody has written to yet: the settings and the current suggestion. */
export function unsavedMonthDefaults(
  month: MonthKey,
  settings: CompanySettings,
  history: readonly MonthTotals[],
): CompanyMonth {
  const suggestion = suggestProLabore({
    month,
    history,
    // Without a first competência the company is off; the month then counts as its own first.
    firstMonth: settings.firstMonth ?? month,
    minimumWageCents: settings.minimumWageCents,
    initialMonths: settings.initialMonths,
  });
  return {
    month,
    dasRateBps: settings.dasRateBps,
    accountingCents: settings.accountingCents,
    proLaboreCents: suggestion.cents,
    irrfCents: 0,
    receiptDate: defaultReceiptDate(month),
    dasConfirmed: false,
    inssConfirmed: false,
    irrfConfirmed: false,
    accountingConfirmed: false,
    generatedAt: null,
  };
}
