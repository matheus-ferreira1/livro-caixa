import {
  MAX_DAS_RATE_BPS,
  MAX_MONTHS_AHEAD,
  isMonthBefore,
  isMonthKey,
  monthLabel,
  monthOf,
  todayIso,
  shiftMonth,
  type CompanyEntryResponse,
  type CompanyFatorRResponse,
  type CompanyLedgerMonthRequest,
  type CompanyLedgerMonthResponse,
  type CompanyLedgerSettingsRequest,
  type CompanyLedgerSettingsResponse,
  type Localization,
  type MessageKey,
  type MonthKey,
  type ProLaboreSuggestionReasonResponse,
} from '@livro-caixa/domain';

type Money = Localization['money'];

const PERCENT_SIGNS = /%/g;
const BASIS_POINTS_PER_UNIT = 10_000;

/**
 * A rate is typed as a percentage ("6,00") and stored in basis points (600): the same two decimals
 * as money, so the currency's number format reads and writes it.
 */
export const parseRateBps = (text: string, money: Money): number | null =>
  money.parse(text.replace(PERCENT_SIGNS, ''));

export const rateText = (bps: number, money: Money): string => money.toInput(bps);

/** The Configurações fields as typed; the saved settings never hold half-typed text. */
export interface SettingsDraft {
  firstMonth: string;
  minimumWage: string;
  initialMonths: string;
  dasRate: string;
  accounting: string;
  proLaboreCategoryId: string;
  dividendsCategoryId: string;
  openingBalance: string;
  openingBalanceDate: string;
  proLaboreDay: string;
  accountingDay: string;
  dividendsDelayDays: string;
}

export const settingsDraftOf = (settings: CompanyLedgerSettingsResponse, money: Money): SettingsDraft => ({
  firstMonth: settings.firstMonth ?? '',
  minimumWage: money.toInput(settings.minimumWageCents),
  initialMonths: String(settings.initialMonths),
  dasRate: rateText(settings.dasRateBps, money),
  accounting: money.toInput(settings.accountingCents),
  proLaboreCategoryId: settings.proLaboreCategoryId ?? '',
  dividendsCategoryId: settings.dividendsCategoryId ?? '',
  openingBalance: money.toInput(settings.openingBalanceCents),
  openingBalanceDate: settings.openingBalanceDate ?? '',
  proLaboreDay: String(settings.proLaboreDay),
  accountingDay: String(settings.accountingDay),
  dividendsDelayDays: String(settings.dividendsDelayDays),
});

const orNaN = (value: number | null): number => value ?? Number.NaN;

const wholeNumber = (text: string): number => (text.trim() === '' ? Number.NaN : Number(text));

/** What the draft would save; an unreadable number is NaN, which the domain validation refuses. */
export function settingsFromDraft(
  draft: SettingsDraft,
  saved: CompanyLedgerSettingsResponse,
  money: Money,
): CompanyLedgerSettingsResponse {
  return {
    enabled: saved.enabled,
    firstMonth: draft.firstMonth === '' ? null : draft.firstMonth,
    minimumWageCents: orNaN(money.parse(draft.minimumWage)),
    initialMonths: wholeNumber(draft.initialMonths),
    dasRateBps: orNaN(parseRateBps(draft.dasRate, money)),
    accountingCents: orNaN(money.parse(draft.accounting)),
    proLaboreCategoryId: draft.proLaboreCategoryId === '' ? null : draft.proLaboreCategoryId,
    dividendsCategoryId: draft.dividendsCategoryId === '' ? null : draft.dividendsCategoryId,
    openingBalanceCents: orNaN(money.parseSigned(draft.openingBalance)),
    openingBalanceDate: draft.openingBalanceDate === '' ? null : draft.openingBalanceDate,
    proLaboreDay: wholeNumber(draft.proLaboreDay),
    accountingDay: wholeNumber(draft.accountingDay),
    dividendsDelayDays: wholeNumber(draft.dividendsDelayDays),
  };
}

