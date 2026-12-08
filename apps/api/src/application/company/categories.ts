import { randomUUID } from 'node:crypto';
import { categoryNameProblem, type Category, type CategoryPatch } from '@livro-caixa/domain';
import { ApplicationError } from '../errors';
import type { CompanyCategory, CompanyRepository, TranslateProvider } from '../ports';

/** Company categories have no type; they are checked as the expense categories they are. */
const asExpense = (category: CompanyCategory): Category => ({ ...category, type: 'despesa' });

function assertNameAvailable(
  company: CompanyRepository,
  candidate: CompanyCategory,
  translate: TranslateProvider,
): void {
  const problem = categoryNameProblem(
    candidate.name,
    'despesa',
    company.listCategories().map(asExpense),
    candidate.id,
  );
  if (problem === 'nameRequired') {
    throw new ApplicationError('validation_error', translate()('category.nameRequired'));
  }
  if (problem === 'duplicate') {
    throw new ApplicationError('conflict', translate()('companyLedger.api.categoryNameTaken'));
  }
}

const notFound = (translate: TranslateProvider) =>
  new ApplicationError('not_found', translate()('category.notFound'));

export class ListCompanyCategories {
  constructor(private readonly company: CompanyRepository) {}

  execute(): { categories: CompanyCategory[]; usage: Record<string, number> } {
    return { categories: this.company.listCategories(), usage: this.company.categoryUsage() };
  }
}

export class CreateCompanyCategory {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
    private readonly newId: () => string = randomUUID,
  ) {}

  execute(input: CategoryPatch): CompanyCategory {
    const category = { id: this.newId(), name: input.name.trim(), color: input.color };
    assertNameAvailable(this.company, category, this.translate);
    this.company.insertCategory(category);
    return category;
  }
}

export class UpdateCompanyCategory {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
  ) {}

  execute(id: string, patch: CategoryPatch): CompanyCategory {
    if (!this.company.findCategory(id)) throw notFound(this.translate);
    const category = { id, name: patch.name.trim(), color: patch.color };
    assertNameAvailable(this.company, category, this.translate);
    this.company.updateCategory(category);
    return category;
  }
}

export class DeleteCompanyCategory {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
  ) {}

  execute(id: string): void {
    const category = this.company.findCategory(id);
    if (!category) throw notFound(this.translate);
    if ((this.company.categoryUsage()[id] ?? 0) > 0) {
      throw new ApplicationError('conflict', this.translate()('category.inUse', category.name));
    }
    this.company.deleteCategory(id);
  }
}
