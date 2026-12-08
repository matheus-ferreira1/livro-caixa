import { usePreferences } from '@/shared/i18n/PreferencesProvider';

/** The Visão geral tab; its tiles, due dates, cash flow and chart come in a later wave. */
export function CompanyOverviewTab() {
  const { t } = usePreferences();
  return (
    <section
      aria-labelledby="overview-title"
      className="flex flex-col gap-3 rounded-[14px] border bg-card p-5"
    >
      <h2 id="overview-title" className="m-0 text-lg font-bold">
        {t('companyLedger.overview.upcomingHeading')}
      </h2>
      <p className="m-0 text-muted-foreground">{t('companyLedger.overview.upcomingEmpty')}</p>
    </section>
  );
}
