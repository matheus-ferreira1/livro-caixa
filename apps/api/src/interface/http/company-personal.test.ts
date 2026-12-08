import { describe, expect, test } from 'bun:test';
import { derivedOf, invoice, listEntries, withCompany, type Agent } from '../../test/company-harness';

interface Receita {
  id: string;
  date: string;
  description: string;
  valueCents: number;
  confirmed: boolean;
  type: string;
  categoryId: string | null;
  split: boolean;
  recurring: boolean;
}

async function receitasOf(agent: Agent, month: string, prefix: string): Promise<Receita[]> {
  const { body } = await agent.get(`/api/transactions?month=${month}`).expect(200);
  return body.transactions.filter((t: Receita) => t.description.startsWith(prefix));
}

/** The December invoice: Nov pró-labore and Dec dividends are due on 03/12 with the example's settings. */
async function withDecemberInvoice() {
  const ctx = await withCompany();
  const created = await ctx.agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
  const entries = await listEntries(ctx.agent);
  const dividend = derivedOf(entries, 'dividendos', '2026-12');
  const proLabore = derivedOf(entries, 'pro_labore', '2026-11');
  if (!dividend || !proLabore) throw new Error('missing derived entries');
  return { ...ctx, invoiceId: created.body.entry.id as string, dividend, proLabore };
}

describe('the personal receitas', () => {
  test('are created pending, never split or recurring, with the entry date, value and category', async () => {
    const { agent, settings } = await withDecemberInvoice();

    const [dividends] = await receitasOf(agent, '2026-12', 'Dividendos');
    const [proLabore] = await receitasOf(agent, '2026-12', 'Pró-labore');

    expect(dividends).toMatchObject({
      description: 'Dividendos Dezembro 2026',
      date: '2026-12-03',
      valueCents: 550_801,
      type: 'receita',
      categoryId: settings.dividendsCategoryId,
      confirmed: false,
      split: false,
      recurring: false,
    });
    expect(proLabore).toMatchObject({
      description: 'Pró-labore Novembro 2026',
      date: '2026-12-03',
      valueCents: 144_269,
      categoryId: settings.proLaboreCategoryId,
    });
  });

  test('are linked from the entries', async () => {
    const { agent, dividend, proLabore } = await withDecemberInvoice();
    expect(dividend.personal).toBe('linked');
    expect(proLabore.personal).toBe('linked');
    expect(derivedOf(await listEntries(agent), 'das', '2026-12')?.personal).toBeNull();
  });

  test('are written in the language of the instance', async () => {
    const { agent } = await withCompany();
    await agent
      .put('/api/settings')
      .send({ partnerName: 'Ana', partnerShare: 50, language: 'en', currency: 'BRL' })
      .expect(200);
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);

    expect(await receitasOf(agent, '2026-12', 'Dividends')).toHaveLength(1);
  });

  test('follow the entry while they are pending and unchanged', async () => {
    const { agent, invoiceId } = await withDecemberInvoice();

    await agent
      .put(`/api/company/entries/${invoiceId}`)
      .send(invoice('2026-12-01', { valueCents: 1_000_000 }))
      .expect(200);

    const [dividends] = await receitasOf(agent, '2026-12', 'Dividendos');
    expect(dividends?.valueCents).toBe(1_000_000 - 60_000 - 178_000);
  });

  test('move with the invoice dates', async () => {
    const { agent, invoiceId } = await withDecemberInvoice();

    await agent
      .put(`/api/company/entries/${invoiceId}`)
      .send(invoice('2026-12-01', { date: '2026-12-10' }))
      .expect(200);

    expect(await receitasOf(agent, '2026-12', 'Dividendos')).toMatchObject([{ date: '2026-12-14' }]);
  });

  test('are left alone once edited in Lançamentos', async () => {
    const { agent, invoiceId } = await withDecemberInvoice();
    const [dividends] = await receitasOf(agent, '2026-12', 'Dividendos');
    if (!dividends) throw new Error('no receita');
    await agent
      .put(`/api/transactions/${dividends.id}`)
      .send({
        date: dividends.date,
        description: 'Dividendos (ajuste)',
        note: '',
        type: 'receita',
        categoryId: dividends.categoryId,
        valueCents: 400_000,
        split: false,
        confirmed: false,
        recurring: false,
      })
      .expect(200);

    await agent
      .put(`/api/company/entries/${invoiceId}`)
      .send(invoice('2026-12-01', { valueCents: 1_000_000 }))
      .expect(200);

    const [after] = await receitasOf(agent, '2026-12', 'Dividendos');
    expect(after).toMatchObject({ valueCents: 400_000, description: 'Dividendos (ajuste)' });
    expect(derivedOf(await listEntries(agent), 'dividendos', '2026-12')?.valueCents).toBe(762_000);
  });

  test('are left alone once confirmed', async () => {
    const { agent, invoiceId } = await withDecemberInvoice();
    const [dividends] = await receitasOf(agent, '2026-12', 'Dividendos');
    if (!dividends) throw new Error('no receita');
    await agent.patch(`/api/transactions/${dividends.id}`).send({ confirmed: true }).expect(200);

    await agent
      .put(`/api/company/entries/${invoiceId}`)
      .send(invoice('2026-12-01', { valueCents: 1_000_000 }))
      .expect(200);

    const [after] = await receitasOf(agent, '2026-12', 'Dividendos');
    expect(after).toMatchObject({ valueCents: 550_801, confirmed: true });
  });
});

