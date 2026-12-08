import { MAX_MONTHS_AHEAD, shiftMonth, type CompanyLedgerMonthResponse } from '@livro-caixa/domain';
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { mockApi, renderRoutes } from '@/test/render';
import { CompanyMonthTab } from './CompanyMonthTab';
import { THIS_MONTH, aCompanyEntry, aCompanyMonth, aCompanySettings } from './testing';

type Write = { method: string; url: string; body: unknown };

function setup(initial: CompanyLedgerMonthResponse = aCompanyMonth(), search = '') {
  const writes: Write[] = [];
  let month = initial;
  mockApi((url, init) => {
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    if (url === '/api/company/settings') return { status: 200, body: aCompanySettings() };
    if (url === `/api/company/months/${THIS_MONTH}` && method === 'GET') return { status: 200, body: month };
    if (url === `/api/company/months/${shiftMonth(THIS_MONTH, MAX_MONTHS_AHEAD)}` && method === 'GET') {
      return { status: 200, body: { ...month, month: shiftMonth(THIS_MONTH, MAX_MONTHS_AHEAD) } };
    }
    if (url.startsWith('/api/transactions')) return { status: 200, body: { items: [] } };
    if (method === 'GET') return undefined;
    writes.push({ method, url, body });
    if (url.endsWith('/confirm-pro-labore')) {
      month = {
        ...month,
        values: { ...month.values, proLaboreConfirmed: true, proLaboreCents: body.proLaboreCents },
      };
      return { status: 200, body: month };
    }
    if (url.endsWith('/recalculate')) return { status: 200, body: month };
    if (method === 'PUT') {
      month = { ...month, values: { ...month.values, ...body, dasRateBps: body.dasRateBps } };
      return { status: 200, body: month };
    }
    if (method === 'DELETE') return { status: 204 };
    return undefined;
  });
  return {
    ...renderRoutes(
      [{ path: '/empresa/competencia', element: <CompanyMonthTab /> }],
      `/empresa/competencia${search}`,
    ),
    writes,
  };
}

const confirmedMonth = (overrides: Partial<CompanyLedgerMonthResponse['values']> = {}) =>
  aCompanyMonth({
    values: {
      dasRateBps: 600,
      accountingCents: 15_900,
      proLaboreCents: 162_100,
      proLaboreConfirmed: true,
      irrfCents: 0,
      ...overrides,
    },
  });

