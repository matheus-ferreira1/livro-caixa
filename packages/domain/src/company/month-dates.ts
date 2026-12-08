import { monthIndex, type MonthKey } from '../dates/dates';

export const monthsBetween = (from: MonthKey, to: MonthKey): number => monthIndex(to) - monthIndex(from);

export const isMonthBefore = (month: MonthKey, other: MonthKey): boolean => monthsBetween(other, month) < 0;

/** Whether the month is within the first `initialMonths` competências, counted from the first (inclusive). */
export const isInitialMonth = (month: MonthKey, firstMonth: MonthKey, initialMonths: number): boolean => {
  const elapsed = monthsBetween(firstMonth, month);
  return elapsed >= 0 && elapsed < initialMonths;
};
