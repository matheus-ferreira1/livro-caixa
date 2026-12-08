import { monthIndex, type MonthKey } from '../dates/dates';

export const monthsBetween = (from: MonthKey, to: MonthKey): number => monthIndex(to) - monthIndex(from);

export const isMonthBefore = (month: MonthKey, other: MonthKey): boolean => monthsBetween(other, month) < 0;

/** Whether the month is within the first `initialMonths` competências, counted from the first (inclusive). */
export const isInitialMonth = (month: MonthKey, firstMonth: MonthKey, initialMonths: number): boolean => {
  const elapsed = monthsBetween(firstMonth, month);
  return elapsed >= 0 && elapsed < initialMonths;
};

/** How far past the current month a date or competência may reach: the sync plans every month in between. */
export const MAX_MONTHS_AHEAD = 24;

/** How far before the current month a first competência or a date may reach: the sync stores every month in between. */
export const MAX_MONTHS_BEHIND = 120;

export const isTooFarBehind = (month: MonthKey, currentMonth: MonthKey): boolean =>
  monthsBetween(month, currentMonth) > MAX_MONTHS_BEHIND;

export const isTooFarAhead = (month: MonthKey, currentMonth: MonthKey): boolean =>
  monthsBetween(currentMonth, month) > MAX_MONTHS_AHEAD;
