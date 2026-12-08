import { describe, expect, test } from 'bun:test';
import { derivedOf, invoice, listEntries, syncAt, withCompany, type Agent } from '../../test/company-harness';

const expense = (extra: Record<string, unknown> = {}) => ({
  kind: 'despesa',
  date: '2026-12-15',
  valueCents: 5_000,
  description: 'Tarifa do banco',
  categoryId: 'PLACEHOLDER',
  confirmed: false,
  ...extra,
});

async function firstExpenseCategory(agent: Agent): Promise<string> {
  const { body } = await agent.get('/api/company/categories').expect(200);
  return body.categories[0].id;
}

describe('POST /api/company/entries', () => {
  test('creates a faturamento whose competência is the month of its issue date', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .post('/api/company/entries')
      .send(invoice('2026-12-28', { date: '2027-01-04', description: 'Nota 12' }))
      .expect(201);
    expect(body.entry).toMatchObject({
      kind: 'faturamento',
      direction: 'in',
      month: '2026-12',
      date: '2027-01-04',
      issueDate: '2026-12-28',
      description: 'Nota 12',
      derived: false,
      confirmed: false,
    });
  });

  test('creates an aporte and a despesa in the month of their date', async () => {
    const { agent } = await withCompany();
    const categoryId = await firstExpenseCategory(agent);

    const aporte = await agent
      .post('/api/company/entries')
      .send({ kind: 'aporte', date: '2026-12-02', valueCents: 100_000, confirmed: true })
      .expect(201);
    const despesa = await agent
      .post('/api/company/entries')
      .send(expense({ categoryId, confirmed: true }))
      .expect(201);

    expect(aporte.body.entry).toMatchObject({ kind: 'aporte', month: '2026-12', direction: 'in' });
    expect(despesa.body.entry).toMatchObject({
      kind: 'despesa',
      direction: 'out',
      categoryId,
      confirmed: true,
    });
  });

  test('trims the description and ignores a category on a kind that has none', async () => {
    const { agent } = await withCompany();
    const categoryId = await firstExpenseCategory(agent);
    const { body } = await agent
      .post('/api/company/entries')
      .send({ kind: 'aporte', date: '2026-12-02', valueCents: 100, description: '  Capital  ', categoryId })
      .expect(201);
    expect(body.entry).toMatchObject({ description: 'Capital', categoryId: null });
  });

  test.each([
    ['a missing date', { date: '' }, 'Informe a data.'],
    ['a missing issue date', { issueDate: '' }, 'Informe a data de emissão.'],
    ['a value of zero', { valueCents: 0 }, 'Informe um valor maior que zero.'],
    ['a fractional amount', { valueCents: 10.5 }, 'Informe um valor válido.'],
    [
      'a description over 200 characters',
      { description: 'a'.repeat(201) },
      'A descrição deve ter no máximo 200 caracteres.',
    ],
    [
      'an invoice before the first competência',
      invoice('2026-10-20'),
      'A competência é anterior à primeira competência.',
    ],
    ['a date before the opening balance', { date: '2026-10-31' }, 'A data é anterior ao saldo inicial.'],
  ])('refuses a faturamento with %s', async (_name, changes, message) => {
    const { agent } = await withCompany();
    const { body } = await agent
      .post('/api/company/entries')
      .send({ ...invoice('2026-12-01'), ...changes })
      .expect(400);
    expect(body.error).toEqual({ code: 'validation_error', message });
  });

  test.each([
    ['no description', { description: '' }, 'Informe a descrição.'],
    ['no category', { categoryId: null }, 'Escolha uma categoria.'],
    ['an unknown category', { categoryId: 'nope' }, 'Escolha uma categoria.'],
  ])('refuses a despesa with %s', async (_name, changes, message) => {
    const { agent } = await withCompany();
    const categoryId = await firstExpenseCategory(agent);
    const { body } = await agent
      .post('/api/company/entries')
      .send(expense({ categoryId, ...changes }))
      .expect(400);
    expect(body.error.message).toBe(message);
  });

  test('accepts an aporte before the first competência when an earlier opening date is set', async () => {
    const { agent } = await withCompany({ openingBalanceDate: '2026-10-01' });
    await agent
      .post('/api/company/entries')
      .send({ kind: 'aporte', date: '2026-10-10', valueCents: 100 })
      .expect(201);
  });

  test('refuses a body of the wrong shape', async () => {
    const { agent } = await withCompany();
    await agent
      .post('/api/company/entries')
      .send({ kind: 'das', date: '2026-12-01', valueCents: 1 })
      .expect(400);
  });
});

