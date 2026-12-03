import { validateRevenueInput, type CompanyRevenueResponse, type MonthKey } from '@livro-caixa/domain';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useId, useRef, useState, type FormEvent } from 'react';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { AlertBanner } from '@/shared/ui-kit';
import { settingsInputClass } from '@/features/settings/components/CategoriesSection';
import { useDeleteRevenue, useSaveRevenue } from '../api';

const iconButtonClass = 'flex size-11 items-center justify-center rounded-[10px] text-icon hover:bg-accent';

interface RevenueFormProps {
  month: MonthKey;
  /** null adds a new entry. */
  revenue: CompanyRevenueResponse | null;
  onDone: () => void;
}

function RevenueForm({ month, revenue, onDone }: RevenueFormProps) {
  const { t, money } = usePreferences();
  const valueId = useId();
  const descriptionId = useId();
  const [value, setValue] = useState(revenue ? money.toInput(revenue.valueCents) : '');
  const [description, setDescription] = useState(revenue?.description ?? '');
  const [error, setError] = useState('');
  const valueInput = useRef<HTMLInputElement>(null);
  const { mutate: save, isPending } = useSaveRevenue(month);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const input = { valueCents: money.parse(value), description: description.trim() };
    const problem = validateRevenueInput(input, t);
    if (problem !== null || input.valueCents === null) {
      setError(problem ?? '');
      return;
    }
    save(
      { id: revenue?.id ?? null, input: { valueCents: input.valueCents, description: input.description } },
      {
        onSuccess: () => {
          setValue('');
          setDescription('');
          // The submit button keeps focus otherwise; the next entry starts at the value.
          valueInput.current?.focus();
          onDone();
        },
        onError: (failure) => setError(failure.message),
      },
    );
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,160px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={valueId} className="text-sm font-semibold">
            {t('transactions.formValue', money.symbol)}
          </label>
          <input
            id={valueId}
            ref={valueInput}
            type="text"
            inputMode="decimal"
            placeholder={money.toInput(0)}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            className={`${settingsInputClass} text-right font-mono`}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={descriptionId} className="text-sm font-semibold">
            {t('company.revenueDescription')}
          </label>
          <input
            id={descriptionId}
            type="text"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className={settingsInputClass}
          />
        </div>
      </div>
      {error && <AlertBanner>{error}</AlertBanner>}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="submit"
          disabled={isPending}
          className="flex min-h-11 items-center gap-2 rounded-[10px] bg-primary px-[18px] font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        >
          {revenue ? (
            t('settings.save')
          ) : (
            <>
              <Plus className="size-[18px]" aria-hidden="true" />
              {t('company.addRevenue')}
            </>
          )}
        </button>
        {revenue && (
          <button
            type="button"
            onClick={onDone}
            className="min-h-11 rounded-[10px] border border-input bg-card px-[18px] font-semibold text-ink hover:bg-accent"
          >
            {t('settings.cancel')}
          </button>
        )}
      </div>
    </form>
  );
}

function RevenueRow({ month, revenue }: { month: MonthKey; revenue: CompanyRevenueResponse }) {
  const { t, money } = usePreferences();
  const [editing, setEditing] = useState(false);
  const { mutate: remove } = useDeleteRevenue();
  const value = money.format(revenue.valueCents);
  // An entry without a description is still named by its amount, so its buttons stay distinguishable.
  const name = revenue.description || value;

  if (editing) {
    return (
      <li className="py-3">
        <RevenueForm month={month} revenue={revenue} onDone={() => setEditing(false)} />
      </li>
    );
  }
  return (
    <li className="flex items-center gap-2 py-1.5">
      <span className="min-w-0 flex-1 truncate">{revenue.description}</span>
      <span className="font-mono font-semibold">{value}</span>
      <button
        type="button"
        aria-label={t('settings.edit', name)}
        onClick={() => setEditing(true)}
        className={iconButtonClass}
      >
        <Pencil className="size-[18px]" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={t('settings.delete', name)}
        onClick={() => remove(revenue.id)}
        className={iconButtonClass}
      >
        <Trash2 className="size-[18px]" aria-hidden="true" />
      </button>
    </li>
  );
}

export function RevenueCard({ month, revenues }: { month: MonthKey; revenues: CompanyRevenueResponse[] }) {
  const { t } = usePreferences();
  return (
    <section
      aria-labelledby="revenue-title"
      className="flex flex-col gap-3 rounded-[14px] border bg-card p-5"
    >
      <h2 id="revenue-title" className="m-0 text-lg font-bold">
        {t('company.revenueHeading')}
      </h2>
      {revenues.length > 0 && (
        <ul className="m-0 flex list-none flex-col divide-y divide-divider p-0">
          {revenues.map((revenue) => (
            <RevenueRow key={revenue.id} month={month} revenue={revenue} />
          ))}
        </ul>
      )}
      <RevenueForm
        key={month}
        month={month}
        revenue={null}
        onDone={() => undefined}
      />
    </section>
  );
}
