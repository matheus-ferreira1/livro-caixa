import {
  MAX_INITIAL_MONTHS,
  MIN_INITIAL_MONTHS,
  validateLedgerSettingsFields,
  validateSettings,
  type Category,
  type CompanyLedgerSettingsResponse,
  type MessageKey,
} from '@livro-caixa/domain';
import { useEffect, useId, useRef, useState } from 'react';
import { useSaveCompanySettings } from '@/features/company/api';
import {
  isSettingsSaved,
  mergeUntouched,
  settingsDraftOf,
  settingsFromDraft,
  settingsRequestOf,
  type SettingsDraft,
} from '@/features/company/view-model';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { AlertBanner, InfoBox } from '@/shared/ui-kit';
import { settingsInputClass } from './CategoriesSection';
import { CompanyCategoriesList } from './CompanyCategoriesList';

/** Changes save on their own, like the split section; the delay batches typing. */
const SAVE_DELAY_MS = 500;

interface CompanySectionProps {
  settings: CompanyLedgerSettingsResponse;
  categories: Category[];
}

export function CompanySection({ settings, categories }: CompanySectionProps) {
  const { t, money, currency } = usePreferences();
  const ids = {
    switch: useId(),
    firstMonth: useId(),
    wage: useId(),
    initial: useId(),
    rate: useId(),
    fee: useId(),
    proLabore: useId(),
    dividends: useId(),
    opening: useId(),
    openingDate: useId(),
    proLaboreDay: useId(),
    accountingDay: useId(),
    delay: useId(),
  };
  const [draft, setDraft] = useState<SettingsDraft>(() => settingsDraftOf(settings, money));
  const [error, setError] = useState('');
  const { mutate: save } = useSaveCompanySettings();
  const incomeCategories = categories.filter((category) => category.type === 'receita');

  const serverDraft = useRef(draft);

  // The answer can carry what the server filled in (the categories created on enabling), but it must
  // not overwrite a field the user is still typing in.
  useEffect(() => {
    const next = settingsDraftOf(settings, money);
    const previous = serverDraft.current;
    setDraft((current) => mergeUntouched(current, previous, next));
    serverDraft.current = next;
  }, [settings, money]);

  useEffect(() => {
    const parsed = settingsFromDraft(draft, settings, money);
    if (isSettingsSaved(parsed, settings)) {
      setError('');
      return;
    }
    const fieldsProblem = validateLedgerSettingsFields(parsed);
    const problem = validateSettings(parsed, categories, t) ?? (fieldsProblem && t(fieldsProblem));
    if (problem) {
      setError(problem);
      return;
    }
    const timer = setTimeout(
      () =>
        save(settingsRequestOf(parsed), {
          onSuccess: () => setError(''),
          onError: (failure) => setError(failure.message),
        }),
      SAVE_DELAY_MS,
    );
    setError('');
    return () => clearTimeout(timer);
  }, [draft, settings, categories, money, t, save]);

  const toggle = (enabled: boolean) =>
    save({ enabled }, { onSuccess: () => setError(''), onError: (failure) => setError(failure.message) });
  const change = (field: keyof SettingsDraft) => (value: string) => setDraft({ ...draft, [field]: value });

  const textField = (id: string, label: string, field: keyof SettingsDraft, mono = true) => (
    <div className="flex flex-[1_1_200px] flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={draft[field]}
        onChange={(event) => change(field)(event.target.value)}
        className={`${settingsInputClass} ${mono ? 'text-right font-mono' : ''}`}
      />
    </div>
  );

  const dayField = (
    id: string,
    label: string,
    field: keyof SettingsDraft,
    min: number,
    max: number,
    hint: MessageKey,
  ) => (
    <div className="flex flex-[1_1_240px] flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        value={draft[field]}
        aria-describedby={`${id}-hint`}
        onChange={(event) => change(field)(event.target.value)}
        className={`${settingsInputClass} text-right font-mono`}
      />
      <span id={`${id}-hint`} className="text-[13px] text-muted-foreground">
        {t(hint)}
      </span>
    </div>
  );

  const categorySelect = (
    id: string,
    label: string,
    field: 'proLaboreCategoryId' | 'dividendsCategoryId',
  ) => (
    <div className="flex flex-[1_1_240px] flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select
        id={id}
        value={draft[field]}
        onChange={(event) => change(field)(event.target.value)}
        className={settingsInputClass}
      >
        <option value="" />
        {incomeCategories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <section aria-labelledby="company-title" className="flex flex-col gap-4">
      <h2 id="company-title" className="m-0 text-xl font-bold">
        {t('company.settingsTitle')}
      </h2>
      <div className="flex flex-col gap-5 rounded-[14px] border bg-card p-5">
        <label htmlFor={ids.switch} className="flex min-h-11 items-center gap-3 font-semibold">
          <input
            id={ids.switch}
            type="checkbox"
            role="switch"
            checked={settings.enabled}
            onChange={(event) => toggle(event.target.checked)}
            className="size-5 accent-primary"
          />
          {t('company.enable')}
        </label>
        {currency !== 'BRL' && <InfoBox>{t('company.settingsCurrencyNote')}</InfoBox>}
        <div className="flex flex-wrap gap-4">
          <div className="flex flex-[1_1_200px] flex-col gap-1.5">
            <label htmlFor={ids.firstMonth} className="text-sm font-semibold">
              {t('company.settingsFirstMonth')}
            </label>
            <input
              id={ids.firstMonth}
              type="month"
              value={draft.firstMonth}
              onChange={(event) => change('firstMonth')(event.target.value)}
              className={settingsInputClass}
            />
          </div>
          {textField(ids.wage, t('company.settingsMinimumWage'), 'minimumWage')}
          <div className="flex flex-[1_1_200px] flex-col gap-1.5">
            <label htmlFor={ids.initial} className="text-sm font-semibold">
              {t('company.settingsInitialMonths')}
            </label>
            <input
              id={ids.initial}
              type="number"
              min={MIN_INITIAL_MONTHS}
              max={MAX_INITIAL_MONTHS}
              value={draft.initialMonths}
              onChange={(event) => change('initialMonths')(event.target.value)}
              className={`${settingsInputClass} text-right font-mono`}
            />
          </div>
          {textField(ids.rate, t('company.settingsDasRate'), 'dasRate')}
          {textField(ids.fee, t('company.accountingFee'), 'accounting')}
        </div>
        <div className="flex flex-wrap gap-4">
          {categorySelect(ids.proLabore, t('company.proLaboreCategory'), 'proLaboreCategoryId')}
          {categorySelect(ids.dividends, t('company.dividendsCategory'), 'dividendsCategoryId')}
        </div>
        <div className="flex flex-wrap gap-4">
          {textField(ids.opening, t('companyLedger.settings.openingBalance'), 'openingBalance')}
          <div className="flex flex-[1_1_200px] flex-col gap-1.5">
            <label htmlFor={ids.openingDate} className="text-sm font-semibold">
              {t('companyLedger.settings.openingBalanceDate')}
            </label>
            <input
              id={ids.openingDate}
              type="date"
              value={draft.openingBalanceDate}
              onChange={(event) => change('openingBalanceDate')(event.target.value)}
              className={settingsInputClass}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-4">
          {dayField(
            ids.proLaboreDay,
            t('companyLedger.settings.proLaboreDay'),
            'proLaboreDay',
            1,
            31,
            'companyLedger.settings.dayHint',
          )}
          {dayField(
            ids.accountingDay,
            t('companyLedger.settings.accountingDay'),
            'accountingDay',
            1,
            31,
            'companyLedger.settings.dayHint',
          )}
          {dayField(
            ids.delay,
            t('companyLedger.settings.dividendsDelay'),
            'dividendsDelayDays',
            0,
            31,
            'companyLedger.settings.dividendsDelayHint',
          )}
        </div>
        {error && <AlertBanner>{error}</AlertBanner>}
        {settings.enabled && <CompanyCategoriesList />}
      </div>
    </section>
  );
}
