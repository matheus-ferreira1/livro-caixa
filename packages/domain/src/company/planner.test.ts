import { describe, expect, test } from 'bun:test';
import { aLedgerMonth, aLedgerSettings, anInvoice } from '../test/builders';
import { derivedDescription } from './derived-description';
import { translator } from '../i18n/translate';
import { competenciaKeys, planLedger, type PlannedEntry } from './planner';

const INVOICE_CENTS = 775_320;
const settings = aLedgerSettings();

const decemberInvoice = () => anInvoice({ issueDate: '2026-12-01', valueCents: INVOICE_CENTS });
const januaryInvoice = () => anInvoice({ issueDate: '2027-01-04', valueCents: INVOICE_CENTS });
const februaryInvoice = () => anInvoice({ issueDate: '2027-02-01', valueCents: INVOICE_CENTS });
const marchInvoice = () => anInvoice({ issueDate: '2027-03-01', valueCents: INVOICE_CENTS });

const entryOf = (entries: readonly PlannedEntry[], kind: string, month: string, revenueId?: string) =>
  entries.find((e) => e.kind === kind && e.month === month && (!revenueId || e.revenueId === revenueId));

describe('competenciaKeys', () => {
  test('runs from the first competência to the later of today and the last invoice', () => {
    expect(competenciaKeys('2026-11', '2026-12-08', [])).toEqual(['2026-11', '2026-12']);
    expect(competenciaKeys('2026-11', '2026-11-30', [{ month: '2027-01' }])).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
    ]);
  });
});

describe('planLedger: pró-labore suggestions', () => {
  const plan = (withMarch: boolean) =>
    planLedger({
      settings,
      months: [],
      invoices: [
        decemberInvoice(),
        januaryInvoice(),
        februaryInvoice(),
        ...(withMarch ? [marchInvoice()] : []),
      ],
      through: '2027-03',
    });
  const gross = (p: ReturnType<typeof plan>, month: string) =>
    p.months.find((m) => m.month === month)?.values.proLaboreCents;

  test('the initial months and the floor use the minimum wage', () => {
    const p = plan(false);
    expect(gross(p, '2026-11')).toBe(162_100);
    expect(gross(p, '2026-12')).toBe(162_100);
    expect(gross(p, '2027-01')).toBe(162_100);
    expect(p.months.find((m) => m.month === '2027-01')?.suggestion.reason).toBe('minimumWage');
  });

  test('February follows the Fator R formula', () => {
    expect(gross(plan(false), '2027-02')).toBe(164_969);
  });

  test('March, with or without a March invoice', () => {
    expect(gross(plan(true), '2027-03')).toBe(217_090);
    expect(gross(plan(false), '2027-03')).toBe(162_100);
  });

  test('a confirmed pró-labore is frozen and feeds later suggestions', () => {
    const p = planLedger({
      settings,
      months: [aLedgerMonth({ month: '2027-01', proLaboreCents: 100_000, proLaboreConfirmed: true })],
      invoices: [decemberInvoice(), januaryInvoice(), februaryInvoice()],
      through: '2027-02',
    });
    expect(gross(p, '2027-01')).toBe(100_000);
    // (28 x 23.259,60 - 100 x (1.621 + 1.621 + 1.000)) / 100 = 2.270,69
    expect(gross(p, '2027-02')).toBe(227_069);
  });
});

