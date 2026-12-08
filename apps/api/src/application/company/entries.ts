import { randomUUID } from 'node:crypto';
import {
  adjustedAfterEdit,
  decideRecreate,
  monthOf,
  openingDateOf,
  validateDerivedEntryInput,
  MAX_MONTH_REVENUE_CENTS,
  validateEntryDeletion,
  validateEntryInput,
  type CompanyEntry,
  type CompanyEntryKind,
  type CompanyEntryRequest,
  type CompanyEntryResponse,
  type ManualEntryKind,
} from '@livro-caixa/domain';
import { ApplicationError } from '../errors';
import type { Clock, CompanyRepository, TranslateProvider, UnitOfWork } from '../ports';
import { assertWithinHorizon, entryResponseOf, refusal, requireFirstMonth } from './support';
import type { LedgerSync } from './sync';

/** An entry keeps the date it already has, so the opening-date rule only applies to a date that changes. */
const NO_OPENING_DATE = '0000-01-01';

/** What `PUT /api/company/entries/:id` carries: a manual entry's full body, or a derived entry's three fields. */
export interface CompanyEntryUpdate {
  kind?: CompanyEntryKind;
  date: string;
  issueDate?: string | null;
  valueCents: number;
  description: string;
  categoryId?: string | null;
  confirmed?: boolean;
}

export interface CompanyWriteDependencies {
  company: CompanyRepository;
  unitOfWork: UnitOfWork;
  sync: LedgerSync;
  translate: TranslateProvider;
  clock: Clock;
}

/** A dismissed derived entry is hidden, so asking for it by id is the same as asking for a missing one. */
function findVisibleEntry(
  company: CompanyRepository,
  id: string,
  translate: TranslateProvider,
): CompanyEntry {
  const entry = company.findEntry(id);
  if (!entry || entry.dismissed) {
    throw new ApplicationError('not_found', translate()('transaction.notFound'));
  }
  return entry;
}

/** The DAS is revenue times a rate, so a competência's total is capped across all of its faturamentos. */
function assertRevenueWithinCap(
  company: CompanyRepository,
  month: string,
  valueCents: number,
  ownId: string | null,
  translate: TranslateProvider,
): void {
  const others = company
    .listEntries()
    .filter((entry) => entry.kind === 'faturamento' && entry.month === month && entry.id !== ownId)
    .reduce((sum, entry) => sum + entry.valueCents, 0);
  if (others + valueCents > MAX_MONTH_REVENUE_CENTS) {
    throw new ApplicationError('validation_error', translate()('company.invalidValue'));
  }
}

function validatedManualFields(
  { company, translate, clock }: CompanyWriteDependencies,
  kind: ManualEntryKind,
  request: Omit<CompanyEntryUpdate, 'kind'>,
  existing: CompanyEntry | null,
) {
  const settings = company.getSettings();
  const fields = {
    kind,
    date: request.date,
    issueDate: kind === 'faturamento' ? (request.issueDate ?? null) : null,
    valueCents: request.valueCents,
    description: request.description.trim(),
    categoryId: kind === 'despesa' ? (request.categoryId ?? null) : null,
  };
  const problem = validateEntryInput(fields, {
    firstMonth: requireFirstMonth(settings, translate),
    openingDate: existing?.date === fields.date ? NO_OPENING_DATE : openingDateOf(settings),
    expenseCategoryIds: company.listCategories().map((category) => category.id),
  });
  if (problem) throw refusal(problem, translate);
  if (existing?.date !== fields.date) assertWithinHorizon(monthOf(fields.date), clock, translate);
  if (fields.issueDate !== null && existing?.issueDate !== fields.issueDate) {
    assertWithinHorizon(monthOf(fields.issueDate), clock, translate);
  }
  const month = monthOf(kind === 'faturamento' ? (fields.issueDate ?? '') : fields.date);
  if (kind === 'faturamento')
    assertRevenueWithinCap(company, month, fields.valueCents, existing?.id ?? null, translate);
  return { ...fields, month };
}

export class CreateCompanyEntry {
  constructor(
    private readonly deps: CompanyWriteDependencies,
    private readonly newId: () => string = randomUUID,
  ) {}

