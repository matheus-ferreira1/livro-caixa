import { randomUUID } from 'node:crypto';
import {
  sumRevenue,
  validateRevenueInput,
  type CompanyRevenue,
  type CompanyRevenueRequest,
  type MonthKey,
} from '@livro-caixa/domain';
import { ApplicationError } from '../errors';
import type { CompanyRepository, TranslateProvider } from '../ports';
import { assertWritable, MAX_MONTH_REVENUE_CENTS, valuesOf } from './month-support';

const notFound = (translate: TranslateProvider) =>
  new ApplicationError('not_found', translate()('api.routeNotFound'));

/** A month total over the bound answers like an out-of-range entry: the typed value is what has to change. */
function assertValid(
  company: CompanyRepository,
  month: MonthKey,
  input: CompanyRevenueRequest,
  replacedId: string | null,
  translate: TranslateProvider,
): void {
  const t = translate();
  const problem = validateRevenueInput(input, t);
  if (problem) throw new ApplicationError('validation_error', problem);
  const others = company.listRevenuesOf(month).filter((revenue) => revenue.id !== replacedId);
  if (sumRevenue(others) + input.valueCents > MAX_MONTH_REVENUE_CENTS) {
    throw new ApplicationError('validation_error', t('company.invalidValue'));
  }
}

export class AddCompanyRevenue {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
    private readonly newId: () => string = randomUUID,
  ) {}

  execute(month: MonthKey, input: CompanyRevenueRequest): CompanyRevenue {
    assertWritable(this.company.getSettings(), month, this.translate);
    assertValid(this.company, month, input, null, this.translate);
    const revenue = { id: this.newId(), month, ...input };
    // The first record starts from the suggestion the page shows once this revenue exists.
    const newRecord = this.company.findMonth(month) ? null : valuesOf(this.company, month, [revenue]);
    this.company.insertRevenue(revenue, newRecord);
    return revenue;
  }
}

export class UpdateCompanyRevenue {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
  ) {}

  execute(id: string, input: CompanyRevenueRequest): CompanyRevenue {
    const existing = this.company.findRevenue(id);
    if (!existing) throw notFound(this.translate);
    assertValid(this.company, existing.month, input, id, this.translate);
    const revenue = { ...existing, ...input };
    this.company.updateRevenue(revenue);
    return revenue;
  }
}

export class DeleteCompanyRevenue {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
  ) {}

  execute(id: string): void {
    if (!this.company.deleteRevenue(id)) throw notFound(this.translate);
  }
}
