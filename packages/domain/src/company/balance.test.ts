import { describe, expect, test } from 'bun:test';
import { aCompanyEntry, aDerivedEntry, aLedgerSettings, anInvoice } from '../test/builders';
import {
  buildTimeline,
  chartSeries,
  computeReserved,
  currentBalance,
  dueInMonth,
  monthTimeline,
  upcomingDues,
  type Opening,
} from './balance';
import { planLedger } from './planner';

const opening: Opening = { cents: 100_000, date: '2026-11-01' };

const aporte = (overrides = {}) =>
  aCompanyEntry({ kind: 'aporte', confirmed: true, date: '2026-12-02', month: '2026-12', ...overrides });
const expense = (overrides = {}) =>
  aCompanyEntry({ kind: 'despesa', confirmed: true, date: '2026-12-02', month: '2026-12', ...overrides });

describe('currentBalance', () => {
  test('opening plus the confirmed entries, incoming adding and outgoing subtracting', () => {
    const entries = [aporte({ valueCents: 50_000 }), expense({ valueCents: 20_000 })];
    expect(currentBalance(entries, opening)).toBe(130_000);
  });

  test('pending, dismissed and pre-opening entries count for nothing', () => {
    const entries = [
      aporte({ confirmed: false }),
      aporte({ dismissed: true }),
      aporte({ date: '2026-10-31', month: '2026-10' }),
    ];
    expect(currentBalance(entries, opening)).toBe(100_000);
  });
});

describe('buildTimeline', () => {
  test('orders by date, incoming before outgoing, then creation', () => {
    const out = expense({ date: '2026-12-02', valueCents: 5 });
    const into = aporte({ date: '2026-12-02', valueCents: 7 });
    const earlier = expense({ date: '2026-12-01', valueCents: 1 });
    const rows = buildTimeline([out, into, earlier], opening);
    expect(rows.map((r) => r.entry.id)).toEqual([earlier.id, into.id, out.id]);
    expect(rows.map((r) => r.balanceCents)).toEqual([99_999, 100_006, 100_001]);
  });

  test('flags a row below zero, and the month with the first date', () => {
    const entries = [
      expense({ date: '2026-12-05', valueCents: 150_000 }),
      aporte({ date: '2026-12-09', valueCents: 100_000 }),
    ];
    const rows = buildTimeline(entries, opening);
    expect(rows.map((r) => r.belowZero)).toEqual([true, false]);
    const december = monthTimeline(rows, '2026-12', opening);
    expect(december.negativeFrom).toBe('2026-12-05');
    expect(december.projectedEndCents).toBe(50_000);
  });

  test('a month without entries projects the balance carried from before', () => {
    const rows = buildTimeline([aporte({ valueCents: 5 })], opening);
    expect(monthTimeline(rows, '2027-02', opening).projectedEndCents).toBe(100_005);
    expect(monthTimeline([], '2027-02', opening).projectedEndCents).toBe(100_000);
  });
});

describe('dueInMonth and upcomingDues', () => {
  const pending = (kind: string, date: string, extra = {}) =>
    aDerivedEntry({ kind: kind as never, date, month: date.slice(0, 7), valueCents: 1_000, ...extra });

  test('counts pending taxes, fees and despesas of the viewed month, but not transfers', () => {
    const entries = [
      pending('das', '2026-12-18'),
      pending('inss', '2026-12-18'),
      pending('pro_labore', '2026-12-03'),
      pending('dividendos', '2026-12-03'),
      pending('das', '2026-11-18'),
      pending('irrf', '2026-12-18', { confirmed: true }),
      aCompanyEntry({ kind: 'despesa', date: '2026-12-20', valueCents: 500 }),
    ];
    expect(dueInMonth(entries, '2026-12', opening)).toEqual({ cents: 2_500, count: 3 });
  });

  test('entries dated before the opening date are not due and not upcoming', () => {
    const before = pending('das', '2026-10-18');
    expect(dueInMonth([before], '2026-10', opening)).toEqual({ cents: 0, count: 0 });
    expect(upcomingDues([before], '2026-12', opening).items).toEqual([]);
  });

  test('upcoming dues are pending outgoing entries up to the end of the month, overdue first, 5 at most', () => {
    const entries = [
      ...['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'].map((d) =>
        pending('dividendos', d),
      ),
      pending('das', '2026-11-18'),
      pending('das', '2027-01-20'),
      aporte({ confirmed: false, date: '2026-12-01' }),
    ];
    const { items, moreCount } = upcomingDues(entries, '2026-12', opening);
    expect(items.map((i) => i.date)).toEqual([
      '2026-11-18',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ]);
    expect(moreCount).toBe(2);
  });
});