describe('Competência tab', () => {
  test('shows the last month the API accepts when the URL asks for one past the horizon', async () => {
    setup(aCompanyMonth(), `?mes=${shiftMonth(THIS_MONTH, MAX_MONTHS_AHEAD + 6)}`);
    expect(await screen.findByLabelText('Pró-labore bruto')).toBeInTheDocument();
  });

  test('prefills the pró-labore with the suggestion and explains it', async () => {
    setup();
    expect(await screen.findByLabelText('Pró-labore bruto')).toHaveValue('1621,00');
    expect(screen.getByText(/Salário mínimo — meses iniciais/)).toBeInTheDocument();
    expect(screen.getByText('O valor só é fixado ao confirmar o pró-labore.')).toBeInTheDocument();
    expect(screen.getByLabelText('IRRF')).toBeDisabled();
  });

  test('confirms the pró-labore with the value typed', async () => {
    const { user, writes } = setup();
    const field = await screen.findByLabelText('Pró-labore bruto');
    await user.clear(field);
    await user.type(field, '1700,00');
    await user.click(screen.getByRole('button', { name: 'Confirmar pró-labore' }));
    await waitFor(() =>
      expect(writes).toEqual([
        {
          method: 'POST',
          url: `/api/company/months/${THIS_MONTH}/confirm-pro-labore`,
          body: { proLaboreCents: 170_000 },
        },
      ]),
    );
    expect(await screen.findByText('Pró-labore confirmado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirmar pró-labore' })).not.toBeInTheDocument();
    expect(screen.getByText('Valor fixo, como na folha do contador.')).toBeInTheDocument();
    expect(screen.getByLabelText('IRRF')).toBeEnabled();
  });

  test('saves only the rate and the fee before the confirmation', async () => {
    const { user, writes } = setup();
    const rate = await screen.findByLabelText('Alíquota do DAS');
    await user.clear(rate);
    await user.type(rate, '7,5');
    await user.click(screen.getByRole('button', { name: 'Salvar valores' }));
    await waitFor(() => expect(writes).toHaveLength(1));
    expect(writes[0]).toEqual({
      method: 'PUT',
      url: `/api/company/months/${THIS_MONTH}`,
      body: { dasRateBps: 750, accountingCents: 15_900 },
    });
    expect(await screen.findByText('Valores da competência salvos.')).toBeInTheDocument();
  });

  test('saves the pró-labore and the IRRF once confirmed', async () => {
    const { user, writes } = setup(confirmedMonth());
    const irrf = await screen.findByLabelText('IRRF');
    await user.clear(irrf);
    await user.type(irrf, '50');
    await user.click(screen.getByRole('button', { name: 'Salvar valores' }));
    await waitFor(() => expect(writes).toHaveLength(1));
    expect(writes[0]?.body).toEqual({
      dasRateBps: 600,
      accountingCents: 15_900,
      proLaboreCents: 162_100,
      irrfCents: 5_000,
    });
  });

  test('refuses a malformed amount without calling the API', async () => {
    const { user, writes } = setup();
    const fee = await screen.findByLabelText('Honorários contábeis');
    await user.clear(fee);
    await user.type(fee, 'abc');
    await user.click(screen.getByRole('button', { name: 'Salvar valores' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Informe um valor válido.');
    expect(writes).toEqual([]);
  });

  test('lists the invoices with their total and a link to add one', async () => {
    setup(
      aCompanyMonth({
        revenues: [
          aCompanyEntry({ id: 'r1', description: 'Cliente A', valueCents: 500_000, confirmed: true }),
          aCompanyEntry({ id: 'r2', date: `${THIS_MONTH}-15`, valueCents: 275_320 }),
        ],
        computed: { ...aCompanyMonth().computed, revenueCents: 775_320 },
      }),
    );
    expect(await screen.findByText('Cliente A')).toBeInTheDocument();
    expect(screen.getByText('Faturamento', { selector: 'span' })).toBeInTheDocument();
    expect(
      screen.getByText(`Emitida em 01/${THIS_MONTH.slice(5)} · Recebida em 15/${THIS_MONTH.slice(5)}`),
    ).toBeInTheDocument();
    const total = screen.getByText('Total do mês').parentElement as HTMLElement;
    expect(total).toHaveTextContent(/7\.753,20/);
    expect(screen.getByRole('link', { name: 'Adicionar faturamento' })).toHaveAttribute(
      'href',
      `/empresa/lancamentos?mes=${THIS_MONTH}&novo=faturamento`,
    );
  });

  test('says when no invoice was issued in the month', async () => {
    setup();
    expect(await screen.findByText(/Nenhum faturamento emitido em/)).toBeInTheDocument();
  });

  test('deletes an invoice after the inline confirmation', async () => {
    const { user, writes } = setup(
      aCompanyMonth({ revenues: [aCompanyEntry({ id: 'r1', description: 'Cliente A' })] }),
    );
    await user.click(await screen.findByRole('button', { name: 'Excluir Cliente A' }));
    expect(screen.getByText('Excluir “Cliente A”? Esta ação não pode ser desfeita.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    await waitFor(() =>
      expect(writes).toEqual([{ method: 'DELETE', url: '/api/company/entries/r1', body: undefined }]),
    );
    expect(await screen.findByText('Lançamento excluído.')).toBeInTheDocument();
  });

  test('shows the result, and what the next invoice must cover only when there is something', async () => {
    const base = aCompanyMonth();
    const { unmount } = setup(base);
    expect(await screen.findByRole('heading', { name: 'Resultado' })).toBeInTheDocument();
    expect(screen.getByText('Total para a conta pessoal')).toBeInTheDocument();
    expect(
      screen.getByText('O app não verifica a isenção de IR sobre os dividendos. Confirme com o contador.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('A cobrir pela próxima nota')).not.toBeInTheDocument();
    unmount();

    setup(aCompanyMonth({ computed: { ...base.computed, uncoveredFixedCostsCents: 37_000 } }));
    const row = (await screen.findByText('A cobrir pela próxima nota')).parentElement as HTMLElement;
    expect(row).toHaveTextContent(/370,00/);
  });

  test('shows the Fator R, the projection and the target', async () => {
    setup(aCompanyMonth({ fatorR: { monthBps: 4182, projectedBps: 2800, met: true } }));
    const card = (await screen.findByRole('heading', { name: 'Fator R' })).closest('section') as HTMLElement;
    expect(within(card).getByText('Fator R do mês').parentElement).toHaveTextContent('41,8%');
    expect(within(card).getByText(/Projeção para/).parentElement).toHaveTextContent('28%');
    expect(within(card).getByText('Meta de 28%: atingida')).toBeInTheDocument();
  });

  test('labels the target as a projection when the month has no Fator R', async () => {
    setup(aCompanyMonth({ fatorR: { monthBps: null, projectedBps: 1500, met: false } }));
    const card = (await screen.findByRole('heading', { name: 'Fator R' })).closest('section') as HTMLElement;
    expect(within(card).getByText('Fator R do mês').parentElement).toHaveTextContent('—');
    expect(within(card).getByText('Meta de 28% (projeção): abaixo')).toBeInTheDocument();
  });

  test('has no target line when both ratios are empty', async () => {
    setup();
    const card = (await screen.findByRole('heading', { name: 'Fator R' })).closest('section') as HTMLElement;
    expect(within(card).queryByText(/Meta de 28%/)).not.toBeInTheDocument();
  });

  test('marks the derived entries and recalculates the month', async () => {
    const { user, writes } = setup(
      aCompanyMonth({
        entries: [
          aCompanyEntry({
            id: 'd1',
            kind: 'das',
            derived: true,
            description: 'DAS Nov 2026',
            valueCents: 46_519,
          }),
          aCompanyEntry({
            id: 'd2',
            kind: 'inss',
            derived: true,
            description: 'INSS Nov 2026',
            confirmed: true,
            adjusted: true,
            plannedValueCents: 17_831,
            valueCents: 18_000,
          }),
          aCompanyEntry({
            id: 'd3',
            kind: 'honorarios',
            derived: true,
            description: 'Honorários Nov 2026',
            dismissed: true,
          }),
          aCompanyEntry({
            id: 'd4',
            kind: 'dividendos',
            derived: true,
            description: 'Dividendos Nov 2026',
            orphaned: true,
            confirmed: true,
          }),
        ],
      }),
    );
    const table = await screen.findByRole('table');
    const rowOf = (text: string) => within(table).getByText(text).closest('tr') as HTMLElement;
    expect(within(rowOf('DAS Nov 2026')).getByText('Previsto')).toBeInTheDocument();
    const inss = within(rowOf('INSS Nov 2026'));
    expect(inss.getByText('Confirmado')).toBeInTheDocument();
    expect(inss.getByText('Ajustado')).toBeInTheDocument();
    expect(inss.getByText(/Valor calculado: .*178,31/)).toBeInTheDocument();
    expect(within(rowOf('Honorários Nov 2026')).getByText('Removido')).toBeInTheDocument();
    expect(within(rowOf('Dividendos Nov 2026')).getByText('Nota excluída')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Recalcular' }));
    await waitFor(() =>
      expect(writes).toEqual([
        { method: 'POST', url: `/api/company/months/${THIS_MONTH}/recalculate`, body: undefined },
      ]),
    );
    expect(await screen.findByText('Competência recalculada.')).toBeInTheDocument();
  });

  test('bounds the month navigation by the first and the last competência', async () => {
    setup();
    await screen.findByRole('heading', { name: 'Valores da competência' });
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeDisabled();
  });
});
