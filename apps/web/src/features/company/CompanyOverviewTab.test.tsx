import { screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { mockApi, renderRoutes } from '@/test/render';
import { CompanyOverviewTab } from './CompanyOverviewTab';
import { THIS_MONTH, aCompanySettings } from './testing';

function setup(items: { id: string; description: string; date: string; valueCents: number }[]) {
  mockApi((url) => {
    if (url === '/api/company/settings') return { status: 200, body: aCompanySettings() };
    if (url.startsWith('/api/company/overview?')) {
      return { status: 200, body: { upcoming: { items, moreCount: 0 } } };
    }
    return undefined;
  });
  return renderRoutes([{ path: '/empresa', element: <CompanyOverviewTab /> }], '/empresa');
}

describe('Visão geral tab', () => {
  test('lists the upcoming dues with their relative label and value', async () => {
    setup([
      {
        id: 'a',
        kind: 'das',
        description: 'DAS Novembro 2026',
        date: `${THIS_MONTH}-31`,
        valueCents: 46_519,
      } as never,
    ]);
    expect(await screen.findByText('DAS Novembro 2026')).toBeInTheDocument();
    expect(screen.getByText(/46\.519|465,19/)).toBeInTheDocument();
    expect(screen.queryByText('Nenhum vencimento pendente.')).not.toBeInTheDocument();
  });

  test('says so only when there are no dues', async () => {
    setup([]);
    expect(await screen.findByText('Nenhum vencimento pendente.')).toBeInTheDocument();
  });
});
