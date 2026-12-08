import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { mockApi, renderRoutes } from '@/test/render';
import { CompanyLayout } from './CompanyLayout';
import { CompanyMonthTab } from './CompanyMonthTab';
import { CompanyOverviewTab } from './CompanyOverviewTab';
import EntriesTab from './entries/CompanyEntriesTab';
import { THIS_MONTH, aCompanyMonth, aCompanySettings, anEntriesPage } from './testing';

const ROUTES = [
  {
    path: '/empresa',
    element: <CompanyLayout />,
    children: [
      { index: true, element: <CompanyOverviewTab /> },
      { path: 'lancamentos', element: <EntriesTab /> },
      { path: 'competencia', element: <CompanyMonthTab /> },
    ],
  },
  { path: '/visao-geral', element: <h1>Visão geral do app</h1> },
];

function setup(path: string, enabled = true) {
  const calls: { method: string; url: string; body: unknown }[] = [];
  mockApi((url, init) => {
    const method = init.method ?? 'GET';
    calls.push({ method, url, body: init.body ? JSON.parse(String(init.body)) : undefined });
    if (url === '/api/company/settings') return { status: 200, body: aCompanySettings({ enabled }) };
    if (url === '/api/company/sync') return { status: 200, body: { createdMonths: [] } };
    if (url.startsWith('/api/company/overview?')) {
      return {
        status: 200,
        body: {
          month: THIS_MONTH,
          balanceCents: 0,
          projectedEndCents: 0,
          dueInMonthCents: 0,
          dueInMonthCount: 0,
          freeToTransferCents: 0,
          uncoveredFixedCostsCents: 0,
          fatorR: { monthBps: null, projectedBps: null, met: null },
          upcoming: { items: [], moreCount: 0 },
          timeline: [],
          negativeFrom: null,
          series: [],
        },
      };
    }
    if (url.startsWith('/api/company/months/')) return { status: 200, body: aCompanyMonth() };
    if (url.startsWith('/api/company/entries')) return { status: 200, body: anEntriesPage([]) };
    if (url === '/api/company/categories') return { status: 200, body: { categories: [], usage: {} } };
    return undefined;
  });
  return { ...renderRoutes(ROUTES, path), calls };
}

describe('Empresa area', () => {
  test('shows the title and the three tabs, each its own route', async () => {
    const { router, user } = setup('/empresa');
    expect(await screen.findByRole('heading', { level: 1, name: 'Empresa' })).toBeInTheDocument();
    const tabs = within(screen.getByRole('navigation', { name: 'Seções da empresa' }));
    expect(tabs.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Visão geral',
      'Lançamentos',
      'Competência',
    ]);
    expect(tabs.getByRole('link', { name: 'Visão geral' })).toHaveAttribute('aria-current', 'page');

    await user.click(tabs.getByRole('link', { name: 'Lançamentos' }));
    expect(router.state.location.pathname).toBe('/empresa/lancamentos');
    expect(tabs.getByRole('link', { name: 'Lançamentos' })).toHaveAttribute('aria-current', 'page');
    expect(tabs.getByRole('link', { name: 'Visão geral' })).not.toHaveAttribute('aria-current');
  });

  test('opens the Competência tab from its URL', async () => {
    setup('/empresa/competencia');
    expect(await screen.findByRole('heading', { name: 'Valores da competência' })).toBeInTheDocument();
  });

  test('syncs once, with the client date, before the tabs render', async () => {
    const { user, calls } = setup('/empresa');
    await screen.findByRole('heading', { name: 'Próximos vencimentos' });
    await user.click(screen.getByRole('link', { name: 'Competência' }));
    await screen.findByRole('heading', { name: 'Valores da competência' });
    const syncs = calls.filter((call) => call.url === '/api/company/sync');
    expect(syncs).toHaveLength(1);
    expect(syncs[0]).toMatchObject({
      method: 'POST',
      body: { today: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) },
    });
  });

  test('keeps the viewed month when switching tabs', async () => {
    const { router, user } = setup(`/empresa?mes=${THIS_MONTH}`);
    await screen.findByRole('heading', { name: 'Próximos vencimentos' });
    await user.click(screen.getByRole('link', { name: 'Lançamentos' }));
    expect(router.state.location.search).toBe(`?mes=${THIS_MONTH}`);
  });

  test('sends the user to Visão geral and does not sync while the company is off', async () => {
    const { calls } = setup('/empresa/competencia', false);
    expect(await screen.findByRole('heading', { name: 'Visão geral do app' })).toBeInTheDocument();
    expect(calls.some((call) => call.url === '/api/company/sync')).toBe(false);
    await waitFor(() => expect(calls.some((call) => call.url.startsWith('/api/company/months'))).toBe(false));
  });
});
