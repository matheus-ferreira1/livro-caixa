import { monthName, type MonthKey } from '../dates/dates';
import type { Translate } from '../i18n/translate';
import type { DerivedEntryKind } from './ledger';

/** What a generated description says; the sync stores the text in the instance language at creation. */
export interface DerivedDescriptionSpec {
  kind: DerivedEntryKind;
  complement: boolean;
  month: MonthKey;
}

export function derivedDescription(
  { kind, complement, month }: DerivedDescriptionSpec,
  t: Translate,
): string {
  const name = monthName(month, t);
  const year = month.slice(0, 4);
  switch (kind) {
    case 'das':
      return complement
        ? t('companyLedger.derived.dasComplement', name, year)
        : t('companyLedger.derived.das', name, year);
    case 'inss':
      return t('companyLedger.derived.inss', name, year);
    case 'irrf':
      return t('companyLedger.derived.irrf', name, year);
    case 'honorarios':
      return t('companyLedger.derived.accountingFee', name, year);
    case 'pro_labore':
      return t('company.proLaboreEntry', name, year);
    case 'dividendos':
      return t('company.dividendsEntry', name, year);
  }
}
