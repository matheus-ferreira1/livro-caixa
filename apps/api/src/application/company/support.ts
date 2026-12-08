import {
  derivedEntryStatuses,
  isMonthBefore,
  isTooFarAhead,
  isTooFarBehind,
  monthOf,
  openingOf,
  planOf,
  shiftMonth,
  toEntryResponse,
  type CompanyEntryResponse,
  type CompanyLedgerSettings,
  type LedgerSnapshot,
  type MessageKey,
  type MonthKey,
} from '@livro-caixa/domain';
import { ApplicationError, type ApplicationErrorCode } from '../errors';
import type { Clock, CompanyRepository, TranslateProvider } from '../ports';

/** The refusals that are a conflict with the stored state; every other refusal is a bad value. */
const CONFLICT_PROBLEMS: readonly MessageKey[] = [
  'companyLedger.api.proLaboreAlreadyConfirmed',
  'companyLedger.api.personalAlreadyExists',
];

/** Turns the reason a domain validator gives into the HTTP error, in the instance language. */
export function refusal(problem: MessageKey, translate: TranslateProvider): ApplicationError {
  const code: ApplicationErrorCode = CONFLICT_PROBLEMS.includes(problem) ? 'conflict' : 'validation_error';
  const text = (translate() as (key: MessageKey) => string)(problem);
  return new ApplicationError(code, text);
}

/**
 * The server has no time zone of its own: "today" always comes from the client. A client up to a day ahead
 * of UTC is already in the next month near month end, so the horizon starts one month later than UTC's.
 */
const CLIENT_CLOCK_SLACK_MONTHS = 1;

/** The sync stores every competência from the first to the one asked for, so a month far off is refused at the boundary. */
export function assertWithinHorizon(month: MonthKey, clock: Clock, translate: TranslateProvider): void {
  const currentMonth = shiftMonth(monthOf(new Date(clock.now()).toISOString()), CLIENT_CLOCK_SLACK_MONTHS);
  if (isTooFarAhead(month, currentMonth)) {
    throw new ApplicationError('validation_error', translate()('companyLedger.errors.tooFarAhead'));
  }
  if (isTooFarBehind(month, currentMonth)) {
    throw new ApplicationError('validation_error', translate()('companyLedger.errors.tooFarBehind'));
  }
}

export const snapshotOf = (company: CompanyRepository): LedgerSnapshot => ({
  settings: company.getSettings(),
  months: company.listMonths(),
  entries: company.listEntries(),
});

/** The first competência anchors every company calculation, so reads and the sync need it. */
export function requireFirstMonth(settings: CompanyLedgerSettings, translate: TranslateProvider): MonthKey {
  if (settings.firstMonth === null) {
    throw new ApplicationError('validation_error', translate()('company.firstMonthRequired'));
  }
  return settings.firstMonth;
}

export function assertNotBeforeFirst(
  month: MonthKey,
  firstMonth: MonthKey,
  translate: TranslateProvider,
): void {
  if (isMonthBefore(month, firstMonth)) {
    throw new ApplicationError('validation_error', translate()('company.monthBeforeFirst'));
  }
}

/** The entry as the API shows it, with the plan's value next to a confirmed or adjusted derived one. */
export function entryResponseOf(company: CompanyRepository, id: string): CompanyEntryResponse {
  const snapshot = snapshotOf(company);
  const entry = snapshot.entries.find((candidate) => candidate.id === id);
  if (!entry) throw new Error(`The company entry ${id} disappeared`);
  const statuses = derivedEntryStatuses(snapshot.entries, planOf(snapshot).entries);
  return toEntryResponse(entry, statuses.get(id), openingOf(snapshot.settings));
}
