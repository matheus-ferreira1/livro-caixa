import { localization, type ChartPoint, type CompanyOverviewResponse } from '@livro-caixa/domain';
import { describe, expect, test } from 'vitest';
import { cashFlowView, chartView, moreLink, overviewTiles, upcomingRows } from './view-model';

const ptBR = localization('pt-BR', 'BRL');
const brl = (cents: number) => ptBR.money.format(cents);

const anOverview = (overrides: Partial<CompanyOverviewResponse> = {}): CompanyOverviewResponse => ({
  month: '2026-12',
  balanceCents: 100_000,
  projectedEndCents: 80_000,
  dueInMonthCents: 20_000,
  dueInMonthCount: 2,
  freeToTransferCents: 60_000,
  uncoveredFixedCostsCents: 0,
  fatorR: { monthBps: 2_900, projectedBps: 3_100, met: true },
  upcoming: { items: [], moreCount: 0 },
  timeline: [],
  negativeFrom: null,
  series: [],
  ...overrides,
});

const aPoint = (overrides: Partial<ChartPoint> = {}): ChartPoint => ({
  month: '2026-12',
  revenueCents: 0,
  taxesAndCostsCents: 0,
  sentToPersonalCents: 0,
  pendingRevenueCents: 0,
  pendingTaxesAndCostsCents: 0,
  pendingSentToPersonalCents: 0,
  ...overrides,
});

const tileOf = (tiles: ReturnType<typeof overviewTiles>, label: string) => {
  const tile = tiles.find((candidate) => candidate.label === label);
  if (!tile) throw new Error(`No tile ${label}`);
  return tile;
};

describe('overviewTiles', () => {
  test('shows the balance with the projection, red when the balance is negative', () => {
    const tiles = overviewTiles(anOverview({ balanceCents: -5_000 }), ptBR);
    expect(tileOf(tiles, 'Saldo da conta PJ')).toMatchObject({
      value: brl(-5_000),
      sub: `Projetado no fim do mês: ${brl(80_000)}`,
      negative: true,
    });
  });

  test('marks a negative projection in the sub-line', () => {
    const tile = tileOf(overviewTiles(anOverview({ projectedEndCents: -100 }), ptBR), 'Saldo da conta PJ');
    expect(tile.subNegative).toBe(true);
  });

  test.each([
    [2, '2 vencimentos previstos'],
    [1, '1 vencimento previsto'],
    [0, 'Nenhum vencimento previsto'],
  ])('counts %i dues', (count, sub) => {
    const tiles = overviewTiles(anOverview({ dueInMonthCount: count }), ptBR);
    expect(tileOf(tiles, 'A pagar no mês').sub).toBe(sub);
  });

  test('adds the outstanding fixed costs under the free amount only when there are some', () => {
    const none = tileOf(overviewTiles(anOverview(), ptBR), 'Livre para transferir');
    expect(none.sub).toBe('Já descontados os custos das notas recebidas');
    expect(none.extraSub).toBeUndefined();
    const some = tileOf(
      overviewTiles(anOverview({ uncoveredFixedCostsCents: 15_900 }), ptBR),
      'Livre para transferir',
    );
    expect(some.extraSub).toBe(`A cobrir pela próxima nota: ${brl(15_900)}`);
  });

  test('shows the Fator R with the projection and the target', () => {
    const tile = tileOf(overviewTiles(anOverview(), ptBR), 'Fator R');
    expect(tile.value).toBe('29%');
    expect(tile.sub).toBe('Projeção para Janeiro 2027: 31% · Meta de 28%: atingida');
  });

  test('uses the projection wording when the month has no Fator R', () => {
    const fatorR = { monthBps: null, projectedBps: 2_000, met: false };
    const tile = tileOf(overviewTiles(anOverview({ fatorR }), ptBR), 'Fator R');
    expect(tile.value).toBe('—');
    expect(tile.sub).toBe('Projeção para Janeiro 2027: 20% · Meta de 28% (projeção): abaixo');
  });
});

describe('upcomingRows', () => {
  const items = [
    { id: 'a', kind: 'das' as const, description: 'DAS', date: '2026-12-08', valueCents: 5_000 },
    { id: 'b', kind: 'honorarios' as const, description: 'Contador', date: '2026-12-12', valueCents: 15_900 },
  ];

  test('labels each due against the client today', () => {
    const rows = upcomingRows(items, '2026-12-10', ptBR);
    expect(rows.map((row) => [row.id, row.when, row.tone, row.day])).toEqual([
      ['a', 'Atrasado', 'late', '08/12'],
      ['b', 'Em 2 dias', 'soon', '12/12'],
    ]);
    expect(rows[0]?.confirmLabel).toBe('Confirmar DAS');
  });
});

describe('moreLink', () => {
  test('opens every pending entry of Lançamentos', () => {
    expect(moreLink('2026-12')).toBe('/empresa/lancamentos?mes=2026-12&modo=all&status=pending');
  });
});

describe('cashFlowView', () => {
  const timeline = [
    {
      id: 'a',
      date: '2026-12-02',
      kind: 'aporte' as const,
      description: '',
      signedCents: 10_000,
      balanceCents: 10_000,
      confirmed: true,
      belowZero: false,
    },
    {
      id: 'b',
      date: '2026-12-18',
      kind: 'das' as const,
      description: 'DAS',
      signedCents: -30_000,
      balanceCents: -20_000,
      confirmed: false,
      belowZero: true,
    },
  ];

  test('signs the values, flags the negative rows and warns from the first negative date', () => {
    const view = cashFlowView(anOverview({ timeline, negativeFrom: '2026-12-18' }), ptBR);
    expect(view.rows.map((row) => [row.description, row.value, row.tone, row.balance, row.negative])).toEqual(
      [
        ['Aporte', ptBR.money.formatSigned(10_000), 'text-income', brl(10_000), false],
        ['DAS', ptBR.money.formatSigned(-30_000), 'text-expense', brl(-20_000), true],
      ],
    );
    expect(view.banner).toBe(
      'O saldo da conta fica negativo em 18/12. Registre um aporte ou ajuste os dias de pagamento.',
    );
  });

  test('has no banner without a negative day', () => {
    expect(cashFlowView(anOverview({ timeline: timeline.slice(0, 1) }), ptBR).banner).toBeNull();
  });
});

describe('chartView', () => {
  test('has one group per month with the viewed one last and current', () => {
    const view = chartView([aPoint({ month: '2026-11' }), aPoint({ month: '2026-12' })], ptBR);
    expect(view.groups.map((group) => group.current)).toEqual([false, true]);
  });

  test('stacks the sent-to-PF part on the costs bar, each part split into confirmed and pending', () => {
    const view = chartView(
      [
        aPoint({
          revenueCents: 100_000,
          taxesAndCostsCents: 20_000,
          pendingTaxesAndCostsCents: 5_000,
          sentToPersonalCents: 30_000,
        }),
      ],
      ptBR,
    );
    const [group] = view.groups;
    if (!group) throw new Error('No group');
    expect(group.hasData).toBe(true);
    expect(group.costsSegments.map((segment) => [segment.key, segment.grow])).toEqual([
      ['sent', 30_000],
      ['costs-pending', 5_000],
      ['costs', 15_000],
    ]);
    expect(group.revenueSegments.map((segment) => [segment.key, segment.grow])).toEqual([
      ['revenue', 100_000],
    ]);
    expect(group.revenue).toBe(brl(100_000));
    expect(group.sent).toBe(brl(30_000));
  });

  test('has no data for an empty month', () => {
    expect(chartView([aPoint()], ptBR).groups[0]?.hasData).toBe(false);
  });
});
