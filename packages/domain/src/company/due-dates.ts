import { lastDayOfMonth, pad2, shiftMonth, weekdayOf, type IsoDate, type MonthKey } from '../dates/dates';

const SATURDAY = 6;
const SUNDAY = 0;
const MS_PER_DAY = 86_400_000;
/** The INSS, IRRF and DAS of competência M fall due on this day of M+1. */
const TAX_DUE_DAY = 20;

/**
 * The accountant has not confirmed whether a DAS due on a weekend moves to the previous or the next business
 * day (Resolução CGSN 140/2018, art. 40); this single constant is the only place that changes.
 */
export const DAS_WEEKEND_RULE: 'previous' | 'next' = 'previous';

export function addDays(date: IsoDate, days: number): IsoDate {
  const [y = 0, m = 1, d = 1] = date.split('-').map(Number);
  const moved = new Date(Date.UTC(y, m - 1, d) + days * MS_PER_DAY);
  return `${moved.getUTCFullYear()}-${pad2(moved.getUTCMonth() + 1)}-${pad2(moved.getUTCDate())}`;
}

const isWeekend = (date: IsoDate): boolean => {
  const weekday = weekdayOf(date);
  return weekday === SATURDAY || weekday === SUNDAY;
};

/** Business days are Monday to Friday; holidays are ignored. */
export function nextBusinessDay(date: IsoDate): IsoDate {
  return isWeekend(date) ? nextBusinessDay(addDays(date, 1)) : date;
}

export function previousBusinessDay(date: IsoDate): IsoDate {
  return isWeekend(date) ? previousBusinessDay(addDays(date, -1)) : date;
}

/** A day past the end of the month is clamped to its last day. */
const dayOfNextMonth = (month: MonthKey, day: number): IsoDate => {
  const next = shiftMonth(month, 1);
  return `${next}-${pad2(Math.min(day, lastDayOfMonth(next)))}`;
};

export const proLaboreDueDate = (month: MonthKey, day: number): IsoDate =>
  nextBusinessDay(dayOfNextMonth(month, day));

export const accountingDueDate = (month: MonthKey, day: number): IsoDate =>
  nextBusinessDay(dayOfNextMonth(month, day));

/** INSS and IRRF go to the DCTFWeb, so they move back. */
export const inssDueDate = (month: MonthKey): IsoDate =>
  previousBusinessDay(dayOfNextMonth(month, TAX_DUE_DAY));

export const irrfDueDate = inssDueDate;

export const dasDueDate = (month: MonthKey): IsoDate => {
  const due = dayOfNextMonth(month, TAX_DUE_DAY);
  return DAS_WEEKEND_RULE === 'previous' ? previousBusinessDay(due) : nextBusinessDay(due);
};

export const dividendDueDate = (receiptDate: IsoDate, delayDays: number): IsoDate =>
  nextBusinessDay(addDays(receiptDate, delayDays));
