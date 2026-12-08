import { isMonthBefore, monthLabel, shiftMonth, todayIso } from '@livro-caixa/domain';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ArrowButton } from '@/shared/ArrowButton';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { SummaryTiles } from '@/shared/SummaryTiles';
import { useCompanyOverview } from './overview/api';
import { CashChart } from './overview/CashChart';
import { CashFlowCard } from './overview/CashFlowCard';
import { UpcomingDuesCard } from './overview/UpcomingDuesCard';
import {
  cashFlowView,
  chartView,
  moreLink,
  nothingInMonth,
  overviewTiles,
  upcomingRows,
} from './overview/view-model';
import { useCompanyMonthParam } from './useCompanyMonthParam';
import { lastViewableMonth } from './view-model';

/** The Visão geral tab, built on the personal overview: tiles, upcoming dues, the month's cash flow and the chart. */
export function CompanyOverviewTab() {
  const l10n = usePreferences();
  const { t } = l10n;
  const { month, setMonth, firstMonth } = useCompanyMonthParam();
  const today = todayIso();
  const { data } = useCompanyOverview(month, today, firstMonth !== null);
  const atFirstMonth = firstMonth === null || !isMonthBefore(firstMonth, month);
  const atLastMonth = !isMonthBefore(month, lastViewableMonth());

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <ArrowButton
          label={t('transactions.previousMonth')}
          disabled={atFirstMonth}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <ChevronLeft className="size-[18px]" aria-hidden="true" />
        </ArrowButton>
        <h2 className="m-0 min-w-0 text-center text-[clamp(20px,6vw,24px)] font-bold whitespace-nowrap sm:min-w-[220px]">
          {monthLabel(month, t)}
        </h2>
        <ArrowButton
          label={t('transactions.nextMonth')}
          disabled={atLastMonth}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <ChevronRight className="size-[18px]" aria-hidden="true" />
        </ArrowButton>
      </div>
      {data && (
        <>
          <SummaryTiles tiles={overviewTiles(data, l10n)} />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <UpcomingDuesCard
              rows={upcomingRows(data.upcoming.items, today, l10n)}
              moreCount={data.upcoming.moreCount}
              moreHref={moreLink(month)}
            />
            <CashFlowCard view={cashFlowView(data, l10n)} emptyText={nothingInMonth(month, l10n)} />
          </div>
          <CashChart {...chartView(data.series, l10n)} />
        </>
      )}
    </div>
  );
}
