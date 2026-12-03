import { randomUUID } from 'node:crypto';
import {
  CATEGORY_PALETTE,
  validateFirstMonthChange,
  validateSettings,
  type Category,
  type CompanySettings,
  type CompanySettingsRequest,
} from '@livro-caixa/domain';
import { ApplicationError } from '../errors';
import type { CategoryRepository, CompanyRepository, TranslateProvider } from '../ports';

/** User data from then on: the names are not translated, and the user may rename the categories. */
export const DEFAULT_PRO_LABORE_CATEGORY_NAME = 'Pró-labore';
export const DEFAULT_DIVIDENDS_CATEGORY_NAME = 'Dividendos';

const sameName = (a: string, b: string): boolean =>
  a.toLocaleLowerCase('pt-BR') === b.toLocaleLowerCase('pt-BR');

const withoutUndefined = (request: CompanySettingsRequest): Partial<CompanySettings> =>
  Object.fromEntries(Object.entries(request).filter(([, value]) => value !== undefined));

export class GetCompanySettings {
  constructor(private readonly company: CompanyRepository) {}

  execute(): CompanySettings {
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
    private readonly translate: TranslateProvider,
    private readonly newId: () => string = randomUUID,
  ) {}

  /** Each section of Configurações sends only its own fields; the rest keep their stored value. */
  execute(request: CompanySettingsRequest): CompanySettings {
    const t = this.translate();
    const current = this.company.getSettings();
    const next: CompanySettings = { ...current, ...withoutUndefined(request) };

    const hasRecordedMonths = this.company.listMonths().length > 0 || this.company.listRevenues().length > 0;
    const lockProblem = validateFirstMonthChange(
      { current: current.firstMonth, next: next.firstMonth, hasRecordedMonths },
      t,
    );
    if (lockProblem) throw new ApplicationError('validation_error', lockProblem);

    const existing = this.categories.list();
    const created: Category[] = [];
    if (!current.enabled && next.enabled) {
      next.proLaboreCategoryId ??= this.defaultCategory(DEFAULT_PRO_LABORE_CATEGORY_NAME, existing, created);
      next.dividendsCategoryId ??= this.defaultCategory(DEFAULT_DIVIDENDS_CATEGORY_NAME, existing, created);
    }

    const problem = this.firstProblem(next, [...existing, ...created]);
    if (problem) throw new ApplicationError('validation_error', problem);

    created.forEach((category) => this.categories.insert(category));
    this.company.saveSettings(next);
    return next;
  }

  private firstProblem(settings: CompanySettings, known: Category[]): string | null {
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
  private defaultCategory(name: string, existing: Category[], created: Category[]): string {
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
}
