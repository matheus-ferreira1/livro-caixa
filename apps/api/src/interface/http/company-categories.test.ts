import { describe, expect, test } from 'bun:test';
import { invoice, withCompany } from '../../test/company-harness';

const NEW_CATEGORY = { name: 'Contabilidade', color: '#2A78D6' };

describe('company categories', () => {
  test('are listed with how many entries use each one', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.get('/api/company/categories').expect(200);
    const [first] = body.categories;
    await agent
      .post('/api/company/entries')
      .send({
        kind: 'despesa',
        date: '2026-12-15',
        valueCents: 100,
        description: 'Tarifa',
        categoryId: first.id,
      })
      .expect(201);

    const after = await agent.get('/api/company/categories').expect(200);

    expect(after.body.usage).toEqual({ [first.id]: 1 });
  });

  test('can be created, renamed, recolored and deleted', async () => {
    const { agent } = await withCompany();
    const created = await agent.post('/api/company/categories').send(NEW_CATEGORY).expect(201);
    expect(created.body.category).toMatchObject(NEW_CATEGORY);
    const { id } = created.body.category;

    const updated = await agent
      .patch(`/api/company/categories/${id}`)
      .send({ name: 'Contador', color: '#EB6834' })
      .expect(200);
    expect(updated.body.category).toEqual({ id, name: 'Contador', color: '#EB6834' });

    await agent.delete(`/api/company/categories/${id}`).expect(204);
    const { body } = await agent.get('/api/company/categories').expect(200);
    expect(body.categories.some((category: { id: string }) => category.id === id)).toBe(false);
  });

  test('refuse a duplicate name, ignoring case, with a conflict', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .post('/api/company/categories')
      .send({ name: 'software', color: '#2A78D6' })
      .expect(409);
    expect(body.error).toEqual({ code: 'conflict', message: 'Já existe uma categoria com esse nome.' });
  });

  test('refuse renaming to the name of another category, and accept keeping their own', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.get('/api/company/categories').expect(200);
    const [first, second] = body.categories;
    await agent
      .patch(`/api/company/categories/${first.id}`)
      .send({ name: second.name, color: first.color })
      .expect(409);
    await agent
      .patch(`/api/company/categories/${first.id}`)
      .send({ name: first.name, color: '#EB6834' })
      .expect(200);
  });

  test('refuse an empty name', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .post('/api/company/categories')
      .send({ name: '   ', color: '#2A78D6' })
      .expect(400);
    expect(body.error).toEqual({ code: 'validation_error', message: 'Dê um nome para a categoria.' });
  });

  test('refuse a color outside the palette', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/categories').send({ name: 'X', color: '#000000' }).expect(400);
  });

  test('cannot be deleted while an entry uses them', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.get('/api/company/categories').expect(200);
    const [first] = body.categories;
    await agent
      .post('/api/company/entries')
      .send({
        kind: 'despesa',
        date: '2026-12-15',
        valueCents: 100,
        description: 'Tarifa',
        categoryId: first.id,
      })
      .expect(201);

    const refused = await agent.delete(`/api/company/categories/${first.id}`).expect(409);

    expect(refused.body.error).toEqual({
      code: 'conflict',
      message: `${first.name} está em uso e não pode ser excluída`,
    });
  });

  test('answer 404 for an unknown id', async () => {
    const { agent } = await withCompany();
    await agent.patch('/api/company/categories/nope').send(NEW_CATEGORY).expect(404);
    await agent.delete('/api/company/categories/nope').expect(404);
  });

  test('do not show up among the personal categories', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/categories').send(NEW_CATEGORY).expect(201);
    const { body } = await agent.get('/api/categories').expect(200);
    expect(body.categories.some((category: { name: string }) => category.name === 'Contabilidade')).toBe(
      false,
    );
  });
});

describe('GET /api/company/overview', () => {
  test('requires a valid month and today', async () => {
    const { agent } = await withCompany();
    await agent.get('/api/company/overview?today=2026-12-01').expect(400);
    await agent.get('/api/company/overview?month=2026-12').expect(400);
  });

  test('summarizes an empty month', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.get('/api/company/overview?month=2026-11&today=2026-11-05').expect(200);
    expect(body).toMatchObject({
      month: '2026-11',
      balanceCents: 0,
      dueInMonthCents: 0,
      dueInMonthCount: 0,
      freeToTransferCents: 0,
      negativeFrom: null,
    });
    expect(body.series).toHaveLength(12);
    expect(body.series.at(-1)).toMatchObject({ month: '2026-11' });
  });

  test('counts the confirmed invoice in the balance and the pending taxes in "a pagar"', async () => {
    const { agent } = await withCompany();
    await agent
      .post('/api/company/entries')
      .send(invoice('2026-12-01', { confirmed: true }))
      .expect(201);

    const { body } = await agent.get('/api/company/overview?month=2026-12&today=2026-12-01').expect(200);

    expect(body.balanceCents).toBe(775_320);
    // Due in December: the November INSS (18/12) and honorários (10/12).
    expect(body.dueInMonthCents).toBe(17_831 + 15_900);
    expect(body.dueInMonthCount).toBe(2);
  });
});
