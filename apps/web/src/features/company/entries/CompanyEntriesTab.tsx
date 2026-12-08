import { usePreferences } from '@/shared/i18n/PreferencesProvider';

/** Placeholder: the Lançamentos tab (list, filters and entry sheet) replaces this file. */
export default function CompanyEntriesTab() {
  const { t } = usePreferences();
  return <h2 className="m-0 text-lg font-bold">{t('companyLedger.tabEntries')}</h2>;
}
