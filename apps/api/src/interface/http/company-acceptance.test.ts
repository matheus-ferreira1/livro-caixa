import { describe, expect, test } from 'bun:test';
import { derivedOf, invoice, listEntries, syncAt, withCompany, type Agent } from '../../test/company-harness';

/**
 * US-16's acceptance example at the API: minimum wage 1.621,00, DAS 6,00%, honorários 159,00, two initial
 * months, days 3 / 10 / +2, first competência 2026-11, and invoices of 7.753,20 issued and received on
 * 01/12/2026, 04/01/2027 and 01/02/2027.
 */
async function withExample() {
  const ctx = await withCompany();
  const created: string[] = [];
  for (const date of ['2026-12-01', '2027-01-04', '2027-02-01']) {
    const { body } = await ctx.agent.post('/api/company/entries').send(invoice(date)).expect(201);
    created.push(body.entry.id);
  }
  await syncAt(ctx.agent, '2027-02-15');
  return { ...ctx, invoiceIds: created };
}

const shape = (entries: Awaited<ReturnType<typeof listEntries>>) =>
  entries
    .filter((entry) => entry.derived)
    .map(({ kind, month, date, valueCents }) => ({ kind, month, date, valueCents }));

async function receitas(agent: Agent) {
  const found: { description: string; date: string; valueCents: number; confirmed: boolean }[] = [];
  for (const month of ['2026-12', '2027-01', '2027-02', '2027-03']) {
    const { body } = await agent.get(`/api/transactions?month=${month}`).expect(200);
    found.push(...body.transactions);
  }
  return found.map(({ description, date, valueCents, confirmed }) => ({
    description,
    date,
    valueCents,
    confirmed,
  }));
}

