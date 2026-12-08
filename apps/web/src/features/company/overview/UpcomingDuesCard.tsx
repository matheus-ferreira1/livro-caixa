import type { DueTone } from '@livro-caixa/domain';
import { Check } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import { useSetEntryConfirmed } from '../entries/api';
import type { UpcomingRowView } from './view-model';

const DUE_TEXT: Record<DueTone, string> = {
  late: 'text-expense',
  soon: 'text-pending',
  later: 'text-muted-foreground',
};

interface UpcomingDuesCardProps {
  rows: UpcomingRowView[];
  moreCount: number;
  moreHref: string;
}

export function UpcomingDuesCard({ rows, moreCount, moreHref }: UpcomingDuesCardProps) {
  const { t } = usePreferences();
  const confirm = useSetEntryConfirmed();
  // The toast follows the await, not a per-call callback, which TanStack drops when the card unmounts first.
  const onConfirm = async (row: UpcomingRowView) => {
    try {
      await confirm.mutateAsync({ id: row.id, confirmed: true });
    } catch {
      return; // The hook already showed the error.
    }
    toast(t('companyLedger.overview.confirmedToast', row.description));
  };

  return (
    <section aria-labelledby="upcoming-title" className="overflow-hidden rounded-[14px] border bg-card">
      <h2 id="upcoming-title" className="m-0 px-5 pt-[18px] pb-3 text-base font-bold">
        {t('companyLedger.overview.upcomingHeading')}
      </h2>
      {rows.map((row) => (
        // On phones the button takes a line of its own, or the description would have no room.
        <div
          key={row.id}
          className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-t border-divider px-5 py-2.5 sm:grid-cols-[64px_minmax(0,1fr)_auto_auto]"
        >
          <span className="flex flex-col font-mono text-[13px] font-medium max-sm:row-span-2">
            {row.day}
            <span className={cn('font-sans text-xs font-semibold', DUE_TEXT[row.tone])}>{row.when}</span>
          </span>
          <span className="font-semibold break-words max-sm:row-span-2 sm:truncate">{row.description}</span>
          <span className="font-mono text-sm font-semibold whitespace-nowrap text-expense">{row.value}</span>
          <button
            type="button"
            onClick={() => onConfirm(row)}
            disabled={confirm.isPending}
            aria-label={row.confirmLabel}
            className="flex min-h-11 items-center gap-1.5 justify-self-end rounded-lg border border-income-border bg-card px-2.5 text-[13px] font-semibold text-income hover:bg-income-bg disabled:opacity-60"
          >
            <Check className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
            {t('companyLedger.overview.confirm')}
          </button>
        </div>
      ))}
      {moreCount > 0 && (
        <div className="border-t border-divider px-5 pt-2.5 pb-3.5">
          <Link
            to={moreHref}
            className="flex min-h-11 w-fit items-center text-sm font-semibold text-settlement hover:underline"
          >
            {t('companyLedger.overview.seeMorePending', moreCount)}
          </Link>
        </div>
      )}
      {rows.length === 0 && (
        <p className="m-0 border-t border-divider px-5 pt-[18px] pb-[22px] text-sm text-muted-foreground">
          {t('companyLedger.overview.upcomingEmpty')}
        </p>
      )}
    </section>
  );
}
