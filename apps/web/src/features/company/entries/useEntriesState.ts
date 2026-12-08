import {
  COMPANY_ENTRY_KINDS,
  PAGE_SIZES,
  defaultSortDirection,
  isMonthBefore,
  todayIso,
  type CompanyEntriesQuery,
  type ListMode,
  type MonthKey,
} from '@livro-caixa/domain';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useCompanySettings } from '../api';
import { initialCompetencia, monthParam } from '../view-model';

type KindFilter = CompanyEntriesQuery['kind'];
type StatusFilter = CompanyEntriesQuery['status'];
type SortKey = CompanyEntriesQuery['sort'];
type SortDirection = CompanyEntriesQuery['dir'];

export interface EntriesState {
  mode: ListMode;
  month: MonthKey;
  kind: KindFilter;
  status: StatusFilter;
  query: string;
  sort: SortKey;
  dir: SortDirection;
  page: number;
  pageSize: number;
}

/** What the sheet shows: nothing, a new entry (a faturamento, the default type) or the entry being edited. */
export type SheetTarget = { kind: 'new' } | { kind: 'edit'; id: string } | null;

const URL_KEYS: Record<keyof EntriesState, string> = {
  mode: 'modo',
  month: 'mes',
  kind: 'tipo',
  status: 'status',
  query: 'busca',
  sort: 'ordem',
  dir: 'direcao',
  page: 'pagina',
  pageSize: 'itens',
};
const NEW_PARAM = 'novo';
const NEW_REVENUE = 'faturamento';
const EDIT_PARAM = 'editar';

/** The size the API serves that matches, or the default one. */
export const pageSizeOf = (size: number): CompanyEntriesQuery['pageSize'] =>
  PAGE_SIZES.find((option) => option === size) ?? PAGE_SIZES[0];

const oneOf = <T extends string>(value: string | null, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;

function parse(params: URLSearchParams, defaultMonth: MonthKey, firstMonth: MonthKey | null): EntriesState {
  const mode = oneOf(params.get('modo'), ['month', 'all'] as const, 'month');
  const sort = oneOf(params.get('ordem'), ['date', 'description', 'value'] as const, 'date');
  return {
    mode,
    month: clampToFirst(monthParam(params.get('mes')) ?? defaultMonth, firstMonth),
    kind: oneOf(params.get('tipo'), ['all', ...COMPANY_ENTRY_KINDS] as const, 'all'),
    status: oneOf(params.get('status'), ['all', 'confirmed', 'pending'] as const, 'all'),
    query: params.get('busca') ?? '',
    sort,
    dir: oneOf(params.get('direcao'), ['asc', 'desc'] as const, defaultSortDirection(sort, mode)),
    page: Math.max(1, Number(params.get('pagina')) || 1),
    pageSize: pageSizeOf(Number(params.get('itens'))),
  };
}

/** A month before the first competência has no data, so a link to one lands on the first. */
const clampToFirst = (month: MonthKey, firstMonth: MonthKey | null): MonthKey =>
  firstMonth !== null && isMonthBefore(month, firstMonth) ? firstMonth : month;

function sheetOf(params: URLSearchParams): SheetTarget {
  const editId = params.get(EDIT_PARAM);
  if (editId) return { kind: 'edit', id: editId };
  return params.get(NEW_PARAM) === NEW_REVENUE ? { kind: 'new' } : null;
}

/**
 * Mode, month, filters, sort, page and the open sheet live in the URL, so a view can be linked to and
 * reloaded, and the Competência tab can open the sheet on an entry.
 */
export function useEntriesState() {
  const { data: settings } = useCompanySettings();
  const [params, setParams] = useSearchParams();
  const today = todayIso();
  const firstMonth = settings?.firstMonth ?? null;
  const defaultMonth = initialCompetencia(today, firstMonth);
  const state = useMemo(() => parse(params, defaultMonth, firstMonth), [params, defaultMonth, firstMonth]);
  const sheet = useMemo(() => sheetOf(params), [params]);

  const write = useCallback(
    (change: (current: EntriesState) => EntriesState, nextSheet: (current: SheetTarget) => SheetTarget) =>
      setParams(
        (current) => {
          const next = change(parse(current, defaultMonth, firstMonth));
          const defaults = parse(new URLSearchParams(), defaultMonth, firstMonth);
          const defaultDir = defaultSortDirection(next.sort, next.mode);
          const out = new URLSearchParams();
          for (const key of Object.keys(URL_KEYS) as (keyof EntriesState)[]) {
            const value = next[key];
            const isDefault = key === 'dir' ? value === defaultDir : value === defaults[key];
            if (!isDefault) out.set(URL_KEYS[key], String(value));
          }
          const target = nextSheet(sheetOf(current));
          if (target?.kind === 'new') out.set(NEW_PARAM, NEW_REVENUE);
          if (target?.kind === 'edit') out.set(EDIT_PARAM, target.id);
          return out;
        },
        { replace: true },
      ),
    [setParams, defaultMonth, firstMonth],
  );

  const update = useCallback(
    (patch: Partial<EntriesState>, { resetPage = true } = {}) =>
      write(
        (current) => ({ ...current, ...(resetPage ? { page: 1 } : {}), ...patch }),
        (current) => current,
      ),
    [write],
  );

  const setSheet = useCallback(
    (target: SheetTarget, patch: Partial<EntriesState> = {}) =>
      write(
        (current) => ({ ...current, ...patch }),
        () => target,
      ),
    [write],
  );

  return { state, update, sheet, setSheet, today, firstMonth };
}
