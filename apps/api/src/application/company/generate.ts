import { randomUUID } from 'node:crypto';
import {
  computeCompanyMonth,
  MONTHLY_RECURRENCE,
  monthName,
  validateGenerate,
  type CompanyMonth,
  type MonthKey,
  type Transaction,
} from '@livro-caixa/domain';
import { ApplicationError, type ApplicationErrorCode } from '../errors';
import type { CategoryRepository, Clock, CompanyRepository, TranslateProvider } from '../ports';
import { valuesOf } from './month-support';

const YEAR_LENGTH = 4;

interface PlannedEntry {
  description: string;
  categoryId: string | null;
  valueCents: number;
}

/**
 * Creates the two pending receitas of a competência (the net pró-labore and the dividends, each
 * skipped at zero) in the personal ledger and marks the competência as generated, in one transaction.
 */
export class GenerateCompanyEntries {
  constructor(
    private readonly company: CompanyRepository,
    private readonly categories: CategoryRepository,
    private readonly translate: TranslateProvider,
    private readonly clock: Clock,
    private readonly newId: () => string = randomUUID,
  ) {}

  execute(month: MonthKey): Transaction[] {
    const t = this.translate();
    const settings = this.company.getSettings();
    const values = valuesOf(this.company, month);
    const { netProLaboreCents, dividendsCents } = computeCompanyMonth(
      values,
      this.company.listRevenuesOf(month),
    );

    const problem = validateGenerate(
      { settings, categories: this.categories.list(), month: values, netProLaboreCents, dividendsCents },
      t,
    );
    if (problem) throw new ApplicationError(this.codeOf(problem), problem);

    const monthLabel = monthName(month, t);
    const year = month.slice(0, YEAR_LENGTH);
    const planned: PlannedEntry[] = [
      {
        description: t('company.proLaboreEntry', monthLabel, year),
        categoryId: settings.proLaboreCategoryId,
        valueCents: netProLaboreCents,
      },
      {
        description: t('company.dividendsEntry', monthLabel, year),
        categoryId: settings.dividendsCategoryId,
        valueCents: dividendsCents,
      },
    ];
    const entries = planned
      .filter((entry) => entry.valueCents > 0)
      .map((entry) => this.receita(entry, values));

    const generated: CompanyMonth = { ...values, generatedAt: this.clock.now() };
    this.company.saveGenerated(generated, entries);
    return entries;
  }

  private receita(entry: PlannedEntry, values: CompanyMonth): Transaction {
    return {
      id: this.newId(),
      date: values.receiptDate,
      description: entry.description,
      note: '',
      type: 'receita',
      categoryId: entry.categoryId,
      valueCents: entry.valueCents,
      split: false,
      confirmed: false,
      recurring: false,
      seriesId: null,
      recurrence: MONTHLY_RECURRENCE,
    };
  }

  private codeOf(problem: string): ApplicationErrorCode {
    const t = this.translate();
    if (problem === t('company.disabled')) return 'not_found';
    if (problem === t('company.alreadyGenerated')) return 'conflict';
    return 'validation_error';
  }
}
