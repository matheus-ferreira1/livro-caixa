import type { MessageKey } from '@livro-caixa/domain';
import { ArrowDown, ArrowUp, Check, Clock, Pencil, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import type { EntriesState } from './useEntriesState';
import type { EntryRowView } from './view-model';

/**
 * Column template shared by the header and every row: the seven columns of US-16 from 768px (min 1040px).
 * Below that each entry stacks into three lines: description and value, date and kind, then status and actions.
 */
const GRID =
  'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 px-4 md:grid-cols-[76px_minmax(220px,1fr)_170px_96px_136px_140px_92px] md:gap-3 md:px-5';

const STACKED = {
  description: '[grid-area:1/1/2/3] md:[grid-area:auto]',
  value: '[grid-area:1/3/2/4] md:[grid-area:auto]',
  date: '[grid-area:2/1/3/2] md:[grid-area:auto]',
  kind: '[grid-area:2/2/3/4] md:[grid-area:auto]',
  competencia: 'hidden md:block',
  status: '[grid-area:3/1/4/3] md:[grid-area:auto]',
  actions: '[grid-area:3/3/4/4] md:[grid-area:auto]',
};

const TALLER_TOUCH_AREA = 'relative max-md:after:absolute max-md:after:inset-x-0 max-md:after:-inset-y-1';

type SortKey = EntriesState['sort'];

const SORT_LABELS = {
  date: 'transactions.sortDate',
  description: 'transactions.sortDescription',
  value: 'transactions.sortValue',
} as const satisfies Record<SortKey, MessageKey>;

export interface RowActions {
  onToggleConfirmed: (row: EntryRowView) => void;
  onRecreatePersonal: (row: EntryRowView) => void;
  /** Called when the trash is clicked; the table asks for the confirmation only when this returns true. */
  canAskDelete: (row: EntryRowView) => boolean;
  onDelete: (row: EntryRowView) => void;
  onEdit: (row: EntryRowView) => void;
}

interface EntriesTableProps extends RowActions {
  rows: EntryRowView[];
  sort: { key: SortKey; dir: EntriesState['dir']; nextDir: (key: SortKey) => EntriesState['dir'] };
  onSort: (key: SortKey, dir: EntriesState['dir']) => void;
  empty: ReactNode;
  footer: ReactNode;
}

export function EntriesTable({ rows, sort, onSort, empty, footer, ...actions }: EntriesTableProps) {
  const { t } = usePreferences();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  return (
    <section
      aria-label={t('transactions.listLabel')}
      className="overflow-hidden rounded-[14px] border bg-card"
    >
      <div className="md:overflow-x-auto">
        <div className="md:min-w-[1040px]">
          <div
            className={cn(
              GRID,
              'min-h-11 border-b bg-muted text-xs font-semibold tracking-[0.06em] text-muted-foreground uppercase',
            )}
          >
            <SortButton label={t('companyLedger.columns.date')} column="date" sort={sort} onSort={onSort} />
            <SortButton
              label={t('companyLedger.columns.description')}
              column="description"
              sort={sort}
              onSort={onSort}
            />
            <span className="hidden md:block">{t('companyLedger.columns.type')}</span>
            <span className="hidden md:block">{t('companyLedger.columns.month')}</span>
            <span className="hidden md:block">{t('companyLedger.columns.status')}</span>
            <SortButton
              label={t('companyLedger.columns.amount')}
              column="value"
              sort={sort}
              onSort={onSort}
              alignEnd
            />
            <span className="hidden text-right md:block">{t('companyLedger.columns.actions')}</span>
          </div>
          {rows.map((row) => (
            <EntryRow
              key={row.id}
              row={row}
              deleting={deletingId === row.id}
              onAskDelete={() => {
                if (actions.canAskDelete(row)) setDeletingId(row.id);
              }}
              onCancelDelete={() => setDeletingId(null)}
              onToggleConfirmed={actions.onToggleConfirmed}
              onRecreatePersonal={actions.onRecreatePersonal}
              onDelete={actions.onDelete}
              onEdit={actions.onEdit}
            />
          ))}
          {rows.length === 0 && empty}
        </div>
      </div>
      {footer}
    </section>
  );
}

function SortButton({
  label,
  column,
  sort,
  onSort,
  alignEnd,
}: {
  label: string;
  column: SortKey;
  sort: EntriesTableProps['sort'];
  onSort: EntriesTableProps['onSort'];
  alignEnd?: boolean;
}) {
  const { t } = usePreferences();
  const active = sort.key === column;
  const next = sort.nextDir(column);
  const arrow = active ? (
    sort.dir === 'asc' ? (
      <ArrowUp className="size-3" strokeWidth={2.8} aria-hidden="true" />
    ) : (
      <ArrowDown className="size-3" strokeWidth={2.8} aria-hidden="true" />
    )
  ) : null;
  return (
    <button
      type="button"
      onClick={() => onSort(column, next)}
      aria-label={t('transactions.sortBy', t(SORT_LABELS[column]), next === 'asc')}
      className={cn(
        'flex min-h-11 items-center gap-1 border-0 bg-transparent p-0 tracking-[inherit] uppercase',
        alignEnd ? 'justify-self-end' : 'justify-self-start',
        active ? 'text-ink' : 'text-muted-foreground',
      )}
    >
      {alignEnd && arrow}
      {label}
      {!alignEnd && arrow}
    </button>
  );
}

interface EntryRowProps extends Omit<RowActions, 'canAskDelete'> {
  row: EntryRowView;
  deleting: boolean;
  onAskDelete: () => void;
  onCancelDelete: () => void;
}

function EntryRow({
  row,
  deleting,
  onAskDelete,
  onCancelDelete,
  onToggleConfirmed,
  onRecreatePersonal,
  onDelete,
  onEdit,
}: EntryRowProps) {
  const { t } = usePreferences();
  return (
    <div className={cn('border-b border-divider', deleting ? 'bg-expense-row' : 'bg-card')}>
      <div className={cn(GRID, 'min-h-16 gap-y-0.5 pt-3 pb-2 md:py-3')}>
        <div
          className={cn(STACKED.date, 'flex items-baseline gap-1.5 md:flex-col md:items-stretch md:gap-0')}
        >
          <span className="font-mono text-[13px] font-medium md:text-sm">{row.day}</span>
          <span className="text-xs text-muted-foreground">{row.weekday}</span>
          {row.issuedOn && <span className="text-xs text-muted-foreground">{row.issuedOn}</span>}
        </div>
        <div className={cn(STACKED.description, 'flex min-w-0 flex-col gap-0.5')}>
          <span className="font-semibold">{row.description}</span>
          {(row.marks.length > 0 || row.canRecreatePersonal) && (
            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted-foreground">
              {row.marks.map((mark) => (
                <span key={mark}>{mark}</span>
              ))}
              {row.canRecreatePersonal && (
                <button
                  type="button"
                  onClick={() => onRecreatePersonal(row)}
                  className="min-h-8 rounded-lg border bg-card px-2.5 text-[13px] font-semibold text-settlement"
                >
                  {t('companyLedger.marks.recreatePersonal')}
                </button>
              )}
            </span>
          )}
        </div>
        <span
          className={cn(
            STACKED.kind,
            'justify-self-start rounded-full px-2.5 py-[3px] text-[13px] font-semibold whitespace-nowrap max-md:bg-transparent!',
            row.kindText,
            row.kindBg,
          )}
        >
          {row.kindLabel}
        </span>
        <span className={cn(STACKED.competencia, 'font-mono text-sm')}>{row.competencia}</span>
        <div className={cn(STACKED.status, 'flex items-center gap-2 max-md:mt-1.5')}>
          <button
            type="button"
            onClick={() => onToggleConfirmed(row)}
            aria-pressed={row.confirmed}
            aria-label={t('transactions.statusToggle', row.statusLabel)}
            className={cn(
              TALLER_TOUCH_AREA,
              'flex min-h-9 items-center gap-1.5 justify-self-start rounded-full border px-3 text-[13px] font-semibold',
              row.confirmed
                ? 'border-income-border bg-income-bg text-income'
                : 'border-dashed border-pending-border bg-pending-bg text-pending',
            )}
          >
            {row.confirmed ? (
              <Check className="size-[15px]" strokeWidth={2.4} aria-hidden="true" />
            ) : (
              <Clock className="size-[15px]" aria-hidden="true" />
            )}
            {row.statusLabel}
          </button>
        </div>
        <span
          className={cn(
            STACKED.value,
            'self-start text-right font-mono text-[15px] font-semibold whitespace-nowrap md:self-auto',
            row.valueText,
          )}
        >
          {row.valueLabel}
        </span>
        <div className={cn(STACKED.actions, 'flex justify-end gap-1 max-md:mt-1.5')}>
          <button
            type="button"
            onClick={() => onEdit(row)}
            aria-label={t('companyLedger.entries.editAria', row.description)}
            className="flex size-11 items-center justify-center rounded-lg text-icon hover:bg-accent md:size-10"
          >
            <Pencil className="size-[17px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onAskDelete}
            aria-label={t('companyLedger.entries.deleteAria', row.description)}
            className="flex size-11 items-center justify-center rounded-lg text-expense hover:bg-expense-row md:size-10"
          >
            <Trash2 className="size-[17px]" aria-hidden="true" />
          </button>
        </div>
      </div>
      {deleting && (
        <div className="flex flex-wrap items-center justify-end gap-2.5 px-4 pb-3.5 md:px-5">
          <span className="text-sm font-semibold text-expense">
            {t(
              row.derived ? 'companyLedger.entries.removeConfirm' : 'companyLedger.entries.deleteConfirm',
              row.description,
            )}
          </span>
          <button
            type="button"
            onClick={onCancelDelete}
            className="min-h-11 rounded-lg border bg-card px-3.5 text-sm font-semibold text-ink md:min-h-9"
          >
            {t('companyLedger.entries.cancel')}
          </button>
          <button
            type="button"
            onClick={() => onDelete(row)}
            className="min-h-11 rounded-lg bg-expense px-3.5 text-sm font-semibold text-on-accent md:min-h-9"
          >
            {t(row.derived ? 'companyLedger.entries.remove' : 'companyLedger.entries.delete')}
          </button>
        </div>
      )}
    </div>
  );
}
