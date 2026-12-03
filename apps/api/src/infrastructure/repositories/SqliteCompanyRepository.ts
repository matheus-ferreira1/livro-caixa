import type { Database } from 'bun:sqlite';
import type {
  Category,
  CompanyMonth,
  CompanyRevenue,
  CompanySettings,
  MonthKey,
  Transaction,
} from '@livro-caixa/domain';
import type { CategoryRepository, CompanyRepository, TransactionRepository } from '../../application/ports';

interface SettingsRow {
  enabled: number;
  first_month: string | null;
  minimum_wage_cents: number;
  initial_months: number;
  das_rate_bps: number;
  accounting_cents: number;
  pro_labore_category_id: string | null;
  dividends_category_id: string | null;
}

interface MonthRow {
  month: string;
  das_rate_bps: number;
  accounting_cents: number;
  pro_labore_cents: number;
  irrf_cents: number;
  receipt_date: string;
  das_confirmed: number;
  inss_confirmed: number;
  irrf_confirmed: number;
  accounting_confirmed: number;
  generated_at: number | null;
}

interface RevenueRow {
  id: string;
  month: string;
  value_cents: number;
  description: string;
}

const toMonth = (row: MonthRow): CompanyMonth => ({
  month: row.month,
  dasRateBps: row.das_rate_bps,
  accountingCents: row.accounting_cents,
  proLaboreCents: row.pro_labore_cents,
  irrfCents: row.irrf_cents,
  receiptDate: row.receipt_date,
  dasConfirmed: row.das_confirmed === 1,
  inssConfirmed: row.inss_confirmed === 1,
  irrfConfirmed: row.irrf_confirmed === 1,
  accountingConfirmed: row.accounting_confirmed === 1,
  generatedAt: row.generated_at,
});

const toRevenue = (row: RevenueRow): CompanyRevenue => ({
  id: row.id,
  month: row.month,
  valueCents: row.value_cents,
  description: row.description,
});

const REVENUE_COLUMNS = 'id, month, value_cents, description';

export class SqliteCompanyRepository implements CompanyRepository {
  constructor(
    private readonly db: Database,
    private readonly transactions: TransactionRepository,
    private readonly categories: CategoryRepository,
  ) {}

  getSettings(): CompanySettings {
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
    };
  }

  saveSettings(settings: CompanySettings, newCategories: Category[] = []): void {
    this.db.transaction(() => {
      newCategories.forEach((category) => this.categories.insert(category));
      this.updateSettings(settings);
    })();
  }

  private updateSettings(settings: CompanySettings): void {
    this.db
      .query(
        `UPDATE company_settings SET enabled = ?, first_month = ?, minimum_wage_cents = ?, initial_months = ?,
           das_rate_bps = ?, accounting_cents = ?, pro_labore_category_id = ?, dividends_category_id = ?
         WHERE id = 1`,
      )
      .run(
        settings.enabled ? 1 : 0,
        settings.firstMonth,
        settings.minimumWageCents,
        settings.initialMonths,
        settings.dasRateBps,
        settings.accountingCents,
        settings.proLaboreCategoryId,
        settings.dividendsCategoryId,
      );
  }

  findMonth(month: MonthKey): CompanyMonth | null {
    const row = this.db.query<MonthRow, [string]>('SELECT * FROM company_months WHERE month = ?').get(month);
    return row ? toMonth(row) : null;
  }

  listMonths(): CompanyMonth[] {
    return this.db.query<MonthRow, []>('SELECT * FROM company_months ORDER BY month').all().map(toMonth);
  }

  saveMonth(month: CompanyMonth): void {
    this.db
      .query(
        `INSERT OR REPLACE INTO company_months (month, das_rate_bps, accounting_cents, pro_labore_cents, irrf_cents,
           receipt_date, das_confirmed, inss_confirmed, irrf_confirmed, accounting_confirmed, generated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        month.month,
        month.dasRateBps,
        month.accountingCents,
        month.proLaboreCents,
        month.irrfCents,
        month.receiptDate,
        month.dasConfirmed ? 1 : 0,
        month.inssConfirmed ? 1 : 0,
        month.irrfConfirmed ? 1 : 0,
        month.accountingConfirmed ? 1 : 0,
        month.generatedAt,
      );
  }

  listRevenues(): CompanyRevenue[] {
    return this.db
      .query<RevenueRow, []>(`SELECT ${REVENUE_COLUMNS} FROM company_revenues ORDER BY created_at, rowid`)
      .all()
      .map(toRevenue);
  }

  listRevenuesOf(month: MonthKey): CompanyRevenue[] {
    return this.db
      .query<RevenueRow, [string]>(
        `SELECT ${REVENUE_COLUMNS} FROM company_revenues WHERE month = ? ORDER BY created_at, rowid`,
      )
      .all(month)
      .map(toRevenue);
  }

  findRevenue(id: string): CompanyRevenue | null {
    const row = this.db
      .query<RevenueRow, [string]>(`SELECT ${REVENUE_COLUMNS} FROM company_revenues WHERE id = ?`)
      .get(id);
    return row ? toRevenue(row) : null;
  }

  insertRevenue(
    { id, month, valueCents, description }: CompanyRevenue,
    newRecord: CompanyMonth | null,
  ): void {
    this.db.transaction(() => {
      this.db
        .query('INSERT INTO company_revenues (id, month, value_cents, description) VALUES (?, ?, ?, ?)')
        .run(id, month, valueCents, description);
      if (newRecord) this.saveMonth(newRecord);
    })();
  }

  updateRevenue({ id, valueCents, description }: CompanyRevenue): void {
    this.db
      .query('UPDATE company_revenues SET value_cents = ?, description = ? WHERE id = ?')
      .run(valueCents, description, id);
  }

  deleteRevenue(id: string): boolean {
    return this.db.query('DELETE FROM company_revenues WHERE id = ?').run(id).changes > 0;
  }

  saveGenerated(month: CompanyMonth, entries: Transaction[]): void {
    this.db.transaction(() => {
      this.saveMonth(month);
      this.transactions.insertMany(entries);
    })();
  }
}
