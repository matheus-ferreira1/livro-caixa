import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { MIGRATIONS } from './migrations';

const sqlOf = (id: string): string => {
  const migration = MIGRATIONS.find((candidate) => candidate.id === id);
  if (!migration) throw new Error(`Unknown migration ${id}`);
  return migration.sql;
};

describe('004_quote_status', () => {
  test('makes the next read check every stored quote and drops daily changes with no quote', () => {
    const db = new Database(':memory:');
    db.exec(sqlOf('003_wealth'));
    db.exec(`INSERT INTO assets (id, institution, name, asset_class, pricing, quantity_e8, price_cents,
      day_change_bps, quote_checked_at, updated_at)
      VALUES ('a1', 'XP', 'MXRF11', 'fii', 'auto', 1, 1, 25, 123, '2026-10-28')`);

    db.exec(sqlOf('004_quote_status'));

    expect(
      db.query('SELECT day_change_bps, quote_checked_at, quoted_at, quote_failed FROM assets').get(),
    ).toEqual({
      day_change_bps: null,
      quote_checked_at: null,
      quoted_at: null,
      quote_failed: 0,
    });
  });
});

describe('005_language_and_currency', () => {
  const columns = 'SELECT language, currency FROM settings WHERE id = 1';

  test('keeps an existing instance in pt-BR and BRL', () => {
    const db = new Database(':memory:');
    db.exec(sqlOf('002_ledger'));

    db.exec(sqlOf('005_language_and_currency'));

    expect(db.query(columns).get()).toEqual({ language: 'pt-BR', currency: 'BRL' });
  });

  test.each([
    ['language', 'fr'],
    ['currency', 'JPY'],
  ])('rejects an unknown %s', (column, value) => {
    const db = new Database(':memory:');
    db.exec(sqlOf('002_ledger'));
    db.exec(sqlOf('005_language_and_currency'));

    expect(() => db.query(`UPDATE settings SET ${column} = ? WHERE id = 1`).run(value)).toThrow();
  });
});

describe('006_weekly_recurrence', () => {
  const columns = 'SELECT recurrence_frequency, recurrence_weekdays FROM transactions';

  test('turns existing entries into monthly ones', () => {
    const db = new Database(':memory:');
    db.exec(sqlOf('002_ledger'));
    db.exec(`INSERT INTO transactions (id, date, description, type, value_cents, recurring, series_id)
      VALUES ('t1', '2026-10-05', 'Internet', 'despesa', 100, 1, 's1')`);

    db.exec(sqlOf('006_weekly_recurrence'));

    expect(db.query(columns).get()).toEqual({ recurrence_frequency: 'monthly', recurrence_weekdays: null });
  });

  test('rejects an unknown frequency', () => {
    const db = new Database(':memory:');
    db.exec(sqlOf('002_ledger'));
    db.exec(sqlOf('006_weekly_recurrence'));

    expect(() =>
      db.exec(`INSERT INTO transactions (id, date, description, type, value_cents, recurrence_frequency)
        VALUES ('t1', '2026-10-05', 'Internet', 'despesa', 100, 'daily')`),
    ).toThrow();
  });
});

