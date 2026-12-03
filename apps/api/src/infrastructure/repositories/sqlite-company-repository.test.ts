import { describe, expect, test } from 'bun:test';
import type { Category, CompanyMonth, CompanyRevenue, CompanySettings } from '@livro-caixa/domain';
import { openDatabase } from '../db/database';
import { SqliteCategoryRepository } from './SqliteLedgerSetupRepositories';
import { SqliteCompanyRepository } from './SqliteCompanyRepository';
import { SqliteTransactionRepository } from './SqliteTransactionRepository';

const MONTH = '2026-11';

const revenue: CompanyRevenue = { id: 'r1', month: MONTH, valueCents: 100_000, description: 'NF 1' };

const record: CompanyMonth = {
  month: MONTH,
  dasRateBps: 600,
  accountingCents: 20_000,
  proLaboreCents: 162_100,
  irrfCents: 0,
  receiptDate: '2026-12-01',
  dasConfirmed: false,
  inssConfirmed: false,
  irrfConfirmed: false,
  accountingConfirmed: false,
  generatedAt: null,
};

function aRepository() {
  const db = openDatabase(':memory:');
  const categories = new SqliteCategoryRepository(db);
  return {
    repository: new SqliteCompanyRepository(db, new SqliteTransactionRepository(db), categories),
    categories,
  };
}

describe('SqliteCompanyRepository.insertRevenue', () => {
  test('stores the revenue and the new competência record together', () => {
    const { repository } = aRepository();
    repository.insertRevenue(revenue, record);
    expect(repository.listRevenuesOf(MONTH)).toEqual([revenue]);
    expect(repository.findMonth(MONTH)).toEqual(record);
  });

  test('stores the revenue alone when the record already exists', () => {
    const { repository } = aRepository();
    repository.saveMonth(record);
    repository.insertRevenue(revenue, null);
    expect(repository.listRevenuesOf(MONTH)).toEqual([revenue]);
  });

  test('stores neither when the record cannot be saved', () => {
    const { repository } = aRepository();
    const broken = { ...record, dasRateBps: null } as unknown as CompanyMonth;
    expect(() => repository.insertRevenue(revenue, broken)).toThrow();
    expect(repository.listRevenuesOf(MONTH)).toEqual([]);
  });
});

describe('SqliteCompanyRepository.saveSettings', () => {
  const category = (id: string): Category => ({ id, name: id, type: 'receita', color: '#2A78D6' });

  test('stores the settings together with the categories created on enabling', () => {
    const { repository, categories } = aRepository();
    const enabled: CompanySettings = { ...repository.getSettings(), enabled: true, firstMonth: MONTH };
    repository.saveSettings(enabled, [category('a'), category('b')]);
    expect(repository.getSettings().enabled).toBe(true);
    expect(categories.list().map((entry) => entry.id)).toEqual(expect.arrayContaining(['a', 'b']));
  });

  test('stores neither the settings nor the earlier categories when one insert fails', () => {
    const { repository, categories } = aRepository();
    const enabled: CompanySettings = { ...repository.getSettings(), enabled: true, firstMonth: MONTH };
    const before = categories.list();
    expect(() => repository.saveSettings(enabled, [category('a'), category('a')])).toThrow();
    expect(repository.getSettings().enabled).toBe(false);
    expect(categories.list()).toEqual(before);
  });
});
