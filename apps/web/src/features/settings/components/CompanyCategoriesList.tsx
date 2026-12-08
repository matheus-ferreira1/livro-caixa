import {
  CATEGORY_PALETTE,
  searchCategories,
  toPaletteColor,
  validateCategoryName,
  type Category,
  type CategoryColor,
} from '@livro-caixa/domain';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import {
  useCompanyCategories,
  useCreateCompanyCategory,
  useDeleteCompanyCategory,
  useUpdateCompanyCategory,
  type CompanyCategory,
} from '@/features/company/api';
import { isUnauthorized } from '@/shared/api/query-client';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import { settingsInputClass } from './CategoriesSection';
import { ColorSwatches } from './ColorSwatches';

/** Past this many categories the list gets a search, as the personal one does (US-11). */
const SEARCH_THRESHOLD = 8;

/** The company has only expense categories, so the personal naming rules apply to them as `despesa`. */
const asCategory = ({ id, name, color }: CompanyCategory): Category => ({ id, name, color, type: 'despesa' });

function CategoryEditor({
  category,
  categories,
  onDone,
}: {
  category: CompanyCategory;
  categories: Category[];
  onDone: () => void;
}) {
  const { t } = usePreferences();
  const nameId = useId();
  const [name, setName] = useState(category.name);
  const [color, setColor] = useState<CategoryColor>(toPaletteColor(category.color));
  const [error, setError] = useState('');
  const update = useUpdateCompanyCategory();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const invalid = validateCategoryName(name, 'despesa', categories, t, category.id);
    if (invalid) {
      setError(invalid);
      return;
    }
    update.mutate(
      { id: category.id, patch: { name: name.trim(), color } },
      {
        onSuccess: onDone,
        onError: (failure) => {
          if (!isUnauthorized(failure)) setError(failure.message);
        },
      },
    );
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-wrap items-center gap-2.5 py-1">
      <div className="flex flex-[1_1_180px] flex-col gap-1">
        <label htmlFor={nameId} className="text-[13px] font-semibold text-muted-foreground">
          {t('settings.name')}
        </label>
        <input
          id={nameId}
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError('');
          }}
          className="h-10 rounded-lg border border-input bg-card px-2.5 font-medium text-ink outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
      </div>
      <ColorSwatches label={t('settings.categoryColor')} value={color} onChange={setColor} size="sm" />
      <div className="ml-auto flex gap-1.5">
        <button
          type="button"
          onClick={onDone}
          className="min-h-10 rounded-lg border bg-card px-3 text-sm font-semibold text-ink"
        >
          {t('settings.cancel')}
        </button>
        <button
          type="submit"
          disabled={update.isPending}
          className="min-h-10 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground disabled:bg-icon"
        >
          {t('settings.save')}
        </button>
      </div>
      {error && (
        <span role="alert" className="basis-full text-sm font-semibold text-expense">
          {error}
        </span>
      )}
    </form>
  );
}

function CategoryView({
  category,
  usage,
  onEdit,
}: {
  category: CompanyCategory;
  usage: number;
  onEdit: () => void;
}) {
  const { t } = usePreferences();
  const remove = useDeleteCompanyCategory();
  const inUse = usage > 0;
  const deleteLabel = inUse ? t('category.inUse', category.name) : t('settings.delete', category.name);
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="size-3.5 flex-none rounded"
        style={{ backgroundColor: category.color }}
      />
      <span className="min-w-0 flex-1 truncate font-semibold">{category.name}</span>
      <button
        type="button"
        aria-label={t('settings.edit', category.name)}
        onClick={onEdit}
        className="flex size-11 items-center justify-center rounded-lg text-icon hover:bg-background"
      >
        <Pencil className="size-[17px]" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={deleteLabel}
        title={deleteLabel}
        disabled={inUse || remove.isPending}
        onClick={() => remove.mutate(category)}
        className={cn(
          'flex size-11 items-center justify-center rounded-lg',
          inUse ? 'cursor-not-allowed text-disabled-text' : 'text-expense hover:bg-expense-row',
        )}
      >
        <Trash2 className="size-[17px]" aria-hidden="true" />
      </button>
    </div>
  );
}

function NewCategoryForm({ categories }: { categories: Category[] }) {
  const { t } = usePreferences();
  const nameId = useId();
  const [name, setName] = useState('');
  const [color, setColor] = useState<CategoryColor>(CATEGORY_PALETTE[0]);
  const [error, setError] = useState('');
  const create = useCreateCompanyCategory();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const invalid = validateCategoryName(name, 'despesa', categories, t);
    if (invalid) {
      setError(invalid);
      return;
    }
    create.mutate(
      { name: name.trim(), color },
      {
        onSuccess: () => setName(''),
        onError: (failure) => {
          if (!isUnauthorized(failure)) setError(failure.message);
        },
      },
    );
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-wrap items-end gap-4">
      <div className="flex flex-[1_1_240px] flex-col gap-1.5">
        <label htmlFor={nameId} className="text-sm font-semibold">
          {t('settings.newCategory')}
        </label>
        <input
          id={nameId}
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError('');
          }}
          placeholder={t('settings.newCategoryPlaceholder')}
          className={settingsInputClass}
        />
      </div>
      <div className="flex min-h-11 items-center">
        <ColorSwatches label={t('settings.newCategoryColor')} value={color} onChange={setColor} />
      </div>
      <button
        type="submit"
        disabled={create.isPending}
        className="flex min-h-11 items-center gap-2 rounded-[10px] bg-primary px-[18px] font-semibold text-primary-foreground disabled:bg-icon"
      >
        <Plus className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
        {t('settings.add')}
      </button>
      {error && (
        <span role="alert" className="basis-full text-sm font-semibold text-expense">
          {error}
        </span>
      )}
    </form>
  );
}

/** The company's expense categories: add, rename and delete, with the controls and rules of US-11. */
export function CompanyCategoriesList() {
  const { t } = usePreferences();
  const { data } = useCompanyCategories();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const searchId = useId();
  if (!data) return null;

  const all = data.categories.map(asCategory);
  const visible = new Set(searchCategories(all, query, editingId).map((category) => category.id));
  const items = data.categories.filter((category) => visible.has(category.id));

  return (
    <div role="group" aria-labelledby="company-categories-title" className="flex flex-col gap-4">
      <h3 id="company-categories-title" className="m-0 text-base font-bold">
        {t('companyLedger.settings.categoriesHeading')}
      </h3>
      <NewCategoryForm categories={all} />
      {all.length > SEARCH_THRESHOLD && (
        <div className="flex w-full max-w-[360px] flex-col gap-1.5">
          <label htmlFor={searchId} className="sr-only">
            {t('settings.searchCategories')}
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('settings.searchCategoriesPlaceholder')}
            className={settingsInputClass}
          />
        </div>
      )}
      <div className="overflow-hidden rounded-[14px] border">
        {items.map((category) => (
          <div
            key={category.id}
            className="flex min-h-14 flex-col justify-center border-b border-divider px-4 py-1.5 last:border-b-0"
          >
            {editingId === category.id ? (
              <CategoryEditor category={category} categories={all} onDone={() => setEditingId(null)} />
            ) : (
              <CategoryView
                category={category}
                usage={data.usage[category.id] ?? 0}
                onEdit={() => setEditingId(category.id)}
              />
            )}
          </div>
        ))}
        {items.length === 0 && query.trim() && (
          <p className="m-0 px-4 py-4 text-sm text-muted-foreground">
            {t('settings.noCategoryMatch', query.trim())}
          </p>
        )}
      </div>
    </div>
  );
}