describe('008_company_ledger', () => {
  type Column = string | number | null;

  const upTo007 = () => {
    const db = new Database(':memory:');
    db.exec('PRAGMA foreign_keys = ON');
    for (const id of ['002_ledger', '006_weekly_recurrence', '007_company']) db.exec(sqlOf(id));
    return db;
  };

  const upTo008 = () => {
    const db = upTo007();
    db.exec(sqlOf('008_company_ledger'));
    return db;
  };

  const insertEntry = (db: Database, id: string, overrides: Record<string, Column> = {}) => {
    const row = {
      id,
      kind: 'das',
      month: '2026-12',
      date: '2027-01-20',
      value_cents: 100,
      derived: 1,
      created_at: 1,
      ...overrides,
    };
    const columns = Object.keys(row);
    db.query(
      `INSERT INTO company_entries (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    ).run(...Object.values(row));
  };

  test('remembers the months US-15 generated personal receitas for', () => {
    const db = upTo007();
    const insertMonth = (month: string, generatedAt: number | null) =>
      db
        .query(
          `INSERT INTO company_months (month, das_rate_bps, accounting_cents, pro_labore_cents, receipt_date, generated_at)
           VALUES (?, 600, 100, 100, '2026-12-03', ?)`,
        )
        .run(month, generatedAt);
    insertMonth('2026-10', 1);
    insertMonth('2026-11', null);

    db.exec(sqlOf('008_company_ledger'));

    expect(db.query('SELECT month FROM company_legacy_generated').all()).toEqual([{ month: '2026-10' }]);
  });

  test('keeps the settings, adds the ledger defaults and drops the US-15 month and revenue data', () => {
    const db = upTo007();
    db.exec(`UPDATE company_settings SET enabled = 1, first_month = '2026-11', das_rate_bps = 600`);
    db.exec(`INSERT INTO company_revenues (id, month, value_cents) VALUES ('r1', '2026-11', 100)`);

    db.exec(sqlOf('008_company_ledger'));

    expect(db.query('SELECT * FROM company_settings WHERE id = 1').get()).toMatchObject({
      enabled: 1,
      first_month: '2026-11',
      das_rate_bps: 600,
      opening_balance_cents: 0,
      opening_balance_date: null,
      pro_labore_day: 5,
      accounting_day: 10,
      dividends_delay_days: 2,
    });
    expect(() => db.query('SELECT * FROM company_revenues').all()).toThrow();
    expect(db.query('SELECT * FROM company_months').all()).toEqual([]);
  });

  test('stores a competência with the pró-labore confirmation off', () => {
    const db = upTo008();

    db.exec(`INSERT INTO company_months (month, das_rate_bps, accounting_cents, pro_labore_cents)
      VALUES ('2026-12', 600, 15900, 162100)`);

    expect(db.query('SELECT pro_labore_confirmed, irrf_cents FROM company_months').get()).toEqual({
      pro_labore_confirmed: 0,
      irrf_cents: 0,
    });
  });

  test.each([
    ['an unknown kind', { kind: 'salario' }],
    ['a value of zero', { value_cents: 0 }],
  ])('rejects %s', (_name, overrides) => {
    expect(() => insertEntry(upTo008(), 'e1', overrides)).toThrow();
  });

  test('allows one derived entry per competência, kind and complement flag', () => {
    const db = upTo008();
    insertEntry(db, 'e1');

    expect(() => insertEntry(db, 'e2')).toThrow();
    expect(() => insertEntry(db, 'e3', { complement: 1 })).not.toThrow();
    expect(() => insertEntry(db, 'e4', { derived: 0 })).not.toThrow();
  });

  test('allows one dividend per invoice, whatever its competência', () => {
    const db = upTo008();
    insertEntry(db, 'd1', { kind: 'dividendos', revenue_id: 'inv1' });

    expect(() => insertEntry(db, 'd2', { kind: 'dividendos', revenue_id: 'inv2' })).not.toThrow();
    expect(() =>
      insertEntry(db, 'd3', { kind: 'dividendos', revenue_id: 'inv1', month: '2027-01' }),
    ).toThrow();
  });

  test('clears the link when the personal receita is deleted', () => {
    const db = upTo008();
    db.exec(`INSERT INTO transactions (id, date, description, type, value_cents)
      VALUES ('t1', '2026-12-03', 'Pró-labore', 'receita', 100)`);
    insertEntry(db, 'e1', { kind: 'pro_labore', personal_transaction_id: 't1' });

    db.exec(`DELETE FROM transactions WHERE id = 't1'`);

    expect(db.query('SELECT personal_transaction_id FROM company_entries').get()).toEqual({
      personal_transaction_id: null,
    });
  });
});
