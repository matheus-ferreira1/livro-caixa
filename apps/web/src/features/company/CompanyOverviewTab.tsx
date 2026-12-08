import { relativeDue, todayIso, type CompanyOverviewResponse } from '@livro-caixa/domain';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/shared/api/client';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import { COMPANY_KEY } from './api';
import { useCompanyMonthParam } from './useCompanyMonthParam';
import { shortDate } from './view-model';

/** The Visão geral tab; for now only the upcoming dues, the tiles, cash flow and chart come in a later wave. */
export function CompanyOverviewTab() {
  const { t, money } = usePreferences();
  const { month } = useCompanyMonthParam();
  const today = todayIso();
  const { data } = useQuery({
    queryKey: [...COMPANY_KEY, 'overview', month, today],
    queryFn: () => apiFetch<CompanyOverviewResponse>(`/api/company/overview?month=${month}&today=${today}`),
  });
  const items = data?.upcoming.items ?? [];

  return (
    <section
      aria-labelledby="overview-title"
      className="flex flex-col gap-3 rounded-[14px] border bg-card p-5"
    >
      <h2 id="overview-title" className="m-0 text-lg font-bold">
        {t('companyLedger.overview.upcomingHeading')}
      </h2>
      {data && items.length === 0 && (
        <p className="m-0 text-muted-foreground">{t('companyLedger.overview.upcomingEmpty')}</p>
      )}
      <ul className="m-0 flex list-none flex-col p-0">
        {items.map((item) => {
          const due = relativeDue(item.date, today, t);
          return (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-divider py-2.5 last:border-b-0"
            >
              <div className="flex min-w-0 flex-col">
                <span className="font-semibold">{item.description}</span>
                <span className="text-[13px] text-muted-foreground">
                  <span
                    className={cn(
                      due.tone === 'late' && 'text-expense',
                      due.tone === 'soon' && 'text-pending',
                    )}
                  >
                    {due.label}
                  </span>{' '}
                  · {shortDate(item.date)}
                </span>
              </div>
              <span className="font-mono font-semibold whitespace-nowrap">
                {money.format(item.valueCents)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
