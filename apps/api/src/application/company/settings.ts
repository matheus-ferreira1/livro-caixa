import { randomUUID } from 'node:crypto';
import {
  CATEGORY_PALETTE,
  validateFirstMonthChange,
  validateLedgerSettingsFields,
  validateSettings,
  type Category,
  type CompanyEntry,
  type CompanyLedgerMonth,
  type CompanyLedgerSettings,
  type CompanyLedgerSettingsRequest,
} from '@livro-caixa/domain';
import { ApplicationError } from '../errors';
import type {
  CategoryRepository,
  Clock,
  CompanyCategory,
  CompanyRepository,
  TranslateProvider,
  UnitOfWork,
} from '../ports';
import { assertWithinHorizon, refusal } from './support';
import type { LedgerSync } from './sync';

const MONTH_KEY_LENGTH = 'YYYY-MM'.length;

/** User data from then on: the names are not translated, and the user may rename the categories. */
export const DEFAULT_PRO_LABORE_CATEGORY_NAME = 'Pró-labore';
export const DEFAULT_DIVIDENDS_CATEGORY_NAME = 'Dividendos';
export const DEFAULT_EXPENSE_CATEGORY_NAMES = [
  'Tarifas bancárias',
  'Software',
  'Certificado digital',
  'Outros',
] as const;

const sameName = (a: string, b: string): boolean =>
  a.toLocaleLowerCase('pt-BR') === b.toLocaleLowerCase('pt-BR');

const withoutUndefined = (request: CompanyLedgerSettingsRequest): Partial<CompanyLedgerSettings> =>
  Object.fromEntries(Object.entries(request).filter(([, value]) => value !== undefined));

/**
 * The first competência anchors the initial months and the Fator R, so it freezes once the user has made
 * the company's data theirs: a manual entry, a derived entry they confirmed, edited or removed, or a
 * confirmed pró-labore. The entries the sync creates by itself do not freeze it.
 */
export function hasRecordedData(
  entries: readonly CompanyEntry[],
  months: readonly CompanyLedgerMonth[],
): boolean {
  return (
    entries.some((entry) => !entry.derived || entry.confirmed || entry.adjusted || entry.dismissed) ||
    months.some((month) => month.proLaboreConfirmed)
  );
}

export class GetCompanySettings {
  constructor(private readonly company: CompanyRepository) {}

  execute(): CompanyLedgerSettings {
    return this.company.getSettings();
  }
}

/** Every company route except the settings ones answers 404 while the company is off. */
export class RequireCompanyEnabled {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
  ) {}

  execute(): void {
    if (!this.company.getSettings().enabled) {
      throw new ApplicationError('not_found', this.translate()('company.disabled'));
    }
  }
}

export class UpdateCompanySettings {
  constructor(
    private readonly company: CompanyRepository,
    private readonly categories: CategoryRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly sync: LedgerSync,
    private readonly translate: TranslateProvider,
    private readonly clock: Clock,
    private readonly newId: () => string = randomUUID,
  ) {}

  /** Each section of Configurações sends only its own fields; the rest keep their stored value. */
  execute(request: CompanyLedgerSettingsRequest): CompanyLedgerSettings {
    const t = this.translate();
    const current = this.company.getSettings();
    const next: CompanyLedgerSettings = { ...current, ...withoutUndefined(request) };

    const lockProblem = validateFirstMonthChange(
      {
        current: current.firstMonth,
        next: next.firstMonth,
        hasRecordedMonths: hasRecordedData(this.company.listEntries(), this.company.listMonths()),
      },
      t,
    );
    if (lockProblem) throw new ApplicationError('validation_error', lockProblem);

    const existing = this.categories.list();
    const receitaCategories: Category[] = [];
    const expenseCategories: CompanyCategory[] = [];
    if (!current.enabled && next.enabled) {
      next.proLaboreCategoryId ??= this.defaultReceita(
        DEFAULT_PRO_LABORE_CATEGORY_NAME,
        existing,
        receitaCategories,
      );
      next.dividendsCategoryId ??= this.defaultReceita(
        DEFAULT_DIVIDENDS_CATEGORY_NAME,
        existing,
        receitaCategories,
      );
      expenseCategories.push(...this.defaultExpenseCategories());
    }

    const problem = this.firstProblem(next, [...existing, ...receitaCategories]);
    if (problem) throw new ApplicationError('validation_error', problem);
    const fieldsProblem = validateLedgerSettingsFields(next);
    if (fieldsProblem) throw refusal(fieldsProblem, this.translate);
    this.assertDatesWithinHorizon(current, next);

    this.unitOfWork.run(() => {
      this.company.saveSettings(next, { receitaCategories, expenseCategories });
      this.sync.run();
    });
    return next;
  }

  /** Only a date the request changes is checked: a stored one that has aged out must not block other saves. */
  private assertDatesWithinHorizon(current: CompanyLedgerSettings, next: CompanyLedgerSettings): void {
    const months = [
      next.firstMonth !== current.firstMonth ? next.firstMonth : null,
      next.openingBalanceDate !== current.openingBalanceDate
        ? next.openingBalanceDate?.slice(0, MONTH_KEY_LENGTH)
        : null,
    ];
    for (const month of months) {
      if (month) assertWithinHorizon(month, this.clock, this.translate);
    }
  }

  private firstProblem(settings: CompanyLedgerSettings, known: Category[]): string | null {
    const t = this.translate();
    const isIncome = (id: string | null) =>
      id === null || known.some((category) => category.id === id && category.type === 'receita');
    // Also while the company is off, so a stored id never points at a missing or non-income category.
    if (!isIncome(settings.proLaboreCategoryId) || !isIncome(settings.dividendsCategoryId)) {
      return t('company.incomeCategoryRequired');
    }
    return validateSettings(settings, known, t);
  }

  /** The receita category with that name, or a new one queued in `created`; returns its id. */
  private defaultReceita(name: string, existing: Category[], created: Category[]): string {
    const all = [...existing, ...created];
    const found = all.find((category) => category.type === 'receita' && sameName(category.name, name));
    if (found) return found.id;
    const incomeCount = all.filter((category) => category.type === 'receita').length;
    const category: Category = {
      id: this.newId(),
      name,
      type: 'receita',
      color: CATEGORY_PALETTE[incomeCount % CATEGORY_PALETTE.length] ?? CATEGORY_PALETTE[0],
    };
    created.push(category);
    return category.id;
  }

  /** Seeded the first time the company is turned on, and only while the company has no category yet. */
  private defaultExpenseCategories(): CompanyCategory[] {
    if (this.company.listCategories().length > 0) return [];
    return DEFAULT_EXPENSE_CATEGORY_NAMES.map((name, index) => ({
      id: this.newId(),
      name,
      color: CATEGORY_PALETTE[index % CATEGORY_PALETTE.length] ?? CATEGORY_PALETTE[0],
    }));
  }
}
