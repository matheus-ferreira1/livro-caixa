import type { CompanySettings } from '@livro-caixa/domain';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { mockApi, renderRoutes } from '@/test/render';
import { SettingsPage } from './SettingsPage';

const CATEGORIES = [
  { id: 'c-pro', name: 'Pró-labore', type: 'receita', color: '#2A78D6' },
  { id: 'c-div', name: 'Dividendos', type: 'receita', color: '#1BAF7A' },
  { id: 'c-mercado', name: 'Mercado', type: 'despesa', color: '#1BAF7A' },
];

const OFF: CompanySettings = {
  enabled: false,
  firstMonth: null,
  minimumWageCents: 162_100,
  initialMonths: 2,
  dasRateBps: 600,
  accountingCents: 30_000,
  proLaboreCategoryId: null,
  dividendsCategoryId: null,
};

type Write = { url: string; body: unknown };

function setup(initial: CompanySettings = OFF, currency: 'BRL' | 'USD' = 'BRL') {
  const writes: Write[] = [];
  let stored = initial;
  mockApi((url, init) => {
    const method = init.method ?? 'GET';
    if (url === '/api/categories') return { status: 200, body: { categories: CATEGORIES, usage: {} } };
    if (url === '/api/settings')
      return {
        status: 200,
        body: { settings: { partnerName: '', partnerShare: 50, language: 'pt-BR', currency } },
      };
    if (url === '/api/company/settings' && method === 'GET') return { status: 200, body: stored };
    if (url === '/api/company/settings' && method === 'PUT') {
      const body = JSON.parse(String(init.body)) as Partial<CompanySettings>;
      writes.push({ url, body });
      if (body.enabled && stored.firstMonth === null)
        return {
          status: 400,
          body: { error: { code: 'invalid', message: 'Escolha a primeira competência.' } },
        };
      stored = { ...stored, ...body };
      // Enabling creates the two categories on the server.
      if (body.enabled) stored = { ...stored, proLaboreCategoryId: 'c-pro', dividendsCategoryId: 'c-div' };
      return { status: 200, body: stored };
    }
    return undefined;
  });
  const view = renderRoutes([{ path: '/configuracoes', element: <SettingsPage /> }], '/configuracoes', {
    preferences: { language: 'pt-BR', currency },
  });
  return { ...view, writes };
}

describe('Empresa section of Configurações', () => {
  test('shows its fields with the saved values', async () => {
    setup();
    expect(await screen.findByRole('heading', { name: 'Empresa' })).toBeInTheDocument();
    expect(screen.getByLabelText('Salário mínimo')).toHaveValue('1621,00');
    expect(screen.getByLabelText('Meses iniciais')).toHaveValue(2);
    expect(screen.getByLabelText('Alíquota efetiva do DAS')).toHaveValue('6,00');
    expect(screen.getByLabelText('Honorários contábeis')).toHaveValue('300,00');
    expect(screen.getByLabelText('Categoria do pró-labore')).toHaveDisplayValue('');
    expect(screen.queryByText(/As regras da empresa supõem reais/)).not.toBeInTheDocument();
  });

  test('offers only receita categories', async () => {
    setup();
    const select = await screen.findByLabelText('Categoria dos dividendos');
    await waitFor(() => expect(select.querySelectorAll('option')).toHaveLength(3));
    expect(screen.queryByRole('option', { name: 'Mercado' })).not.toBeInTheDocument();
  });

  test('notes that the rules assume BRL on another currency', async () => {
    setup(OFF, 'USD');
    expect(await screen.findByText(/As regras da empresa supõem reais/)).toBeInTheDocument();
  });

  test('turning the switch on sends only the flag and shows the server refusal', async () => {
    const { user, writes } = setup();
    await user.click(await screen.findByRole('switch', { name: 'Ativar área da empresa' }));
    await waitFor(() => expect(writes).toEqual([{ url: '/api/company/settings', body: { enabled: true } }]));
    expect(await screen.findByRole('alert')).toHaveTextContent('Escolha a primeira competência.');
  });

  test('saves its own fields on their own, without the switch', async () => {
    const { writes } = setup();
    fireEvent.change(await screen.findByLabelText('Primeira competência'), { target: { value: '2026-03' } });
    await waitFor(() => expect(writes).toHaveLength(1));
    expect(writes[0]?.body).toEqual({
      firstMonth: '2026-03',
      minimumWageCents: 162_100,
      initialMonths: 2,
      dasRateBps: 600,
      accountingCents: 30_000,
      proLaboreCategoryId: null,
      dividendsCategoryId: null,
    });
    expect(await screen.findByText('Configurações da empresa salvas.')).toBeInTheDocument();
  });

  test('shows the domain message and saves nothing for a rate out of range', async () => {
    const { writes } = setup();
    fireEvent.change(await screen.findByLabelText('Alíquota efetiva do DAS'), {
      target: { value: '120,00' },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Informe uma alíquota entre 0% e 100%.');
    expect(writes).toEqual([]);
  });

  test('asks for an income category once the company is on', async () => {
    setup({ ...OFF, enabled: true, firstMonth: '2026-03' });
    fireEvent.change(await screen.findByLabelText('Meses iniciais'), { target: { value: '3' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Escolha uma categoria de receita.');
  });

  test('keeps what is being typed when an autosave answers', async () => {
    const { user, writes } = setup({ ...OFF, dasRateBps: 500 });
    const rate = await screen.findByLabelText('Alíquota efetiva do DAS');
    await user.clear(rate);
    await user.type(rate, '6');
    await waitFor(() => expect(writes).toHaveLength(1));
    expect((await screen.findAllByText('Configurações da empresa salvas.')).length).toBeGreaterThan(0);
    expect(rate).toHaveValue('6');
    await user.type(rate, ',5');
    expect(rate).toHaveValue('6,5');
  });

  test('fills the categories the server created once enabling answers', async () => {
    const { user } = setup({ ...OFF, firstMonth: '2026-03' });
    await user.click(await screen.findByRole('switch', { name: 'Ativar área da empresa' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Categoria do pró-labore')).toHaveDisplayValue('Pró-labore'),
    );
    expect(screen.getByLabelText('Categoria dos dividendos')).toHaveDisplayValue('Dividendos');
  });

  test('clears a stale alert when the typed value goes back to the saved one', async () => {
    setup();
    const rate = await screen.findByLabelText('Alíquota efetiva do DAS');
    fireEvent.change(rate, { target: { value: '120,00' } });
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    fireEvent.change(rate, { target: { value: '6,00' } });
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });
});
