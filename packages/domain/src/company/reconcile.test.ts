import { describe, expect, test } from 'bun:test';
import { aDerivedEntry, aLedgerSettings, anInvoice } from '../test/builders';
import { planLedger } from './planner';
import { derivedEntryStatuses, reconcileDerived, recalculationResets } from './reconcile';

const settings = aLedgerSettings();
const invoice = anInvoice({ issueDate: '2026-12-01' });

const planWith = (invoices = [invoice]) => planLedger({ settings, months: [], invoices, through: '2026-12' });

const storedFrom = (plan = planWith()) =>
  plan.entries.map((entry) =>
    aDerivedEntry({
      kind: entry.kind,
      month: entry.month,
      date: entry.date,
      valueCents: entry.valueCents,
      revenueId: entry.revenueId,
      complement: entry.complement,
    }),
  );

describe('reconcileDerived', () => {
  test('creates every planned entry that does not exist yet', () => {
    const plan = planWith();
    const result = reconcileDerived([invoice], plan.entries);
    expect(result.creates).toHaveLength(plan.entries.length);
    expect(result.updates).toEqual([]);
    expect(result.removals).toEqual([]);
  });

  test('is idempotent once the plan is stored', () => {
    const plan = planWith();
    const result = reconcileDerived([invoice, ...storedFrom(plan)], plan.entries);
    expect(result).toEqual({ creates: [], updates: [], removals: [] });
  });

  test('recomputes a pending entry whose value changed', () => {
    const plan = planWith();
    const stored = storedFrom(plan).map((e) => (e.kind === 'das' ? { ...e, valueCents: 1 } : e));
    const result = reconcileDerived([invoice, ...stored], plan.entries);
    expect(result.updates).toHaveLength(1);
    expect(result.updates[0]).toMatchObject({ valueCents: 46_519 });
  });

  test('a dividend moves to its invoice new competência while pending', () => {
    const stored = storedFrom(planWith());
    const dividend = stored.find((e) => e.kind === 'dividendos');
    const moved = { ...invoice, month: '2027-01', issueDate: '2027-01-04', date: '2027-01-04' };
    const movedPlan = planLedger({ settings, months: [], invoices: [moved], through: '2027-01' });
    const result = reconcileDerived([moved, ...stored], movedPlan.entries);
    expect(result.updates.find((u) => u.id === dividend?.id)).toMatchObject({
      month: '2027-01',
      date: '2027-01-06',
    });
    expect(result.creates.some((c) => c.kind === 'dividendos')).toBe(false);
    expect(result.removals).not.toContain(dividend?.id ?? '');
  });

  test('never touches a confirmed or an adjusted entry', () => {
    const plan = planWith();
    const stored = storedFrom(plan).map((e) =>
      e.kind === 'das'
        ? { ...e, valueCents: 1, confirmed: true }
        : e.kind === 'inss'
          ? { ...e, valueCents: 1, adjusted: true }
          : e,
    );
    const result = reconcileDerived([invoice, ...stored], plan.entries);
    expect(result.updates).toEqual([]);
  });

  test('a dismissed entry is not created again', () => {
    const plan = planWith();
    const stored = storedFrom(plan).map((e) => (e.kind === 'inss' ? { ...e, dismissed: true } : e));
    const result = reconcileDerived([invoice, ...stored], plan.entries);
    expect(result).toEqual({ creates: [], updates: [], removals: [] });
  });

  test('removes a pending entry whose plan vanished, and keeps confirmed and adjusted ones', () => {
    const plan = planWith();
    const [das, inss, honorarios] = [
      aDerivedEntry({ kind: 'das', month: '2026-10' }),
      aDerivedEntry({ kind: 'inss', month: '2026-10', confirmed: true }),
      aDerivedEntry({ kind: 'honorarios', month: '2026-10', adjusted: true }),
    ];
    const result = reconcileDerived([invoice, ...storedFrom(plan), das, inss, honorarios], plan.entries);
    expect(result.removals).toEqual([das.id]);
  });

  test('deleting an invoice removes its pending and dismissed dividends but keeps confirmed ones orphaned', () => {
    const plan = planWith();
    const stored = storedFrom(plan);
    const dividend = stored.find((e) => e.kind === 'dividendos');
    const withoutInvoice = planWith([]);
    const pending = reconcileDerived(stored, withoutInvoice.entries);
    expect(pending.removals).toContain(dividend?.id ?? '');

    const dismissed = stored.map((e) => (e.kind === 'dividendos' ? { ...e, dismissed: true } : e));
    expect(reconcileDerived(dismissed, withoutInvoice.entries).removals).toContain(dividend?.id ?? '');

    const confirmed = stored.map((e) => (e.kind === 'dividendos' ? { ...e, confirmed: true } : e));
    expect(reconcileDerived(confirmed, withoutInvoice.entries).removals).not.toContain(dividend?.id ?? '');
  });
});

