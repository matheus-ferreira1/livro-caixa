import type { CompanyMonth, CompanyRevenue, CompanySettings } from '../company/company';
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
