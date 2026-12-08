import type { Database } from 'bun:sqlite';
import type {
  Category,
  CompanyEntry,
  CompanyEntryKind,
  CompanyLedgerMonth,
  CompanyLedgerSettings,
  MonthKey,
} from '@livro-caixa/domain';
import type {
  CategoryRepository,
  CompanyCategory,
  CompanyRepository,
  UnitOfWork,
} from '../../application/ports';

interface SettingsRow {
  enabled: number;
  first_month: string | null;
  minimum_wage_cents: number;
  initial_months: number;
  das_rate_bps: number;
  accounting_cents: number;
  pro_labore_category_id: string | null;
  dividends_category_id: string | null;
  opening_balance_cents: number;
  opening_balance_date: string | null;
  pro_labore_day: number;
  accounting_day: number;
  dividends_delay_days: number;
}

interface MonthRow {
  month: string;
  das_rate_bps: number;
  accounting_cents: number;
  pro_labore_cents: number;
  pro_labore_confirmed: number;
  irrf_cents: number;
}

interface EntryRow {
  id: string;
  kind: CompanyEntryKind;
  month: string;
  date: string;
  issue_date: string | null;
  value_cents: number;
  description: string;
  category_id: string | null;
  confirmed: number;
  derived: number;
  complement: number;
  revenue_id: string | null;
  adjusted: number;
  dismissed: number;
  personal_transaction_id: string | null;
  personal_synced_cents: number | null;
  personal_synced_date: string | null;
  personal_confirmed_by_sync: number;
  created_at: number;
}

const flag = (value: boolean): number => (value ? 1 : 0);

const toMonth = (row: MonthRow): CompanyLedgerMonth => ({
  month: row.month,
  dasRateBps: row.das_rate_bps,
  accountingCents: row.accounting_cents,
  proLaboreCents: row.pro_labore_cents,
  proLaboreConfirmed: row.pro_labore_confirmed === 1,
  irrfCents: row.irrf_cents,
});

const toEntry = (row: EntryRow): CompanyEntry => ({
  id: row.id,
  kind: row.kind,
  month: row.month,
  date: row.date,
  issueDate: row.issue_date,
  valueCents: row.value_cents,
  description: row.description,
  categoryId: row.category_id,
  confirmed: row.confirmed === 1,
  derived: row.derived === 1,
  complement: row.complement === 1,
  revenueId: row.revenue_id,
  adjusted: row.adjusted === 1,
  dismissed: row.dismissed === 1,
  personalTransactionId: row.personal_transaction_id,
  personalSyncedCents: row.personal_synced_cents,
  personalSyncedDate: row.personal_synced_date,
  personalConfirmedBySync: row.personal_confirmed_by_sync === 1,
  createdAt: row.created_at,
});

const ENTRY_COLUMNS = [
  'kind',
  'month',
  'date',
  'issue_date',
  'value_cents',
  'description',
  'category_id',
  'confirmed',
  'derived',
  'complement',
  'revenue_id',
  'adjusted',
  'dismissed',
  'personal_transaction_id',
  'personal_synced_cents',
  'personal_synced_date',
  'personal_confirmed_by_sync',
  'created_at',
] as const;

const entryParams = (entry: CompanyEntry) =>
  [
    entry.kind,
    entry.month,
    entry.date,
    entry.issueDate,
    entry.valueCents,
    entry.description,
    entry.categoryId,
    flag(entry.confirmed),
    flag(entry.derived),
    flag(entry.complement),
    entry.revenueId,
    flag(entry.adjusted),
    flag(entry.dismissed),
    entry.personalTransactionId,
    entry.personalSyncedCents,
    entry.personalSyncedDate,
    flag(entry.personalConfirmedBySync),
    entry.createdAt,
  ] as const;

export class SqliteCompanyRepository implements CompanyRepository {
  constructor(
    private readonly db: Database,
    private readonly categories: CategoryRepository,
  ) {}

  getSettings(): CompanyLedgerSettings {
    const row = this.db.query<SettingsRow, []>('SELECT * FROM company_settings WHERE id = 1').get();
    if (!row) throw new Error('Company settings row missing; migrations did not run');
    return {
      enabled: row.enabled === 1,
      firstMonth: row.first_month,
      minimumWageCents: row.minimum_wage_cents,
      initialMonths: row.initial_months,
      dasRateBps: row.das_rate_bps,
      accountingCents: row.accounting_cents,
      proLaboreCategoryId: row.pro_labore_category_id,
      dividendsCategoryId: row.dividends_category_id,
      openingBalanceCents: row.opening_balance_cents,
      openingBalanceDate: row.opening_balance_date,
      proLaboreDay: row.pro_labore_day,
      accountingDay: row.accounting_day,
      dividendsDelayDays: row.dividends_delay_days,
    };
  }

