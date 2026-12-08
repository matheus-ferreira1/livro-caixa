import {
  COMPANY_ENTRY_KINDS,
  defaultSortDirection,
  isMonthBefore,
  monthLabel,
  monthOf,
  shiftMonth,
  validateEntryDeletion,
  type CompanyEntryResponse,
  type ListMode,
} from '@livro-caixa/domain';
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import { useMemo } from 'react';
import { toast } from 'sonner';
import { Pager } from '@/features/transactions/components/Pager';
import { ArrowButton } from '@/shared/ArrowButton';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import { Segmented } from '@/shared/Segmented';
import { useCompanyCategories, useCompanyMonth, useCompanySettings, useDeleteCompanyEntry } from '../api';
import { kindLabelKey, lastViewableMonth } from '../view-model';
import { useCompanyEntries, useRecreatePersonal, useSetEntryConfirmed } from './api';
import { EntriesTable } from './EntriesTable';
import { EntryFormSheet, type EntryFormTarget } from './EntryFormSheet';
import { pageSizeOf, useEntriesState, type EntriesState } from './useEntriesState';
import { entryDraftOf, entryRowView, newEntryDraft } from './view-model';

const MODE_OPTIONS = [
  ['month', 'companyLedger.entries.modeMonth'],
  ['all', 'companyLedger.entries.modeAll'],
] as const;

const STATUS_OPTIONS = [
  ['all', 'companyLedger.entries.statusAll'],
  ['confirmed', 'companyLedger.entries.statusConfirmed'],
  ['pending', 'companyLedger.entries.statusPending'],
] as const;

