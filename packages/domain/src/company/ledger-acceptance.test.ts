import { describe, expect, test } from 'bun:test';
import { aDerivedEntry, aLedgerSettings, anInvoice } from '../test/builders';
import { buildTimeline } from './balance';
import { companyEntriesQuerySchema } from './ledger-request';
import type { CompanyEntry } from './ledger';
import {
  buildCompanyMonthView,
  buildCompanyOverview,
  listCompanyEntries,
  openingOf,
  planOf,
  type LedgerSnapshot,
} from './ledger-views';
import { reconcileDerived } from './reconcile';

/** US-16's acceptance example, nov/2026 – feb/2027: three invoices of 7.753,20, issued and received together. */
const INVOICE_CENTS = 775_320;
const settings = aLedgerSettings();
const december = () => anInvoice({ issueDate: '2026-12-01', valueCents: INVOICE_CENTS, confirmed: true });
const january = () => anInvoice({ issueDate: '2027-01-04', valueCents: INVOICE_CENTS });
const february = () => anInvoice({ issueDate: '2027-02-01', valueCents: INVOICE_CENTS });

/** What the sync leaves behind: the derived entries the plan calls for, created pending. */
function synced(entries: CompanyEntry[], through = '2027-02'): LedgerSnapshot {
  const snapshot: LedgerSnapshot = { settings, months: [], entries };
  const { creates } = reconcileDerived(entries, planOf(snapshot, through).entries);
  const derived = creates.map((planned) =>
    aDerivedEntry({
      kind: planned.kind,
      month: planned.month,
      date: planned.date,
      valueCents: planned.valueCents,
      revenueId: planned.revenueId,
      complement: planned.complement,
    }),
  );
  return { settings, months: [], entries: [...entries, ...derived] };
}

const find = (snapshot: LedgerSnapshot, kind: string, month: string) =>
  snapshot.entries.find((entry) => entry.kind === kind && entry.month === month && !entry.complement);

const confirm = (snapshot: LedgerSnapshot, ...targets: (CompanyEntry | undefined)[]): LedgerSnapshot => ({
  ...snapshot,
  entries: snapshot.entries.map((entry) =>
    targets.some((t) => t?.id === entry.id) ? { ...entry, confirmed: true } : entry,
  ),
});

describe('the sync is idempotent on the example', () => {
  test('a second run changes nothing', () => {
    const first = synced([december(), january(), february()]);
    const again = reconcileDerived(first.entries, planOf(first, '2027-02').entries);
    expect(again).toEqual({ creates: [], updates: [], removals: [] });
  });
});

describe('the projected balance of the example', () => {
  const snapshot = synced([december(), january(), february()]);
  const rows = buildTimeline(snapshot.entries, openingOf(settings));
  const balanceOn = (date: string) => rows.filter((row) => row.entry.date <= date).at(-1)?.balanceCents;

  test('returns to 465,19 after the 18/12 INSS and again after the 20/01 payments', () => {
    expect(balanceOn('2026-12-18')).toBe(46_519);
    expect(balanceOn('2027-01-20')).toBe(46_519);
  });

  test('never dips below zero: on 04/01 the January invoice counts before the December pró-labore', () => {
    // After January the example has no more invoices, so only the months it covers are judged.
    expect(rows.filter((row) => row.entry.date <= '2027-01-31' && row.belowZero)).toEqual([]);
    const sameDay = rows.filter((row) => row.entry.date === '2027-01-04').map((row) => row.entry.kind);
    expect(sameDay).toEqual(['faturamento', 'pro_labore']);
  });
});

describe('free to transfer', () => {
  test('on 01/12, before any transfer, 5.508,01 is free', () => {
    const overview = buildCompanyOverview(synced([december(), january(), february()]), '2026-12');
    expect(overview.balanceCents).toBe(INVOICE_CENTS);
    expect(overview.freeToTransferCents).toBe(550_801);
  });

  test('on 04/12, with the November net pró-labore and the dividend confirmed, the balance is 802,50 and nothing is free', () => {
    const base = synced([december(), january(), february()]);
    const dividend = base.entries.find((e) => e.kind === 'dividendos' && e.month === '2026-12');
    const snapshot = confirm(base, find(base, 'pro_labore', '2026-11'), dividend);
    const overview = buildCompanyOverview(snapshot, '2026-12');
    expect(overview.balanceCents).toBe(80_250);
    expect(overview.freeToTransferCents).toBe(0);
    expect(overview.uncoveredFixedCostsCents).toBe(178_000);
  });
});

