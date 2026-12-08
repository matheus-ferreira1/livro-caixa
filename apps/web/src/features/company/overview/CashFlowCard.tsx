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
        <div className="md:overflow-x-auto">
          {/* Below 768px every part of the table becomes a block, so a row is a small card and nothing scrolls sideways. */}
          <table
            aria-labelledby="cash-flow-title"
            className="w-full border-collapse text-left max-md:block md:min-w-[560px]"
          >
            <thead className="max-md:sr-only">
              <tr className="border-t border-divider text-[13px] text-muted-foreground">
                <th scope="col" className="px-5 py-2 font-semibold">
                  {t('companyLedger.columns.date')}
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  {t('companyLedger.columns.entry')}
                </th>
                <th scope="col" className="py-2 pr-6 text-right font-semibold">
                  {t('companyLedger.columns.amount')}
                </th>
                <th scope="col" className="py-2 pr-5 text-right font-semibold">
                  {t('companyLedger.columns.projectedBalance')}
                </th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {view.rows.map((row) => (
                <tr
                  key={row.id}
                  className={cn(
                    'border-t border-divider max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:px-5 max-md:py-2.5',
                    row.negative && 'bg-expense-bg text-expense',
                  )}
                >
                  <td className="font-mono text-[13px] whitespace-nowrap max-md:col-start-1 max-md:row-start-2 max-md:text-muted-foreground md:px-5 md:py-2.5">
                    {row.day}
                  </td>
                  <td className="font-semibold max-md:col-start-1 max-md:row-start-1 max-md:break-words md:py-2.5 md:pr-3">
                    {row.description}
                  </td>
                  <td
                    className={cn(
                      'text-right font-mono text-sm font-semibold whitespace-nowrap max-md:col-start-2 max-md:row-start-1 md:py-2.5 md:pr-6',
                      row.tone,
                    )}
                  >
                    {row.value}
                  </td>
                  <td className="text-right font-mono text-sm whitespace-nowrap max-md:col-start-2 max-md:row-start-2 max-md:text-[13px] md:py-2.5 md:pr-5">
                    <span className="md:hidden">{t('companyLedger.columns.projectedBalance')}: </span>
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
