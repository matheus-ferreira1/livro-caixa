export interface Migration {
  id: string;
  sql: string;
}

/** Append-only. Never edit a migration that has shipped; add a new one instead. */
export const MIGRATIONS: Migration[] = [
  {
    id: '001_users_and_sessions',
    sql: `
      CREATE TABLE users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
      );
      CREATE TABLE sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL,
        persistent INTEGER NOT NULL
      );
      CREATE INDEX sessions_user_id ON sessions(user_id);
    `,
  },
  {
    id: '002_ledger',
    sql: `
      CREATE TABLE categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('receita', 'despesa')),
        color TEXT NOT NULL,
        UNIQUE (type, name COLLATE NOCASE)
      );
      CREATE TABLE transactions (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        description TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        type TEXT NOT NULL CHECK (type IN ('receita', 'despesa', 'acerto')),
        category_id TEXT REFERENCES categories(id),
        value_cents INTEGER NOT NULL CHECK (value_cents > 0),
        split INTEGER NOT NULL DEFAULT 0,
        confirmed INTEGER NOT NULL DEFAULT 0,
        recurring INTEGER NOT NULL DEFAULT 0,
        series_id TEXT,
        created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
      );
      CREATE INDEX transactions_date ON transactions(date);
      CREATE INDEX transactions_series ON transactions(series_id);
      CREATE TABLE settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        partner_name TEXT NOT NULL,
        partner_share INTEGER NOT NULL CHECK (partner_share BETWEEN 0 AND 100)
      );
      INSERT INTO settings (id, partner_name, partner_share) VALUES (1, 'Companheira', 50);
      INSERT INTO categories (id, name, type, color) VALUES
        ('c-salario', 'Salário', 'receita', '#2A78D6'),
        ('c-aluguel', 'Aluguel', 'receita', '#1BAF7A'),
        ('c-freela', 'Freelance', 'receita', '#6250D6'),
        ('c-cartao', 'Cartão de crédito', 'despesa', '#2A78D6'),
        ('c-moradia', 'Moradia', 'despesa', '#EB6834'),
        ('c-mercado', 'Mercado', 'despesa', '#1BAF7A'),
        ('c-saude', 'Saúde', 'despesa', '#EDA100'),
        ('c-energia', 'Energia', 'despesa', '#E87BA4'),
        ('c-agua', 'Água', 'despesa', '#008300'),
        ('c-internet', 'Internet', 'despesa', '#6250D6'),
        ('c-transporte', 'Transporte', 'despesa', '#E34948'),
        ('c-lazer', 'Lazer', 'despesa', '#6250D6');
    `,
  },
  {
    id: '003_wealth',
    sql: `
      CREATE TABLE assets (
        id TEXT PRIMARY KEY,
        institution TEXT NOT NULL,
        name TEXT NOT NULL,
        asset_class TEXT NOT NULL CHECK (
          asset_class IN ('reserva', 'tesouro', 'garantia', 'etf', 'fii', 'cripto', 'cambio', 'conta')
        ),
        pricing TEXT NOT NULL CHECK (pricing IN ('auto', 'manual')),
        quantity_e8 INTEGER,
        avg_price_cents INTEGER,
        price_cents INTEGER,
        invested_cents INTEGER,
        current_cents INTEGER,
        day_change_bps INTEGER,
        quote_checked_at INTEGER,
        updated_at TEXT NOT NULL,
        created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
        CHECK (
          (pricing = 'auto' AND quantity_e8 IS NOT NULL AND price_cents IS NOT NULL)
          OR (pricing = 'manual' AND current_cents IS NOT NULL)
        )
      );
      CREATE TABLE snapshots (
        month TEXT PRIMARY KEY,
        total_cents INTEGER NOT NULL,
        contributions_cents INTEGER NOT NULL,
        created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
      );
    `,
  },
  {
    // Past checks do not say whether they found a quote, so the next read asks again
    // and until then no daily change stands.
    id: '004_quote_status',
    sql: `
      ALTER TABLE assets ADD COLUMN quoted_at INTEGER;
      ALTER TABLE assets ADD COLUMN quote_failed INTEGER NOT NULL DEFAULT 0;
      UPDATE assets SET quote_checked_at = NULL, day_change_bps = NULL;
    `,
  },
  {
    // Display-only choices for the whole instance; no stored amount or text is converted.
    id: '005_language_and_currency',
    sql: `
      ALTER TABLE settings ADD COLUMN language TEXT NOT NULL DEFAULT 'pt-BR'
        CHECK (language IN ('pt-BR', 'en'));
      ALTER TABLE settings ADD COLUMN currency TEXT NOT NULL DEFAULT 'BRL'
        CHECK (currency IN ('BRL', 'USD', 'EUR', 'GBP'));
    `,
  },
  {
    // Existing series keep repeating monthly; weekdays (0 = Sunday … 6 = Saturday, comma separated) are set only for weekly.
    id: '006_weekly_recurrence',
    sql: `
      ALTER TABLE transactions ADD COLUMN recurrence_frequency TEXT NOT NULL DEFAULT 'monthly'
        CHECK (recurrence_frequency IN ('monthly', 'weekly'));
      ALTER TABLE transactions ADD COLUMN recurrence_weekdays TEXT;
    `,
  },
  {
    // The company area (US-15): one company per instance, so its settings are a single row.
    // The category columns are not foreign keys: the delete use case refuses a selected category.
    id: '007_company',
    sql: `
      CREATE TABLE company_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        enabled INTEGER NOT NULL DEFAULT 0,
        first_month TEXT,
        minimum_wage_cents INTEGER NOT NULL DEFAULT 0,
        initial_months INTEGER NOT NULL DEFAULT 2,
        das_rate_bps INTEGER NOT NULL DEFAULT 0,
        accounting_cents INTEGER NOT NULL DEFAULT 0,
        pro_labore_category_id TEXT,
        dividends_category_id TEXT
      );
      INSERT INTO company_settings (id) VALUES (1);
      CREATE TABLE company_months (
        month TEXT PRIMARY KEY,
        das_rate_bps INTEGER NOT NULL,
        accounting_cents INTEGER NOT NULL,
        pro_labore_cents INTEGER NOT NULL,
        irrf_cents INTEGER NOT NULL DEFAULT 0,
        receipt_date TEXT NOT NULL,
        das_confirmed INTEGER NOT NULL DEFAULT 0,
        inss_confirmed INTEGER NOT NULL DEFAULT 0,
        irrf_confirmed INTEGER NOT NULL DEFAULT 0,
        accounting_confirmed INTEGER NOT NULL DEFAULT 0,
        generated_at INTEGER
      );
      CREATE TABLE company_revenues (
        id TEXT PRIMARY KEY,
        month TEXT NOT NULL,
        value_cents INTEGER NOT NULL CHECK (value_cents > 0),
        description TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
      );
      CREATE INDEX company_revenues_month ON company_revenues (month);
    `,
  },
  {
    // The company cash book (US-16). The US-15 month and revenue data are dropped on purpose and the
    // settings stay. Ids are UUID text. revenue_id has no foreign key: an orphaned dividend keeps it,
    // so its key stays unique and an invoice id is never reused. The months whose personal receitas US-15
    // had generated are kept in company_legacy_generated: those receitas stay in the personal ledger, so
    // the sync must not send the same months to it again.
    id: '008_company_ledger',
    sql: `
      ALTER TABLE company_settings ADD COLUMN opening_balance_cents INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE company_settings ADD COLUMN opening_balance_date TEXT;
      ALTER TABLE company_settings ADD COLUMN pro_labore_day INTEGER NOT NULL DEFAULT 5;
      ALTER TABLE company_settings ADD COLUMN accounting_day INTEGER NOT NULL DEFAULT 10;
      ALTER TABLE company_settings ADD COLUMN dividends_delay_days INTEGER NOT NULL DEFAULT 2;
      CREATE TABLE company_legacy_generated (month TEXT PRIMARY KEY);
      INSERT INTO company_legacy_generated (month) SELECT month FROM company_months WHERE generated_at IS NOT NULL;
      DROP TABLE company_months;
      DROP TABLE company_revenues;
      CREATE TABLE company_months (
        month TEXT PRIMARY KEY,
        das_rate_bps INTEGER NOT NULL,
        accounting_cents INTEGER NOT NULL,
        pro_labore_cents INTEGER NOT NULL,
        pro_labore_confirmed INTEGER NOT NULL DEFAULT 0,
        irrf_cents INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE company_categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        color TEXT NOT NULL
      );
      CREATE TABLE company_entries (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL CHECK (
          kind IN ('faturamento', 'aporte', 'despesa', 'das', 'inss', 'irrf', 'honorarios', 'pro_labore', 'dividendos')
        ),
        month TEXT NOT NULL,
        date TEXT NOT NULL,
        issue_date TEXT,
        value_cents INTEGER NOT NULL CHECK (value_cents > 0),
        description TEXT NOT NULL DEFAULT '',
        category_id TEXT REFERENCES company_categories(id),
        confirmed INTEGER NOT NULL DEFAULT 0,
        derived INTEGER NOT NULL DEFAULT 0,
        complement INTEGER NOT NULL DEFAULT 0,
        revenue_id TEXT,
        adjusted INTEGER NOT NULL DEFAULT 0,
        dismissed INTEGER NOT NULL DEFAULT 0,
        personal_transaction_id TEXT REFERENCES transactions(id) ON DELETE SET NULL,
        personal_synced_cents INTEGER,
        personal_synced_date TEXT,
        personal_confirmed_by_sync INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
      );
      CREATE UNIQUE INDEX company_entries_derived_key
        ON company_entries (month, kind, complement) WHERE derived = 1 AND kind <> 'dividendos';
      CREATE UNIQUE INDEX company_entries_dividend_invoice
        ON company_entries (revenue_id) WHERE derived = 1 AND kind = 'dividendos';
      CREATE INDEX company_entries_month ON company_entries (month);
      CREATE INDEX company_entries_date ON company_entries (date);
      CREATE INDEX company_entries_kind ON company_entries (kind);
    `,
  },
];
