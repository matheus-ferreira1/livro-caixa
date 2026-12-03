import type {
  CompanyGenerateResponse,
  CompanyMonthConfirmedRequest,
  CompanyMonthResponse,
  CompanyMonthValuesRequest,
  CompanyRevenueRequest,
  CompanyRevenueResponse,
  CompanySettingsRequest,
  CompanySettingsResponse,
  MonthKey,
} from '@livro-caixa/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { TRANSACTIONS_KEY, showError } from '@/features/transactions/api';
import { apiFetch, jsonBody } from '@/shared/api/client';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';

export const COMPANY_SETTINGS_KEY = ['company-settings'] as const;
const COMPANY_MONTH_KEY = ['company-month'] as const;
const CATEGORIES_KEY = ['categories'] as const;

export function useCompanySettings() {
  return useQuery({
    queryKey: COMPANY_SETTINGS_KEY,
    queryFn: () => apiFetch<CompanySettingsResponse>('/api/company/settings'),
    staleTime: Infinity,
  });
}

/** Errors are shown inline by the section, so no toast here. */
export function useSaveCompanySettings() {
  const queryClient = useQueryClient();
  const { t } = usePreferences();
  return useMutation({
    mutationFn: (changes: CompanySettingsRequest) =>
      apiFetch<CompanySettingsResponse>('/api/company/settings', { method: 'PUT', ...jsonBody(changes) }),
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
      // Enabling creates the two categories, and the defaults of unsaved months come from the settings.
      void queryClient.invalidateQueries({ queryKey: CATEGORIES_KEY });
      return queryClient.invalidateQueries({ queryKey: COMPANY_MONTH_KEY });
    },
  });
}

export function useCompanyMonth(month: MonthKey, enabled: boolean) {
  return useQuery({
    queryKey: [...COMPANY_MONTH_KEY, month],
    queryFn: () => apiFetch<CompanyMonthResponse>(`/api/company/months/${month}`),
    enabled,
  });
}

/** The Fator R and the suggestion of neighboring months depend on this one, so every month refetches. */
function useInvalidateMonths() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: COMPANY_MONTH_KEY });
}

export function useSaveMonthValues(month: MonthKey) {
  const { t } = usePreferences();
  const invalidate = useInvalidateMonths();
  return useMutation({
    mutationFn: (values: CompanyMonthValuesRequest) =>
      apiFetch<CompanyMonthResponse>(`/api/company/months/${month}`, { method: 'PUT', ...jsonBody(values) }),
    onSuccess: () => {
      toast(t('company.valuesSavedToast'));
      return invalidate();
    },
  });
}

export function useToggleCost(month: MonthKey) {
  const invalidate = useInvalidateMonths();
  return useMutation({
    mutationFn: (flags: CompanyMonthConfirmedRequest) =>
      apiFetch<CompanyMonthResponse>(`/api/company/months/${month}`, { method: 'PATCH', ...jsonBody(flags) }),
    onSuccess: invalidate,
    onError: showError,
  });
}

export function useSaveRevenue(month: MonthKey) {
  const { t } = usePreferences();
  const invalidate = useInvalidateMonths();
  return useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: CompanyRevenueRequest }) =>
      apiFetch<CompanyRevenueResponse>(
        id ? `/api/company/revenues/${id}` : `/api/company/months/${month}/revenues`,
        { method: id ? 'PUT' : 'POST', ...jsonBody(input) },
      ),
    onSuccess: (_, { id }) => {
      toast(t(id ? 'company.revenueUpdatedToast' : 'company.revenueAddedToast'));
      return invalidate();
    },
  });
}

export function useDeleteRevenue() {
  const { t } = usePreferences();
  const invalidate = useInvalidateMonths();
  return useMutation({
    mutationFn: (id: string) => apiFetch<null>(`/api/company/revenues/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast(t('company.revenueRemovedToast'));
      return invalidate();
    },
    onError: showError,
  });
}

export function useGenerateEntries(month: MonthKey) {
  const queryClient = useQueryClient();
  const { t } = usePreferences();
  const invalidate = useInvalidateMonths();
  return useMutation({
    mutationFn: () =>
      apiFetch<CompanyGenerateResponse>(`/api/company/months/${month}/generate`, { method: 'POST' }),
    onSuccess: () => {
      toast(t('company.generatedToast'));
      void queryClient.invalidateQueries({ queryKey: TRANSACTIONS_KEY });
      return invalidate();
    },
    onError: showError,
  });
}
