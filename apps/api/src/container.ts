import type { Database } from 'bun:sqlite';
import { Authenticate } from './application/auth/Authenticate';
import { Login } from './application/auth/Login';
import {
  ACCOUNT_THROTTLE_POLICY,
  EMAIL_THROTTLE_POLICY,
  IP_THROTTLE_POLICY,
  LoginThrottle,
} from './application/auth/LoginThrottle';
import { Logout } from './application/auth/Logout';
import { PurgeExpiredSessions } from './application/auth/PurgeExpiredSessions';
import { CreateUser, ResetPassword } from './application/auth/user-admin';
import { CreateCategory, DeleteCategory, UpdateCategory } from './application/categories/commands';
import { ListCategories } from './application/categories/queries';
import {
  CreateCompanyCategory,
  DeleteCompanyCategory,
  ListCompanyCategories,
  UpdateCompanyCategory,
} from './application/company/categories';
import {
  CreateCompanyEntry,
  DeleteCompanyEntry,
  RecreatePersonalReceita,
  SetCompanyEntryConfirmed,
  UpdateCompanyEntry,
} from './application/company/entries';
import {
  ConfirmProLabore,
  GetCompanyMonth,
  RecalculateCompanyMonth,
  SaveCompanyMonthValues,
} from './application/company/months';
import { GetCompanyOverview, ListCompanyEntries, SyncCompany } from './application/company/queries';
import {
  GetCompanySettings,
  RequireCompanyEnabled,
  UpdateCompanySettings,
} from './application/company/settings';
import { LedgerSync } from './application/company/sync';
import { GetDashboard } from './application/dashboard/queries';
import type { Clock, PasswordHasher, QuoteProvider } from './application/ports';
import { GenerateRecurring, ListRecurringCandidates } from './application/recurring/recurring';
import { CachedSettingsRepository } from './application/settings/CachedSettingsRepository';
import { createTranslateProvider } from './application/settings/translate-provider';
import { UpdateSettings } from './application/settings/UpdateSettings';
import { GetYearSummary } from './application/summary/queries';
import {
  DeleteTransaction,
  SaveTransaction,
  ToggleTransactionFlags,
} from './application/transactions/commands';
import { ListMonthTransactions, SearchTransactions } from './application/transactions/queries';
import { CreateAsset, DeleteAsset, RegisterClosing, UpdateAsset } from './application/wealth/commands';
import { GetWealth } from './application/wealth/queries';
import { RefreshQuotes } from './application/wealth/RefreshQuotes';
import {
  SqliteCategoryRepository,
  SqliteSettingsRepository,
} from './infrastructure/repositories/SqliteLedgerSetupRepositories';
import {
  SqliteCompanyRepository,
  SqliteUnitOfWork,
} from './infrastructure/repositories/SqliteCompanyRepository';
import { SqliteSessionRepository } from './infrastructure/repositories/SqliteSessionRepository';
import { SqliteTransactionRepository } from './infrastructure/repositories/SqliteTransactionRepository';
import { SqliteUserRepository } from './infrastructure/repositories/SqliteUserRepository';
import {
  SqliteAssetRepository,
  SqliteSnapshotRepository,
} from './infrastructure/repositories/SqliteWealthRepositories';
import { BunPasswordHasher, SystemClock } from './infrastructure/system';

export interface ContainerOptions {
  db: Database;
  clock?: Clock;
  hasher?: PasswordHasher;
  secureCookies: boolean;
  /** Null keeps the instance from making any outbound request; prices stay as typed. */
  quoteProvider?: QuoteProvider | null;
}

