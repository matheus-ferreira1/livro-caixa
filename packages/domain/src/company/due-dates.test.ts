import { describe, expect, test } from 'bun:test';
import {
  accountingDueDate,
  addDays,
  dasDueDate,
  dividendDueDate,
  inssDueDate,
  nextBusinessDay,
  previousBusinessDay,
  proLaboreDueDate,
} from './due-dates';

describe('business days', () => {
  test('a weekday stays', () => {
    expect(nextBusinessDay('2026-12-03')).toBe('2026-12-03');
    expect(previousBusinessDay('2026-12-03')).toBe('2026-12-03');
  });

  test('a Sunday goes to Monday forward and to Friday backward', () => {
    expect(nextBusinessDay('2027-01-03')).toBe('2027-01-04');
    expect(previousBusinessDay('2026-12-20')).toBe('2026-12-18');
  });

  test('a Saturday goes to Monday forward and to Friday backward', () => {
    expect(nextBusinessDay('2026-12-19')).toBe('2026-12-21');
    expect(previousBusinessDay('2026-12-19')).toBe('2026-12-18');
  });

  test('addDays crosses months and years on the calendar', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
});

describe('due dates of the acceptance example', () => {
  test('pró-labore is paid on its day of the next month, next business day', () => {
    expect(proLaboreDueDate('2026-11', 3)).toBe('2026-12-03');
    expect(proLaboreDueDate('2026-12', 3)).toBe('2027-01-04'); // 03/01 is a Sunday
  });

  test('honorários follow the same rule with their own day', () => {
    expect(accountingDueDate('2026-11', 10)).toBe('2026-12-10');
    expect(accountingDueDate('2026-12', 10)).toBe('2027-01-11'); // 10/01 is a Sunday
  });

  test('INSS and IRRF are due on the 20th, previous business day', () => {
    expect(inssDueDate('2026-11')).toBe('2026-12-18'); // 20/12 is a Sunday
    expect(inssDueDate('2026-12')).toBe('2027-01-20');
  });

  test('DAS is due on the 20th and follows the single weekend constant (previous)', () => {
    expect(dasDueDate('2026-11')).toBe('2026-12-18');
    expect(dasDueDate('2026-12')).toBe('2027-01-20');
  });

  test('a dividend is due on the receipt date plus the delay, next business day', () => {
    expect(dividendDueDate('2026-12-01', 2)).toBe('2026-12-03');
    expect(dividendDueDate('2026-12-03', 2)).toBe('2026-12-07'); // 05/12 is a Saturday
  });
});

describe('a day past the end of the month', () => {
  test('is clamped to the last day before the business-day rule', () => {
    expect(proLaboreDueDate('2027-01', 31)).toBe('2027-03-01'); // 28/02/2027 is a Sunday
    expect(proLaboreDueDate('2027-02', 31)).toBe('2027-03-31');
  });

  test('crosses the year when the competência is December', () => {
    expect(accountingDueDate('2026-12', 31)).toBe('2027-02-01'); // 31/01/2027 is a Sunday
  });
});
