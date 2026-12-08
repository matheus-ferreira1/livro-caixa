import { Navigate, Outlet, type RouteObject } from 'react-router';
import { RequireAuth } from '@/features/auth/RequireAuth';

/** The first screen's chunk loads in a blink; a blank page avoids a flash, as RequireAuth does. */
function BlankWhileLoading() {
  return null;
}

/** Screens load on demand so the login page does not ship the signed-in app, and vice versa. */
export const routes: RouteObject[] = [
  {
    HydrateFallback: BlankWhileLoading,
    children: [
      {
        path: '/entrar',
        lazy: async () => ({ Component: (await import('@/features/auth/LoginPage')).LoginPage }),
      },
      {
        element: (
          <RequireAuth>
            <Outlet />
          </RequireAuth>
        ),
        children: [
          {
            lazy: async () => ({ Component: (await import('@/shared/layout/AppShell')).AppShell }),
            children: [
              { index: true, element: <Navigate to="/visao-geral" replace /> },
              {
                path: 'visao-geral',
                lazy: async () => ({
                  Component: (await import('@/features/dashboard/DashboardPage')).DashboardPage,
                }),
              },
              {
                path: 'lancamentos',
                lazy: async () => ({
                  Component: (await import('@/features/transactions/TransactionsPage')).TransactionsPage,
                }),
              },
              {
                path: 'patrimonio',
                lazy: async () => ({
                  Component: (await import('@/features/wealth/WealthPage')).WealthPage,
                }),
              },
              {
                path: 'empresa',
                lazy: async () => ({
                  Component: (await import('@/features/company/CompanyLayout')).CompanyLayout,
                }),
                children: [
                  {
                    index: true,
                    lazy: async () => ({
                      Component: (await import('@/features/company/CompanyOverviewTab')).CompanyOverviewTab,
                    }),
                  },
                  {
                    path: 'lancamentos',
                    lazy: async () => ({
                      Component: (await import('@/features/company/entries/CompanyEntriesTab')).default,
                    }),
                  },
                  {
                    path: 'competencia',
                    lazy: async () => ({
                      Component: (await import('@/features/company/CompanyMonthTab')).CompanyMonthTab,
                    }),
                  },
                ],
              },
              {
                path: 'resumo',
                lazy: async () => ({
                  Component: (await import('@/features/summary/SummaryPage')).SummaryPage,
                }),
              },
              {
                path: 'configuracoes',
                lazy: async () => ({
                  Component: (await import('@/features/settings/SettingsPage')).SettingsPage,
                }),
              },
              { path: '*', element: <Navigate to="/visao-geral" replace /> },
            ],
          },
        ],
      },
    ],
  },
];
