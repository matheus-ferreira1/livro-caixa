import {
  buildCompanyOverview,
  listCompanyEntries,
  type CompanyEntriesQuery,
  type CompanyEntriesResponse,
  type CompanyOverviewResponse,
  type CompanySyncResponse,
  type IsoDate,
  type MonthKey,
} from '@livro-caixa/domain';
import type { CompanyRepository, TranslateProvider, UnitOfWork } from '../ports';
import { requireFirstMonth, snapshotOf } from './support';
import type { LedgerSync } from './sync';

/** Runs when the company area opens: creates the competências up to today. Idempotent. */
export class SyncCompany {
  constructor(
    private readonly company: CompanyRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly sync: LedgerSync,
    private readonly translate: TranslateProvider,
  ) {}

  execute(today: IsoDate): CompanySyncResponse {
    requireFirstMonth(this.company.getSettings(), this.translate);
    return { createdMonths: this.unitOfWork.run(() => this.sync.run(today)) };
  }
}

export class GetCompanyOverview {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
  ) {}

  execute(month: MonthKey): CompanyOverviewResponse {
    const snapshot = snapshotOf(this.company);
    requireFirstMonth(snapshot.settings, this.translate);
    return buildCompanyOverview(snapshot, month);
  }
}

export class ListCompanyEntries {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
  ) {}

  execute(query: CompanyEntriesQuery): CompanyEntriesResponse {
    const snapshot = snapshotOf(this.company);
    requireFirstMonth(snapshot.settings, this.translate);
    return listCompanyEntries(snapshot, query);
  }
}