describe('planLedger: derived entries of the acceptance example', () => {
  const invoices = [decemberInvoice(), januaryInvoice(), februaryInvoice()];
  const plan = planLedger({ settings, months: [], invoices, through: '2027-02' });

  test('November has no DAS and no dividends, but its pró-labore, INSS and fee', () => {
    expect(entryOf(plan.entries, 'das', '2026-11')).toBeUndefined();
    expect(entryOf(plan.entries, 'inss', '2026-11')?.valueCents).toBe(17_831);
    expect(entryOf(plan.entries, 'pro_labore', '2026-11')?.valueCents).toBe(144_269);
    expect(entryOf(plan.entries, 'honorarios', '2026-11')?.valueCents).toBe(15_900);
  });

  test('December DAS is 6% of the invoice, rounded', () => {
    expect(entryOf(plan.entries, 'das', '2026-12')?.valueCents).toBe(46_519);
  });

  test('IRRF only exists when above zero', () => {
    expect(entryOf(plan.entries, 'irrf', '2026-11')).toBeUndefined();
    const withIrrf = planLedger({
      settings,
      months: [aLedgerMonth({ proLaboreConfirmed: true, irrfCents: 10_000 })],
      invoices: [],
    });
    expect(entryOf(withIrrf.entries, 'irrf', '2026-11')?.valueCents).toBe(10_000);
    expect(entryOf(withIrrf.entries, 'pro_labore', '2026-11')?.valueCents).toBe(134_269);
  });

  test('every invoice pays 5.508,01 in dividends, one per invoice', () => {
    const dividends = plan.entries.filter((e) => e.kind === 'dividendos');
    expect(dividends.map((d) => d.valueCents)).toEqual([550_801, 550_801, 550_801]);
    expect(dividends.map((d) => d.revenueId)).toEqual(invoices.map((i) => i.id));
  });

  test('due dates', () => {
    const dates = (kind: string, month: string) => entryOf(plan.entries, kind, month)?.date;
    expect(dates('pro_labore', '2026-11')).toBe('2026-12-03');
    expect(dates('honorarios', '2026-11')).toBe('2026-12-10');
    expect(dates('inss', '2026-11')).toBe('2026-12-18');
    expect(dates('pro_labore', '2026-12')).toBe('2027-01-04');
    expect(dates('honorarios', '2026-12')).toBe('2027-01-11');
    expect(dates('inss', '2026-12')).toBe('2027-01-20');
    expect(dates('das', '2026-12')).toBe('2027-01-20');
    expect(entryOf(plan.entries, 'dividendos', '2026-12', invoices[0]?.id)?.date).toBe('2026-12-03');
  });

  test('keys are stable per (month, kind, complement) and per invoice for dividends', () => {
    expect(entryOf(plan.entries, 'das', '2026-12')?.key).toBe('2026-12:das:0');
    expect(entryOf(plan.entries, 'dividendos', '2026-12')?.key).toBe(`dividendos:${invoices[0]?.id}`);
  });

  test('deleting the January invoice makes February dividends 3.728,01 and leaves 0 uncovered', () => {
    const without = planLedger({
      settings,
      months: [],
      invoices: [decemberInvoice(), februaryInvoice()],
      through: '2027-02',
    });
    expect(entryOf(without.entries, 'dividendos', '2027-02')?.valueCents).toBe(372_801);
  });

  test('the result of a competência: covered costs, dividends, total to the personal account', () => {
    const december = plan.months.find((m) => m.month === '2026-12');
    expect(december).toMatchObject({
      revenueCents: INVOICE_CENTS,
      dasCents: 46_519,
      coveredFixedCostsCents: 178_000,
      dividendsCents: 550_801,
      netProLaboreCents: 144_269,
      toPersonalCents: 144_269 + 550_801,
    });
  });

  test('fixed costs left by the last invoice show as "a cobrir pela próxima nota"', () => {
    const february = plan.months.find((m) => m.month === '2027-02');
    expect(february?.uncoveredFixedCostsCents).toBe(february?.fixedCostsCents);
  });
});

describe('planLedger: a gap between competências', () => {
  test('plans the months in between with their fixed costs', () => {
    const plan = planLedger({
      settings,
      months: [],
      invoices: [anInvoice({ issueDate: '2027-03-01', valueCents: INVOICE_CENTS })],
    });
    expect(plan.months.map((m) => m.month)).toEqual(['2026-11', '2026-12', '2027-01', '2027-02', '2027-03']);
    expect(entryOf(plan.entries, 'honorarios', '2027-01')?.valueCents).toBe(15_900);
    // Nov to Feb fixed costs: four competências of 1.780,00 (the suggestion stays at the minimum without revenue).
    expect(entryOf(plan.entries, 'dividendos', '2027-03')?.valueCents).toBe(
      INVOICE_CENTS - 46_519 - 4 * 178_000,
    );
  });
});

describe('planLedger: before the first competência', () => {
  test('ignores stored months and invoices dated before it', () => {
    const plan = planLedger({
      settings,
      months: [aLedgerMonth({ month: '2026-09' })],
      invoices: [anInvoice({ issueDate: '2026-10-05' }), decemberInvoice()],
    });
    expect(plan.months.map((m) => m.month)).toEqual(['2026-11', '2026-12']);
    expect(plan.entries.every((e) => e.month >= '2026-11')).toBe(true);
  });
});

describe('derivedDescription', () => {
  test('uses the catalog in the instance language', () => {
    const spec = { kind: 'das', complement: true, month: '2026-12' } as const;
    expect(derivedDescription(spec, translator('pt-BR'))).toBe('DAS complementar Dezembro 2026');
    expect(derivedDescription({ ...spec, kind: 'dividendos', complement: false }, translator('en'))).toBe(
      'Dividends December 2026',
    );
  });
});
