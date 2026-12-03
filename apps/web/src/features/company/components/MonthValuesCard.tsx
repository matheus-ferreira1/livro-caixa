import { validateMonthValues, type CompanyMonthResponse } from '@livro-caixa/domain';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { settingsInputClass } from '@/features/settings/components/CategoriesSection';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { AlertBanner } from '@/shared/ui-kit';
import { useSaveMonthValues } from '../api';
import {
  mergeUntouched,
  monthDraftOf,
  monthValuesOf,
  suggestionHintKey,
  type MonthDraft,
} from '../view-model';

const moneyInputClass = `${settingsInputClass} text-right font-mono`;

function MonthValuesForm({ data }: { data: CompanyMonthResponse }) {
  const { t, money } = usePreferences();
  const ids = { rate: useId(), fee: useId(), proLabore: useId(), irrf: useId(), receipt: useId() };
  const [draft, setDraft] = useState<MonthDraft>(() => monthDraftOf(data.values, money));
  const [error, setError] = useState('');
  const serverDraft = useRef(draft);

  // A revenue entry can move the stored values and the suggestion; fields the user is editing stay.
  useEffect(() => {
    const next = monthDraftOf(data.values, money);
    const previous = serverDraft.current;
    setDraft((current) => mergeUntouched(current, previous, next));
    serverDraft.current = next;
  }, [data.values, money]);
  const { mutate: save, isPending } = useSaveMonthValues(data.values.month);
  const change = (field: keyof MonthDraft) => (value: string) => {
    setDraft({ ...draft, [field]: value });
    setError('');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const input = monthValuesOf(draft, money);
    const problem = validateMonthValues(input, t);
    if (
      problem !== null ||
      input.dasRateBps === null ||
      input.accountingCents === null ||
      input.proLaboreCents === null ||
      input.irrfCents === null
    ) {
      setError(problem ?? t('company.invalidValue'));
      return;
    }
    save(
      {
        dasRateBps: input.dasRateBps,
        accountingCents: input.accountingCents,
        proLaboreCents: input.proLaboreCents,
        irrfCents: input.irrfCents,
        receiptDate: input.receiptDate,
      },
      { onError: (failure) => setError(failure.message) },
    );
  };

  const field = (id: string, label: string, name: keyof MonthDraft) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={draft[name]}
        onChange={(event) => change(name)(event.target.value)}
        className={moneyInputClass}
      />
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {field(ids.rate, t('company.dasRate'), 'dasRate')}
        {field(ids.fee, t('company.accountingFee'), 'accounting')}
        <div className="flex flex-col gap-1.5">
          {field(ids.proLabore, t('company.proLabore'), 'proLabore')}
          <span className="text-[13px] text-muted-foreground">
            {t(suggestionHintKey(data.suggestion.reason))}{' '}
            <span className="whitespace-nowrap font-mono">{money.format(data.suggestion.cents)}</span>
          </span>
        </div>
        {field(ids.irrf, t('company.irrf'), 'irrf')}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.receipt} className="text-sm font-semibold">
            {t('company.receiptDate')}
          </label>
          <input
            id={ids.receipt}
            type="date"
            value={draft.receiptDate}
            onChange={(event) => change('receiptDate')(event.target.value)}
            className={settingsInputClass}
          />
        </div>
      </div>
      {error && <AlertBanner>{error}</AlertBanner>}
      <button
        type="submit"
        disabled={isPending}
        className="min-h-11 self-start rounded-[10px] bg-primary px-[18px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
      >
        {t('settings.save')}
      </button>
    </form>
  );
}

export function MonthValuesCard({ data }: { data: CompanyMonthResponse }) {
  const { t } = usePreferences();
  return (
    <section aria-labelledby="values-title" className="flex flex-col gap-3 rounded-[14px] border bg-card p-5">
      <h2 id="values-title" className="m-0 text-lg font-bold">
        {t('company.monthValuesHeading')}
      </h2>
      <MonthValuesForm key={data.values.month} data={data} />
    </section>
  );
}
