import type { Category, CompanyMonthResponse, CompanySettings } from '@livro-caixa/domain';
import { Check, Clock } from 'lucide-react';
import { useId } from 'react';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import { useGenerateEntries, useToggleCost } from '../api';
import { costRows, fatorRView, generateState, resultRows, type CostRow } from '../view-model';

const cardClass = 'flex flex-col gap-3 rounded-[14px] border bg-card p-5';

export function ResultCard({ data }: { data: CompanyMonthResponse }) {
  const l10n = usePreferences();
  return (
    <section aria-labelledby="result-title" className={cardClass}>
      <h2 id="result-title" className="m-0 text-lg font-bold">
        {l10n.t('company.resultHeading')}
      </h2>
      <dl className="m-0 flex flex-col divide-y divide-divider">
        {resultRows(data.result, l10n).map((row) => (
          <div
            key={row.key}
            className={cn(
              'flex items-baseline justify-between gap-3 py-2',
              row.strong && 'font-bold',
              row.warning && 'text-expense',
            )}
          >
            <dt>{row.label}</dt>
            <dd className="m-0 font-mono">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function FatorRCard({ data }: { data: CompanyMonthResponse }) {
  const l10n = usePreferences();
  const view = fatorRView(data.fatorR, l10n);
  return (
    <section aria-label={l10n.t('company.fatorRCurrent')} className={cardClass}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{l10n.t('company.fatorRCurrent')}</span>
        <span className="font-mono text-xl font-semibold">{view.ratio}</span>
      </div>
      {view.target && (
        <span className={cn('text-sm font-semibold', view.met ? 'text-income' : 'text-pending')}>
          {view.target}
        </span>
      )}
    </section>
  );
}

function CostItem({
  row,
  onToggle,
}: {
  row: CostRow;
  onToggle: (flag: CostRow['flag'], next: boolean) => void;
}) {
  const { t } = usePreferences();
  const labelId = useId();
  const buttonId = useId();
  return (
    <li className="flex items-center gap-3 py-1.5">
      <span id={labelId} className="flex-1">
        {row.label}
      </span>
      <span className="font-mono">{row.amount}</span>
      <button
        id={buttonId}
        type="button"
        aria-pressed={row.confirmed}
        aria-labelledby={`${labelId} ${buttonId}`}
        onClick={() => onToggle(row.flag, !row.confirmed)}
        className={cn(
          'flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] px-3.5 text-sm font-semibold',
          row.confirmed
            ? 'border-income-border bg-income-bg text-income'
            : 'border-dashed border-pending-border bg-pending-bg text-pending',
        )}
      >
        {row.confirmed ? (
          <Check className="size-[15px]" strokeWidth={2.4} aria-hidden="true" />
        ) : (
          <Clock className="size-[15px]" aria-hidden="true" />
        )}
        {t(row.confirmed ? 'transactions.status.confirmed' : 'transactions.status.pending')}
      </button>
    </li>
  );
}

export function CostsCard({ data }: { data: CompanyMonthResponse }) {
  const l10n = usePreferences();
  const { mutate: toggle } = useToggleCost(data.values.month);
  return (
    <section aria-labelledby="costs-title" className={cardClass}>
      <h2 id="costs-title" className="m-0 text-lg font-bold">
        {l10n.t('company.costsHeading')}
      </h2>
      <ul className="m-0 flex list-none flex-col divide-y divide-divider p-0">
        {costRows(data.values, data.result, l10n).map((row) => (
          <CostItem key={row.flag} row={row} onToggle={(flag, next) => toggle({ [flag]: next })} />
        ))}
      </ul>
    </section>
  );
}

interface GenerateBarProps {
  data: CompanyMonthResponse;
  settings: CompanySettings;
  categories: Category[];
}

export function GenerateBar({ data, settings, categories }: GenerateBarProps) {
  const l10n = usePreferences();
  const { mutate: generate, isPending } = useGenerateEntries(data.values.month);
  const state = generateState({ settings, categories, values: data.values, result: data.result }, l10n);

  if (state.kind === 'generated') {
    return (
      <p role="status" className="m-0 rounded-xl bg-income-bg px-4 py-3.5 font-semibold text-income">
        {state.label}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={state.kind === 'blocked' || isPending}
        onClick={() => generate()}
        className="min-h-11 rounded-[10px] bg-primary px-[18px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-neutral-swatch"
      >
        {l10n.t('company.generate')}
      </button>
      {state.kind === 'blocked' && (
        <p role="status" className="m-0 text-sm text-muted-foreground">
          {state.reason}
        </p>
      )}
    </div>
  );
}