describe('computeReserved', () => {
  const settings = aLedgerSettings();
  const plan = (invoices = [anInvoice({ issueDate: '2026-12-01', valueCents: 150_000, confirmed: true })]) =>
    planLedger({ settings, months: [], invoices, through: '2026-12' });
  const run = (entries: ReturnType<typeof anInvoice>[], p = plan(entries)) =>
    computeReserved(entries, p, { cents: 0, date: '2026-11-01' });

  test('partial coverage: a 1.500,00 invoice reserves all of it', () => {
    const invoice = anInvoice({ issueDate: '2026-12-01', valueCents: 150_000, confirmed: true });
    const result = run([invoice]);
    expect(result.reservedCents).toBe(150_000);
    expect(result.uncoveredFixedCostsCents).toBe(37_000 + 178_000);
  });

  test('only received invoices reserve anything', () => {
    const invoice = anInvoice({ issueDate: '2026-12-01', valueCents: 150_000, confirmed: false });
    expect(run([invoice]).reservedCents).toBe(0);
  });

  test('what was paid is no longer reserved, and never goes below zero', () => {
    const invoice = anInvoice({ issueDate: '2026-12-01', valueCents: 775_320, confirmed: true });
    const paid = aDerivedEntry({
      kind: 'honorarios',
      month: '2026-11',
      date: '2026-12-10',
      valueCents: 15_900,
      confirmed: true,
    });
    const overpaid = aDerivedEntry({
      kind: 'inss',
      month: '2026-10',
      date: '2026-11-18',
      valueCents: 99_999,
      confirmed: true,
    });
    const entries = [invoice, paid, overpaid];
    // Nov charged 178.000, paid 15.900; Dec charged 46.519 (DAS share).
    expect(computeReserved(entries, plan([invoice]), { cents: 0, date: '2026-11-01' }).reservedCents).toBe(
      178_000 - 15_900 + 46_519,
    );
  });

  test('entries before the opening date are in neither term', () => {
    const invoice = anInvoice({ issueDate: '2026-12-01', valueCents: 775_320, confirmed: true });
    const result = computeReserved([invoice], plan([invoice]), { cents: 0, date: '2026-12-02' });
    expect(result.reservedCents).toBe(0);
  });

  test('uncovered costs can be limited to the competências up to the viewed month', () => {
    const invoice = anInvoice({ issueDate: '2026-12-01', valueCents: 775_320, confirmed: true });
    const wide = planLedger({ settings, months: [], invoices: [invoice], through: '2027-02' });
    const opening2 = { cents: 0, date: '2026-11-01' };
    expect(computeReserved([invoice], wide, opening2, '2026-12').uncoveredFixedCostsCents).toBe(178_000);
    expect(computeReserved([invoice], wide, opening2).uncoveredFixedCostsCents).toBe(178_000 * 3);
  });
});

describe('chartSeries', () => {
  test('has the 12 months ending at the viewed month, with revenue, taxes and costs and transfers apart', () => {
    const entries = [
      anInvoice({ issueDate: '2026-12-01', valueCents: 1_000, confirmed: true }),
      aDerivedEntry({ kind: 'das', date: '2026-12-18', valueCents: 60 }),
      aDerivedEntry({ kind: 'dividendos', date: '2026-12-03', valueCents: 700, confirmed: true }),
      aporte({ valueCents: 9_999 }),
    ];
    const series = chartSeries(entries, '2026-12', opening);
    expect(series).toHaveLength(12);
    expect(series[0]?.month).toBe('2026-01');
    expect(series.at(-1)).toMatchObject({
      month: '2026-12',
      revenueCents: 1_000,
      taxesAndCostsCents: 60,
      sentToPersonalCents: 700,
      pendingTaxesAndCostsCents: 60,
      pendingRevenueCents: 0,
    });
  });

  test('skips the entries dated before the opening date', () => {
    const entries = [aporte({ date: '2026-10-20', month: '2026-10', valueCents: 5_000 })];
    const series = chartSeries(entries, '2026-12', opening);
    expect(series.find((point) => point.month === '2026-10')).toMatchObject({
      revenueCents: 0,
      taxesAndCostsCents: 0,
    });
    const expenseBefore = expense({ date: '2026-10-20', month: '2026-10', valueCents: 700 });
    expect(chartSeries([expenseBefore], '2026-12', opening).find((p) => p.month === '2026-10')).toMatchObject(
      {
        taxesAndCostsCents: 0,
      },
    );
  });
});