describe('PUT /api/company/entries/:id', () => {
  test('replaces a manual entry and moves its competência with the issue date', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);

    const { body } = await agent
      .put(`/api/company/entries/${created.body.entry.id}`)
      .send(invoice('2027-01-04', { valueCents: 500_000, description: 'Nota 1', confirmed: true }))
      .expect(200);

    expect(body.entry).toMatchObject({
      month: '2027-01',
      issueDate: '2027-01-04',
      valueCents: 500_000,
      confirmed: true,
    });
  });

  test('cannot change the kind of an entry', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    await agent
      .put(`/api/company/entries/${created.body.entry.id}`)
      .send({ kind: 'aporte', date: '2026-12-01', valueCents: 100 })
      .expect(400);
  });

  test('applies the same validation as the creation', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const { body } = await agent
      .put(`/api/company/entries/${created.body.entry.id}`)
      .send(invoice('2026-12-01', { valueCents: 0 }))
      .expect(400);
    expect(body.error.message).toBe('Informe um valor maior que zero.');
  });

  test('answers 404 for an unknown id', async () => {
    const { agent } = await withCompany();
    await agent.put('/api/company/entries/nope').send(invoice('2026-12-01')).expect(404);
    await agent.delete('/api/company/entries/nope').expect(404);
    await agent.patch('/api/company/entries/nope/confirmed').send({ confirmed: true }).expect(404);
    await agent.post('/api/company/entries/nope/personal').expect(404);
  });

  test('edits a derived entry by hand: it becomes adjusted and the sync leaves it alone', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const das = derivedOf(await listEntries(agent), 'das', '2026-12');
    if (!das) throw new Error('no DAS');

    const { body } = await agent
      .put(`/api/company/entries/${das.id}`)
      .send({ date: '2027-01-22', valueCents: 50_000, description: 'DAS acertado' })
      .expect(200);
    expect(body.entry).toMatchObject({ adjusted: true, date: '2027-01-22', valueCents: 50_000 });

    await agent.post('/api/company/entries').send(invoice('2026-12-02')).expect(201);
    const after = derivedOf(await listEntries(agent), 'das', '2026-12');
    expect(after).toMatchObject({ valueCents: 50_000, description: 'DAS acertado', adjusted: true });
  });

  test('edits the description of an entry dated before a later opening date, but not its date', async () => {
    const { agent } = await withCompany();
    const created = await agent
      .post('/api/company/entries')
      .send({ kind: 'aporte', date: '2026-11-05', valueCents: 10_000, confirmed: true })
      .expect(201);
    await agent.put('/api/company/settings').send({ openingBalanceDate: '2026-11-20' }).expect(200);
    const id = created.body.entry.id;

    await agent
      .put(`/api/company/entries/${id}`)
      .send({ kind: 'aporte', date: '2026-11-05', valueCents: 12_000, description: 'Ajuste' })
      .expect(200);
    await agent
      .put(`/api/company/entries/${id}`)
      .send({ kind: 'aporte', date: '2026-11-06', valueCents: 12_000, description: 'Ajuste' })
      .expect(400);
  });

  test('refuses a derived entry moved before the opening balance', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const das = derivedOf(await listEntries(agent), 'das', '2026-12');
    if (!das) throw new Error('no DAS');

    const { body } = await agent
      .put(`/api/company/entries/${das.id}`)
      .send({ date: '2026-10-31', valueCents: 50_000, description: '' })
      .expect(400);

    expect(body.error.message).toBe('A data é anterior ao saldo inicial.');
  });

  test('refuses to change anything but the date, value and description of a derived entry', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const das = derivedOf(await listEntries(agent), 'das', '2026-12');
    if (!das) throw new Error('no DAS');

    const { body } = await agent
      .put(`/api/company/entries/${das.id}`)
      .send({ kind: 'inss', date: das.date, valueCents: das.valueCents, description: '' })
      .expect(400);
    expect(body.error.message).toBe('Este lançamento é calculado: só data, valor e descrição podem mudar.');
  });
});

