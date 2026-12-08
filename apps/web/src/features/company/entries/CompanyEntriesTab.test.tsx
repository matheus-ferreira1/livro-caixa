import { MAX_MONTHS_AHEAD, shiftMonth, type CompanyEntryResponse } from '@livro-caixa/domain';
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { mockApi, renderRoutes } from '@/test/render';
import { THIS_MONTH, aCompanyEntry, aCompanyMonth, aCompanySettings, anEntriesPage } from '../testing';
import CompanyEntriesTab from './CompanyEntriesTab';

type Call = { method: string; url: string; body: unknown };

const CATEGORIES = [
  { id: 'cat-soft', name: 'Software', color: '#2A78D6' },
  { id: 'cat-bank', name: 'Tarifas bancárias', color: '#EB6834' },
];

const INVOICE = aCompanyEntry({
  id: 'inv',
  description: 'Nota 12',
  date: `${THIS_MONTH}-05`,
  issueDate: `${THIS_MONTH}-01`,
  valueCents: 775_320,
  confirmed: true,
});
const DAS = aCompanyEntry({
  id: 'das',
  kind: 'das',
  direction: 'out',
  derived: true,
  description: 'DAS Novembro 2026',
  date: `${THIS_MONTH}-20`,
  issueDate: null,
  valueCents: 46_519,
  adjusted: true,
  plannedValueCents: 50_000,
});
const DIVIDEND = aCompanyEntry({
  id: 'div',
  kind: 'dividendos',
  direction: 'out',
  derived: true,
  description: 'Dividendos Novembro 2026',
  date: `${THIS_MONTH}-08`,
  issueDate: null,
  valueCents: 550_801,
  orphaned: true,
  personal: 'missing',
  beforeOpening: true,
});

function setup(items: CompanyEntryResponse[] = [INVOICE, DAS, DIVIDEND], search = '') {
  const calls: Call[] = [];
  mockApi((url, init) => {
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, url, body });
    if (url === '/api/company/settings') return { status: 200, body: aCompanySettings() };
    if (url === '/api/company/categories')
      return { status: 200, body: { categories: CATEGORIES, usage: {} } };
    if (url.startsWith('/api/company/entries?')) return { status: 200, body: anEntriesPage(items) };
    if (url.startsWith('/api/company/months/')) {
      return { status: 200, body: aCompanyMonth({ revenues: [INVOICE], entries: [DAS] }) };
    }
    if (url.startsWith('/api/transactions')) return { status: 200, body: { transactions: [] } };
    if (method === 'DELETE') return { status: 204 };
    if (method === 'POST' && url === '/api/company/entries') {
      return { status: 201, body: { entry: { ...aCompanyEntry(), ...body, id: 'new' } } };
    }
    if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
      return { status: 200, body: { entry: INVOICE } };
    }
    return undefined;
  });
  return {
    ...renderRoutes(
      [{ path: '/empresa/lancamentos', element: <CompanyEntriesTab /> }],
      `/empresa/lancamentos${search}`,
    ),
    calls,
    writes: () => calls.filter((call) => call.method !== 'GET'),
  };
}

const lastEntriesQuery = (calls: Call[]) =>
  new URLSearchParams(
    calls
      .filter((call) => call.url.startsWith('/api/company/entries?'))
      .at(-1)
      ?.url.split('?')[1],
  );

describe('Lançamentos tab: the list', () => {
  test('lists the month by entry date with marks, the issue date and the footer totals', async () => {
    const { calls } = setup();
    expect(await screen.findByText('Nota 12')).toBeInTheDocument();
    expect(lastEntriesQuery(calls).get('month')).toBe(THIS_MONTH);
    expect(screen.getByText('Emitida em 01/' + THIS_MONTH.slice(5))).toBeInTheDocument();
    expect(screen.getByText('Ajustado')).toBeInTheDocument();
    expect(screen.getByText('Valor calculado: R$ 500,00')).toBeInTheDocument();
    expect(screen.getByText('Nota excluída')).toBeInTheDocument();
    expect(screen.getByText('Sem receita na PF')).toBeInTheDocument();
    expect(screen.getByText('Fora do saldo')).toBeInTheDocument();
    expect(screen.getByText('3 de 3 lançamentos')).toBeInTheDocument();
    expect(screen.getByText('Entradas R$ 7.753,20')).toBeInTheDocument();
    expect(screen.getByText('Saídas R$ 5.973,20')).toBeInTheDocument();
  });

  test('shows signed values and the competência as mm/aaaa', async () => {
    setup();
    const row = (await screen.findByRole('button', { name: 'Excluir Nota 12' })).closest(
      'div.grid',
    ) as HTMLElement;
    expect(within(row).getByText(/^\+\s*R\$\s*7\.753,20$/)).toBeInTheDocument();
    expect(within(row).getByText(`${THIS_MONTH.slice(5)}/${THIS_MONTH.slice(0, 4)}`)).toBeInTheDocument();
  });

  test('asks the API for all months, a kind, a status and a search, resetting to page 1', async () => {
    const { calls, user } = setup();
    await screen.findByText('Nota 12');
    await user.click(
      within(screen.getByRole('radiogroup', { name: 'Modo de exibição' })).getByRole('radio', {
        name: 'Todos',
      }),
    );
    await waitFor(() => expect(lastEntriesQuery(calls).get('month')).toBe('all'));
    expect(lastEntriesQuery(calls).get('dir')).toBe('desc');

    await user.selectOptions(screen.getByLabelText('Tipo'), 'das');
    await user.click(screen.getByRole('radio', { name: 'Previstos' }));
    await user.type(screen.getByRole('searchbox', { name: 'Buscar lançamentos da empresa' }), 'DAS');
    await waitFor(() => expect(lastEntriesQuery(calls).get('q')).toBe('DAS'));
    const query = lastEntriesQuery(calls);
    expect(query.get('kind')).toBe('das');
    expect(query.get('status')).toBe('pending');
    expect(query.get('page')).toBe('1');
  });

  test('says when nothing matches the filters', async () => {
    setup([], '?status=pending');
    expect(await screen.findByText('Nenhum lançamento da empresa encontrado')).toBeInTheDocument();
    expect(screen.getByText('Nenhum lançamento corresponde aos filtros.')).toBeInTheDocument();
  });
});

