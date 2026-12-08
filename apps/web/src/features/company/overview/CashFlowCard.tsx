import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import type { CashFlowView } from './view-model';

export function CashFlowCard({ view, emptyText }: { view: CashFlowView; emptyText: string }) {
  const { t } = usePreferences();
  return (
    <section aria-labelledby="cash-flow-title" className="overflow-hidden rounded-[14px] border bg-card">
      <h2 id="cash-flow-title" className="m-0 px-5 pt-[18px] pb-3 text-base font-bold">
        {t('companyLedger.overview.cashFlowHeading')}
      </h2>
      {view.banner && (
        <p className="mx-5 mb-3 rounded-[10px] bg-expense-bg px-3.5 py-3 text-sm font-semibold text-expense">
          {view.banner}
        </p>
      )}
      {view.rows.length === 0 ? (
        <p className="m-0 border-t border-divider px-5 pt-[18px] pb-[22px] text-sm text-muted-foreground">
          {emptyText}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table aria-labelledby="cash-flow-title" className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="border-t border-divider text-[13px] text-muted-foreground">
                <th scope="col" className="px-5 py-2 font-semibold">
                  {t('companyLedger.columns.date')}
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  {t('companyLedger.columns.entry')}
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">
                  {t('companyLedger.columns.amount')}
                </th>
                <th scope="col" className="py-2 pr-5 text-right font-semibold">
                  {t('companyLedger.columns.projectedBalance')}
                </th>
              </tr>
            </thead>
            <tbody>
              {view.rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn('border-t border-divider', row.negative && 'bg-expense-bg text-expense')}
                >
                  <td className="px-5 py-2.5 font-mono text-[13px] whitespace-nowrap">{row.day}</td>
                  <td className={cn('py-2.5 pr-3 font-semibold')}>{row.description}</td>
                  <td
                    className={cn(
                      'py-2.5 pr-3 text-right font-mono text-sm font-semibold whitespace-nowrap',
                      row.tone,
                    )}
                  >
                    {row.value}
                  </td>
                  <td className="py-2.5 pr-5 text-right font-mono text-sm whitespace-nowrap">
                    {row.balance}
                    {row.negative && (
                      <span className="block font-sans text-xs font-semibold">
                        {t('companyLedger.overview.negativeRow')}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
