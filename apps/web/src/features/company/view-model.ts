import {
  isMonthBefore,
  monthOf,
  validateGenerate,
  type Category,
  type CompanyMonth,
  type CompanyMonthConfirmedRequest,
  type CompanyMonthResult,
  type CompanySettings,
  type CompanySettingsRequest,
  type FatorR,
  type Localization,
  type MessageKey,
  type MonthKey,
  type MonthValuesInput,
  type ProLaboreSuggestionReason,
} from '@livro-caixa/domain';

type Money = Localization['money'];

const PERCENT_SIGNS = /%/g;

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
}

export const settingsDraftOf = (settings: CompanySettings, money: Money): SettingsDraft => ({
  firstMonth: settings.firstMonth ?? '',
  minimumWage: money.toInput(settings.minimumWageCents),
  initialMonths: String(settings.initialMonths),
  dasRate: rateText(settings.dasRateBps, money),
  accounting: money.toInput(settings.accountingCents),
  proLaboreCategoryId: settings.proLaboreCategoryId ?? '',
  dividendsCategoryId: settings.dividendsCategoryId ?? '',
});

const orNaN = (value: number | null): number => value ?? Number.NaN;

/** What the draft would save; an unreadable number is NaN, which the domain validation refuses. */
export function settingsFromDraft(
  draft: SettingsDraft,
  saved: CompanySettings,
  money: Money,
): CompanySettings {
  return {
    enabled: saved.enabled,
    firstMonth: draft.firstMonth === '' ? null : draft.firstMonth,
    minimumWageCents: orNaN(money.parse(draft.minimumWage)),
    initialMonths: draft.initialMonths.trim() === '' ? Number.NaN : Number(draft.initialMonths),
    dasRateBps: orNaN(parseRateBps(draft.dasRate, money)),
    accountingCents: orNaN(money.parse(draft.accounting)),
    proLaboreCategoryId: draft.proLaboreCategoryId === '' ? null : draft.proLaboreCategoryId,
    dividendsCategoryId: draft.dividendsCategoryId === '' ? null : draft.dividendsCategoryId,
  };
}

/** Each section saves only its own fields, so `enabled` is never part of this. */
export const settingsRequestOf = ({
  enabled: _enabled,
  ...fields
}: CompanySettings): CompanySettingsRequest => fields;

export const isSettingsSaved = (parsed: CompanySettings, saved: CompanySettings): boolean =>
  JSON.stringify(settingsRequestOf(parsed)) === JSON.stringify(settingsRequestOf(saved));

export interface MonthDraft {
  dasRate: string;
  accounting: string;
  proLabore: string;
  irrf: string;
  receiptDate: string;
}

export const monthDraftOf = (values: CompanyMonth, money: Money): MonthDraft => ({
  dasRate: rateText(values.dasRateBps, money),
  accounting: money.toInput(values.accountingCents),
  proLabore: money.toInput(values.proLaboreCents),
  irrf: money.toInput(values.irrfCents),
  receiptDate: values.receiptDate,
});

/** A blank IRRF is zero, since it is optional; any other amount that is not one stays null. */
export const monthValuesOf = (draft: MonthDraft, money: Money): MonthValuesInput => ({
  dasRateBps: parseRateBps(draft.dasRate, money),
  accountingCents: money.parse(draft.accounting),
  proLaboreCents: money.parse(draft.proLabore),
  irrfCents: draft.irrf.trim() === '' ? 0 : money.parse(draft.irrf),
  receiptDate: draft.receiptDate,
});

export function suggestionHintKey(reason: ProLaboreSuggestionReason): MessageKey {
  if (reason === 'initialMonths') return 'company.initialMonthsHint';
  if (reason === 'fatorR') return 'company.suggestionHint';
  return 'company.settingsMinimumWage';
}

export interface ResultRow {
  key: string;
  label: string;
  value: string;
  /** The shortfall that replaces the dividends. */
  warning?: boolean;
  strong?: boolean;
}

