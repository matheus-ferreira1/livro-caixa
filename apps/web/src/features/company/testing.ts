import {
  monthOf,
  todayIso,
  type CompanyEntriesResponse,
  type CompanyEntryResponse,
  type CompanyLedgerMonthResponse,
  type CompanyLedgerSettingsResponse,
} from '@livro-caixa/domain';

/** The month the tests view: today's, which is the area's default and never before the first competência. */
export const THIS_MONTH = monthOf(todayIso());

export const aCompanySettings = (
  overrides: Partial<CompanyLedgerSettingsResponse> = {},
): CompanyLedgerSettingsResponse => ({
  enabled: true,
  firstMonth: THIS_MONTH,
  minimumWageCents: 162_100,
  initialMonths: 2,
  dasRateBps: 600,
  accountingCents: 15_900,
  proLaboreCategoryId: 'c-pro',
  dividendsCategoryId: 'c-div',
  openingBalanceCents: 0,
  openingBalanceDate: null,
  proLaboreDay: 5,
  accountingDay: 10,
  dividendsDelayDays: 2,
  ...overrides,
});

export const aCompanyEntry = (overrides: Partial<CompanyEntryResponse> = {}): CompanyEntryResponse => ({
  id: 'e1',
  kind: 'faturamento',
  direction: 'in',
  month: THIS_MONTH,
  date: `${THIS_MONTH}-01`,
  issueDate: `${THIS_MONTH}-01`,
  valueCents: 775_320,
  description: '',
  categoryId: null,
  confirmed: false,
  derived: false,
  complement: false,
  adjusted: false,
  dismissed: false,
  plannedValueCents: null,
  orphaned: false,
  beforeOpening: false,
  personal: null,
  ...overrides,
});

export const aCompanyMonth = (
  overrides: Partial<CompanyLedgerMonthResponse> = {},
): CompanyLedgerMonthResponse => ({
  month: THIS_MONTH,
  firstMonth: THIS_MONTH,
  lastMonth: THIS_MONTH,
  saved: true,
  values: {
    dasRateBps: 600,
    accountingCents: 15_900,
    proLaboreCents: 162_100,
    proLaboreConfirmed: false,
    irrfCents: 0,
  },
  revenues: [],
  computed: {
    revenueCents: 0,
    dasCents: 0,
    inssCents: 17_831,
    netProLaboreCents: 144_269,
    coveredFixedCostsCents: 0,
    dividendsCents: 0,
    toPersonalCents: 144_269,
    uncoveredFixedCostsCents: 0,
  },
  suggestion: { proLaboreCents: 162_100, reason: 'initial' },
  fatorR: { monthBps: null, projectedBps: null, met: null },
  entries: [],
  ...overrides,
});

export const anEntriesPage = (
  items: CompanyEntryResponse[],
  overrides: Partial<CompanyEntriesResponse> = {},
): CompanyEntriesResponse => ({
  items,
  page: 1,
  totalPages: 1,
  start: items.length ? 1 : 0,
  end: items.length,
  total: items.length,
  totals: {
    inCents: items.filter((item) => item.direction === 'in').reduce((sum, item) => sum + item.valueCents, 0),
    outCents: items
      .filter((item) => item.direction === 'out')
      .reduce((sum, item) => sum + item.valueCents, 0),
  },
  ...overrides,
});
