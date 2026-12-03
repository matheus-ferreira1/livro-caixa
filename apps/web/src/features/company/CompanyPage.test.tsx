import type { CompanyMonthResponse, CompanySettings } from '@livro-caixa/domain';
import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { mockApi, renderRoutes } from '@/test/render';
import { CompanyPage } from './CompanyPage';

const reais = (text: string) => `R$ ${text}`;

const SETTINGS: CompanySettings = {
  enabled: true,
  firstMonth: '2026-03',
  minimumWageCents: 162_100,
  initialMonths: 2,
  dasRateBps: 600,
  accountingCents: 30_000,
  proLaboreCategoryId: 'c-pro',
  dividendsCategoryId: 'c-div',
};

const CATEGORIES = [
  { id: 'c-pro', name: 'Pró-labore', type: 'receita', color: '#2A78D6' },
  { id: 'c-div', name: 'Dividendos', type: 'receita', color: '#1BAF7A' },
];

const monthResponse = (overrides: Partial<CompanyMonthResponse> = {}): CompanyMonthResponse => ({
  saved: true,
  values: {
    month: '2026-03',
    dasRateBps: 600,
    accountingCents: 30_000,
    proLaboreCents: 162_100,
    irrfCents: 0,
    receiptDate: '2026-04-01',
    dasConfirmed: false,
    inssConfirmed: true,
    irrfConfirmed: false,
    accountingConfirmed: false,
    generatedAt: null,
  },
  revenues: [{ id: 'r1', month: '2026-03', valueCents: 1_000_000, description: 'NF 12' }],
  result: {
    revenueCents: 1_000_000,
    dasCents: 60_000,
    inssCents: 17_831,
    netProLaboreCents: 144_269,
    dividendsCents: 507_900,
    shortfallCents: 0,
    totalToPersonalCents: 652_169,
  },
  suggestion: { cents: 162_100, reason: 'initialMonths' },
  fatorR: { revenueCents: 1_000_000, proLaboreCents: 162_100, ratio: 0.1621, met: false },
  initialPeriod: true,
  ...overrides,
});

type Write = { method: string; url: string; body: unknown };

interface SetupOptions {
  settings?: CompanySettings;
  month?: CompanyMonthResponse;
}

function setup({ settings = SETTINGS, month: initial = monthResponse() }: SetupOptions = {}) {
  const writes: Write[] = [];
  let month = initial;
  mockApi((url, init) => {
    const method = init.method ?? 'GET';
    if (method === 'GET' && url === '/api/company/settings') return { status: 200, body: settings };
    if (method === 'GET' && url === '/api/categories')
      return { status: 200, body: { categories: CATEGORIES, usage: {} } };
    if (method === 'GET' && url.startsWith('/api/company/months/'))
      return { status: 200, body: { ...month, values: { ...month.values, month: url.split('/').pop() } } };
    const body: unknown = init.body ? JSON.parse(String(init.body)) : undefined;
    writes.push({ method, url, body });
    if (method === 'DELETE') {
      month = { ...month, revenues: [] };
      return { status: 204 };
    }
    if (url.endsWith('/generate')) return { status: 201, body: { transactions: [] } };
    if (url.endsWith('/revenues')) {
      // A first revenue saves the record and moves the suggestion.
      month = { ...month, saved: true, values: { ...month.values, proLaboreCents: 170_000 } };
    }
    if (url.endsWith('/revenues'))
      return { status: 201, body: { id: 'r2', month: '2026-03', ...(body as object) } };
    return { status: 200, body: month };
  });
  const view = renderRoutes(
    [
      { path: '/empresa', element: <CompanyPage /> },
      { path: '/visao-geral', element: <p>Visão geral</p> },
    ],
    '/empresa',
  );
  return { ...view, writes };
}

afterEach(() => vi.useRealTimers());