  execute(request: CompanyEntryRequest): CompanyEntryResponse {
    const { company, unitOfWork, sync } = this.deps;
    return unitOfWork.run(() => {
      const fields = validatedManualFields(this.deps, request.kind, request, null);
      const entry: CompanyEntry = {
        ...fields,
        id: this.newId(),
        confirmed: request.confirmed,
        derived: false,
        complement: false,
        revenueId: null,
        adjusted: false,
        dismissed: false,
        personalTransactionId: null,
        personalSyncedCents: null,
        personalSyncedDate: null,
        personalConfirmedBySync: false,
        createdAt: this.deps.clock.now(),
      };
      company.insertEntry(entry);
      sync.run();
      return entryResponseOf(company, entry.id);
    });
  }
}

export class UpdateCompanyEntry {
  constructor(private readonly deps: CompanyWriteDependencies) {}

  execute(id: string, request: CompanyEntryUpdate): CompanyEntryResponse {
    const { company, unitOfWork, sync, translate } = this.deps;
    return unitOfWork.run(() => {
      const entry = findVisibleEntry(company, id, translate);
      const updated = entry.derived ? this.editDerived(entry, request) : this.editManual(entry, request);
      company.updateEntry(updated);
      sync.run();
      return entryResponseOf(company, id);
    });
  }

  /** Editing a pending derived entry by hand takes it out of the sync until "Recalcular". */
  private editDerived(entry: CompanyEntry, request: CompanyEntryUpdate): CompanyEntry {
    const { translate } = this.deps;
    const changesMore =
      (request.kind !== undefined && request.kind !== entry.kind) ||
      (request.categoryId ?? null) !== null ||
      (request.issueDate ?? null) !== null ||
      (request.confirmed !== undefined && request.confirmed !== entry.confirmed);
    if (changesMore) {
      throw new ApplicationError('validation_error', translate()('companyLedger.api.derivedOnlyEditable'));
    }
    const problem = validateDerivedEntryInput(
      request,
      request.date === entry.date ? undefined : openingDateOf(this.deps.company.getSettings()),
    );
    if (problem) throw refusal(problem, translate);
    if (request.date !== entry.date) assertWithinHorizon(monthOf(request.date), this.deps.clock, translate);
    return {
      ...entry,
      date: request.date,
      valueCents: request.valueCents,
      description: request.description.trim(),
      adjusted: adjustedAfterEdit(entry),
    };
  }

  private editManual(entry: CompanyEntry, request: CompanyEntryUpdate): CompanyEntry {
    if (request.kind !== undefined && request.kind !== entry.kind) {
      throw new ApplicationError('validation_error', this.deps.translate()('api.invalidData'));
    }
    const kind = entry.kind as ManualEntryKind;
    return {
      ...entry,
      ...validatedManualFields(this.deps, kind, request, entry),
      confirmed: request.confirmed ?? entry.confirmed,
    };
  }
}

export class DeleteCompanyEntry {
  constructor(private readonly deps: CompanyWriteDependencies) {}

  /** A pending derived entry is dismissed, not removed, so the sync does not create it again. */
  execute(id: string): void {
    const { company, unitOfWork, sync, translate } = this.deps;
    unitOfWork.run(() => {
      const entry = findVisibleEntry(company, id, translate);
      const problem = validateEntryDeletion(entry);
      if (problem) throw refusal(problem, translate);
      if (entry.derived) {
        company.updateEntry({ ...sync.release(entry), dismissed: true });
      } else {
        company.deleteEntry(id);
      }
      sync.run();
    });
  }
}

export class SetCompanyEntryConfirmed {
  constructor(private readonly deps: CompanyWriteDependencies) {}

  execute(id: string, confirmed: boolean): CompanyEntryResponse {
    const { company, unitOfWork, sync, translate } = this.deps;
    return unitOfWork.run(() => {
      const entry = findVisibleEntry(company, id, translate);
      company.updateEntry(sync.propagateConfirmation(entry, confirmed));
      sync.run();
      return entryResponseOf(company, id);
    });
  }
}

/** "Recriar na PF": a new pending receita for a pró-labore or dividend whose receita was deleted. */
export class RecreatePersonalReceita {
  constructor(private readonly deps: CompanyWriteDependencies) {}

  execute(id: string): CompanyEntryResponse {
    const { company, unitOfWork, sync, translate } = this.deps;
    return unitOfWork.run(() => {
      const entry = findVisibleEntry(company, id, translate);
      const decision = decideRecreate(entry);
      if ('problem' in decision) throw refusal(decision.problem, translate);
      company.updateEntry(sync.linkNewReceita(entry, company.getSettings()));
      return entryResponseOf(company, id);
    });
  }
}
