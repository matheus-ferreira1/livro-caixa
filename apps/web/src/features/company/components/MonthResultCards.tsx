import type { CompanyLedgerMonthResponse } from '@livro-caixa/domain';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import { derivedRowView, fatorRView } from '../view-model';
import { useRecalculateMonth } from '../api';

const cardClass = 'flex flex-col gap-3 rounded-[14px] border bg-card p-5';

interface Row {
  key: string;
  label: string;
  value: string;
  strong?: boolean;
  warning?: boolean;
}

function Rows({ rows }: { rows: Row[] }) {
  return (
    <dl className="m-0 flex flex-col">
      {rows.map(({ key, label, value, strong, warning }) => (
        <div
          key={key}
          className={cn(
            'flex items-center justify-between gap-3 border-b border-divider py-2.5 last:border-b-0',
            strong && 'font-bold',
            warning && 'text-pending',
          )}
        >
          <dt>{label}</dt>
          <dd className="m-0 font-mono">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MonthResultCard({ data }: { data: CompanyLedgerMonthResponse }) {
  const { t, money } = usePreferences();
  const { computed } = data;
  const rows: Row[] = [
    { key: 'revenue', label: t('company.revenue'), value: money.format(computed.revenueCents) },
    { key: 'das', label: t('company.das'), value: money.format(computed.dasCents) },
    {
      key: 'covered',
      label: t('companyLedger.month.resultCovered'),
      value: money.format(computed.coveredFixedCostsCents),
    },
    { key: 'dividends', label: t('company.dividends'), value: money.format(computed.dividendsCents) },
    { key: 'inss', label: t('company.inss'), value: money.format(computed.inssCents) },
    { key: 'net', label: t('company.netProLabore'), value: money.format(computed.netProLaboreCents) },
    {
      key: 'total',
      label: t('company.totalToPersonalAccount'),
      value: money.format(computed.toPersonalCents),
      strong: true,
    },
  ];
  if (computed.uncoveredFixedCostsCents > 0) {
    rows.push({
      key: 'uncovered',
      label: t('companyLedger.month.resultUncovered'),
      value: money.format(computed.uncoveredFixedCostsCents),
      warning: true,
    });
  }
  return (
    <section aria-labelledby="result-title" className={cardClass}>
      <h2 id="result-title" className="m-0 text-lg font-bold">
        {t('company.resultHeading')}
      </h2>
      <Rows rows={rows} />
      <p className="m-0 text-[13px] text-muted-foreground">{t('companyLedger.month.resultDividendsNote')}</p>
    </section>
  );
}

export function FatorRCard({ data }: { data: CompanyLedgerMonthResponse }) {
  const l10n = usePreferences();
  const { t } = l10n;
  const view = fatorRView(data.fatorR, data.month, l10n);
  return (
    <section aria-labelledby="fator-r-title" className={cardClass}>
      <h2 id="fator-r-title" className="m-0 text-lg font-bold">
        {t('companyLedger.fatorR.heading')}
      </h2>
      <Rows
        rows={[
          { key: 'month', label: t('companyLedger.fatorR.monthLabel'), value: view.monthValue },
          { key: 'projection', label: view.projectionLabel, value: view.projectionValue },
        ]}
      />
      {view.target && (
        <p className={cn('m-0 font-semibold', view.target.met ? 'text-income' : 'text-pending')}>
          {view.target.text}
        </p>
      )}
      <p className="m-0 text-[13px] text-muted-foreground">{t('companyLedger.fatorR.hint')}</p>
    </section>
  );
}

export function DerivedEntriesCard({ data }: { data: CompanyLedgerMonthResponse }) {
  const l10n = usePreferences();
  const { t } = l10n;
  const recalculate = useRecalculateMonth(data.month);
  return (
    <section aria-labelledby="derived-title" className={cardClass}>
      <h2 id="derived-title" className="m-0 text-lg font-bold">
        {t('companyLedger.month.entriesHeading')}
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-left">
          <thead>
            <tr className="text-[13px] text-muted-foreground">
              <th scope="col" className="py-2 pr-3 font-semibold">
                {t('companyLedger.columns.entry')}
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                {t('companyLedger.columns.dueDate')}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                {t('companyLedger.columns.amount')}
              </th>
              <th scope="col" className="py-2 pl-3 font-semibold">
                {t('companyLedger.columns.status')}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.entries.map((entry) => {
              const row = derivedRowView(entry, l10n);
              return (
                <tr key={row.id} className="border-t border-divider align-top">
                  <td className={cn('py-2.5 pr-3 font-semibold', row.removed && 'line-through')}>
                    {row.description}
                  </td>
                  <td className="px-3 py-2.5 font-mono">{row.dueDate}</td>
                  <td className={cn('px-3 py-2.5 text-right font-mono', row.removed && 'line-through')}>
                    {row.value}
                  </td>
                  <td className="py-2.5 pl-3">
                    <div className="flex flex-col items-start gap-1">
                      <span
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-[13px] font-semibold',
                          row.status.key === 'confirmed' && 'border-income-border bg-income-bg text-income',
                          row.status.key === 'pending' &&
                            'border-dashed border-pending-border bg-pending-bg text-pending',
                          row.status.key === 'removed' && 'text-muted-foreground',
                        )}
                      >
                        {row.status.label}
                      </span>
                      {row.marks.map((mark) => (
                        <span key={mark} className="text-[13px] text-muted-foreground">
                          {mark}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={recalculate.isPending}
          onClick={() => recalculate.mutate(undefined)}
          className="min-h-11 rounded-[10px] border border-input bg-card px-[18px] font-semibold text-ink hover:bg-accent disabled:opacity-60"
        >
          {t('companyLedger.month.recalculate')}
        </button>
        <p className="m-0 min-w-[240px] flex-1 text-[13px] text-muted-foreground">
          {t('companyLedger.month.recalculateHint')}
        </p>
      </div>
    </section>
  );
}
