import { isMonthBefore, MAX_MONTHS_AHEAD, monthOf, shiftMonth, todayIso, type MonthKey } from '@livro-caixa/domain';
import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { useCompanySettings } from './api';
import { initialCompetencia, monthParam } from './view-model';

/** The API refuses a competência past this one, so a linked month beyond it shows this one instead. */
const lastViewableMonth = (): MonthKey => shiftMonth(monthOf(todayIso()), MAX_MONTHS_AHEAD);

/**
 * The viewed month of the company area lives in `?mes=`, the default (this month, never before the
 * first competência) left out, so a month can be linked to and reloaded.
 */
export function useCompanyMonthParam() {
  const { data: settings } = useCompanySettings();
  const [params, setParams] = useSearchParams();
  const firstMonth = settings?.firstMonth ?? null;
  const requested = monthParam(params.get('mes')) ?? initialCompetencia(todayIso(), firstMonth);
  const afterFirst = firstMonth !== null && isMonthBefore(requested, firstMonth) ? firstMonth : requested;
  const month = isMonthBefore(lastViewableMonth(), afterFirst) ? lastViewableMonth() : afterFirst;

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