/** Composition root: the only place that knows which adapter backs each port. */
export function createContainer({
  db,
  clock = new SystemClock(),
  hasher = new BunPasswordHasher(),
  secureCookies,
  quoteProvider = null,
}: ContainerOptions) {
  const users = new SqliteUserRepository(db);
  const sessions = new SqliteSessionRepository(db);
  const loginThrottles = {
    account: new LoginThrottle(clock, ACCOUNT_THROTTLE_POLICY),
    ip: new LoginThrottle(clock, IP_THROTTLE_POLICY),
    email: new LoginThrottle(clock, EMAIL_THROTTLE_POLICY),
  };
  const transactions = new SqliteTransactionRepository(db);
  const categories = new SqliteCategoryRepository(db);
  const settings = new CachedSettingsRepository(new SqliteSettingsRepository(db));
  const translate = createTranslateProvider(settings);
  const assets = new SqliteAssetRepository(db);
  const snapshots = new SqliteSnapshotRepository(db, assets);
  const company = new SqliteCompanyRepository(db, categories);
  const unitOfWork = new SqliteUnitOfWork(db);
  const sync = new LedgerSync(company, transactions, translate, clock);
  const writes = { company, unitOfWork, sync, translate, clock };

  return {
    secureCookies,
    users,
    login: new Login(users, sessions, hasher, loginThrottles, clock, translate),
    logout: new Logout(sessions),
    authenticate: new Authenticate(users, sessions, clock),
    purgeExpiredSessions: new PurgeExpiredSessions(sessions, clock),
    createUser: new CreateUser(users, hasher),
    resetPassword: new ResetPassword(users, sessions, hasher),
    transactions,
    categories,
    settings,
    translate,
    listCategories: new ListCategories(categories, transactions),
    createCategory: new CreateCategory(categories, translate),
    updateCategory: new UpdateCategory(categories, translate),
    deleteCategory: new DeleteCategory(categories, transactions, company, translate),
    updateSettings: new UpdateSettings(settings),
    listMonthTransactions: new ListMonthTransactions(transactions),
    searchTransactions: new SearchTransactions(transactions),
    toggleTransactionFlags: new ToggleTransactionFlags(transactions, translate),
    deleteTransaction: new DeleteTransaction(transactions, translate),
    saveTransaction: new SaveTransaction(transactions, categories, translate),
    listRecurringCandidates: new ListRecurringCandidates(transactions),
    generateRecurring: new GenerateRecurring(transactions, translate),
    getYearSummary: new GetYearSummary(transactions, settings),
    getDashboard: new GetDashboard(transactions, categories, settings),
    assets,
    snapshots,
    getWealth: new GetWealth(assets, snapshots),
    refreshQuotes: new RefreshQuotes(assets, quoteProvider, clock),
    createAsset: new CreateAsset(assets, translate),
    updateAsset: new UpdateAsset(assets, translate),
    deleteAsset: new DeleteAsset(assets, translate),
    registerClosing: new RegisterClosing(assets, snapshots, translate),
    company,
    getCompanySettings: new GetCompanySettings(company),
    updateCompanySettings: new UpdateCompanySettings(company, categories, unitOfWork, sync, translate, clock),
    requireCompanyEnabled: new RequireCompanyEnabled(company, translate),
    syncCompany: new SyncCompany(company, unitOfWork, sync, translate, clock),
    getCompanyOverview: new GetCompanyOverview(company, translate, clock),
    listCompanyEntries: new ListCompanyEntries(company, translate),
    createCompanyEntry: new CreateCompanyEntry(writes, clock),
    updateCompanyEntry: new UpdateCompanyEntry(writes),
    deleteCompanyEntry: new DeleteCompanyEntry(writes),
    setCompanyEntryConfirmed: new SetCompanyEntryConfirmed(writes),
    recreatePersonalReceita: new RecreatePersonalReceita(writes),
    getCompanyMonth: new GetCompanyMonth(company, translate, clock),
    saveCompanyMonthValues: new SaveCompanyMonthValues(writes),
    confirmProLabore: new ConfirmProLabore(writes),
    recalculateCompanyMonth: new RecalculateCompanyMonth(writes),
    listCompanyCategories: new ListCompanyCategories(company),
    createCompanyCategory: new CreateCompanyCategory(company, translate),
    updateCompanyCategory: new UpdateCompanyCategory(company, translate),
    deleteCompanyCategory: new DeleteCompanyCategory(company, translate),
  };
}

export type Container = ReturnType<typeof createContainer>;
