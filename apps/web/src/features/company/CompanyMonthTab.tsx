import { isMonthBefore, monthLabel } from '@livro-caixa/domain';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ArrowButton } from '@/shared/ArrowButton';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { useCompanyMonth } from './api';
import { DerivedEntriesCard, FatorRCard, MonthResultCard } from './components/MonthResultCards';
import { MonthRevenueCard } from './components/MonthRevenueCard';
import { MonthValuesCard } from './components/MonthValuesCard';
import { useCompanyMonthParam } from './useCompanyMonthParam';
import { shiftMonth } from '@livro-caixa/domain';

/** The Competência tab: one month's invoices, values, result, Fator R and derived entries. */
export function CompanyMonthTab() {
  const { t } = usePreferences();
  const { month, setMonth, firstMonth } = useCompanyMonthParam();
  const { data } = useCompanyMonth(month, firstMonth !== null);
  const atFirstMonth = firstMonth === null || !isMonthBefore(firstMonth, month);
  const atLastMonth = data !== undefined && !isMonthBefore(month, data.lastMonth);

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
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-6">
            <MonthRevenueCard data={data} />
            <MonthValuesCard data={data} />
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <MonthResultCard data={data} />
            <FatorRCard data={data} />
            <DerivedEntriesCard data={data} />
          </div>
        </div>
      )}
    </div>
  );
}
