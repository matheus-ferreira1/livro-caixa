import {
  MANUAL_ENTRY_KINDS,
  isIsoDate,
  monthLabel,
  monthOf,
  openingDateOf,
  validateDerivedEntryInput,
  validateEntryInput,
  type CompanyEntryResponse,
  type CompanyLedgerSettingsResponse,
  type ManualEntryKind,
} from '@livro-caixa/domain';
import { X } from 'lucide-react';
import { useId, useRef, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { ApiError } from '@/shared/api/client';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import { Checkbox } from '@/shared/ui/checkbox';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from '@/shared/ui/sheet';
import { type CompanyCategory } from '../api';
import { kindLabelKey } from '../view-model';
import { useSaveCompanyEntry } from './api';
import type { EntryDraft } from './view-model';

export interface EntryFormTarget {
  /** null creates a new entry. */
  entry: CompanyEntryResponse | null;
  draft: EntryDraft;
}

interface EntryFormSheetProps {
  target: EntryFormTarget | null;
  settings: CompanyLedgerSettingsResponse;
  categories: CompanyCategory[];
  onClose: () => void;
  onSaved: (entry: CompanyEntryResponse) => void;
}

export function EntryFormSheet({ target, onClose, ...rest }: EntryFormSheetProps) {
  return (
    <Sheet open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full gap-0 border-l-0 bg-card shadow-sheet sm:max-w-[480px]"
      >
        {/* Remount per target so the form starts from that entry's values. */}
        {target && <EntryForm key={target.entry?.id ?? 'new'} target={target} onClose={onClose} {...rest} />}
      </SheetContent>
    </Sheet>
  );
}

const NO_OPENING_DATE = '0000-01-01';

const INPUT_CLASS =
  'h-11 rounded-[10px] border border-input bg-card px-3 font-normal text-ink outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

function EntryForm({
  target,
  settings,
  categories,
  onClose,
  onSaved,
}: Omit<EntryFormSheetProps, 'target'> & { target: EntryFormTarget }) {
  const { t, money } = usePreferences();
  const { entry } = target;
  const isEdit = entry !== null;
  const derived = entry?.derived ?? false;
  const save = useSaveCompanyEntry();
  const [error, setError] = useState('');
  // The receipt date follows the issue date until it is edited by hand (or already differs, when editing).
  const receiptEdited = useRef(isEdit);
  const { register, watch, setValue, handleSubmit } = useForm<EntryDraft>({
    defaultValues: target.draft,
  });
  const ids = { issue: useId(), date: useId(), value: useId(), description: useId() };
  const kind = watch('kind');
  const issueDate = watch('issueDate');
  const categoryId = watch('categoryId');
  const confirmed = watch('confirmed');
  const clearError = () => setError('');

  const submit = handleSubmit((draft) => {
    const valueCents = money.parse(draft.value);
    // Like the API, the opening-date rule only applies to a date that changes.
    const openingDate = draft.date === entry?.date ? NO_OPENING_DATE : openingDateOf(settings);
    const problem = derived
      ? validateDerivedEntryInput(
          { date: draft.date, valueCents, description: draft.description },
          draft.date === entry?.date ? undefined : openingDateOf(settings),
        )
      : validateEntryInput(
          {
            kind: draft.kind,
            date: draft.date,
            issueDate: draft.kind === 'faturamento' ? draft.issueDate : null,
            valueCents,
            description: draft.description,
            categoryId: draft.kind === 'despesa' ? draft.categoryId : null,
          },
          {
            firstMonth: settings.firstMonth,
            openingDate,
            expenseCategoryIds: categories.map((category) => category.id),
          },
        );
    if (problem || valueCents === null) {
      setError(t(problem ?? 'company.invalidValue'));
      return;
    }
    const body = derived
      ? { date: draft.date, valueCents, description: draft.description }
      : {
          kind: draft.kind,
          date: draft.date,
          issueDate: draft.kind === 'faturamento' ? draft.issueDate : null,
          valueCents,
          description: draft.description,
          categoryId: draft.kind === 'despesa' ? draft.categoryId : null,
          confirmed: draft.confirmed,
        };
    save.mutate(
      { id: entry?.id ?? null, body },
      {
        onSuccess: ({ entry: saved }) => {
          toast(t(isEdit ? 'companyLedger.toast.entryUpdated' : 'companyLedger.toast.entryAdded'));
          onSaved(saved);
        },
        onError: (err) => setError(err instanceof ApiError ? err.message : t('transactions.formSaveFailed')),
      },
    );
  });

  const pickKind = (next: ManualEntryKind) => {
    setValue('kind', next);
    clearError();
  };

  const issueRegistration = register('issueDate', {
    onChange: (event) => {
      if (!receiptEdited.current) setValue('date', event.target.value);
    },
  });
  const dateRegistration = register('date', {
    onChange: () => {
      receiptEdited.current = true;
    },
  });

  const isRevenue = kind === 'faturamento';
  const showIssueMonth = isRevenue && !derived && isIsoDate(issueDate);

  return (
    <form onSubmit={submit} onChange={clearError} noValidate className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 border-b px-6 py-5">
        <SheetTitle className="m-0 text-xl font-bold">
          {t(isEdit ? 'companyLedger.form.editTitle' : 'companyLedger.form.newTitle')}
        </SheetTitle>
        <SheetDescription className="sr-only">{t('transactions.formDescription')}</SheetDescription>
        <SheetClose
          aria-label={t('common.close')}
          className="flex size-11 items-center justify-center rounded-[10px] bg-background text-ink hover:bg-track"
        >
          <X className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
        </SheetClose>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-6">
        {derived ? (
          <span className="rounded-lg bg-settlement-bg px-3 py-2.5 text-[13px] text-info-text">
            {t('companyLedger.form.derivedEditNote')}
            {entry?.confirmed && ` ${t('companyLedger.form.confirmedEditNote')}`}
          </span>
        ) : (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold">{t('companyLedger.columns.type')}</span>
            <div role="group" aria-label={t('companyLedger.columns.type')} className="grid grid-cols-3 gap-2">
              {MANUAL_ENTRY_KINDS.map((option) => {
                const active = kind === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    // The kind cannot change once the entry exists.
                    disabled={isEdit && !active}
                    onClick={() => pickKind(option)}
                    className={cn(
                      'min-h-11 rounded-[10px] border-[1.5px] font-semibold disabled:opacity-50',
                      active
                        ? cn(
                            option === 'despesa' ? 'bg-expense-bg text-expense' : 'bg-income-bg text-income',
                            option === 'despesa' ? 'border-expense' : 'border-income',
                          )
                        : 'border-border bg-card text-icon',
                    )}
                  >
                    {t(kindLabelKey(option))}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isRevenue && !derived ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-3">
              <Field id={ids.issue} label={t('companyLedger.form.issueDate')}>
                <input id={ids.issue} type="date" {...issueRegistration} className={INPUT_CLASS} />
              </Field>
              <Field id={ids.date} label={t('companyLedger.form.receiptDate')}>
                <input id={ids.date} type="date" {...dateRegistration} className={INPUT_CLASS} />
              </Field>
            </div>
            {showIssueMonth && (
              <span className="text-[13px] text-muted-foreground">
                {t('companyLedger.form.issueMonth', monthLabel(monthOf(issueDate), t))}
              </span>
            )}
          </div>
        ) : (
          <Field id={ids.date} label={t('companyLedger.form.date')}>
            <input id={ids.date} type="date" {...dateRegistration} className={INPUT_CLASS} />
          </Field>
        )}

        <Field id={ids.value} label={t('companyLedger.form.amount', money.symbol)}>
          <input
            id={ids.value}
            type="text"
            inputMode="decimal"
            placeholder={money.toInput(0)}
            {...register('value')}
            className={cn(INPUT_CLASS, 'text-right font-mono text-[15px] font-medium')}
          />
        </Field>

        <Field
          id={ids.description}
          label={t(
            kind === 'despesa' || derived
              ? 'companyLedger.form.description'
              : 'companyLedger.form.descriptionOptional',
          )}
        >
          <input id={ids.description} type="text" {...register('description')} className={INPUT_CLASS} />
        </Field>

        {kind === 'despesa' && !derived && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">{t('companyLedger.form.category')}</span>
              <Link to="/configuracoes" className="text-[13px] font-semibold text-settlement">
                {t('companyLedger.form.manageCategories')}
              </Link>
            </div>
            <div role="group" aria-label={t('companyLedger.form.category')} className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={categoryId === category.id}
                  onClick={() => {
                    setValue('categoryId', category.id);
                    clearError();
                  }}
                  className={cn(
                    'flex min-h-10 items-center gap-2 rounded-full border-[1.5px] px-3 text-sm font-semibold text-ink',
                    categoryId === category.id ? 'border-ink bg-accent' : 'border-border bg-card',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-[3px]"
                    style={{ background: category.color }}
                  />
                  {category.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {!derived && (
          <ConfirmedOption
            checked={confirmed}
            onChange={(next) => setValue('confirmed', next)}
            title={t('companyLedger.form.confirmed')}
            description={t('companyLedger.form.confirmedHint')}
          />
        )}

        {error && (
          <span role="alert" className="text-sm font-semibold text-expense">
            {error}
          </span>
        )}
      </div>

      <div className="flex justify-end gap-2.5 border-t bg-muted px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 rounded-[10px] border bg-card px-[18px] font-semibold text-ink"
        >
          {t('companyLedger.entries.cancel')}
        </button>
        <button
          type="submit"
          disabled={save.isPending}
          className="min-h-11 rounded-[10px] bg-primary px-5 font-semibold text-primary-foreground disabled:bg-icon"
        >
          {t(isEdit ? 'companyLedger.form.save' : 'companyLedger.form.add')}
        </button>
      </div>
    </form>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}

function ConfirmedOption({
  checked,
  onChange,
  title,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  description: string;
}) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className="flex shrink-0 cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 hover:bg-muted"
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(next) => onChange(next === true)}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        className="mt-0.5 size-5 flex-none border-input data-[state=checked]:border-primary data-[state=checked]:bg-primary"
      />
      <span className="flex flex-col gap-0.5">
        <span id={`${id}-title`} className="font-semibold">
          {title}
        </span>
        <span id={`${id}-description`} className="text-[13px] text-muted-foreground">
          {description}
        </span>
      </span>
    </label>
  );
}