describe('the acceptance example', () => {
  test('plans every derived entry with its value and its due date', async () => {
    const { agent } = await withExample();

    const planned = shape(await listEntries(agent));

    expect(planned).toContainEqual({
      kind: 'inss',
      month: '2026-11',
      date: '2026-12-18',
      valueCents: 17_831,
    });
    expect(planned).toContainEqual({
      kind: 'pro_labore',
      month: '2026-11',
      date: '2026-12-03',
      valueCents: 144_269,
    });
    expect(planned).toContainEqual({
      kind: 'honorarios',
      month: '2026-11',
      date: '2026-12-10',
      valueCents: 15_900,
    });
    expect(planned).toContainEqual({ kind: 'das', month: '2026-12', date: '2027-01-20', valueCents: 46_519 });
    expect(planned).toContainEqual({
      kind: 'inss',
      month: '2026-12',
      date: '2027-01-20',
      valueCents: 17_831,
    });
    expect(planned).toContainEqual({
      kind: 'pro_labore',
      month: '2026-12',
      date: '2027-01-04',
      valueCents: 144_269,
    });
    expect(planned).toContainEqual({
      kind: 'honorarios',
      month: '2026-12',
      date: '2027-01-11',
      valueCents: 15_900,
    });
    expect(planned.some((entry) => entry.kind === 'das' && entry.month === '2026-11')).toBe(false);
  });

  test('pays a dividend of 5.508,01 on each invoice, two days after it is received', async () => {
    const { agent } = await withExample();
    const dividends = shape(await listEntries(agent, 'dir=asc')).filter(
      (entry) => entry.kind === 'dividendos',
    );
    expect(dividends).toEqual([
      { kind: 'dividendos', month: '2026-12', date: '2026-12-03', valueCents: 550_801 },
      { kind: 'dividendos', month: '2027-01', date: '2027-01-06', valueCents: 550_801 },
      { kind: 'dividendos', month: '2027-02', date: '2027-02-03', valueCents: 550_801 },
    ]);
  });

  test('suggests the pró-labore of each competência as the example does', async () => {
    const { agent } = await withExample();
    const suggestion = async (month: string) =>
      (await agent.get(`/api/company/months/${month}`).expect(200)).body.suggestion;

    expect(await suggestion('2026-11')).toEqual({ proLaboreCents: 162_100, reason: 'initial' });
    expect(await suggestion('2026-12')).toEqual({ proLaboreCents: 162_100, reason: 'initial' });
    expect(await suggestion('2027-01')).toEqual({ proLaboreCents: 162_100, reason: 'minimum' });
    expect(await suggestion('2027-02')).toEqual({ proLaboreCents: 164_969, reason: 'factor' });
  });

  test('suggests 2.170,90 in March with a fourth invoice', async () => {
    const { agent } = await withExample();
    await agent.post('/api/company/entries').send(invoice('2027-03-01')).expect(201);

    const { body } = await agent.get('/api/company/months/2027-03').expect(200);

    expect(body.suggestion).toEqual({ proLaboreCents: 217_090, reason: 'factor' });
  });

  test('creates the pending personal receitas of the pró-labore and the dividends', async () => {
    const { agent } = await withExample();

    const found = await receitas(agent);

    expect(found).toContainEqual({
      description: 'Pró-labore Novembro 2026',
      date: '2026-12-03',
      valueCents: 144_269,
      confirmed: false,
    });
    expect(found).toContainEqual({
      description: 'Dividendos Dezembro 2026',
      date: '2026-12-03',
      valueCents: 550_801,
      confirmed: false,
    });
    expect(found).toContainEqual({
      description: 'Pró-labore Dezembro 2026',
      date: '2027-01-04',
      valueCents: 144_269,
      confirmed: false,
    });
    expect(found).toContainEqual({
      description: 'Dividendos Janeiro 2027',
      date: '2027-01-06',
      valueCents: 550_801,
      confirmed: false,
    });
    expect(found).toContainEqual({
      description: 'Dividendos Fevereiro 2027',
      date: '2027-02-03',
      valueCents: 550_801,
      confirmed: false,
    });
    expect(found).toHaveLength(7);
  });

  test('frees 5.508,01 once the invoice is received, and nothing once it was transferred', async () => {
    const { agent, invoiceIds } = await withExample();
    const overview = async () =>
      (await agent.get('/api/company/overview?month=2026-12&today=2026-12-04').expect(200)).body;
    await agent
      .patch(`/api/company/entries/${invoiceIds[0]}/confirmed`)
      .send({ confirmed: true })
      .expect(200);

    expect(await overview()).toMatchObject({ balanceCents: 775_320, freeToTransferCents: 550_801 });

    const entries = await listEntries(agent);
    for (const entry of [
      derivedOf(entries, 'pro_labore', '2026-11'),
      derivedOf(entries, 'dividendos', '2026-12'),
    ]) {
      await agent.patch(`/api/company/entries/${entry?.id}/confirmed`).send({ confirmed: true }).expect(200);
    }

    expect(await overview()).toMatchObject({
      balanceCents: 80_250,
      freeToTransferCents: 0,
      uncoveredFixedCostsCents: 178_000,
    });
    expect(
      (await receitas(agent))
        .filter((r) => r.confirmed)
        .map((r) => r.description)
        .sort(),
    ).toEqual(['Dividendos Dezembro 2026', 'Pró-labore Novembro 2026']);
  });

  test('keeps the projected balance from dipping below zero through January', async () => {
    const { agent } = await withExample();
    const december = (await agent.get('/api/company/overview?month=2026-12&today=2026-12-01').expect(200))
      .body;
    const january = (await agent.get('/api/company/overview?month=2027-01&today=2027-01-01').expect(200))
      .body;

    expect(december.negativeFrom).toBeNull();
    expect(january.negativeFrom).toBeNull();
    expect(january.projectedEndCents).toBeGreaterThanOrEqual(0);
  });

  test("deleting the January invoice makes the February dividend 3.728,01 and drops January's", async () => {
    const { agent, invoiceIds } = await withExample();

    await agent.delete(`/api/company/entries/${invoiceIds[1]}`).expect(204);

    const entries = await listEntries(agent);
    expect(derivedOf(entries, 'dividendos', '2027-01')).toBeUndefined();
    expect(derivedOf(entries, 'dividendos', '2027-02')?.valueCents).toBe(372_801);
    const found = await receitas(agent);
    expect(found.some((r) => r.description === 'Dividendos Janeiro 2027')).toBe(false);
    expect(found.find((r) => r.description === 'Dividendos Fevereiro 2027')?.valueCents).toBe(372_801);
  });

  test('is stable: syncing again changes nothing', async () => {
    const { agent } = await withExample();
    const before = await listEntries(agent);
    const receitasBefore = await receitas(agent);

    await syncAt(agent, '2027-02-15');

    expect(await listEntries(agent)).toEqual(before);
    expect(await receitas(agent)).toEqual(receitasBefore);
  });
});
