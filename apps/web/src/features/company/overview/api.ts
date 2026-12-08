import type { CompanyOverviewResponse, MonthKey } from '@livro-caixa/domain';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/shared/api/client';
import { COMPANY_KEY } from '../api';

/** The client's "today" is part of the key: a visit after midnight must not reuse yesterday's answer. */
export function useCompanyOverview(month: MonthKey, today: string, enabled: boolean) {
  return useQuery({
    queryKey: [...COMPANY_KEY, 'overview', month, today],
    queryFn: () => apiFetch<CompanyOverviewResponse>(`/api/company/overview?month=${month}&today=${today}`),
    enabled,
  });
}
