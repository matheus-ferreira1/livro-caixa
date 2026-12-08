import {
  dateParts,
  defaultDateForMonth,
  isDerivedKind,
  type CompanyEntryResponse,
  type Localization,
  type ManualEntryKind,
  type MonthKey,
} from '@livro-caixa/domain';
import { kindLabelKey, shortDate } from '../view-model';

const PERSONAL_KINDS: readonly CompanyEntryResponse['kind'][] = ['pro_labore', 'dividendos'];

/** The sheet's fields as typed; the value stays text until it is submitted. */
export interface EntryDraft {
  kind: ManualEntryKind;
  issueDate: string;
  /** The receipt date of a faturamento, or the date of any other entry. */
  date: string;
  value: string;
  description: string;
  categoryId: string;
  confirmed: boolean;
}

export interface EntryRowView {
  id: string;
  day: string;
  weekday: string;
  /** "Emitida em dd/mm", only when the invoice was issued on another day than it was received. */
  issuedOn: string | null;
  /** The description, or the kind's name when a faturamento or an aporte has none. */
  description: string;
  marks: string[];
  /** Pró-labore and dividends whose personal receita was deleted. */
  canRecreatePersonal: boolean;
  kindLabel: string;
  kindText: string;
  kindBg: string;
  competencia: string;
  confirmed: boolean;
  statusLabel: string;
  valueLabel: string;
  valueText: string;
  derived: boolean;
}

const KIND_COLORS = {
  in: { text: 'text-income', bg: 'bg-income-bg' },
  out: { text: 'text-expense', bg: 'bg-expense-bg' },
  personal: { text: 'text-settlement', bg: 'bg-settlement-bg' },
} as const;

/** `mm/aaaa` of a competência. */
export const competenciaLabel = (month: MonthKey): string => {
  const [year = '', monthNumber = ''] = month.split('-');
  return `${monthNumber}/${year}`;
};

export function entryRowView(entry: CompanyEntryResponse, { t, money }: Localization): EntryRowView {
  const parts = dateParts(entry.date, t);
  const kindLabel = t(kindLabelKey(entry.kind));
  const colors = PERSONAL_KINDS.includes(entry.kind) ? KIND_COLORS.personal : KIND_COLORS[entry.direction];
  const marks: string[] = [];
  if (entry.adjusted) marks.push(t('companyLedger.marks.adjusted'));
  if (entry.plannedValueCents !== null)
    marks.push(t('companyLedger.marks.computedValue', money.format(entry.plannedValueCents)));
  if (entry.orphaned) marks.push(t('companyLedger.marks.orphaned'));
  if (entry.personal === 'missing') marks.push(t('companyLedger.marks.noPersonal'));
  if (entry.beforeOpening) marks.push(t('companyLedger.marks.outsideBalance'));
  const incoming = entry.direction === 'in';
  return {
    id: entry.id,
    day: `${parts.dd}/${parts.mm}`,
    weekday: parts.weekday,
    issuedOn:
      entry.issueDate !== null && entry.issueDate !== entry.date
        ? t('companyLedger.entries.issuedOn', shortDate(entry.issueDate))
        : null,
    description: entry.description || kindLabel,
    marks,
    canRecreatePersonal: entry.personal === 'missing',
    kindLabel,
    kindText: colors.text,
    kindBg: colors.bg,
    competencia: competenciaLabel(entry.month),
    confirmed: entry.confirmed,
    statusLabel: t(entry.confirmed ? 'companyLedger.status.confirmed' : 'companyLedger.status.pending'),
    valueLabel: `${incoming ? '+' : '−'} ${money.format(entry.valueCents)}`,
    valueText: incoming ? 'text-income' : 'text-expense',
    derived: isDerivedKind(entry.kind),
  };
}

/** A new entry starts as an unconfirmed faturamento dated today, or the month's first day when today is elsewhere. */
export function newEntryDraft(month: MonthKey, today: string): EntryDraft {
  const date = defaultDateForMonth(month, today);
  return {
    kind: 'faturamento',
    issueDate: date,
    date,
    value: '',
    description: '',
    categoryId: '',
    confirmed: false,
  };
}

export function entryDraftOf(
  entry: CompanyEntryResponse,
  { money }: Pick<Localization, 'money'>,
): EntryDraft {
  return {
    // A derived entry only edits date, value and description, so its kind never reaches the form.
    kind: entry.kind === 'faturamento' || entry.kind === 'aporte' ? entry.kind : 'despesa',
    issueDate: entry.issueDate ?? entry.date,
    date: entry.date,
    value: money.toInput(entry.valueCents),
    description: entry.description,
    categoryId: entry.categoryId ?? '',
    confirmed: entry.confirmed,
  };
}
