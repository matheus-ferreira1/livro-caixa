import { monthLabel, shiftMonth, todayIso, isMonthBefore, type MonthKey } from '@livro-caixa/domain';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Navigate } from 'react-router';
import { useCategories } from '@/features/settings/api';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { ArrowButton } from '@/shared/ArrowButton';
import { useCompanyMonth, useCompanySettings } from './api';
import { MonthValuesCard } from './components/MonthValuesCard';
import { RevenueCard } from './components/RevenueCard';
import { CostsCard, FatorRCard, GenerateBar, ResultCard } from './components/ResultCards';
import { initialCompetencia } from './view-model';

export function CompanyPage() {
  const { t } = usePreferences();
  const { data: settings } = useCompanySettings();
  const { data: categories } = useCategories();
  const [chosen, setChosen] = useState<MonthKey | null>(null);
  const month = chosen ?? initialCompetencia(todayIso(), settings?.firstMonth ?? null);
  const { data } = useCompanyMonth(month, settings?.enabled === true);

  if (!settings) return null;
  // The area is opt-in: while it is off the route leads nowhere.
  if (!settings.enabled) return <Navigate to="/visao-geral" replace />;

  const atFirstMonth = settings.firstMonth !== null && !isMonthBefore(settings.firstMonth, month);

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 pt-6 pb-10 sm:px-6 sm:pt-8 sm:pb-16">
      <div className="flex flex-col gap-3">
        <h1 className="m-0 text-[32px] font-bold tracking-[-0.02em]">{t('company.title')}</h1>
        <div className="flex items-center gap-2">
          <ArrowButton
            label={t('transactions.previousMonth')}
            disabled={atFirstMonth}
            onClick={() => setChosen(shiftMonth(month, -1))}
          >
            <ChevronLeft className="size-[18px]" aria-hidden="true" />
          </ArrowButton>
          <h2 className="m-0 min-w-0 text-center text-[clamp(20px,6vw,24px)] font-bold whitespace-nowrap sm:min-w-[220px]">
            {monthLabel(month, t)}
          </h2>
          <ArrowButton label={t('transactions.nextMonth')} onClick={() => setChosen(shiftMonth(month, 1))}>
            <ChevronRight className="size-[18px]" aria-hidden="true" />
          </ArrowButton>
        </div>
      </div>
      {data && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-6">
            <RevenueCard month={month} revenues={data.revenues} />
            <MonthValuesCard data={data} />
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <ResultCard data={data} />
            <FatorRCard data={data} />
            <CostsCard data={data} />
            <GenerateBar data={data} settings={settings} categories={categories ?? []} />
          </div>
        </div>
      )}
    </div>
  );
}
