import type {
  Asset,
  AutoAsset,
  Category,
  CompanyEntry,
  CompanyLedgerMonth,
  CompanyLedgerSettings,
  MonthKey,
  PublicUser,
  Settings,
  Translate,
  Snapshot,
  Transaction,
} from '@livro-caixa/domain';

export interface Clock {
  now(): number;
}

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}

export interface StoredUser extends PublicUser {
  passwordHash: string;
}

export interface UserRepository {
  findByEmail(email: string): StoredUser | null;
  findById(id: string): StoredUser | null;
  create(user: StoredUser): void;
  updatePassword(id: string, passwordHash: string): void;
  count(): number;
}

export interface Session {
  tokenHash: string;
  userId: string;
  expiresAt: number;
  persistent: boolean;
}

export interface SessionRepository {
  create(session: Session): void;
  findByTokenHash(tokenHash: string): Session | null;
  delete(tokenHash: string): void;
  deleteForUser(userId: string): void;
  /** Deletes the sessions that expired at or before `now` and returns how many there were. */
  deleteExpired(now: number): number;
}

export interface TransactionRepository {
  listByMonth(month: MonthKey): Transaction[];
  listAll(): Transaction[];
  findById(id: string): Transaction | null;
  insert(transaction: Transaction): void;
  /** Inserts all of them or, on any failure, none. */
  insertMany(transactions: Transaction[]): void;
  update(transaction: Transaction): void;
  delete(id: string): boolean;
}

export interface CategoryRepository {
  list(): Category[];
  findById(id: string): Category | null;
  insert(category: Category): void;
  update(category: Category): void;
  delete(id: string): void;
}

/** The instance language's translator, read when it is needed so a language change applies at once. */
export type TranslateProvider = () => Translate;

export interface SettingsRepository {
  get(): Settings;
  save(settings: Settings): void;
}

export interface AssetRepository {
  /** In the order they were added, which fixes each institution's color. */
  list(): Asset[];
  findById(id: string): Asset | null;
  insert(asset: Asset): void;
  update(asset: Asset): void;
  delete(id: string): boolean;
  /** The quotable assets last checked at or before `checkedBefore`, or never. */
  listQuotesDue(checkedBefore: number): AutoAsset[];
  /**
   * Stamps the check and stores the quote. A null quote keeps the price and the time of the last
   * quote, marks the failure and clears the daily change, which would be an old one. Ignored if
   * the asset's ticker changed meanwhile.
   */
  recordQuote(asset: QuotedAsset, quote: Quote | null, checkedAt: number): void;
  /** For when nothing fetches quotes anymore: earlier quotes turn old, and their daily changes with them. */
  markQuotesUnavailable(): void;
}

/** The asset as it was when its quote was requested. */
export type QuotedAsset = Pick<AutoAsset, 'id' | 'name'>;

export interface Quote {
  priceCents: number;
  /** Null when the source does not say. */
  dayChangeBps: number | null;
  /** When the price was current, in epoch ms. Null when the source does not say. */
  quotedAt: number | null;
}

export interface QuoteProvider {
  /** Null when there is no quote for that ticker. */
  quote(ticker: string, signal?: AbortSignal): Promise<Quote | null>;
}

export interface SnapshotRepository {
  /** Oldest first. */
  list(): Snapshot[];
  insert(snapshot: Snapshot): void;
  /** Adds the closing and updates its assets together or, on any failure, not at all. */
  registerClosing(snapshot: Snapshot, assets: Asset[]): void;
}

/** A company expense category (US-16): name and color from the personal palette. */
export type CompanyCategory = Pick<Category, 'id' | 'name' | 'color'>;

/** The company area's storage: its single settings row, the competências, the cash-book entries and the expense categories. */
export interface CompanyRepository {
  getSettings(): CompanyLedgerSettings;
  /** Saves the settings and the categories created for them together or, on any failure, not at all. */
  saveSettings(
    settings: CompanyLedgerSettings,
    created?: { receitaCategories?: Category[]; expenseCategories?: CompanyCategory[] },
  ): void;
  /** Oldest first. */
  listMonths(): CompanyLedgerMonth[];
  /** The competências whose personal receitas US-15 generated before the ledger rewrite. */
  listLegacyGeneratedMonths(): MonthKey[];
  /** Inserts the competência or replaces its stored values. */
  saveMonth(month: CompanyLedgerMonth): void;
  /** In creation order, dismissed entries included. */
  listEntries(): CompanyEntry[];
  findEntry(id: string): CompanyEntry | null;
  insertEntry(entry: CompanyEntry): void;
  updateEntry(entry: CompanyEntry): void;
  deleteEntry(id: string): boolean;
  listCategories(): CompanyCategory[];
  findCategory(id: string): CompanyCategory | null;
  insertCategory(category: CompanyCategory): void;
  updateCategory(category: CompanyCategory): void;
  deleteCategory(id: string): void;
  /** How many entries use each category. */
  categoryUsage(): Record<string, number>;
}

/** Runs the work in one database transaction: all of it or, on any failure, none of it. Nesting joins the outer one. */
export interface UnitOfWork {
  run<T>(work: () => T): T;
}