/** Each section saves only its own fields, so `enabled` is never part of this. The key order is fixed for comparing. */
export const settingsRequestOf = (settings: CompanyLedgerSettingsResponse): CompanyLedgerSettingsRequest => ({
  firstMonth: settings.firstMonth,
  minimumWageCents: settings.minimumWageCents,
  initialMonths: settings.initialMonths,
  dasRateBps: settings.dasRateBps,
  accountingCents: settings.accountingCents,
  proLaboreCategoryId: settings.proLaboreCategoryId,
  dividendsCategoryId: settings.dividendsCategoryId,
  openingBalanceCents: settings.openingBalanceCents,
  openingBalanceDate: settings.openingBalanceDate,
  proLaboreDay: settings.proLaboreDay,
  accountingDay: settings.accountingDay,
  dividendsDelayDays: settings.dividendsDelayDays,
});

export const isSettingsSaved = (
  parsed: CompanyLedgerSettingsResponse,
  saved: CompanyLedgerSettingsResponse,
): boolean => JSON.stringify(settingsRequestOf(parsed)) === JSON.stringify(settingsRequestOf(saved));

/** The month's fields as typed. The pró-labore starts at the suggestion until it is confirmed. */
export interface MonthDraft {
  dasRate: string;
  accounting: string;
  proLabore: string;
  irrf: string;
}

export function monthDraftOf(data: CompanyLedgerMonthResponse, money: Money): MonthDraft {
  const { values, suggestion } = data;
  return {
    dasRate: rateText(values.dasRateBps, money),
    accounting: money.toInput(values.accountingCents),
    proLabore: money.toInput(values.proLaboreConfirmed ? values.proLaboreCents : suggestion.proLaboreCents),
    irrf: money.toInput(values.irrfCents),
  };
}

export type ParsedMonthValues =
  { ok: true; request: CompanyLedgerMonthRequest } | { ok: false; message: MessageKey };

/**
 * What "Salvar valores" sends. Before the confirmation only the rate and the fee go: the pró-labore
 * field is sent by "Confirmar pró-labore", and the IRRF is not editable yet.
 */
export function monthValuesRequest(
  draft: MonthDraft,
  proLaboreConfirmed: boolean,
  money: Money,
): ParsedMonthValues {
  const dasRateBps = parseRateBps(draft.dasRate, money);
  if (dasRateBps === null) return { ok: false, message: 'company.invalidValue' };
  if (dasRateBps > MAX_DAS_RATE_BPS) return { ok: false, message: 'company.dasRateRange' };
  const accountingCents = money.parse(draft.accounting);
  if (accountingCents === null) return { ok: false, message: 'company.invalidValue' };
  if (!proLaboreConfirmed) return { ok: true, request: { dasRateBps, accountingCents } };
  const proLaboreCents = money.parse(draft.proLabore);
  const irrfCents = draft.irrf.trim() === '' ? 0 : money.parse(draft.irrf);
  if (proLaboreCents === null || irrfCents === null) return { ok: false, message: 'company.invalidValue' };
  return { ok: true, request: { dasRateBps, accountingCents, proLaboreCents, irrfCents } };
}

export function suggestionHintKey(reason: ProLaboreSuggestionReasonResponse): MessageKey {
  if (reason === 'initial') return 'company.initialMonthsHint';
  if (reason === 'factor') return 'company.suggestionHint';
  return 'companyLedger.month.factorHint';
}

export interface FatorRView {
  monthValue: string;
  projectionLabel: string;
  projectionValue: string;
  /** Null when both ratios are "—". */
  target: { text: string; met: boolean } | null;
}

/** The projection is the Fator R of the month after the viewed one. */
export function fatorRView(fatorR: CompanyFatorRResponse, month: MonthKey, l10n: Localization): FatorRView {
  const { t, money } = l10n;
  const percent = (bps: number | null) =>
    bps === null ? t('company.fatorREmpty') : money.formatPercent(bps / BASIS_POINTS_PER_UNIT);
  const nextMonth = shiftMonth(month, 1);
  const projectionOnly = fatorR.monthBps === null;
  const targetKeys: Record<'met' | 'below', MessageKey> = projectionOnly
    ? { met: 'companyLedger.fatorR.projectionMet', below: 'companyLedger.fatorR.projectionBelow' }
    : { met: 'company.fatorRMet', below: 'company.fatorRBelow' };
  return {
    monthValue: percent(fatorR.monthBps),
    projectionLabel: t('companyLedger.fatorR.projection', monthLabel(nextMonth, t)),
    projectionValue: percent(fatorR.projectedBps),
    target:
      fatorR.met === null
        ? null
        : { text: t(fatorR.met ? targetKeys.met : targetKeys.below), met: fatorR.met },
  };
}