describe('DELETE /api/company/entries/:id', () => {
  test('removes a manual entry', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);

    await agent.delete(`/api/company/entries/${created.body.entry.id}`).expect(204);

    expect((await listEntries(agent)).filter((entry) => !entry.derived)).toEqual([]);
  });

  test('dismisses a pending derived entry: it is hidden and not created again', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const das = derivedOf(await listEntries(agent), 'das', '2026-12');
    if (!das) throw new Error('no DAS');

    await agent.delete(`/api/company/entries/${das.id}`).expect(204);
    await syncAt(agent, '2027-01-10');

    expect(derivedOf(await listEntries(agent), 'das', '2026-12')).toBeUndefined();
    const month = await agent.get('/api/company/months/2026-12').expect(200);
    expect(month.body.entries.find((entry: { id: string }) => entry.id === das.id)).toMatchObject({
      dismissed: true,
    });
  });

  test('refuses to delete a confirmed derived entry', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const das = derivedOf(await listEntries(agent), 'das', '2026-12');
    if (!das) throw new Error('no DAS');
    await agent.patch(`/api/company/entries/${das.id}/confirmed`).send({ confirmed: true }).expect(200);

    const { body } = await agent.delete(`/api/company/entries/${das.id}`).expect(400);
    expect(body.error.message).toBe('Desmarque a confirmação antes de excluir.');
  });

  test('deleting a faturamento removes its pending dividend and its personal receita', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    expect(derivedOf(await listEntries(agent), 'dividendos', '2026-12')).toBeDefined();
    const before = (await agent.get('/api/transactions?month=2026-12')).body.transactions;
    expect(before.some((t: { description: string }) => t.description.startsWith('Dividendos'))).toBe(true);

    await agent.delete(`/api/company/entries/${created.body.entry.id}`).expect(204);

    expect(derivedOf(await listEntries(agent), 'dividendos', '2026-12')).toBeUndefined();
    const after = (await agent.get('/api/transactions?month=2026-12')).body.transactions;
    expect(after.some((t: { description: string }) => t.description.startsWith('Dividendos'))).toBe(false);
  });

  test('keeps a confirmed dividend, orphaned, when its invoice is deleted', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const dividend = derivedOf(await listEntries(agent), 'dividendos', '2026-12');
    if (!dividend) throw new Error('no dividend');
    await agent.patch(`/api/company/entries/${dividend.id}/confirmed`).send({ confirmed: true }).expect(200);

    await agent.delete(`/api/company/entries/${created.body.entry.id}`).expect(204);

    expect(derivedOf(await listEntries(agent), 'dividendos', '2026-12')).toMatchObject({
      confirmed: true,
      orphaned: true,
    });
  });
});

describe('derived entries follow the plan', () => {
  test('recompute while pending when an invoice changes', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    expect(derivedOf(await listEntries(agent), 'das', '2026-12')?.valueCents).toBe(46_519);

    await agent
      .put(`/api/company/entries/${created.body.entry.id}`)
      .send(invoice('2026-12-01', { valueCents: 1_000_000 }))
      .expect(200);

    expect(derivedOf(await listEntries(agent), 'das', '2026-12')?.valueCents).toBe(60_000);
  });

  test('keep a confirmed entry and show the computed value next to it', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const das = derivedOf(await listEntries(agent), 'das', '2026-12');
    if (!das) throw new Error('no DAS');
    await agent.patch(`/api/company/entries/${das.id}/confirmed`).send({ confirmed: true }).expect(200);

    await agent
      .put(`/api/company/entries/${created.body.entry.id}`)
      .send(invoice('2026-12-01', { valueCents: 500_000 }))
      .expect(200);

    expect(derivedOf(await listEntries(agent), 'das', '2026-12')).toMatchObject({
      valueCents: 46_519,
      plannedValueCents: 30_000,
      confirmed: true,
    });
  });

  test('create a complementary DAS when a confirmed DAS falls short of the plan', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const das = derivedOf(await listEntries(agent), 'das', '2026-12');
    if (!das) throw new Error('no DAS');
    await agent.patch(`/api/company/entries/${das.id}/confirmed`).send({ confirmed: true }).expect(200);

    await agent
      .put(`/api/company/entries/${created.body.entry.id}`)
      .send(invoice('2026-12-01', { valueCents: 1_000_000 }))
      .expect(200);

    const complement = derivedOf(await listEntries(agent), 'das', '2026-12', true);
    expect(complement).toMatchObject({
      valueCents: 13_481,
      date: das.date,
      confirmed: false,
      description: 'DAS complementar Dezembro 2026',
    });
  });
});

