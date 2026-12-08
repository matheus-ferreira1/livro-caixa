import {
  monthLabel,
  shiftMonth,
  MAX_MONTHS_AHEAD,
  translator,
  type CompanyOverviewResponse,
} from '@livro-caixa/domain';
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { mockApi, renderRoutes } from '@/test/render';
import { CompanyOverviewTab } from './CompanyOverviewTab';
import { THIS_MONTH, aCompanySettings } from './testing';

const t = translator('pt-BR');

const DUE = {
  id: 'das',
  kind: 'das' as const,
  description: 'DAS Novembro 2026',
  date: '2020-01-10',
  valueCents: 46_519,
};

const POINT = {
  month: THIS_MONTH,
  revenueCents: 100_000,
  taxesAndCostsCents: 20_000,
  sentToPersonalCents: 30_000,
  pendingRevenueCents: 0,
  pendingTaxesAndCostsCents: 0,
  pendingSentToPersonalCents: 0,
};

const anOverview = (overrides: Partial<CompanyOverviewResponse> = {}): CompanyOverviewResponse => ({
  month: THIS_MONTH,
  balanceCents: 100_000,
  projectedEndCents: 80_000,
  dueInMonthCents: 20_000,
  dueInMonthCount: 2,
  freeToTransferCents: 60_000,
  uncoveredFixedCostsCents: 0,
  fatorR: { monthBps: 2_900, projectedBps: 3_100, met: true },
  upcoming: { items: [DUE], moreCount: 0 },
  timeline: [],
  negativeFrom: null,
  series: [POINT],
  ...overrides,
});

type Call = { method: string; url: string };

function setup(overview: CompanyOverviewResponse, { search = '', firstMonth = THIS_MONTH } = {}) {
  const calls: Call[] = [];
  mockApi((url, init) => {
    calls.push({ method: init.method ?? 'GET', url });
    if (url === '/api/company/settings') return { status: 200, body: aCompanySettings({ firstMonth }) };
    if (url.startsWith('/api/company/overview?')) return { status: 200, body: overview };
    if (url.startsWith('/api/company/entries/') && init.method === 'PATCH')
      return { status: 200, body: { entry: {} } };
    return undefined;
  });
  const view = renderRoutes(
    [
      { path: '/empresa', element: <CompanyOverviewTab /> },
      { path: '/empresa/lancamentos', element: <p>Lançamentos</p> },
    ],
    `/empresa${search}`,
  );
  return { ...view, calls };
}

describe('Visão geral tab: tiles', () => {
  test('shows the four tiles with their sub-lines', async () => {
    setup(anOverview({ uncoveredFixedCostsCents: 15_900 }));
    const balance = await screen.findByRole('region', { name: 'Saldo da conta PJ' });
    expect(within(balance).getByText(/Projetado no fim do mês/)).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'A pagar no mês' })).getByText('2 vencimentos previstos'),
    ).toBeInTheDocument();
    const free = screen.getByRole('region', { name: 'Livre para transferir' });
    expect(within(free).getByText('Já descontados os custos das notas recebidas')).toBeInTheDocument();
    expect(within(free).getByText(/A cobrir pela próxima nota/)).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Fator R' })).getByText(/Meta de 28%: atingida/),
    ).toBeInTheDocument();
  });
});

