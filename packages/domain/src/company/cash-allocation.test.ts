import { describe, expect, test } from 'bun:test';
import { aCompanyEntry, anInvoice } from '../test/builders';
import { allocateCashBasis, type CostMonth } from './cash-allocation';

const cost = (month: string, fixedCostsCents: number, dasRateBps = 600): CostMonth => ({
  month,
  dasRateBps,
  fixedCostsCents,
});

describe('allocateCashBasis', () => {
  test('splits the DAS of a competência across its invoices by cumulative rounding', () => {
    const invoices = [
      anInvoice({ issueDate: '2026-12-01', valueCents: 1_005 }),
      anInvoice({ issueDate: '2026-12-02', valueCents: 1_005 }),
    ];
    const { invoices: allocated } = allocateCashBasis([cost('2026-12', 0)], invoices);
    // das(1005) = 60,3 -> 60; das(2010) = 120,6 -> 121, so the second share is 61.
    expect(allocated.map((i) => i.dasShareCents)).toEqual([60, 61]);
  });

  test('charges the fixed costs of a competência to invoices received from the next month on', () => {
    const sameMonth = anInvoice({ issueDate: '2026-11-10', valueCents: 500_000 });
    const nextMonth = anInvoice({ issueDate: '2026-12-01', valueCents: 775_320 });
    const { invoices } = allocateCashBasis(
      [cost('2026-11', 178_000), cost('2026-12', 0)],
      [sameMonth, nextMonth],
    );
    expect(invoices.find((i) => i.id === sameMonth.id)?.chargedFixedCents).toBe(0);
    expect(invoices.find((i) => i.id === nextMonth.id)?.chargedFixedCents).toBe(178_000);
  });

  test('an invoice is charged at most what is left after its DAS share, and the rest moves on', () => {
    const first = anInvoice({ issueDate: '2026-12-01', valueCents: 150_000 });
    const second = anInvoice({ issueDate: '2026-12-15', valueCents: 100_000 });
    const result = allocateCashBasis([cost('2026-11', 178_000), cost('2026-12', 0)], [first, second]);
    const [a, b] = result.invoices;
    expect(a?.chargedFixedCents).toBe(141_000);
    expect(a?.dividendCents).toBe(0);
    expect(b?.chargedFixedCents).toBe(37_000);
    expect(result.uncoveredByMonth.get('2026-11')).toBe(0);
  });

  test('costs that no invoice covers stay outstanding', () => {
    const only = anInvoice({ issueDate: '2026-12-01', valueCents: 150_000 });
    const result = allocateCashBasis([cost('2026-11', 178_000), cost('2026-12', 0)], [only]);
    expect(result.uncoveredByMonth.get('2026-11')).toBe(37_000);
  });

  test('the oldest competência is charged first', () => {
    const invoice = anInvoice({ issueDate: '2027-01-04', valueCents: 100_000 });
    const result = allocateCashBasis(
      [cost('2026-11', 60_000), cost('2026-12', 60_000), cost('2027-01', 0)],
      [invoice],
    );
    expect(result.chargedByCostMonth.get('2026-11')).toBe(60_000);
    expect(result.chargedByCostMonth.get('2026-12')).toBe(100_000 - 6_000 - 60_000);
  });

  test('invoices are ordered by receipt date, then created_at, then id', () => {
    const late = anInvoice({ issueDate: '2026-12-01', date: '2026-12-20', valueCents: 100_000 });
    const early = anInvoice({ issueDate: '2026-12-02', date: '2026-12-05', valueCents: 100_000 });
    const result = allocateCashBasis([cost('2026-11', 50_000), cost('2026-12', 0)], [late, early]);
    expect(result.invoices.map((i) => i.id)).toEqual([early.id, late.id]);
    expect(result.invoices[0]?.chargedFixedCents).toBe(50_000);
  });

  test('a dividend is never negative', () => {
    const small = aCompanyEntry({
      kind: 'faturamento',
      month: '2026-12',
      date: '2026-12-01',
      valueCents: 1_000,
    });
    const { invoices } = allocateCashBasis([cost('2026-11', 50_000), cost('2026-12', 0)], [small]);
    expect(invoices[0]?.dividendCents).toBe(0);
  });
});
