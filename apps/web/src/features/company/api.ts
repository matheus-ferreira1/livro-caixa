import {
  todayIso,
  type CategoryColor,
  type CompanyConfirmProLaboreRequest,
  type CompanyLedgerMonthRequest,
  type CompanyLedgerMonthResponse,
  type CompanyLedgerSettingsRequest,
  type CompanyLedgerSettingsResponse,
  type CompanySyncResponse,
  type MessageKey,
  type MonthKey,
} from '@livro-caixa/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { TRANSACTIONS_KEY, showError } from '@/features/transactions/api';
import { apiFetch, jsonBody } from '@/shared/api/client';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';

export const COMPANY_SETTINGS_KEY = ['company-settings'] as const;
/** Everything the company area reads, except the settings, lives under this prefix so one call refreshes it. */
export const COMPANY_KEY = ['company'] as const;
const COMPANY_SYNC_KEY = ['company-sync'] as const;
const COMPANY_CATEGORIES_KEY = [...COMPANY_KEY, 'categories'] as const;
const PERSONAL_CATEGORIES_KEY = ['categories'] as const;

export function useCompanySettings() {
  return useQuery({
    queryKey: COMPANY_SETTINGS_KEY,
    queryFn: () => apiFetch<CompanyLedgerSettingsResponse>('/api/company/settings'),
    staleTime: Infinity,
  });
}

/** Errors are shown inline by the section, so no toast here. */
export function useSaveCompanySettings() {
  const queryClient = useQueryClient();
  const { t } = usePreferences();
  return useMutation({
    mutationFn: (changes: CompanyLedgerSettingsRequest) =>
      apiFetch<CompanyLedgerSettingsResponse>('/api/company/settings', {
        method: 'PUT',
        ...jsonBody(changes),
      }),
    onSuccess: (settings, changes) => {
      queryClient.setQueryData(COMPANY_SETTINGS_KEY, settings);
      toast(
        t(
          changes.enabled === undefined
            ? 'company.settingsSavedToast'
            : changes.enabled
              ? 'company.enabledToast'
              : 'company.disabledToast',
        ),
      );
      // Enabling seeds the categories, and a settings change re-runs the sync on the server.
      void queryClient.invalidateQueries({ queryKey: PERSONAL_CATEGORIES_KEY });
      void queryClient.invalidateQueries({ queryKey: TRANSACTIONS_KEY });
      return queryClient.invalidateQueries({ queryKey: COMPANY_KEY });
    },
  });
}

export function useInvalidateCompany() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: COMPANY_KEY });
}

/**
 * Opening the area creates the competências up to today. The client's "today" is sent because the
 * server's clock is UTC. Nothing is kept once the area closes, so it runs again on the next visit.
 */
export function useCompanySync(enabled: boolean) {
  return useQuery({
    queryKey: COMPANY_SYNC_KEY,
    queryFn: () =>
      apiFetch<CompanySyncResponse>('/api/company/sync', {
        method: 'POST',
        ...jsonBody({ today: todayIso() }),
      }),
    enabled,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
}

export function useCompanyMonth(month: MonthKey, enabled: boolean) {
  return useQuery({
    queryKey: [...COMPANY_KEY, 'month', month],
    queryFn: () => apiFetch<CompanyLedgerMonthResponse>(`/api/company/months/${month}`),
    enabled,
  });
}

/** Months lean on each other (the suggestion, the Fator R, carried costs), so every write refreshes them all. */
function useMonthWrite<Input>(
  month: MonthKey,
  request: (input: Input) => Promise<CompanyLedgerMonthResponse>,
  toastKey: MessageKey,
) {
  const { t } = usePreferences();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: (response) => {
      queryClient.setQueryData([...COMPANY_KEY, 'month', month], response);
      toast(t(toastKey));
      // Pró-labore and dividends are linked to personal receitas.
      void queryClient.invalidateQueries({ queryKey: TRANSACTIONS_KEY });
      return queryClient.invalidateQueries({ queryKey: COMPANY_KEY });
    },
  });
}

export function useSaveMonthValues(month: MonthKey) {
  return useMonthWrite(
    month,
    (values: CompanyLedgerMonthRequest) =>
      apiFetch<CompanyLedgerMonthResponse>(`/api/company/months/${month}`, {
        method: 'PUT',
        ...jsonBody(values),
      }),
    'company.valuesSavedToast',
  );
}

export function useConfirmProLabore(month: MonthKey) {
  return useMonthWrite(
    month,
    (input: CompanyConfirmProLaboreRequest) =>
      apiFetch<CompanyLedgerMonthResponse>(`/api/company/months/${month}/confirm-pro-labore`, {
        method: 'POST',
        ...jsonBody(input),
      }),
    'companyLedger.toast.proLaboreConfirmed',
  );
}

export function useRecalculateMonth(month: MonthKey) {
  return useMonthWrite(
    month,
    () =>
      apiFetch<CompanyLedgerMonthResponse>(`/api/company/months/${month}/recalculate`, { method: 'POST' }),
    'companyLedger.toast.monthRecalculated',
  );
}

export function useDeleteCompanyEntry() {
  const { t } = usePreferences();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<null>(`/api/company/entries/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast(t('companyLedger.toast.entryDeleted'));
      void queryClient.invalidateQueries({ queryKey: TRANSACTIONS_KEY });
      return queryClient.invalidateQueries({ queryKey: COMPANY_KEY });
    },
    onError: showError,
  });
}

export interface CompanyCategory {
  id: string;
  name: string;
  color: CategoryColor;
}

interface CompanyCategoryCatalog {
  categories: CompanyCategory[];
  usage: Record<string, number>;
}

export function useCompanyCategories(enabled = true) {
  return useQuery({
    queryKey: COMPANY_CATEGORIES_KEY,
    queryFn: () => apiFetch<CompanyCategoryCatalog>('/api/company/categories'),
    enabled,
  });
}

function useInvalidateCompanyCategories() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: COMPANY_CATEGORIES_KEY });
}

/** Errors are shown inline by the form, so no toast here. */
export function useCreateCompanyCategory() {
  const { t } = usePreferences();
  const invalidate = useInvalidateCompanyCategories();
  return useMutation({
    mutationFn: (input: { name: string; color: CategoryColor }) =>
      apiFetch<{ category: CompanyCategory }>('/api/company/categories', {
        method: 'POST',
        ...jsonBody(input),
      }),
    onSuccess: ({ category }) => {
      toast(t('settings.categoryCreated', category.name));
      return invalidate();
    },
  });
}

export function useUpdateCompanyCategory() {
  const { t } = usePreferences();
  const invalidate = useInvalidateCompanyCategories();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: { name: string; color: CategoryColor } }) =>
      apiFetch<{ category: CompanyCategory }>(`/api/company/categories/${id}`, {
        method: 'PATCH',
        ...jsonBody(patch),
      }),
    onSuccess: () => {
      toast(t('settings.categoryUpdated'));
      return invalidate();
    },
  });
}

export function useDeleteCompanyCategory() {
  const { t } = usePreferences();
  const invalidate = useInvalidateCompanyCategories();
  return useMutation({
    mutationFn: (category: CompanyCategory) =>
      apiFetch<null>(`/api/company/categories/${category.id}`, { method: 'DELETE' }),
    onSuccess: (_, category) => {
      toast(t('settings.categoryDeleted', category.name));
      return invalidate();
    },
    onError: showError,
  });
}
