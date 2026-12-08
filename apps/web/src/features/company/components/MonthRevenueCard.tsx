import { monthLabel, type CompanyLedgerMonthResponse } from '@livro-caixa/domain';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import { useDeleteCompanyEntry } from '../api';
import { editEntryLink, newRevenueLink, shortDate } from '../view-model';

const iconButtonClass = 'flex size-11 items-center justify-center rounded-lg text-icon hover:bg-background';

function RevenueRow({
  revenue,
  month,
}: {
  revenue: CompanyLedgerMonthResponse['revenues'][number];
  month: string;
}) {
  const { t, money } = usePreferences();
  const [confirming, setConfirming] = useState(false);
  const remove = useDeleteCompanyEntry();
  const label = revenue.description || t('company.revenue');

  if (confirming) {
    return (
      <li className="flex flex-wrap items-center gap-3 border-b border-divider bg-expense-row py-3 last:border-b-0">
        <span className="min-w-0 flex-1 font-semibold">
          {t('companyLedger.entries.deleteConfirm', label)}
        </span>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="min-h-11 rounded-lg border bg-card px-3.5 font-semibold"
        >
          {t('companyLedger.entries.cancel')}
        </button>
        <button
          type="button"
          disabled={remove.isPending}
          onClick={() => remove.mutate(revenue.id, { onSettled: () => setConfirming(false) })}
          className="min-h-11 rounded-lg bg-expense px-3.5 font-semibold text-on-accent disabled:opacity-60"
        >
          {t('companyLedger.entries.delete')}
        </button>
      </li>
    );
  }

  return (
    // On a phone the actions sit beside the name and the amount wraps below, so both buttons stay on one line.
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-divider py-2.5 last:border-b-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold">{label}</span>
        <span className="text-[13px] text-muted-foreground">
          {t(
            'companyLedger.month.issuedReceived',
            shortDate(revenue.issueDate ?? revenue.date),
            shortDate(revenue.date),
          )}
        </span>
      </div>
      <div className="order-3 flex basis-full items-center gap-2 sm:order-2 sm:basis-auto">
        <span className="font-mono font-semibold whitespace-nowrap">{money.format(revenue.valueCents)}</span>
        <span
          className={cn(
            'rounded-full border px-2.5 py-0.5 text-[13px] font-semibold',
            revenue.confirmed
              ? 'border-income-border bg-income-bg text-income'
              : 'border-dashed border-pending-border bg-pending-bg text-pending',
          )}
        >
          {t(revenue.confirmed ? 'companyLedger.status.confirmed' : 'companyLedger.status.pending')}
        </span>
      </div>
      <div className="order-2 flex flex-none items-center sm:order-3">
        <Link
          to={editEntryLink(month, revenue.id)}
          aria-label={t('companyLedger.entries.editAria', label)}
          className={iconButtonClass}
        >
          <Pencil className="size-[17px]" aria-hidden="true" />
        </Link>
        <button
          type="button"
          aria-label={t('companyLedger.entries.deleteAria', label)}
          onClick={() => setConfirming(true)}
          className={cn(iconButtonClass, 'text-expense hover:bg-expense-row')}
        >
          <Trash2 className="size-[17px]" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

export function MonthRevenueCard({ data }: { data: CompanyLedgerMonthResponse }) {
  const { t, money } = usePreferences();
  return (
    <section
      aria-labelledby="revenue-title"
      className="flex flex-col gap-3 rounded-[14px] border bg-card p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="revenue-title" className="m-0 text-lg font-bold">
          {t('company.revenueHeading')}
        </h2>
        <Link
          to={newRevenueLink(data.month)}
          className="flex min-h-11 items-center gap-2 rounded-[10px] bg-primary px-4 font-semibold text-primary-foreground no-underline hover:bg-primary/90"
        >
          <Plus className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
          {t('company.addRevenue')}
        </Link>
      </div>
      {data.revenues.length === 0 ? (
        <p className="m-0 text-muted-foreground">
          {t('companyLedger.month.revenueEmpty', monthLabel(data.month, t))}
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {data.revenues.map((revenue) => (
            <RevenueRow key={revenue.id} revenue={revenue} month={data.month} />
          ))}
        </ul>
      )}
      <div className="flex items-center justify-between border-t pt-3 font-semibold">
        <span>{t('companyLedger.month.total')}</span>
        <span className="font-mono">{money.format(data.computed.revenueCents)}</span>
      </div>
    </section>
  );
}
