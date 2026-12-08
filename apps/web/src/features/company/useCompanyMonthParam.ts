import { isMonthBefore, todayIso, type MonthKey } from '@livro-caixa/domain';
import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { useCompanySettings } from './api';
import { initialCompetencia, monthParam } from './view-model';

/**
 * The viewed month of the company area lives in `?mes=`, the default (this month, never before the
 * first competência) left out, so a month can be linked to and reloaded.
 */
export function useCompanyMonthParam() {
  const { data: settings } = useCompanySettings();
  const [params, setParams] = useSearchParams();
  const firstMonth = settings?.firstMonth ?? null;
  const requested = monthParam(params.get('mes')) ?? initialCompetencia(todayIso(), firstMonth);
  const month = firstMonth !== null && isMonthBefore(requested, firstMonth) ? firstMonth : requested;

  const setMonth = useCallback(
    (next: MonthKey) =>
      setParams(
        (current) => {
          const updated = new URLSearchParams(current);
          if (next === initialCompetencia(todayIso(), firstMonth)) updated.delete('mes');
          else updated.set('mes', next);
          return updated;
        },
        { replace: true },
      ),
    [setParams, firstMonth],
  );

  return { month, setMonth, firstMonth };
}
