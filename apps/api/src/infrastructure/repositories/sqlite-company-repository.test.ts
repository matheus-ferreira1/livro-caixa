import { describe, expect, test } from 'bun:test';
import { MONTHLY_RECURRENCE, type CompanyEntry, type Transaction } from '@livro-caixa/domain';
import { openDatabase } from '../db/database';
import { SqliteCompanyRepository, SqliteUnitOfWork } from './SqliteCompanyRepository';
import { SqliteCategoryRepository } from './SqliteLedgerSetupRepositories';
import { SqliteTransactionRepository } from './SqliteTransactionRepository';

function build() {
  const db = openDatabase(':memory:');
  return {
    db,
    company: new SqliteCompanyRepository(db, new SqliteCategoryRepository(db)),
    transactions: new SqliteTransactionRepository(db),
    unitOfWork: new SqliteUnitOfWork(db),
  };
}

const anEntry = (overrides: Partial<CompanyEntry> = {}): CompanyEntry => ({
  id: 'e1',
  kind: 'despesa',
  month: '2026-12',
  date: '2026-12-10',
  issueDate: null,
  valueCents: 5_000,
  description: 'Tarifa',
  categoryId: null,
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
  createdAt: 1,
  ...overrides,
});

const aReceita = (id: string): Transaction => ({
  id,
  date: '2026-12-03',
  description: 'Pró-labore',
  note: '',
  type: 'receita',
  categoryId: 'c-salario',
  valueCents: 100,
  split: false,
  confirmed: false,
  recurring: false,
  seriesId: null,
  recurrence: MONTHLY_RECURRENCE,
});

describe('SqliteCompanyRepository settings', () => {
  test('starts with the ledger defaults', () => {
    expect(build().company.getSettings()).toMatchObject({
      enabled: false,
      openingBalanceCents: 0,
      openingBalanceDate: null,
      proLaboreDay: 5,
      accountingDay: 10,
      dividendsDelayDays: 2,
    });
  });

  test('round-trips the saved settings and creates the categories with them', () => {
    const { company } = build();
    const settings = {
      ...company.getSettings(),
      enabled: true,
      firstMonth: '2026-11',
      openingBalanceCents: -500,
    };

    company.saveSettings(settings, {
      expenseCategories: [{ id: 'cc1', name: 'Software', color: '#2A78D6' }],
    });

    expect(company.getSettings()).toEqual(settings);
    expect(company.listCategories()).toEqual([{ id: 'cc1', name: 'Software', color: '#2A78D6' }]);
  });
});

describe('SqliteCompanyRepository entries', () => {
  test('round-trips an entry and its updates', () => {
    const { company } = build();
    company.insertEntry(anEntry({ confirmed: true, personalSyncedCents: 100 }));

    company.updateEntry(anEntry({ valueCents: 7_000, adjusted: true }));

    expect(company.findEntry('e1')).toEqual(anEntry({ valueCents: 7_000, adjusted: true }));
    expect(company.deleteEntry('e1')).toBe(true);
    expect(company.findEntry('e1')).toBeNull();
  });

  test('counts the entries of each category', () => {
    const { company } = build();
    company.insertCategory({ id: 'cc1', name: 'Software', color: '#2A78D6' });
    company.insertEntry(anEntry({ id: 'a', categoryId: 'cc1' }));
    company.insertEntry(anEntry({ id: 'b', categoryId: 'cc1' }));
    company.insertEntry(anEntry({ id: 'c' }));

    expect(company.categoryUsage()).toEqual({ cc1: 2 });
  });

  test('clears the link when the linked receita is deleted', () => {
    const { company, transactions } = build();
    transactions.insert(aReceita('t1'));
    company.insertEntry(anEntry({ kind: 'pro_labore', derived: true, personalTransactionId: 't1' }));

    transactions.delete('t1');

    expect(company.findEntry('e1')?.personalTransactionId).toBeNull();
  });
});

describe('SqliteUnitOfWork', () => {
  test('rolls everything back when the work fails', () => {
    const { company, unitOfWork } = build();

    expect(() =>
      unitOfWork.run(() => {
        company.insertEntry(anEntry());
        throw new Error('boom');
      }),
    ).toThrow('boom');

    expect(company.listEntries()).toEqual([]);
  });

  test('joins the outer transaction when nested', () => {
    const { company, unitOfWork } = build();

    expect(() =>
      unitOfWork.run(() => {
        unitOfWork.run(() => company.insertEntry(anEntry()));
        throw new Error('boom');
      }),
    ).toThrow('boom');

    expect(company.listEntries()).toEqual([]);
  });
});
