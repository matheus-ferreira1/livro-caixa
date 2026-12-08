import { Navigate, NavLink, Outlet, useSearchParams } from 'react-router';
import { usePreferences } from '@/shared/i18n/PreferencesProvider';
import { cn } from '@/shared/lib/utils';
import { useCompanySettings, useCompanySync } from './api';

const TABS = [
  { to: '/empresa', label: 'companyLedger.tabOverview', end: true },
  { to: '/empresa/lancamentos', label: 'companyLedger.tabEntries', end: false },
  { to: '/empresa/competencia', label: 'companyLedger.tabMonth', end: false },
] as const;

/**
 * The company area: its title, the tab strip (each tab is its own route) and the sync that creates the
 * competências when the area opens. The tabs wait for the sync so they never read a month that is not there yet.
 */
export function CompanyLayout() {
  const { t } = usePreferences();
  const { data: settings } = useCompanySettings();
  const [params] = useSearchParams();
  const enabled = settings?.enabled === true;
  const sync = useCompanySync(enabled);

  if (!settings) return null;
  // The area is opt-in: while it is off the routes lead nowhere.
  if (!enabled) return <Navigate to="/visao-geral" replace />;

  // The viewed month follows the user from tab to tab.
  const month = params.get('mes');
  const search = month ? `?mes=${month}` : '';
  const settled = sync.isSuccess || sync.isError;

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 pt-6 pb-10 sm:px-6 sm:pt-8 sm:pb-16">
      <div className="flex flex-col gap-4">
        <h1 className="m-0 text-[32px] font-bold tracking-[-0.02em]">{t('company.title')}</h1>
        <nav
          aria-label={t('companyLedger.tabsLabel')}
          className="-mx-4 flex gap-1 overflow-x-auto border-b px-4 sm:mx-0 sm:px-0"
        >
          {TABS.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={{ pathname: to, search }}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 flex-none items-center border-b-2 px-4 font-semibold whitespace-nowrap no-underline',
                  isActive
                    ? 'border-primary text-ink'
                    : 'border-transparent text-muted-foreground hover:text-ink',
                )
              }
            >
              {t(label)}
            </NavLink>
          ))}
        </nav>
      </div>
      {settled && <Outlet />}
    </div>
  );
}