describe('Visão geral tab: próximos vencimentos', () => {
  test('lists the dues with their relative label', async () => {
    setup(anOverview());
    const card = await screen.findByRole('region', { name: 'Próximos vencimentos' });
    expect(within(card).getByText('DAS Novembro 2026')).toBeInTheDocument();
    expect(within(card).getByText('Atrasado')).toBeInTheDocument();
  });

  test('confirms a due and says so', async () => {
    const { user, calls } = setup(anOverview());
    await user.click(await screen.findByRole('button', { name: 'Confirmar DAS Novembro 2026' }));
    await waitFor(() =>
      expect(calls).toContainEqual({ method: 'PATCH', url: '/api/company/entries/das/confirmed' }),
    );
    expect(await screen.findByText('“DAS Novembro 2026” confirmado')).toBeInTheDocument();
  });

  test('links to the pending entries when there are more', async () => {
    setup(anOverview({ upcoming: { items: [DUE], moreCount: 3 } }));
    const link = await screen.findByRole('link', { name: 'Ver mais 3 previstos' });
    expect(link).toHaveAttribute('href', `/empresa/lancamentos?mes=${THIS_MONTH}&modo=all&status=pending`);
  });

  test('says so when there are no dues', async () => {
    setup(anOverview({ upcoming: { items: [], moreCount: 0 } }));
    expect(await screen.findByText('Nenhum vencimento pendente.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Ver mais/ })).not.toBeInTheDocument();
  });
});

describe('Visão geral tab: fluxo de caixa', () => {
  const rows = [
    {
      id: 'a',
      date: `${THIS_MONTH}-02`,
      kind: 'aporte' as const,
      description: 'Aporte inicial',
      signedCents: 10_000,
      balanceCents: 10_000,
      confirmed: true,
      belowZero: false,
    },
    {
      id: 'b',
      date: `${THIS_MONTH}-18`,
      kind: 'das' as const,
      description: 'DAS do mês',
      signedCents: -30_000,
      balanceCents: -20_000,
      confirmed: false,
      belowZero: true,
    },
  ];

  test('lists the month with signed values and flags the negative balance', async () => {
    setup(anOverview({ timeline: rows, negativeFrom: `${THIS_MONTH}-18` }));
    const table = await screen.findByRole('table', { name: 'Fluxo de caixa do mês' });
    const body = within(table).getAllByRole('row').slice(1);
    expect(body).toHaveLength(2);
    const [positive, negative] = body.map((row) => within(row));
    expect(negative?.getByText('Saldo negativo')).toBeInTheDocument();
    expect(positive?.queryByText('Saldo negativo')).not.toBeInTheDocument();
    expect(screen.getByText(/O saldo da conta fica negativo em 18\//)).toBeInTheDocument();
  });

  test('has no banner while the balance stays positive', async () => {
    setup(anOverview({ timeline: rows.slice(0, 1) }));
    await screen.findByRole('table', { name: 'Fluxo de caixa do mês' });
    expect(screen.queryByText(/fica negativo/)).not.toBeInTheDocument();
  });

  test('says so when the month is empty', async () => {
    setup(anOverview());
    expect(await screen.findByText(`Nada previsto em ${monthLabel(THIS_MONTH, t)}.`)).toBeInTheDocument();
  });
});

describe('Visão geral tab: gráfico', () => {
  test('has the title, the legend and the hint', async () => {
    setup(anOverview());
    const chart = await screen.findByRole('region', { name: 'Entradas e saídas · últimos 12 meses' });
    for (const label of ['Faturamento', 'Impostos e custos', 'Enviado para a PF']) {
      expect(within(chart).getByText(label)).toBeInTheDocument();
    }
    expect(within(chart).getByText(/Por data de caixa/)).toBeInTheDocument();
  });

  test('shows the three values of a month on hover and says so for an empty one', async () => {
    const emptyMonth = {
      ...POINT,
      month: shiftMonth(THIS_MONTH, -1),
      revenueCents: 0,
      taxesAndCostsCents: 0,
      sentToPersonalCents: 0,
    };
    const { user } = setup(anOverview({ series: [emptyMonth, POINT] }));
    const chart = await screen.findByRole('region', { name: 'Entradas e saídas · últimos 12 meses' });
    const [empty, full] = within(chart).getAllByRole('img');
    await user.hover(full as HTMLElement);
    expect(within(full as HTMLElement).getByText(/Enviado para a PF/)).toBeInTheDocument();
    await user.hover(empty as HTMLElement);
    expect(within(empty as HTMLElement).getByText('Sem lançamentos')).toBeInTheDocument();
  });
});

describe('Visão geral tab: month navigation', () => {
  test('stops at the first competência', async () => {
    setup(anOverview());
    expect(await screen.findByRole('button', { name: 'Mês anterior' })).toBeDisabled();
  });

  test('goes back within the competências and loads that month', async () => {
    const { user, calls } = setup(anOverview(), { firstMonth: shiftMonth(THIS_MONTH, -3) });
    await user.click(await screen.findByRole('button', { name: 'Mês anterior' }));
    await waitFor(() =>
      expect(calls.some((call) => call.url.includes(`month=${shiftMonth(THIS_MONTH, -1)}`))).toBe(true),
    );
  });

  test('stops at the API horizon', async () => {
    setup(anOverview(), { search: `?mes=${shiftMonth(THIS_MONTH, MAX_MONTHS_AHEAD)}` });
    expect(await screen.findByRole('button', { name: 'Próximo mês' })).toBeDisabled();
  });
});
