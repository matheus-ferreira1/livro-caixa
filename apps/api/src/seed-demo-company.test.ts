import { describe, expect, test } from 'bun:test';
import { createContainer, type Container } from './container';
import { openDatabase } from './infrastructure/db/database';
import { DEMO_COMPANY_FIRST_MONTH, DEMO_TODAY, seedDemoCompany } from './seed-demo-company';

const SEEDED_MONTHS = [
  '2025-11',
  '2025-12',
  '2026-01',
  '2026-02',
  '2026-03',
  '2026-04',
  '2026-05',
  '2026-06',
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
];

function demoContainer(): Container {
  // The server's horizon checks read the real clock; pinning it to the demo "today" keeps the test stable.
  const clock = { now: () => new Date(`${DEMO_TODAY}T12:00:00Z`).getTime() };
  return createContainer({ db: openDatabase(':memory:'), secureCookies: false, clock });
}

function seeded() {
  const container = demoContainer();
  seedDemoCompany(container);
  return container;
}

const derivedOf = (container: Container) => container.company.listEntries().filter((entry) => entry.derived);

describe('seedDemoCompany', () => {
  test('turns the company on from the demo ledger’s first month, with one confirmed invoice per month', () => {
    const container = seeded();
    const settings = container.company.getSettings();
    expect(settings.enabled).toBe(true);
    expect(settings.firstMonth).toBe(DEMO_COMPANY_FIRST_MONTH);

    const invoices = container.company.listEntries().filter((entry) => entry.kind === 'faturamento');
    expect(invoices.map((entry) => entry.month).sort()).toEqual(SEEDED_MONTHS);
    expect(invoices.every((entry) => entry.confirmed)).toBe(true);
  });

  test('charges a DAS in every seeded month, so the rates were in place when the competências were made', () => {
    const container = seeded();
    for (const month of SEEDED_MONTHS) {
      const das = derivedOf(container).find((entry) => entry.kind === 'das' && entry.month === month);
      expect(das?.valueCents).toBeGreaterThan(0);
    }
  });

  test('confirms what fell due before the demo today and leaves the rest pending', () => {
    const container = seeded();
    const active = derivedOf(container).filter((entry) => !entry.dismissed);
    const past = active.filter((entry) => entry.date < DEMO_TODAY);
    const ahead = active.filter((entry) => entry.date >= DEMO_TODAY);
    expect(past.length).toBeGreaterThan(0);
    expect(ahead.length).toBeGreaterThan(0);
    expect(past.every((entry) => entry.confirmed)).toBe(true);
    expect(ahead.every((entry) => !entry.confirmed)).toBe(true);

    const confirmedProLabore = container.company
      .listMonths()
      .filter((month) => month.proLaboreConfirmed)
      .map((month) => month.month);
    expect(confirmedProLabore).toEqual(SEEDED_MONTHS.slice(0, -1));
  });

  test('sends every pró-labore and dividend to the personal ledger, confirmed once paid', () => {
    const container = seeded();
    const transactions = container.transactions.listAll();
    const transfers = derivedOf(container).filter(
      (entry) => entry.kind === 'pro_labore' || entry.kind === 'dividendos',
    );
    expect(transfers.filter((entry) => entry.kind === 'dividendos')).toHaveLength(SEEDED_MONTHS.length);
    for (const entry of transfers) {
      const receita = transactions.find((transaction) => transaction.id === entry.personalTransactionId);
      expect(receita).toMatchObject({ type: 'receita', date: entry.date, valueCents: entry.valueCents });
      expect(receita?.confirmed).toBe(entry.confirmed);
    }
  });

  test('keeps the company account above zero in every seeded month', () => {
    const container = seeded();
    for (const month of SEEDED_MONTHS) {
      expect(container.getCompanyOverview.execute(month).negativeFrom).toBeNull();
    }
  });

  test('leaves a company that already has data untouched', () => {
    const container = seeded();
    const before = container.company.listEntries();
    expect(seedDemoCompany(container)).toBe(false);
    expect(container.company.listEntries()).toEqual(before);
  });
});
