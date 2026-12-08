import type {
  CompanyDerivedEntryRequest,
  CompanyEntriesQuery,
  CompanyEntriesResponse,
  CompanyEntryRequest,
  CompanyEntryResponse,
} from '@livro-caixa/domain';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { TRANSACTIONS_KEY, showError } from '@/features/transactions/api';
import { apiFetch, jsonBody } from '@/shared/api/client';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { COMPANY_KEY } from '../api';

export function useCompanyEntries(params: CompanyEntriesQuery, enabled: boolean) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== '') query.set(key, String(value));
  }
  return useQuery({
    queryKey: [...COMPANY_KEY, 'entries', params],
    queryFn: () => apiFetch<CompanyEntriesResponse>(`/api/company/entries?${query}`),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Pró-labore and dividends are linked to personal receitas, so a write may change that ledger too. */
function useRefreshAfterWrite() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: TRANSACTIONS_KEY });
    return queryClient.invalidateQueries({ queryKey: COMPANY_KEY });
  };
}

export type EntryBody = CompanyEntryRequest | CompanyDerivedEntryRequest;

/** Errors are shown inline by the sheet, so no toast here. */
export function useSaveCompanyEntry() {
  const refresh = useRefreshAfterWrite();
  return useMutation({
    mutationFn: ({ id, body }: { id: string | null; body: EntryBody }) =>
      apiFetch<{ entry: CompanyEntryResponse }>(id ? `/api/company/entries/${id}` : '/api/company/entries', {
        method: id ? 'PUT' : 'POST',
        ...jsonBody(body),
      }),
    onSuccess: refresh,
  });
}

export function useSetEntryConfirmed() {
  const refresh = useRefreshAfterWrite();
  return useMutation({
    mutationFn: ({ id, confirmed }: { id: string; confirmed: boolean }) =>
      apiFetch<{ entry: CompanyEntryResponse }>(`/api/company/entries/${id}/confirmed`, {
        method: 'PATCH',
        ...jsonBody({ confirmed }),
      }),
    onSuccess: refresh,
    onError: showError,
  });
}

export function useRecreatePersonal() {
  const { t } = usePreferences();
  const refresh = useRefreshAfterWrite();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ entry: CompanyEntryResponse }>(`/api/company/entries/${id}/personal`, { method: 'POST' }),
    onSuccess: () => {
      toast(t('companyLedger.toast.personalRecreated'));
      return refresh();
    },
    onError: showError,
  });
}