describe('CompanyPage', () => {
  test('leaves the page while the company is disabled', async () => {
    setup({ settings: { ...SETTINGS, enabled: false } });
    expect(await screen.findByText('Visão geral')).toBeInTheDocument();
  });

  test('shows the competência, revenue, values, result, Fator R and costs', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 10) });
    setup();
    expect(await screen.findByRole('heading', { name: 'Empresa', level: 1 })).toBeInTheDocument();
    expect(await screen.findByText('NF 12')).toBeInTheDocument();
    expect(screen.getByLabelText('Pró-labore bruto')).toHaveValue('1621,00');
    expect(screen.getByText('Salário mínimo — meses iniciais')).toBeInTheDocument();
    const result = screen.getByRole('region', { name: 'Resultado' });
    expect(within(result).getByText('Dividendos')).toBeInTheDocument();
    expect(within(result).getByText(reais('6.521,69'))).toBeInTheDocument();
    expect(screen.getByText('Meta de 28%: abaixo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'INSS Confirmado' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: 'IRRF Confirmado' })).not.toBeInTheDocument();
  });

  test('the previous month is disabled at the first competência', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 10) });
    const { user } = setup();
    await screen.findByText('NF 12');
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(await screen.findByRole('heading', { name: 'Abril 2026' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeEnabled();
  });

  test('shows the shortfall instead of the dividends', async () => {
    const base = monthResponse();
    setup({
      month: {
        ...base,
        result: { ...base.result, dividendsCents: 0, shortfallCents: 5_000, totalToPersonalCents: 144_269 },
      },
    });
    const result = await screen.findByRole('region', { name: 'Resultado' });
    expect(within(result).getByText('valor a cobrir')).toBeInTheDocument();
    expect(within(result).queryByText('Dividendos')).not.toBeInTheDocument();
  });

  test('adds a revenue entry', async () => {
    const { user, writes } = setup();
    await screen.findByText('NF 12');
    await user.type(screen.getByLabelText('Valor (R$)'), '250,50');
    await user.type(screen.getByLabelText('Descrição (opcional)'), 'NF 13');
    await user.click(screen.getByRole('button', { name: 'Adicionar faturamento' }));
    await waitFor(() =>
      expect(writes).toContainEqual({
        method: 'POST',
        url: expect.stringMatching(/\/api\/company\/months\/\d{4}-\d{2}\/revenues$/) as string,
        body: { valueCents: 25_050, description: 'NF 13' },
      }),
    );
    expect(await screen.findByText('Faturamento adicionado.')).toBeInTheDocument();
  });

  test('returns focus to the value input after adding a revenue entry', async () => {
    const { user } = setup();
    await screen.findByText('NF 12');
    await user.type(screen.getByLabelText('Valor (R$)'), '250,50');
    await user.click(screen.getByRole('button', { name: 'Adicionar faturamento' }));
    await waitFor(() => expect(screen.getByLabelText('Valor (R$)')).toHaveFocus());
    expect(screen.getByLabelText('Valor (R$)')).toHaveValue('');
  });

  test('refuses a zero revenue with the domain message', async () => {
    const { user, writes } = setup();
    await screen.findByText('NF 12');
    await user.type(screen.getByLabelText('Valor (R$)'), '0');
    await user.click(screen.getByRole('button', { name: 'Adicionar faturamento' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Informe um valor maior que zero.');
    expect(writes).toEqual([]);
  });

  test('clears the revenue error once the value changes', async () => {
    const { user } = setup();
    await screen.findByText('NF 12');
    await user.click(screen.getByRole('button', { name: 'Adicionar faturamento' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Informe um valor maior que zero.');
    await user.type(screen.getByLabelText('Valor (R$)'), '5');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('edits and deletes a revenue entry', async () => {
    const { user, writes } = setup();
    await screen.findByText('NF 12');
    await user.click(screen.getByRole('button', { name: 'Editar NF 12' }));
    const value = screen.getAllByLabelText('Valor (R$)')[0] as HTMLElement;
    await user.clear(value);
    await user.type(value, '99,00');
    const row = screen.getAllByRole('listitem')[0] as HTMLElement;
    await user.click(within(row).getByRole('button', { name: 'Salvar' }));
    await waitFor(() =>
      expect(writes).toContainEqual({
        method: 'PUT',
        url: '/api/company/revenues/r1',
        body: { valueCents: 9_900, description: 'NF 12' },
      }),
    );
    await user.click(await screen.findByRole('button', { name: 'Excluir NF 12' }));
    await waitFor(() =>
      expect(writes).toContainEqual({ method: 'DELETE', url: '/api/company/revenues/r1', body: undefined }),
    );
  });

  test('keeps a typed IRRF when a revenue entry changes the stored values', async () => {
    const { user } = setup();
    await screen.findByText('NF 12');
    await user.clear(screen.getByLabelText('IRRF'));
    await user.type(screen.getByLabelText('IRRF'), '10,00');
    await user.type(screen.getByLabelText('Valor (R$)'), '250,50');
    await user.click(screen.getByRole('button', { name: 'Adicionar faturamento' }));
    await waitFor(() => expect(screen.getByLabelText('Pró-labore bruto')).toHaveValue('1700,00'));
    expect(screen.getByLabelText('IRRF')).toHaveValue('10,00');
  });

  test('moves focus to the edit button after saving an edit', async () => {
    const { user } = setup();
    await screen.findByText('NF 12');
    await user.click(screen.getByRole('button', { name: 'Editar NF 12' }));
    const row = screen.getAllByRole('listitem')[0] as HTMLElement;
    await user.click(within(row).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Editar NF 12' })).toHaveFocus());
  });

  test('moves focus to the new entry value after deleting an entry', async () => {
    const { user } = setup();
    await user.click(await screen.findByRole('button', { name: 'Excluir NF 12' }));
    await waitFor(() => expect(screen.queryByText('NF 12')).not.toBeInTheDocument());
    expect(screen.getByLabelText('Valor (R$)')).toHaveFocus();
  });

  test('saves the month values', async () => {
    const { user, writes } = setup();
    await screen.findByText('NF 12');
    const irrf = screen.getByLabelText('IRRF');
    await user.clear(irrf);
    await user.type(irrf, '10,00');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    await waitFor(() =>
      expect(writes).toContainEqual({
        method: 'PUT',
        url: expect.stringMatching(/\/api\/company\/months\/\d{4}-\d{2}$/) as string,
        body: {
          dasRateBps: 600,
          accountingCents: 30_000,
          proLaboreCents: 162_100,
          irrfCents: 1_000,
          receiptDate: '2026-04-01',
        },
      }),
    );
  });

  test('refuses an IRRF above the pró-labore minus the INSS', async () => {
    const { user, writes } = setup();
    await screen.findByText('NF 12');
    const irrf = screen.getByLabelText('IRRF');
    await user.clear(irrf);
    await user.type(irrf, '5000,00');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O IRRF não pode passar do pró-labore menos o INSS.',
    );
    expect(writes).toEqual([]);
  });

  test('toggles a cost as confirmed', async () => {
    const { user, writes } = setup();
    await screen.findByText('NF 12');
    await user.click(screen.getByRole('button', { name: 'DAS Previsto' }));
    await waitFor(() =>
      expect(writes).toContainEqual({
        method: 'PATCH',
        url: expect.stringMatching(/\/api\/company\/months\/\d{4}-\d{2}$/) as string,
        body: { dasConfirmed: true },
      }),
    );
  });

  test('generates the entries and refreshes the ledger', async () => {
    const { user, writes, queryClient } = setup();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    await screen.findByText('NF 12');
    await user.click(screen.getByRole('button', { name: 'Gerar lançamentos' }));
    await waitFor(() =>
      expect(writes.some(({ url }) => url.endsWith('/generate') && url.includes('/months/'))).toBe(true),
    );
    expect(await screen.findByText('Lançamentos gerados.')).toBeInTheDocument();
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['transactions'] }));
  });

  test('replaces the button with the generation date once generated', async () => {
    const base = monthResponse();
    setup({
      month: {
        ...base,
        values: { ...base.values, generatedAt: new Date(2026, 3, 1, 12).getTime() },
      },
    });
    expect(await screen.findByText('Lançamentos gerados em 01/04/2026')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gerar lançamentos' })).not.toBeInTheDocument();
  });

  test('disables generate and says why when there is nothing to generate', async () => {
    const base = monthResponse();
    setup({
      month: {
        ...base,
        result: { ...base.result, netProLaboreCents: 0, dividendsCents: 0, totalToPersonalCents: 0 },
      },
    });
    expect(await screen.findByText('Não há valores para gerar.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gerar lançamentos' })).toBeDisabled();
  });
});
