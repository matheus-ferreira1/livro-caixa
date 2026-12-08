import type { CompanyLedgerMonthResponse } from '@livro-caixa/domain';
import { Check } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { settingsInputClass } from '@/features/settings/components/CategoriesSection';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { AlertBanner } from '@/shared/ui-kit';
import { useConfirmProLabore, useSaveMonthValues } from '../api';
import {
  mergeUntouched,
  monthDraftOf,
  monthValuesRequest,
  suggestionHintKey,
  type MonthDraft,
} from '../view-model';

const moneyInputClass = `${settingsInputClass} text-right font-mono disabled:bg-muted disabled:text-muted-foreground`;
const hintClass = 'text-[13px] text-muted-foreground';

function MonthValuesForm({ data }: { data: CompanyLedgerMonthResponse }) {
  const { t, money } = usePreferences();
  const ids = { rate: useId(), fee: useId(), proLabore: useId(), irrf: useId() };
  const confirmed = data.values.proLaboreConfirmed;
  const [draft, setDraft] = useState<MonthDraft>(() => monthDraftOf(data, money));
  const [error, setError] = useState('');
  const serverDraft = useRef(draft);

  // An invoice can move the suggestion and the stored values; fields the user is editing stay.
  useEffect(() => {
    const next = monthDraftOf(data, money);
    const previous = serverDraft.current;
    setDraft((current) => mergeUntouched(current, previous, next));
    serverDraft.current = next;
  }, [data, money]);

  const save = useSaveMonthValues(data.month);
  const confirm = useConfirmProLabore(data.month);
  const change = (field: keyof MonthDraft) => (value: string) => {
    setDraft({ ...draft, [field]: value });
    setError('');
  };
  const fail = (failure: Error) => setError(failure.message);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = monthValuesRequest(draft, confirmed, money);
    if (!parsed.ok) {
      setError(t(parsed.message));
      return;
    }
    save.mutate(parsed.request, { onError: fail });
  };

  const confirmProLabore = () => {
    const proLaboreCents = money.parse(draft.proLabore);
    if (proLaboreCents === null) {
      setError(t('company.invalidValue'));
      return;
    }
    confirm.mutate({ proLaboreCents }, { onError: fail });
  };

  const field = (id: string, label: string, name: keyof MonthDraft, disabled = false) => (
    <>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={draft[name]}
        disabled={disabled}
        onChange={(event) => change(name)(event.target.value)}
        className={moneyInputClass}
      />
    </>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">{field(ids.rate, t('company.dasRate'), 'dasRate')}</div>
        <div className="flex flex-col gap-1.5">
          {field(ids.fee, t('company.accountingFee'), 'accounting')}
        </div>
        <div className="flex flex-col gap-1.5">
          {field(ids.proLabore, t('company.proLabore'), 'proLabore')}
          <span className={hintClass}>
            {t(suggestionHintKey(data.suggestion.reason))}{' '}
            <span className="font-mono whitespace-nowrap">
              {money.format(data.suggestion.proLaboreCents)}
            </span>
          </span>
          <span className={hintClass}>
            {t(confirmed ? 'companyLedger.month.fixedValueHint' : 'companyLedger.month.irrfHint')}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">{field(ids.irrf, t('company.irrf'), 'irrf', !confirmed)}</div>
      </div>
      {error && <AlertBanner>{error}</AlertBanner>}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={save.isPending}
          className="min-h-11 rounded-[10px] bg-primary px-[18px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        >
          {t('companyLedger.month.saveValues')}
        </button>
        {confirmed ? (
          <span className="flex min-h-11 items-center gap-1.5 rounded-full border border-income-border bg-income-bg px-3.5 font-semibold text-income">
            <Check className="size-4" strokeWidth={2.4} aria-hidden="true" />
            {t('companyLedger.month.proLaboreConfirmed')}
          </span>
        ) : (
          <button
            type="button"
            onClick={confirmProLabore}
            disabled={confirm.isPending}
            className="min-h-11 rounded-[10px] border border-input bg-card px-[18px] font-semibold text-ink hover:bg-accent disabled:opacity-60"
          >
            {t('companyLedger.month.confirmProLabore')}
          </button>
        )}
      </div>
    </form>
  );
}

export function MonthValuesCard({ data }: { data: CompanyLedgerMonthResponse }) {
  const { t } = usePreferences();
  return (
    <section aria-labelledby="values-title" className="flex flex-col gap-3 rounded-[14px] border bg-card p-5">
      <h2 id="values-title" className="m-0 text-lg font-bold">
        {t('company.monthValuesHeading')}
      </h2>
      <MonthValuesForm key={data.month} data={data} />
    </section>
  );
}
