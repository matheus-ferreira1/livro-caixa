import { type IsoDate, type MonthKey, monthOf } from '@livro-caixa/domain';
import type { Container } from './container';

/** The demo's "today": keep it equal to `DEMO_TODAY` in apps/site/scripts/capture-screenshots.ts. */
export const DEMO_TODAY: IsoDate = '2026-10-26';
/** The demo ledger's first month. */
export const DEMO_COMPANY_FIRST_MONTH: MonthKey = '2025-11';

const reais = (value: number) => Math.round(value * 100);

/** The owner's flow (US-16): the 2026 minimum wage, a 6% DAS, the honorários, and the pró-labore paid on day 3. */
const DEMO_COMPANY_SETTINGS = {
  minimumWageCents: reais(1621),
  dasRateBps: 600,
  accountingCents: reais(159),
  proLaboreDay: 3,
  accountingDay: 10,
  dividendsDelayDays: 2,
  openingBalanceCents: 0,
  openingBalanceDate: `${DEMO_COMPANY_FIRST_MONTH}-01`,
};

/** One invoice a month, issued and received on the 1st, so the chart has some movement. */
const INVOICES: readonly [MonthKey, number][] = [
  ['2025-11', 6980],
  ['2025-12', 7420],
  ['2026-01', 7753.2],
  ['2026-02', 7753.2],
  ['2026-03', 8120],
  ['2026-04', 7753.2],
  ['2026-05', 8460],
  ['2026-06', 7900],
  ['2026-07', 8250],
  ['2026-08', 8610],
  ['2026-09', 8300],
  ['2026-10', 8900],
];

/**
 * Loads a company that has run for the whole demo year, through the same use cases the app calls, so the
 * derived entries and the personal receitas come from the sync. Returns false, changing nothing, when the
 * company already has data.
 */
export function seedDemoCompany(container: Container, today: IsoDate = DEMO_TODAY): boolean {
  const { company } = container;
  if (company.listEntries().length > 0 || company.listMonths().length > 0) return false;

  // The rates go in with the switch: the competências created on enabling keep the values they start with.
  container.updateCompanySettings.execute({
    ...DEMO_COMPANY_SETTINGS,
    enabled: true,
    firstMonth: DEMO_COMPANY_FIRST_MONTH,
  });

  for (const [month, value] of INVOICES) {
    const date = `${month}-01`;
    container.createCompanyEntry.execute({
      kind: 'faturamento',
      date,
      issueDate: date,
      valueCents: reais(value),
      description: '',
      confirmed: date <= today,
    });
  }

  // The accountant has issued the payslip of every month before the current one.
  const currentMonth = monthOf(today);
  for (const { month } of company.listMonths()) {
    if (month < currentMonth) container.confirmProLabore.execute(month, {});
  }

  confirmPastDues(container, today);
  container.syncCompany.execute(today);
  return true;
}

/** Confirming one entry re-plans the others, so the next one is looked up again each time. */
function confirmPastDues(container: Container, today: IsoDate): void {
  const nextPastDue = () =>
    container.company
      .listEntries()
      .filter((entry) => entry.derived && !entry.confirmed && !entry.dismissed && entry.date < today)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
  for (let entry = nextPastDue(); entry; entry = nextPastDue()) {
    container.setCompanyEntryConfirmed.execute(entry.id, true);
  }
}