  saveSettings(
    settings: CompanyLedgerSettings,
    created: { receitaCategories?: Category[]; expenseCategories?: CompanyCategory[] } = {},
  ): void {
    this.db.transaction(() => {
      created.receitaCategories?.forEach((category) => this.categories.insert(category));
      created.expenseCategories?.forEach((category) => this.insertCategory(category));
      this.updateSettings(settings);
    })();
  }

  private updateSettings(settings: CompanyLedgerSettings): void {
    this.db
      .query(
        `UPDATE company_settings SET enabled = ?, first_month = ?, minimum_wage_cents = ?, initial_months = ?,
           das_rate_bps = ?, accounting_cents = ?, pro_labore_category_id = ?, dividends_category_id = ?,
           opening_balance_cents = ?, opening_balance_date = ?, pro_labore_day = ?, accounting_day = ?,
           dividends_delay_days = ?
         WHERE id = 1`,
      )
      .run(
        flag(settings.enabled),
        settings.firstMonth,
        settings.minimumWageCents,
        settings.initialMonths,
        settings.dasRateBps,
        settings.accountingCents,
        settings.proLaboreCategoryId,
        settings.dividendsCategoryId,
        settings.openingBalanceCents,
        settings.openingBalanceDate,
        settings.proLaboreDay,
        settings.accountingDay,
        settings.dividendsDelayDays,
      );
  }

  listMonths(): CompanyLedgerMonth[] {
    return this.db.query<MonthRow, []>('SELECT * FROM company_months ORDER BY month').all().map(toMonth);
  }

  listLegacyGeneratedMonths(): MonthKey[] {
    return this.db
      .query<{ month: string }, []>('SELECT month FROM company_legacy_generated ORDER BY month')
      .all()
      .map((row) => row.month);
  }

  saveMonth(month: CompanyLedgerMonth): void {
    this.db
      .query(
        `INSERT OR REPLACE INTO company_months
           (month, das_rate_bps, accounting_cents, pro_labore_cents, pro_labore_confirmed, irrf_cents)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        month.month,
        month.dasRateBps,
        month.accountingCents,
        month.proLaboreCents,
        flag(month.proLaboreConfirmed),
        month.irrfCents,
      );
  }

  listEntries(): CompanyEntry[] {
    return this.db
      .query<EntryRow, []>('SELECT * FROM company_entries ORDER BY created_at, rowid')
      .all()
      .map(toEntry);
  }

  findEntry(id: string): CompanyEntry | null {
    const row = this.db.query<EntryRow, [string]>('SELECT * FROM company_entries WHERE id = ?').get(id);
    return row ? toEntry(row) : null;
  }

  insertEntry(entry: CompanyEntry): void {
    this.db
      .query(
        `INSERT INTO company_entries (id, ${ENTRY_COLUMNS.join(', ')})
         VALUES (?, ${ENTRY_COLUMNS.map(() => '?').join(', ')})`,
      )
      .run(entry.id, ...entryParams(entry));
  }

  updateEntry(entry: CompanyEntry): void {
    this.db
      .query(
        `UPDATE company_entries SET ${ENTRY_COLUMNS.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`,
      )
      .run(...entryParams(entry), entry.id);
  }

  deleteEntry(id: string): boolean {
    return this.db.query('DELETE FROM company_entries WHERE id = ?').run(id).changes > 0;
  }

  listCategories(): CompanyCategory[] {
    return this.db
      .query<CompanyCategory, []>('SELECT id, name, color FROM company_categories ORDER BY rowid')
      .all();
  }

  findCategory(id: string): CompanyCategory | null {
    return this.db
      .query<CompanyCategory, [string]>('SELECT id, name, color FROM company_categories WHERE id = ?')
      .get(id);
  }

  insertCategory({ id, name, color }: CompanyCategory): void {
    this.db.query('INSERT INTO company_categories (id, name, color) VALUES (?, ?, ?)').run(id, name, color);
  }

  updateCategory({ id, name, color }: CompanyCategory): void {
    this.db.query('UPDATE company_categories SET name = ?, color = ? WHERE id = ?').run(name, color, id);
  }

  deleteCategory(id: string): void {
    this.db.query('DELETE FROM company_categories WHERE id = ?').run(id);
  }

  categoryUsage(): Record<string, number> {
    const rows = this.db
      .query<{ category_id: string; uses: number }, []>(
        `SELECT category_id, COUNT(*) AS uses FROM company_entries
         WHERE category_id IS NOT NULL GROUP BY category_id`,
      )
      .all();
    return Object.fromEntries(rows.map((row) => [row.category_id, row.uses]));
  }
}

export class SqliteUnitOfWork implements UnitOfWork {
  constructor(private readonly db: Database) {}

  run<T>(work: () => T): T {
    return this.db.transaction(work)();
  }
}