describe('confirming a company entry', () => {
  test('confirms its receita, and unconfirming returns it to pending', async () => {
    const { agent, dividend } = await withDecemberInvoice();
    const url = `/api/company/entries/${dividend.id}/confirmed`;

    await agent.patch(url).send({ confirmed: true }).expect(200);
    expect((await receitasOf(agent, '2026-12', 'Dividendos'))[0]?.confirmed).toBe(true);

    await agent.patch(url).send({ confirmed: false }).expect(200);
    expect((await receitasOf(agent, '2026-12', 'Dividendos'))[0]?.confirmed).toBe(false);
  });

  test('keeps a receita the user confirmed first when unconfirming', async () => {
    const { agent, dividend } = await withDecemberInvoice();
    const [receita] = await receitasOf(agent, '2026-12', 'Dividendos');
    if (!receita) throw new Error('no receita');
    await agent.patch(`/api/transactions/${receita.id}`).send({ confirmed: true }).expect(200);
    const url = `/api/company/entries/${dividend.id}/confirmed`;

    await agent.patch(url).send({ confirmed: true }).expect(200);
    await agent.patch(url).send({ confirmed: false }).expect(200);

    expect((await receitasOf(agent, '2026-12', 'Dividendos'))[0]?.confirmed).toBe(true);
  });

  test('is not touched when the receita is confirmed', async () => {
    const { agent } = await withDecemberInvoice();
    const [receita] = await receitasOf(agent, '2026-12', 'Dividendos');
    if (!receita) throw new Error('no receita');

    await agent.patch(`/api/transactions/${receita.id}`).send({ confirmed: true }).expect(200);

    expect(derivedOf(await listEntries(agent), 'dividendos', '2026-12')?.confirmed).toBe(false);
  });
});