describe('complementary DAS', () => {
  const confirmedDas = () => {
    const plan = planWith();
    return storedFrom(plan).map((e) => (e.kind === 'das' ? { ...e, confirmed: true } : e));
  };
  const withSecondInvoice = () =>
    planWith([invoice, anInvoice({ issueDate: '2026-12-20', valueCents: 100_000 })]);

  test('is created for the difference when a confirmed DAS computes higher', () => {
    const result = reconcileDerived([invoice, ...confirmedDas()], withSecondInvoice().entries);
    const complement = result.creates.find((c) => c.complement);
    expect(complement).toMatchObject({
      kind: 'das',
      month: '2026-12',
      valueCents: 6_000,
      date: '2027-01-20',
    });
    expect(complement?.key).toBe('2026-12:das:1');
  });

  test('is not created while the DAS is still pending', () => {
    const stored = storedFrom(planWith());
    const result = reconcileDerived([invoice, ...stored], withSecondInvoice().entries);
    expect(result.creates.some((c) => c.complement)).toBe(false);
  });

  test('is recomputed while pending and removed when the difference disappears', () => {
    const complement = aDerivedEntry({
      kind: 'das',
      month: '2026-12',
      complement: true,
      valueCents: 1_000,
      date: '2027-01-20',
    });
    const stored = [invoice, ...confirmedDas(), complement];
    expect(reconcileDerived(stored, withSecondInvoice().entries).updates[0]).toMatchObject({
      id: complement.id,
      valueCents: 6_000,
    });
    expect(reconcileDerived(stored, planWith().entries).removals).toEqual([complement.id]);
  });

  test('a lower computed DAS creates no refund and only shows the computed value', () => {
    const stored = [invoice, ...confirmedDas()];
    const lower = planLedger({
      settings,
      months: [],
      invoices: [anInvoice({ issueDate: '2026-12-01', valueCents: 500_000, id: invoice.id })],
      through: '2026-12',
    });
    expect(reconcileDerived(stored, lower.entries).creates.some((c) => c.complement)).toBe(false);
    const das = stored.find((e) => e.kind === 'das');
    expect(derivedEntryStatuses(stored, lower.entries).get(das?.id ?? '')?.plannedValueCents).toBe(30_000);
  });

  test('a confirmed complement is fixed', () => {
    const complement = aDerivedEntry({
      kind: 'das',
      month: '2026-12',
      complement: true,
      valueCents: 1_000,
      confirmed: true,
    });
    const result = reconcileDerived([invoice, ...confirmedDas(), complement], withSecondInvoice().entries);
    expect(result.updates).toEqual([]);
    expect(
      derivedEntryStatuses([invoice, ...confirmedDas(), complement], withSecondInvoice().entries).get(
        complement.id,
      ),
    ).toEqual({
      plannedValueCents: 6_000,
      orphaned: false,
    });
  });
});

describe('derivedEntryStatuses', () => {
  test('a confirmed entry shows the computed value only when the plan differs', () => {
    const plan = planWith();
    const stored = storedFrom(plan).map((e) => ({ ...e, confirmed: true }));
    const statuses = derivedEntryStatuses([invoice, ...stored], plan.entries);
    expect([...statuses.values()].every((s) => s.plannedValueCents === null && !s.orphaned)).toBe(true);
  });

  test('an adjusted entry with another value shows the computed one', () => {
    const plan = planWith();
    const stored = storedFrom(plan).map((e) =>
      e.kind === 'inss' ? { ...e, adjusted: true, valueCents: 1 } : e,
    );
    const inss = stored.find((e) => e.kind === 'inss');
    expect(
      derivedEntryStatuses([invoice, ...stored], plan.entries).get(inss?.id ?? '')?.plannedValueCents,
    ).toBe(17_831);
  });

  test('a confirmed dividend of a deleted invoice is orphaned', () => {
    const plan = planWith();
    const stored = storedFrom(plan).map((e) => ({ ...e, confirmed: true }));
    const dividend = stored.find((e) => e.kind === 'dividendos');
    const statuses = derivedEntryStatuses(stored, planWith([]).entries);
    expect(statuses.get(dividend?.id ?? '')).toEqual({ plannedValueCents: null, orphaned: true });
  });
});

describe('recalculationResets', () => {
  test('lists the pending adjusted or dismissed derived entries of the competência only', () => {
    const adjusted = aDerivedEntry({ month: '2026-12', adjusted: true });
    const dismissed = aDerivedEntry({ month: '2026-12', dismissed: true, kind: 'inss' });
    const confirmed = aDerivedEntry({ month: '2026-12', adjusted: true, confirmed: true, kind: 'irrf' });
    const otherMonth = aDerivedEntry({ month: '2027-01', adjusted: true, kind: 'honorarios' });
    const untouched = aDerivedEntry({ month: '2026-12', kind: 'pro_labore' });
    const ids = recalculationResets([adjusted, dismissed, confirmed, otherMonth, untouched], '2026-12');
    expect(ids).toEqual([adjusted.id, dismissed.id]);
  });
});
