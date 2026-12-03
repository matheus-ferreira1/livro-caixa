import { describe, expect, test } from 'bun:test';
import type { CompanyMonth, CompanyRevenue } from '@livro-caixa/domain';
import { openDatabase } from '../db/database';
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
  return new SqliteCompanyRepository(db, new SqliteTransactionRepository(db));
}

describe('SqliteCompanyRepository.insertRevenue', () => {
  test('stores the revenue and the new competência record together', () => {
    const repository = aRepository();
    repository.insertRevenue(revenue, record);
    expect(repository.listRevenuesOf(MONTH)).toEqual([revenue]);
    expect(repository.findMonth(MONTH)).toEqual(record);
  });

  test('stores the revenue alone when the record already exists', () => {
    const repository = aRepository();
    repository.saveMonth(record);
    repository.insertRevenue(revenue, null);
    expect(repository.listRevenuesOf(MONTH)).toEqual([revenue]);
  });

  test('stores neither when the record cannot be saved', () => {
    const repository = aRepository();
    const broken = { ...record, dasRateBps: null } as unknown as CompanyMonth;
    expect(() => repository.insertRevenue(revenue, broken)).toThrow();
    expect(repository.listRevenuesOf(MONTH)).toEqual([]);
  });
});
