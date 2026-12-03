import { pad2, shiftMonth, weekdayOf, type IsoDate, type MonthKey } from '../dates/dates';

const SATURDAY = 6;
const SUNDAY = 0;
const DAYS_TO_MONDAY_FROM_SATURDAY = 2;
const DAYS_TO_MONDAY_FROM_SUNDAY = 1;

/** Months since year 0, so two months compare and subtract as plain numbers. */
const monthIndex = (key: MonthKey): number => {
  const [year = 0, month = 1] = key.split('-').map(Number);
  return year * 12 + (month - 1);
};

export const monthsBetween = (from: MonthKey, to: MonthKey): number => monthIndex(to) - monthIndex(from);

export const isMonthBefore = (month: MonthKey, other: MonthKey): boolean => monthsBetween(other, month) < 0;

/** The first Monday-to-Friday day of the month. Holidays are ignored, as US-15 states. */
export function firstBusinessDayOf(month: MonthKey): IsoDate {
  const weekday = weekdayOf(`${month}-01`);
  if (weekday === SATURDAY) return `${month}-${pad2(1 + DAYS_TO_MONDAY_FROM_SATURDAY)}`;
  if (weekday === SUNDAY) return `${month}-${pad2(1 + DAYS_TO_MONDAY_FROM_SUNDAY)}`;
  return `${month}-01`;
}

/** Invoices are paid in the first business day of the month after the service month. */
export const defaultReceiptDate = (month: MonthKey): IsoDate => firstBusinessDayOf(shiftMonth(month, 1));

/** Whether the month is within the first `initialMonths` competências, counted from the first (inclusive). */
export const isInitialMonth = (month: MonthKey, firstMonth: MonthKey, initialMonths: number): boolean => {
  const elapsed = monthsBetween(firstMonth, month);
  return elapsed >= 0 && elapsed < initialMonths;
};