/** The Lançamentos tab: the company's cash book, by month or all of it, with the sheet that edits it. */
export default function CompanyEntriesTab() {
  const l10n = usePreferences();
  const { t, money } = l10n;
  const { state, update, sheet, setSheet, today, firstMonth } = useEntriesState();
  const { data: settings } = useCompanySettings();
  const { data: catalog } = useCompanyCategories();
  const isAll = state.mode === 'all';
  const toggle = useSetEntryConfirmed();
  const recreate = useRecreatePersonal();
  const remove = useDeleteCompanyEntry();

  const list = useCompanyEntries(
    {
      month: isAll ? 'all' : state.month,
      kind: state.kind,
      status: state.status,
      q: state.query.trim(),
      sort: state.sort,
      dir: state.dir,
      page: state.page,
      pageSize: pageSizeOf(state.pageSize),
    },
    true,
  );
  // An entry opened from the Competência tab may be dated outside the viewed month, so the competência's own list backs the lookup.
  const competencia = useCompanyMonth(state.month, sheet?.kind === 'edit');

  const items = useMemo(() => list.data?.items ?? [], [list.data]);
  const rows = items.map((entry) => entryRowView(entry, l10n));
  const editedEntry = findEntry(sheet, items, competencia.data);

  const formTarget: EntryFormTarget | null =
    sheet?.kind === 'new'
      ? { entry: null, draft: newEntryDraft(state.month, today) }
      : editedEntry
        ? { entry: editedEntry, draft: entryDraftOf(editedEntry, l10n) }
        : null;

  const changeMode = (mode: ListMode) =>
    update({ mode, sort: 'date', dir: defaultSortDirection('date', mode) });
  const nextSortDirection = (key: typeof state.sort) =>
    state.sort === key ? (state.dir === 'asc' ? 'desc' : 'asc') : defaultSortDirection(key, state.mode);
  const atLastMonth = !isMonthBefore(state.month, lastViewableMonth());
  const atFirstMonth = firstMonth !== null && !isMonthBefore(firstMonth, state.month);

  const filtersActive = state.kind !== 'all' || state.status !== 'all' || state.query.trim() !== '';
  const emptyHint = filtersActive
    ? t('companyLedger.entries.emptyFiltered')
    : isAll
      ? null
      : t('companyLedger.entries.emptyMonth');

  const askDelete = (id: string) => {
    const entry = items.find((item) => item.id === id);
    const problem = entry ? validateEntryDeletion(entry) : null;
    if (problem) toast.error(t(problem));
    return problem === null;
  };

  const pager = list.data && (
    <Pager
      {...list.data}
      pageSize={state.pageSize}
      onPage={(page) => update({ page }, { resetPage: false })}
      onPageSize={(pageSize) => update({ pageSize })}
    />
  );
  // The totals come from the API, so they cover the whole filtered month and not only this page.
  const footer = isAll ? (
    pager
  ) : (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted px-4 py-3.5 text-sm text-muted-foreground md:px-5">
        <span>{t('companyLedger.entries.footerCount', items.length, list.data?.total ?? 0)}</span>
        <span className="flex flex-wrap gap-5 font-mono">
          <strong className="text-income">
            {t('companyLedger.entries.footerIn', money.format(list.data?.totals.inCents ?? 0))}
          </strong>
          <strong className="text-expense">
            {t('companyLedger.entries.footerOut', money.format(list.data?.totals.outCents ?? 0))}
          </strong>
        </span>
      </div>
      {pager}
    </>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Segmented
            label={t('companyLedger.entries.modeLabel')}
            size="sm"
            value={state.mode}
            options={MODE_OPTIONS.map(([value, key]) => [value, t(key)] as const)}
            onChange={changeMode}
            className="self-start"
          />
          {!isAll && (
            <div className="flex items-center gap-2">
              <ArrowButton
                label={t('transactions.previousMonth')}
                disabled={atFirstMonth}
                onClick={() => update({ month: shiftMonth(state.month, -1) })}
              >
                <ChevronLeft className="size-[18px]" aria-hidden="true" />
              </ArrowButton>
              <h2 className="m-0 min-w-0 text-center text-[clamp(20px,6vw,24px)] font-bold whitespace-nowrap sm:min-w-[220px]">
                {monthLabel(state.month, t)}
              </h2>
              <ArrowButton
                label={t('transactions.nextMonth')}
                disabled={atLastMonth}
                onClick={() => update({ month: shiftMonth(state.month, 1) })}
              >
                <ChevronRight className="size-[18px]" aria-hidden="true" />
              </ArrowButton>
            </div>
          )}
        </div>
        <NewEntryButton onClick={() => setSheet({ kind: 'new' })} className="max-sm:w-full" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-semibold">
            {t('companyLedger.columns.type')}
            <select
              value={state.kind}
              onChange={(event) => update({ kind: event.target.value as EntriesState['kind'] })}
              className="h-11 rounded-[10px] border border-input bg-card px-3 font-normal text-ink"
            >
              <option value="all">{t('companyLedger.kind.all')}</option>
              {COMPANY_ENTRY_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {t(kindLabelKey(kind))}
                </option>
              ))}
            </select>
          </label>
          <Segmented
            label={t('companyLedger.entries.statusLabel')}
            value={state.status}
            options={STATUS_OPTIONS.map(([value, key]) => [value, t(key)] as const)}
            onChange={(status) => update({ status })}
          />
        </div>
        <label className="flex min-h-11 min-w-[220px] flex-[0_1_340px] items-center gap-2 rounded-[10px] border bg-card px-3.5 text-muted-foreground focus-within:ring-[3px] focus-within:ring-ring/50">
          <Search className="size-[18px] flex-none" aria-hidden="true" />
          <span className="sr-only">{t('companyLedger.entries.searchLabel')}</span>
          <input
            type="search"
            value={state.query}
            onChange={(event) => update({ query: event.target.value })}
            placeholder={t('companyLedger.entries.searchPlaceholder')}
            className="min-w-0 flex-1 border-0 bg-transparent text-ink outline-none placeholder:text-muted-foreground"
          />
        </label>
      </div>

      <EntriesTable
        rows={rows}
        sort={{ key: state.sort, dir: state.dir, nextDir: nextSortDirection }}
        onSort={(sort, dir) => update({ sort, dir })}
        onToggleConfirmed={(row) => toggle.mutate({ id: row.id, confirmed: !row.confirmed })}
        onRecreatePersonal={(row) => recreate.mutate(row.id)}
        canAskDelete={(row) => askDelete(row.id)}
        onDelete={(row) => remove.mutate(row.id)}
        onEdit={(row) => setSheet({ kind: 'edit', id: row.id })}
        empty={
          <div className="flex flex-col items-center gap-3 px-5 py-14 text-center text-muted-foreground">
            <span className="text-base font-semibold text-ink">{t('companyLedger.entries.emptyTitle')}</span>
            {emptyHint && <span>{emptyHint}</span>}
            <NewEntryButton onClick={() => setSheet({ kind: 'new' })} withIcon={false} />
          </div>
        }
        footer={footer}
      />

      {settings && (
        <EntryFormSheet
          target={formTarget}
          settings={settings}
          categories={catalog?.categories ?? []}
          onClose={() => setSheet(null)}
          onSaved={(saved) =>
            // Show the month the entry landed in, as the transactions list does after saving.
            setSheet(null, isAll ? {} : { month: monthOf(saved.date) })
          }
        />
      )}
    </div>
  );
}

function findEntry(
  sheet: ReturnType<typeof useEntriesState>['sheet'],
  items: CompanyEntryResponse[],
  competencia: ReturnType<typeof useCompanyMonth>['data'],
): CompanyEntryResponse | null {
  if (sheet?.kind !== 'edit') return null;
  const known = [...items, ...(competencia?.revenues ?? []), ...(competencia?.entries ?? [])];
  return known.find((entry) => entry.id === sheet.id) ?? null;
}

function NewEntryButton({
  onClick,
  withIcon = true,
  className,
}: {
  onClick: () => void;
  withIcon?: boolean;
  className?: string;
}) {
  const { t } = usePreferences();
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-primary px-[18px] font-semibold text-primary-foreground hover:bg-primary/90',
        className,
      )}
    >
      {withIcon && <Plus className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />}
      {t('companyLedger.entries.new')}
    </button>
  );
}
