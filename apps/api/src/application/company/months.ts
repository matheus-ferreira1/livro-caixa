import {
  buildCompanyMonthView,
  planOf,
  recalculationResets,
  validateLedgerMonthValues,
  validateProLaboreConfirmation,
  type CompanyConfirmProLaboreRequest,
  type CompanyLedgerMonth,
  type CompanyLedgerMonthRequest,
  type CompanyLedgerMonthResponse,
  type MonthKey,
} from '@livro-caixa/domain';
import type { Clock, CompanyRepository, TranslateProvider, UnitOfWork } from '../ports';
import { assertNotBeforeFirst, assertWithinHorizon, refusal, requireFirstMonth, snapshotOf } from './support';
import type { LedgerSync } from './sync';

function monthViewOf(
  company: CompanyRepository,
  month: MonthKey,
  translate: TranslateProvider,
): CompanyLedgerMonthResponse {
  const snapshot = snapshotOf(company);
  const firstMonth = requireFirstMonth(snapshot.settings, translate);
  assertNotBeforeFirst(month, firstMonth, translate);
  return buildCompanyMonthView(snapshot, month, firstMonth);
}

/** The values the competência has now: stored, or what its first write would store. */
function effectiveValuesOf(
  company: CompanyRepository,
  month: MonthKey,
  translate: TranslateProvider,
): CompanyLedgerMonth {
  const snapshot = snapshotOf(company);
  assertNotBeforeFirst(month, requireFirstMonth(snapshot.settings, translate), translate);
  const planned = planOf(snapshot, month).months.find((candidate) => candidate.month === month);
  if (!planned) throw new Error(`The competência ${month} was not planned`);
  const {
    month: key,
    dasRateBps,
    accountingCents,
    proLaboreCents,
    proLaboreConfirmed,
    irrfCents,
  } = planned.values;
  return { month: key, dasRateBps, accountingCents, proLaboreCents, proLaboreConfirmed, irrfCents };
}

export class GetCompanyMonth {
  constructor(
    private readonly company: CompanyRepository,
    private readonly translate: TranslateProvider,
    private readonly clock: Clock,
  ) {}

  execute(month: MonthKey): CompanyLedgerMonthResponse {
    assertWithinHorizon(month, this.clock, this.translate);
    return monthViewOf(this.company, month, this.translate);
  }
}

interface MonthWriteDependencies {
  company: CompanyRepository;
  unitOfWork: UnitOfWork;
  sync: LedgerSync;
  translate: TranslateProvider;
  clock: Clock;
}

export class SaveCompanyMonthValues {
  constructor(private readonly deps: MonthWriteDependencies) {}

  execute(month: MonthKey, request: CompanyLedgerMonthRequest): CompanyLedgerMonthResponse {
    const { company, unitOfWork, sync, translate, clock } = this.deps;
    assertWithinHorizon(month, clock, translate);
    return unitOfWork.run(() => {
      const values = effectiveValuesOf(company, month, translate);
      const problem = validateLedgerMonthValues(request, {
        proLaboreConfirmed: values.proLaboreConfirmed,
        currentProLaboreCents: values.proLaboreCents,
        currentIrrfCents: values.irrfCents,
      });
      if (problem) throw refusal(problem, translate);
      company.saveMonth({
        ...values,
        dasRateBps: request.dasRateBps ?? values.dasRateBps,
        accountingCents: request.accountingCents ?? values.accountingCents,
        proLaboreCents: request.proLaboreCents ?? values.proLaboreCents,
        irrfCents: request.irrfCents ?? values.irrfCents,
      });
      sync.run();
      return monthViewOf(company, month, translate);
    });
  }
}

/** "Confirmar pró-labore": freezes the value shown (or the one typed), as on the accountant's payslip. */
export class ConfirmProLabore {
  constructor(private readonly deps: MonthWriteDependencies) {}

  execute(month: MonthKey, request: CompanyConfirmProLaboreRequest): CompanyLedgerMonthResponse {
    const { company, unitOfWork, sync, translate, clock } = this.deps;
    assertWithinHorizon(month, clock, translate);
    return unitOfWork.run(() => {
      const values = effectiveValuesOf(company, month, translate);
      const problem = validateProLaboreConfirmation(request, { alreadyConfirmed: values.proLaboreConfirmed });
      if (problem) throw refusal(problem, translate);
      company.saveMonth({
        ...values,
        proLaboreCents: request.proLaboreCents ?? values.proLaboreCents,
        proLaboreConfirmed: true,
      });
      sync.run();
      return monthViewOf(company, month, translate);
    });
  }
}

/** "Recalcular": the pending derived entries of the competência go back under the sync. */
export class RecalculateCompanyMonth {
  constructor(private readonly deps: MonthWriteDependencies) {}

  execute(month: MonthKey): CompanyLedgerMonthResponse {
    const { company, unitOfWork, sync, translate, clock } = this.deps;
    assertWithinHorizon(month, clock, translate);
    return unitOfWork.run(() => {
      effectiveValuesOf(company, month, translate);
      const entries = company.listEntries();
      for (const id of recalculationResets(entries, month)) {
        const entry = entries.find((candidate) => candidate.id === id);
        if (entry) company.updateEntry({ ...entry, adjusted: false, dismissed: false });
      }
      sync.run();
      return monthViewOf(company, month, translate);
    });
  }
}
