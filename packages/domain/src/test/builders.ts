import type { CompanyMonth, CompanyRevenue, CompanySettings } from '../company/company';
import type { CompanyEntry, CompanyLedgerMonth, CompanyLedgerSettings } from '../company/ledger';
import type { Transaction } from '../transactions/transaction';
import type { AutoAsset, ManualAsset, Snapshot } from '../wealth/asset';

let sequence = 0;

/** Test-data builder: a confirmed, unsplit despesa unless overridden. */
export function aTransaction(overrides: Partial<Transaction> = {}): Transaction {
  sequence += 1;
  return {
    id: `t${sequence}`,
    date: '2026-10-10',
    description: `Lançamento ${sequence}`,
    note: '',
    type: 'despesa',
    categoryId: 'c-mercado',
    valueCents: 10_000,
    split: false,
    confirmed: true,
    recurring: false,
    seriesId: null,
    recurrence: { frequency: 'monthly' },
    ...overrides,
  };
}

/** Test-data builder: 1 unit at R$ 100,00, with no average price and no daily change. */
export function anAutoAsset(overrides: Partial<AutoAsset> = {}): AutoAsset {
  sequence += 1;
  return {
    id: `a${sequence}`,
    institution: 'XP',
    name: `Ativo ${sequence}`,
    assetClass: 'fii',
    pricing: 'auto',
    quantityE8: 100_000_000,
    avgPriceCents: null,
    priceCents: 10_000,
    dayChangeBps: null,
    quotedAt: null,
    quoteFailed: false,
    updatedAt: '2026-10-28',
    ...overrides,
  };
}

/** Test-data builder: worth R$ 100,00 with an unknown invested amount. */
export function aManualAsset(overrides: Partial<ManualAsset> = {}): ManualAsset {
  sequence += 1;
  return {
    id: `a${sequence}`,
    institution: 'XP',
    name: `Ativo ${sequence}`,
    assetClass: 'reserva',
    pricing: 'manual',
    investedCents: null,
    currentCents: 10_000,
    updatedAt: '2026-10-28',
    ...overrides,
  };
}

export function aSnapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return { month: '2026-09', totalCents: 100_000, contributionsCents: 0, ...overrides };
}

/** Test-data builder: the company area on, first competência 2026-11, 6% DAS and the two default categories. */
export function aCompanySettings(overrides: Partial<CompanySettings> = {}): CompanySettings {
  return {
    enabled: true,
    firstMonth: '2026-11',
    minimumWageCents: 162_100,
    initialMonths: 2,
    dasRateBps: 600,
    accountingCents: 30_000,
    proLaboreCategoryId: 'c-prolabore',
    dividendsCategoryId: 'c-dividendos',
    ...overrides,
  };
}

/** Test-data builder: an unconfirmed, ungenerated competência with the minimum pró-labore. */
export function aCompanyMonth(overrides: Partial<CompanyMonth> = {}): CompanyMonth {
  return {
    month: '2026-11',
    dasRateBps: 600,
    accountingCents: 30_000,
    proLaboreCents: 162_100,
    irrfCents: 0,
    receiptDate: '2026-12-01',
    dasConfirmed: false,
    inssConfirmed: false,
    irrfConfirmed: false,
    accountingConfirmed: false,
    generatedAt: null,
    ...overrides,
  };
}

/** Test-data builder: a R$ 1.000,00 revenue entry in the first competência. */
export function aCompanyRevenue(overrides: Partial<CompanyRevenue> = {}): CompanyRevenue {
  sequence += 1;
  return {
    id: `r${sequence}`,
    month: '2026-11',
    valueCents: 100_000,
    description: '',
    ...overrides,
  };
}

/** Test-data builder: the acceptance example's settings (US-16): minimum 1.621,00, 6% DAS, 159,00 fee, days 3 / 10 / +2. */
export function aLedgerSettings(overrides: Partial<CompanyLedgerSettings> = {}): CompanyLedgerSettings {
  return {
    ...aCompanySettings({ minimumWageCents: 162_100, accountingCents: 15_900 }),
    openingBalanceCents: 0,
    openingBalanceDate: null,
    proLaboreDay: 3,
    accountingDay: 10,
    dividendsDelayDays: 2,
    ...overrides,
  };
}

/** Test-data builder: a stored competência with the example's rate, fee and minimum pró-labore. */
export function aLedgerMonth(overrides: Partial<CompanyLedgerMonth> = {}): CompanyLedgerMonth {
  return {
    month: '2026-11',
    dasRateBps: 600,
    accountingCents: 15_900,
    proLaboreCents: 162_100,
    proLaboreConfirmed: false,
    irrfCents: 0,
    ...overrides,
  };
}

let entrySequence = 0;

/** Test-data builder: a confirmed manual despesa; ids and creation times grow with each call. */
export function aCompanyEntry(overrides: Partial<CompanyEntry> = {}): CompanyEntry {
  entrySequence += 1;
  return {
    id: `e${String(entrySequence).padStart(4, '0')}`,
    kind: 'despesa',
    month: '2026-12',
    date: '2026-12-10',
    issueDate: null,
    valueCents: 10_000,
    description: 'Lançamento',
    categoryId: 'cc-outros',
    confirmed: false,
    derived: false,
    complement: false,
    revenueId: null,
    adjusted: false,
    dismissed: false,
    personalTransactionId: null,
    personalSyncedCents: null,
    personalSyncedDate: null,
    personalConfirmedBySync: false,
    createdAt: entrySequence,
    ...overrides,
  };
}

/** Test-data builder: a faturamento whose competência follows its issue date. */
export function anInvoice(overrides: Partial<CompanyEntry> & { issueDate?: string } = {}): CompanyEntry {
  const issueDate = overrides.issueDate ?? '2026-12-01';
  return aCompanyEntry({
    kind: 'faturamento',
    issueDate,
    date: issueDate,
    month: issueDate.slice(0, 7),
    valueCents: 775_320,
    description: '',
    categoryId: null,
    ...overrides,
  });
}

/** Test-data builder: a derived entry of one competência. */
export function aDerivedEntry(overrides: Partial<CompanyEntry> = {}): CompanyEntry {
  return aCompanyEntry({ kind: 'das', derived: true, categoryId: null, ...overrides });
}
