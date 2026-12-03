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
import { GenerateCompanyEntries } from './application/company/generate';
import {
  GetCompanyMonth,
  SaveCompanyMonthValues,
  SetCompanyMonthConfirmed,
} from './application/company/months';
import {
  AddCompanyRevenue,
  DeleteCompanyRevenue,
  UpdateCompanyRevenue,
} from './application/company/revenues';
import {
  GetCompanySettings,
  RequireCompanyEnabled,
  UpdateCompanySettings,
} from './application/company/settings';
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
import { SqliteCompanyRepository } from './infrastructure/repositories/SqliteCompanyRepository';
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
  const company = new SqliteCompanyRepository(db, transactions, categories);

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
    updateCompanySettings: new UpdateCompanySettings(company, categories, translate),
    requireCompanyEnabled: new RequireCompanyEnabled(company, translate),
    getCompanyMonth: new GetCompanyMonth(company),
    saveCompanyMonthValues: new SaveCompanyMonthValues(company, translate),
    setCompanyMonthConfirmed: new SetCompanyMonthConfirmed(company, translate),
    addCompanyRevenue: new AddCompanyRevenue(company, translate),
    updateCompanyRevenue: new UpdateCompanyRevenue(company, translate),
    deleteCompanyRevenue: new DeleteCompanyRevenue(company, translate),
    generateCompanyEntries: new GenerateCompanyEntries(company, categories, translate, clock),
  };
}

export type Container = ReturnType<typeof createContainer>;
