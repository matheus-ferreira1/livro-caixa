import {
  validateMonthValues,
  type CompanyMonthConfirmedRequest,
  type CompanyMonthResponse,
  type CompanyMonthValuesRequest,
  type MonthKey,
} from '@livro-caixa/domain';
import { ApplicationError } from '../errors';
import type { CompanyRepository, TranslateProvider } from '../ports';
import { assertWritable, ensureRecord, monthResponse } from './month-support';

export class GetCompanyMonth {
  constructor(private readonly company: CompanyRepository) {}

  execute(month: MonthKey): CompanyMonthResponse {
    return monthResponse(this.company, month);
  }
}

export class SaveCompanyMonthValues {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
  ) {}

  execute(month: MonthKey, input: CompanyMonthValuesRequest): CompanyMonthResponse {
    assertWritable(this.company.getSettings(), month, this.translate);
    const problem = validateMonthValues(input, this.translate());
    if (problem) throw new ApplicationError('validation_error', problem);
    const current = ensureRecord(this.company, month);
    this.company.saveMonth({ ...current, ...input });
    return monthResponse(this.company, month);
  }
}

export class SetCompanyMonthConfirmed {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
  ) {}

  execute(month: MonthKey, flags: CompanyMonthConfirmedRequest): CompanyMonthResponse {
    assertWritable(this.company.getSettings(), month, this.translate);
    const current = ensureRecord(this.company, month);
    const changes = Object.fromEntries(Object.entries(flags).filter(([, flag]) => flag !== undefined));
    this.company.saveMonth({ ...current, ...changes });
    return monthResponse(this.company, month);
  }
}