describe('PATCH /api/company/entries/:id/confirmed', () => {
  test('confirms and unconfirms a manual entry', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const url = `/api/company/entries/${created.body.entry.id}/confirmed`;

    expect((await agent.patch(url).send({ confirmed: true }).expect(200)).body.entry.confirmed).toBe(true);
    expect((await agent.patch(url).send({ confirmed: false }).expect(200)).body.entry.confirmed).toBe(false);
  });

  test('refuses a body without the flag', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    await agent.patch(`/api/company/entries/${created.body.entry.id}/confirmed`).send({}).expect(400);
  });
});

describe('GET /api/company/entries', () => {
  test('filters by month, kind, status and search, and pages the result', async () => {
    const { agent } = await withCompany();
    await agent
      .post('/api/company/entries')
      .send(invoice('2026-12-01', { description: 'Nota Alfa' }))
      .expect(201);
    await agent
      .post('/api/company/entries')
      .send({ kind: 'aporte', date: '2026-12-02', valueCents: 100_000, confirmed: true })
      .expect(201);

    const byKind = await agent.get('/api/company/entries?kind=aporte').expect(200);
    expect(byKind.body).toMatchObject({ total: 1, totals: { inCents: 100_000, outCents: 0 } });
    const byStatus = await agent.get('/api/company/entries?status=confirmed').expect(200);
    expect(byStatus.body.items.map((e: { kind: string }) => e.kind)).toEqual(['aporte']);
    const bySearch = await agent.get('/api/company/entries?q=alfa').expect(200);
    expect(bySearch.body.items.map((e: { description: string }) => e.description)).toEqual(['Nota Alfa']);
    const byMonth = await agent.get('/api/company/entries?month=2026-12&kind=pro_labore').expect(200);
    expect(byMonth.body.items).toHaveLength(1);
    const paged = await agent.get('/api/company/entries?pageSize=25&page=1').expect(200);
    expect(paged.body).toMatchObject({ page: 1, start: 1 });
  });

  test('refuses an unknown kind or page size', async () => {
    const { agent } = await withCompany();
    await agent.get('/api/company/entries?kind=salario').expect(400);
    await agent.get('/api/company/entries?pageSize=7').expect(400);
  });

  test('omits dismissed entries', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const das = derivedOf(await listEntries(agent), 'das', '2026-12');
    if (!das) throw new Error('no DAS');
    await agent.delete(`/api/company/entries/${das.id}`).expect(204);

    expect((await listEntries(agent)).some((entry) => entry.id === das.id)).toBe(false);
  });
});

describe('the month revenue cap', () => {
  const CAP_MESSAGE = 'Informe um valor válido.';
  const NEAR_MAX = 100_000_000_000;

  async function fillMonth(agent: Agent, count: number): Promise<void> {
    for (let index = 0; index < count; index += 1) {
      await agent
        .post('/api/company/entries')
        .send(invoice('2026-12-01', { valueCents: NEAR_MAX }))
        .expect(201);
    }
  }

  test('refuses a faturamento that takes the month past what keeps the DAS exact', async () => {
    const { agent } = await withCompany();
    await fillMonth(agent, 9);

    const { status, body } = await agent
      .post('/api/company/entries')
      .send(invoice('2026-12-20', { valueCents: NEAR_MAX }));

    expect(status).toBe(400);
    expect(body.error.message).toBe(CAP_MESSAGE);
  });

  test('counts only the issue month, and refuses an edit that raises the total past the cap', async () => {
    const { agent } = await withCompany();
    await fillMonth(agent, 9);
    await agent
      .post('/api/company/entries')
      .send(invoice('2027-01-02', { valueCents: NEAR_MAX }))
      .expect(201);
    const small = await agent
      .post('/api/company/entries')
      .send(invoice('2026-12-05', { valueCents: 1_000 }))
      .expect(201);

    const { status } = await agent
      .put(`/api/company/entries/${small.body.entry.id}`)
      .send(invoice('2026-12-05', { valueCents: NEAR_MAX }));

    expect(status).toBe(400);
  });
});