describe('deleting the January invoice', () => {
  test('moves February to 3.728,01 and removes the January dividend', () => {
    const jan = january();
    const before = synced([december(), jan, february()]);
    const janDividend = before.entries.find((e) => e.kind === 'dividendos' && e.revenueId === jan.id);
    const entries = before.entries.filter((entry) => entry.id !== jan.id);
    const result = reconcileDerived(entries, planOf({ ...before, entries }, '2027-02').entries);
    expect(result.removals).toContain(janDividend?.id ?? '');
    const februaryDividend = entries.find((e) => e.kind === 'dividendos' && e.month === '2027-02');
    expect(result.updates.find((u) => u.id === februaryDividend?.id)?.valueCents).toBe(372_801);
  });
});

describe('the overview and the lists of the example', () => {
  const snapshot = synced([december(), january(), february()]);

  test('the month of December: what is due, the next dues and the chart', () => {
    const overview = buildCompanyOverview(snapshot, '2026-12');
    // Pending in December: November honorários (159,00) and INSS (178,31).
    expect(overview.dueInMonthCount).toBe(2);
    expect(overview.dueInMonthCents).toBe(15_900 + 17_831);
    expect(overview.upcoming.items.map((i) => i.kind)).toEqual([
      'pro_labore',
      'dividendos',
      'honorarios',
      'inss',
    ]);
    expect(overview.series).toHaveLength(12);
    expect(overview.series.at(-1)?.revenueCents).toBe(INVOICE_CENTS);
  });

  test('the Fator R of January is the pró-labore of the 12 months before over their revenue', () => {
    const overview = buildCompanyOverview(snapshot, '2027-01');
    expect(overview.fatorR.monthBps).toBe(4_181);
    expect(overview.fatorR.met).toBe(true);
  });

  test('the competência of December', () => {
    const view = buildCompanyMonthView(snapshot, '2026-12', '2026-11');
    expect(view.computed).toMatchObject({
      revenueCents: INVOICE_CENTS,
      dasCents: 46_519,
      inssCents: 17_831,
      netProLaboreCents: 144_269,
      coveredFixedCostsCents: 178_000,
      dividendsCents: 550_801,
      toPersonalCents: 695_070,
    });
    expect(view.suggestion).toEqual({ proLaboreCents: 162_100, reason: 'initial' });
    expect(new Set(view.entries.map((entry) => entry.kind))).toEqual(
      new Set(['das', 'dividendos', 'honorarios', 'inss', 'pro_labore']),
    );
  });

  test('Lançamentos and the competência agree on what the plan computes', () => {
    const base = synced([december(), january(), february()]);
    const confirmedEntries = base.entries.map((e) => (e.derived ? { ...e, confirmed: true } : e));
    const list = listCompanyEntries(
      { ...base, entries: confirmedEntries },
      companyEntriesQuerySchema.parse({ month: 'all' }),
    );
    const view = buildCompanyMonthView({ ...base, entries: confirmedEntries }, '2026-12', '2026-11');
    expect(list.items.filter((i) => i.derived).every((i) => i.plannedValueCents === null)).toBe(true);
    expect(view.entries.every((i) => i.plannedValueCents === null)).toBe(true);
  });

  test('Lançamentos filters, sorts and pages with the totals of the whole filtered set', () => {
    const query = companyEntriesQuerySchema.parse({ month: '2026-12', pageSize: '25' });
    const page = listCompanyEntries(snapshot, query);
    expect(page.items.every((item) => item.date.startsWith('2026-12'))).toBe(true);
    expect((page.items[0]?.date ?? '') >= (page.items.at(-1)?.date ?? '')).toBe(true);
    expect(page.totals.inCents).toBe(INVOICE_CENTS);
    const search = listCompanyEntries(snapshot, {
      ...query,
      month: 'all',
      q: '',
      kind: 'faturamento',
      status: 'confirmed',
    });
    expect(search.total).toBe(1);
  });
});