describe('Lançamentos tab: paging and months', () => {
  test('pages the month list too', async () => {
    const { calls } = setup();
    await screen.findByText('Nota 12');
    expect(screen.getByRole('navigation', { name: 'Paginação' })).toBeInTheDocument();
    expect(lastEntriesQuery(calls).get('pageSize')).toBe('25');
  });

  test('lands on the first competência when the link names an earlier month', async () => {
    const { calls } = setup([INVOICE], '?mes=2000-01');
    await screen.findByText('Nota 12');
    expect(lastEntriesQuery(calls).get('month')).toBe(THIS_MONTH);
  });

  test('lands on the last month the API accepts when the link names one past the horizon', async () => {
    const { calls } = setup([INVOICE], `?mes=${shiftMonth(THIS_MONTH, MAX_MONTHS_AHEAD + 6)}`);
    await screen.findByText('Nota 12');
    expect(lastEntriesQuery(calls).get('month')).toBe(shiftMonth(THIS_MONTH, MAX_MONTHS_AHEAD));
    expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeDisabled();
  });
});

describe('Lançamentos tab: row actions', () => {
  test('toggles confirmed through the API', async () => {
    const { user, writes } = setup();
    await screen.findByText('Nota 12');
    await user.click(screen.getAllByRole('button', { name: /clique para alternar/ })[0] as HTMLElement);
    await waitFor(() =>
      expect(writes()).toEqual([
        { method: 'PATCH', url: '/api/company/entries/inv/confirmed', body: { confirmed: false } },
      ]),
    );
  });

  test('recreates the receita in the personal ledger', async () => {
    const { user, writes } = setup();
    await user.click(await screen.findByRole('button', { name: 'Recriar na PF' }));
    await waitFor(() =>
      expect(writes()[0]).toMatchObject({ method: 'POST', url: '/api/company/entries/div/personal' }),
    );
    expect(await screen.findByText('Receita recriada na PF.')).toBeInTheDocument();
  });

  test('confirms before deleting a manual entry', async () => {
    const { user, writes } = setup();
    await user.click(await screen.findByRole('button', { name: 'Excluir Nota 12' }));
    expect(screen.getByText('Excluir “Nota 12”? Esta ação não pode ser desfeita.')).toBeInTheDocument();
    expect(writes()).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    await waitFor(() =>
      expect(writes()).toEqual([{ method: 'DELETE', url: '/api/company/entries/inv', body: undefined }]),
    );
    expect(await screen.findByText('Lançamento excluído.')).toBeInTheDocument();
  });

  test('words the removal of a derived entry differently', async () => {
    const { user } = setup();
    await user.click(await screen.findByRole('button', { name: 'Excluir DAS Novembro 2026' }));
    expect(
      screen.getByText('Remover “DAS Novembro 2026”? Ele só volta com “Recalcular”.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remover' })).toBeInTheDocument();
  });

  test('refuses to delete a confirmed derived entry without asking the API', async () => {
    const { user, writes } = setup([{ ...DAS, confirmed: true }]);
    await user.click(await screen.findByRole('button', { name: 'Excluir DAS Novembro 2026' }));
    expect(await screen.findByText('Desmarque a confirmação antes de excluir.')).toBeInTheDocument();
    expect(writes()).toEqual([]);
  });
});