describe('deleting the personal receita', () => {
  test('clears the link, and the entry offers to recreate it', async () => {
    const { agent, dividend } = await withDecemberInvoice();
    const [receita] = await receitasOf(agent, '2026-12', 'Dividendos');
    if (!receita) throw new Error('no receita');

    await agent.delete(`/api/transactions/${receita.id}`).expect(204);

    const listed = (await listEntries(agent)).find((entry) => entry.id === dividend.id);
    expect(listed?.personal).toBe('missing');
    const recreated = await agent.post(`/api/company/entries/${dividend.id}/personal`).expect(201);
    expect(recreated.body.entry.personal).toBe('linked');
    expect(await receitasOf(agent, '2026-12', 'Dividendos')).toMatchObject([
      { date: '2026-12-03', valueCents: 550_801, confirmed: false },
    ]);
  });

  test('is not recreated by the next sync', async () => {
    const { agent } = await withDecemberInvoice();
    const [receita] = await receitasOf(agent, '2026-12', 'Dividendos');
    if (!receita) throw new Error('no receita');
    await agent.delete(`/api/transactions/${receita.id}`).expect(204);

    await agent.post('/api/company/entries').send(invoice('2026-12-05')).expect(201);

    expect(await receitasOf(agent, '2026-12', 'Dividendos')).toHaveLength(1);
  });
});

describe('POST /api/company/entries/:id/personal', () => {
  test('is a conflict while the receita exists', async () => {
    const { agent, dividend } = await withDecemberInvoice();
    const { body } = await agent.post(`/api/company/entries/${dividend.id}/personal`).expect(409);
    expect(body.error).toEqual({ code: 'conflict', message: 'A receita na PF já existe.' });
  });

  test('is refused for an entry that is not a pró-labore or a dividend', async () => {
    const { agent } = await withDecemberInvoice();
    const das = derivedOf(await listEntries(agent), 'das', '2026-12');
    if (!das) throw new Error('no DAS');
    const { body } = await agent.post(`/api/company/entries/${das.id}/personal`).expect(400);
    expect(body.error.message).toBe('Só pró-labore e dividendos têm receita na pessoa física.');
  });
});

describe('dismissing and recalculating', () => {
  test('dismissing a pending, unchanged entry deletes its receita, and "Recalcular" creates it again', async () => {
    const { agent, dividend } = await withDecemberInvoice();

    await agent.delete(`/api/company/entries/${dividend.id}`).expect(204);
    expect(await receitasOf(agent, '2026-12', 'Dividendos')).toEqual([]);

    await agent.post('/api/company/months/2026-12/recalculate').expect(200);
    expect(await receitasOf(agent, '2026-12', 'Dividendos')).toHaveLength(1);
    expect(derivedOf(await listEntries(agent), 'dividendos', '2026-12')?.personal).toBe('linked');
  });

  test('dismissing keeps a receita that was edited, and unlinks it', async () => {
    const { agent, dividend } = await withDecemberInvoice();
    const [receita] = await receitasOf(agent, '2026-12', 'Dividendos');
    if (!receita) throw new Error('no receita');
    await agent
      .put(`/api/transactions/${receita.id}`)
      .send({
        date: receita.date,
        description: receita.description,
        note: '',
        type: 'receita',
        categoryId: receita.categoryId,
        valueCents: 1,
        split: false,
        confirmed: false,
        recurring: false,
      })
      .expect(200);

    await agent.delete(`/api/company/entries/${dividend.id}`).expect(204);

    expect(await receitasOf(agent, '2026-12', 'Dividendos')).toHaveLength(1);
  });

  test('an adjusted pró-labore moves its receita while it is unchanged', async () => {
    const { agent, proLabore } = await withDecemberInvoice();

    await agent
      .put(`/api/company/entries/${proLabore.id}`)
      .send({ date: '2026-12-04', valueCents: 140_000, description: proLabore.description })
      .expect(200);

    expect((await receitasOf(agent, '2026-12', 'Pró-labore'))[0]).toMatchObject({
      date: '2026-12-04',
      valueCents: 140_000,
    });
  });
});

describe('the personal ledger delete path', () => {
  test('still deletes a receita that is linked to a company entry', async () => {
    const { agent } = await withDecemberInvoice();
    const [receita] = await receitasOf(agent, '2026-12', 'Pró-labore');
    if (!receita) throw new Error('no receita');

    await agent.delete(`/api/transactions/${receita.id}`).expect(204);

    expect(await receitasOf(agent, '2026-12', 'Pró-labore')).toEqual([]);
  });
});