const KIND_LABELS: Record<CompanyEntryResponse['kind'], MessageKey> = {
  faturamento: 'companyLedger.kind.revenue',
  aporte: 'companyLedger.kind.contribution',
  despesa: 'companyLedger.kind.expense',
  das: 'companyLedger.kind.das',
  inss: 'companyLedger.kind.inss',
  irrf: 'companyLedger.kind.irrf',
  honorarios: 'companyLedger.kind.accountingFee',
  pro_labore: 'companyLedger.kind.proLabore',
  dividendos: 'companyLedger.kind.dividends',
};

export const kindLabelKey = (kind: CompanyEntryResponse['kind']): MessageKey => KIND_LABELS[kind];

export type DerivedStatus = 'pending' | 'confirmed' | 'removed';

export interface DerivedRowView {
  id: string;
  description: string;
  dueDate: string;
  value: string;
  status: { key: DerivedStatus; label: string };
  /** "Ajustado", "Valor calculado: …" and "Nota excluída". */
  marks: string[];
  removed: boolean;
}

export function derivedRowView(entry: CompanyEntryResponse, { t, money }: Localization): DerivedRowView {
  const status: DerivedStatus = entry.dismissed ? 'removed' : entry.confirmed ? 'confirmed' : 'pending';
  const marks: string[] = [];
  if (entry.adjusted) marks.push(t('companyLedger.marks.adjusted'));
  if (entry.plannedValueCents !== null)
    marks.push(t('companyLedger.marks.computedValue', money.format(entry.plannedValueCents)));
  if (entry.orphaned) marks.push(t('companyLedger.marks.orphaned'));
  return {
    id: entry.id,
    description: entry.description,
    dueDate: shortDate(entry.date),
    value: money.format(entry.valueCents),
    status: { key: status, label: t(`companyLedger.status.${status}`) },
    marks,
    removed: entry.dismissed,
  };
}

/** `dd/mm` of a calendar date, without going through `Date` (which would read it as UTC). */
export function shortDate(date: string): string {
  const [, month = '', day = ''] = date.split('-');
  return `${day}/${month}`;
}

/** The competência the area opens on: this month, but never before the first one. */
export function initialCompetencia(today: string, firstMonth: MonthKey | null): MonthKey {
  const current = monthOf(today);
  return firstMonth !== null && isMonthBefore(current, firstMonth) ? firstMonth : current;
}

/** The API refuses a competência past this one, so a linked month beyond it shows this one instead. */
export const lastViewableMonth = (): MonthKey => shiftMonth(monthOf(todayIso()), MAX_MONTHS_AHEAD);

/** The month limited to the first competência and to the API horizon. */
export function clampMonth(month: MonthKey, firstMonth: MonthKey | null): MonthKey {
  const afterFirst = firstMonth !== null && isMonthBefore(month, firstMonth) ? firstMonth : month;
  return isMonthBefore(lastViewableMonth(), afterFirst) ? lastViewableMonth() : afterFirst;
}

/** The `mes` search parameter, when it is a valid month. */
export const monthParam = (value: string | null): MonthKey | null =>
  value !== null && isMonthKey(value) ? value : null;

/** The link that opens Lançamentos on the sheet "Novo lançamento" as a faturamento issued in the month. */
export const newRevenueLink = (month: MonthKey): string =>
  `/empresa/lancamentos?mes=${month}&novo=faturamento`;

export const editEntryLink = (month: MonthKey, id: string): string =>
  `/empresa/lancamentos?mes=${month}&editar=${id}`;

/**
 * A form synced with the server keeps what the user changed since the last answer: only the fields
 * still equal to the previous server values take the new ones.
 */
export function mergeUntouched<Draft extends object>(current: Draft, previous: Draft, next: Draft): Draft {
  const entries = (Object.keys(next) as (keyof Draft)[]).map((field) => [
    field,
    current[field] === previous[field] ? next[field] : current[field],
  ]);
  return Object.fromEntries(entries) as Draft;
}