describe('Lançamentos tab: the sheet', () => {
  test('adds a faturamento whose receipt date follows the issue date', async () => {
    const { user, writes } = setup();
    await user.click(await screen.findByRole('button', { name: 'Novo lançamento' }));
    const sheet = within(await screen.findByRole('dialog'));
    await user.clear(sheet.getByLabelText('Data de emissão'));
    await user.type(sheet.getByLabelText('Data de emissão'), `${THIS_MONTH}-10`);
    expect(sheet.getByLabelText('Data de recebimento')).toHaveValue(`${THIS_MONTH}-10`);
    expect(sheet.getByText(/A data de emissão define a competência:/)).toBeInTheDocument();
    await user.type(sheet.getByLabelText('Valor (R$)'), '7753,20');
    await user.click(sheet.getByRole('button', { name: 'Adicionar lançamento' }));
    await waitFor(() =>
      expect(writes()[0]).toEqual({
        method: 'POST',
        url: '/api/company/entries',
        body: {
          kind: 'faturamento',
          date: `${THIS_MONTH}-10`,
          issueDate: `${THIS_MONTH}-10`,
          valueCents: 775_320,
          description: '',
          categoryId: null,
          confirmed: false,
        },
      }),
    );
    expect(await screen.findByText('Lançamento adicionado.')).toBeInTheDocument();
  });

  test('validates a despesa in the order of the sheet', async () => {
    const { user, writes } = setup();
    await user.click(await screen.findByRole('button', { name: 'Novo lançamento' }));
    const sheet = within(await screen.findByRole('dialog'));
    await user.click(sheet.getByRole('button', { name: 'Despesa' }));
    await user.click(sheet.getByRole('button', { name: 'Adicionar lançamento' }));
    expect(await sheet.findByRole('alert')).toHaveTextContent('Informe a descrição.');
    await user.type(sheet.getByLabelText('Descrição'), 'Tarifa');
    await user.click(sheet.getByRole('button', { name: 'Adicionar lançamento' }));
    expect(await sheet.findByRole('alert')).toHaveTextContent('Informe um valor válido.');
    await user.type(sheet.getByLabelText('Valor (R$)'), '10,00');
    await user.click(sheet.getByRole('button', { name: 'Adicionar lançamento' }));
    expect(await sheet.findByRole('alert')).toHaveTextContent('Escolha uma categoria.');
    await user.click(sheet.getByRole('button', { name: 'Software' }));
    await user.click(sheet.getByRole('button', { name: 'Adicionar lançamento' }));
    await waitFor(() =>
      expect(writes()[0]?.body).toMatchObject({ kind: 'despesa', categoryId: 'cat-soft', valueCents: 1_000 }),
    );
  });

  test('edits a derived entry with only date, value and description, and explains the adjustment', async () => {
    const { user, writes } = setup();
    await user.click(await screen.findByRole('button', { name: 'Editar DAS Novembro 2026' }));
    const sheet = within(await screen.findByRole('dialog'));
    expect(sheet.getByText(/Editar à mão tira este lançamento do cálculo automático/)).toBeInTheDocument();
    expect(sheet.queryByRole('group', { name: 'Tipo' })).not.toBeInTheDocument();
    expect(sheet.queryByRole('checkbox')).not.toBeInTheDocument();
    await user.clear(sheet.getByLabelText('Valor (R$)'));
    await user.type(sheet.getByLabelText('Valor (R$)'), '480,00');
    await user.click(sheet.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() =>
      expect(writes()[0]).toEqual({
        method: 'PUT',
        url: '/api/company/entries/das',
        body: { date: `${THIS_MONTH}-20`, valueCents: 48_000, description: 'DAS Novembro 2026' },
      }),
    );
  });

  test('saves a new description for an entry dated before the opening date', async () => {
    const early = aCompanyEntry({
      id: 'early',
      kind: 'aporte',
      issueDate: null,
      description: 'Aporte inicial',
      date: `${shiftMonth(THIS_MONTH, -1)}-15`,
      beforeOpening: true,
    });
    const { user, writes } = setup([early]);
    await user.click(await screen.findByRole('button', { name: 'Editar Aporte inicial' }));
    const sheet = within(await screen.findByRole('dialog'));
    await user.type(sheet.getByLabelText('Descrição (opcional)'), ' revisado');
    await user.click(sheet.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() =>
      expect(writes()[0]).toMatchObject({ method: 'PUT', url: '/api/company/entries/early' }),
    );
  });

  test('opens the sheet as a faturamento from the Competência link', async () => {
    setup([], `?mes=${THIS_MONTH}&novo=faturamento`);
    const sheet = within(await screen.findByRole('dialog'));
    expect(sheet.getByRole('heading', { name: 'Novo lançamento' })).toBeInTheDocument();
    expect(sheet.getByRole('button', { name: 'Faturamento' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('opens the sheet on the entry named by the link, even when it is not in the list', async () => {
    setup([], `?mes=${THIS_MONTH}&editar=inv`);
    const sheet = within(await screen.findByRole('dialog'));
    expect(sheet.getByRole('heading', { name: 'Editar lançamento' })).toBeInTheDocument();
    expect(sheet.getByLabelText('Descrição (opcional)')).toHaveValue('Nota 12');
  });

  test('closing the sheet clears the link parameter', async () => {
    const { user, router } = setup([], `?mes=${THIS_MONTH}&novo=faturamento`);
    await user.click(await screen.findByRole('button', { name: 'Fechar' }));
    await waitFor(() => expect(router.state.location.search).not.toContain('novo'));
  });
});