export function resultRows(result: CompanyMonthResult, { t, money }: Localization): ResultRow[] {
  const remainder: ResultRow =
    result.shortfallCents > 0
      ? {
          key: 'shortfall',
          label: t('company.amountToCover'),
          value: money.format(result.shortfallCents),
          warning: true,
        }
      : { key: 'dividends', label: t('company.dividends'), value: money.format(result.dividendsCents) };
  return [
    { key: 'revenue', label: t('company.revenue'), value: money.format(result.revenueCents) },
    { key: 'das', label: t('company.das'), value: money.format(result.dasCents) },
    { key: 'inss', label: t('company.inss'), value: money.format(result.inssCents) },
    { key: 'net', label: t('company.netProLabore'), value: money.format(result.netProLaboreCents) },
    remainder,
    {
      key: 'total',
      label: t('company.totalToPersonalAccount'),
      value: money.format(result.totalToPersonalCents),
      strong: true,
    },
  ];
}

export interface FatorRViewModel {
  ratio: string;
  /** Null while there is no revenue to compare with. */
  target: string | null;
  met: boolean;
}

export function fatorRView(fatorR: FatorR, { t, money }: Localization): FatorRViewModel {
  if (fatorR.ratio === null) return { ratio: t('company.fatorREmpty'), target: null, met: false };
  return {
    ratio: money.formatPercent(fatorR.ratio),
    target: t(fatorR.met ? 'company.fatorRMet' : 'company.fatorRBelow'),
    met: fatorR.met,
  };
}

export interface CostRow {
  flag: keyof CompanyMonthConfirmedRequest;
  label: string;
  amount: string;
  confirmed: boolean;
}

export function costRows(
  values: CompanyMonth,
  result: CompanyMonthResult,
  { t, money }: Localization,
): CostRow[] {
  const rows: CostRow[] = [
    {
      flag: 'dasConfirmed',
      label: t('company.das'),
      amount: money.format(result.dasCents),
      confirmed: values.dasConfirmed,
    },
    {
      flag: 'inssConfirmed',
      label: t('company.inss'),
      amount: money.format(result.inssCents),
      confirmed: values.inssConfirmed,
    },
  ];
  if (values.irrfCents > 0) {
    rows.push({
      flag: 'irrfConfirmed',
      label: t('company.irrf'),
      amount: money.format(values.irrfCents),
      confirmed: values.irrfConfirmed,
    });
  }
  rows.push({
    flag: 'accountingConfirmed',
    label: t('company.accountingFee'),
    amount: money.format(values.accountingCents),
    confirmed: values.accountingConfirmed,
  });
  return rows;
}

/** The competência the page opens on: this month, but never before the company's first one. */
export function initialCompetencia(today: string, firstMonth: MonthKey | null): MonthKey {
  const current = monthOf(today);
  return firstMonth !== null && isMonthBefore(current, firstMonth) ? firstMonth : current;
}

export type GenerateState =
  { kind: 'ready' } | { kind: 'generated'; label: string } | { kind: 'blocked'; reason: string };

interface GenerateInput {
  settings: CompanySettings;
  categories: readonly Category[];
  values: CompanyMonth;
  result: CompanyMonthResult;
}

export function generateState(
  { settings, categories, values, result }: GenerateInput,
  { t, language }: Localization,
): GenerateState {
  if (values.generatedAt !== null) {
    const date = new Date(values.generatedAt).toLocaleDateString(language, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    return { kind: 'generated', label: t('company.generatedOn', date) };
  }
  const problem = validateGenerate({
    settings,
    categories,
    month: values,
    netProLaboreCents: result.netProLaboreCents,
    dividendsCents: result.dividendsCents,
  });
  return problem === null ? { kind: 'ready' } : { kind: 'blocked', reason: t(problem) };
}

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
