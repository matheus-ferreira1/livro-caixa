import { describe, expect, test } from 'bun:test';
import { derivedOf, invoice, listEntries, withCompany } from '../../test/company-harness';

describe('GET /api/company/months/:month', () => {
  test('answers the first competência with the initial-months suggestion', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.get('/api/company/months/2026-11').expect(200);
    expect(body).toMatchObject({
      month: '2026-11',
      firstMonth: '2026-11',
      lastMonth: '2026-11',
      saved: true,
      values: {
        dasRateBps: 600,
        accountingCents: 15_900,
        proLaboreCents: 162_100,
        proLaboreConfirmed: false,
        irrfCents: 0,
      },
      suggestion: { proLaboreCents: 162_100, reason: 'initial' },
      revenues: [],
    });
    expect(body.computed).toMatchObject({
      revenueCents: 0,
      dasCents: 0,
      inssCents: 17_831,
      netProLaboreCents: 144_269,
    });
    expect(body.fatorR).toEqual({ monthBps: null, projectedBps: null, met: null });
    expect(body.entries.map((e: { kind: string }) => e.kind).sort()).toEqual([
      'honorarios',
      'inss',
      'pro_labore',
    ]);
  });

  test('lists the invoices of the competência and its totals', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    await agent
      .post('/api/company/entries')
      .send(invoice('2026-12-20', { valueCents: 100_000 }))
      .expect(201);

    const { body } = await agent.get('/api/company/months/2026-12').expect(200);

    expect(body.revenues).toHaveLength(2);
    expect(body.computed).toMatchObject({ revenueCents: 875_320, dasCents: 52_519 });
  });

  test('answers a month after the last competência with the defaults and saved false', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.get('/api/company/months/2027-05').expect(200);
    expect(body).toMatchObject({ saved: false, month: '2027-05', lastMonth: '2027-05' });
    expect(body.values).toMatchObject({
      dasRateBps: 600,
      accountingCents: 15_900,
      proLaboreConfirmed: false,
    });
  });

  test('refuses a key that is not a month', async () => {
    const { agent } = await withCompany();
    await agent.get('/api/company/months/2026-13').expect(400);
  });
});

describe('PUT /api/company/months/:month', () => {
  test('saves the DAS rate and the accounting fee and re-plans the competência', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);

    const { body } = await agent
      .put('/api/company/months/2026-12')
      .send({ dasRateBps: 1_000, accountingCents: 20_000 })
      .expect(200);

    expect(body.values).toMatchObject({ dasRateBps: 1_000, accountingCents: 20_000 });
    const entries = await listEntries(agent);
    expect(derivedOf(entries, 'das', '2026-12')?.valueCents).toBe(77_532);
    expect(derivedOf(entries, 'honorarios', '2026-12')?.valueCents).toBe(20_000);
  });

  test('creates a competência after the last one', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.put('/api/company/months/2027-02').send({ dasRateBps: 900 }).expect(200);
    expect(body).toMatchObject({ saved: true, values: { dasRateBps: 900 } });
  });

  test.each([
    [
      'a fixed pró-labore before the confirmation',
      { proLaboreCents: 200_000 },
      'Confirme o pró-labore para fixar o valor.',
    ],
    ['an IRRF before the confirmation', { irrfCents: 1_000 }, 'Confirme o pró-labore para informar o IRRF.'],
    ['a rate above 100%', { dasRateBps: 10_001 }, 'Informe uma alíquota entre 0% e 100%.'],
    ['a negative accounting fee', { accountingCents: -1 }, 'Informe um valor válido.'],
    ['a fractional accounting fee', { accountingCents: 10.5 }, 'Informe um valor válido.'],
  ])('refuses %s', async (_name, changes, message) => {
    const { agent } = await withCompany();
    const { body } = await agent.put('/api/company/months/2026-11').send(changes).expect(400);
    expect(body.error).toEqual({ code: 'validation_error', message });
  });

  test('accepts an IRRF of zero before the confirmation', async () => {
    const { agent } = await withCompany();
    await agent.put('/api/company/months/2026-11').send({ irrfCents: 0, dasRateBps: 600 }).expect(200);
  });

  test('saves the pró-labore and the IRRF once the pró-labore is confirmed', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/months/2026-11/confirm-pro-labore').send({}).expect(200);

    const { body } = await agent
      .put('/api/company/months/2026-11')
      .send({ proLaboreCents: 200_000, irrfCents: 10_000 })
      .expect(200);

    expect(body.values).toMatchObject({
      proLaboreCents: 200_000,
      irrfCents: 10_000,
      proLaboreConfirmed: true,
    });
    const entries = await listEntries(agent);
    expect(derivedOf(entries, 'irrf', '2026-11')?.valueCents).toBe(10_000);
    expect(derivedOf(entries, 'inss', '2026-11')?.valueCents).toBe(22_000);
    expect(derivedOf(entries, 'pro_labore', '2026-11')?.valueCents).toBe(168_000);
  });

  test('refuses an IRRF above the pró-labore minus the INSS', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/months/2026-11/confirm-pro-labore').send({}).expect(200);
    const { body } = await agent.put('/api/company/months/2026-11').send({ irrfCents: 150_000 }).expect(400);
    expect(body.error.message).toBe('O IRRF não pode passar do pró-labore menos o INSS.');
  });
});

describe('POST /api/company/months/:month/confirm-pro-labore', () => {
  test('freezes the value shown', async () => {
    const { agent } = await withCompany();

    const { body } = await agent.post('/api/company/months/2026-11/confirm-pro-labore').expect(200);

    expect(body.values).toMatchObject({ proLaboreCents: 162_100, proLaboreConfirmed: true });
  });

  test('freezes the value typed instead', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .post('/api/company/months/2026-11/confirm-pro-labore')
      .send({ proLaboreCents: 300_000 })
      .expect(200);
    expect(body.values.proLaboreCents).toBe(300_000);
    expect(derivedOf(await listEntries(agent), 'inss', '2026-11')?.valueCents).toBe(33_000);
  });

  test('is a conflict the second time', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/months/2026-11/confirm-pro-labore').send({}).expect(200);
    const { body } = await agent.post('/api/company/months/2026-11/confirm-pro-labore').send({}).expect(409);
    expect(body.error).toEqual({
      code: 'conflict',
      message: 'O pró-labore desta competência já foi confirmado.',
    });
  });

  test('refuses an amount that is not valid', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .post('/api/company/months/2026-11/confirm-pro-labore')
      .send({ proLaboreCents: -5 })
      .expect(400);
    expect(body.error.message).toBe('Informe um valor válido.');
  });

  test('keeps the pró-labore fixed when revenue would change the suggestion', async () => {
    const { agent } = await withCompany({ initialMonths: 0 });
    await agent.post('/api/company/months/2026-12/confirm-pro-labore').send({}).expect(200);

    await agent
      .post('/api/company/entries')
      .send(invoice('2026-11-20', { valueCents: 5_000_000 }))
      .expect(201);

    const { body } = await agent.get('/api/company/months/2026-12').expect(200);
    expect(body.values).toMatchObject({ proLaboreConfirmed: true, proLaboreCents: 162_100 });
  });
});

describe('POST /api/company/months/:month/recalculate', () => {
  test('brings back an adjusted and a dismissed derived entry', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    const entries = await listEntries(agent);
    const das = derivedOf(entries, 'das', '2026-12');
    const inss = derivedOf(entries, 'inss', '2026-12');
    if (!das || !inss) throw new Error('missing derived entries');
    await agent
      .put(`/api/company/entries/${das.id}`)
      .send({ date: das.date, valueCents: 1, description: 'x' })
      .expect(200);
    await agent.delete(`/api/company/entries/${inss.id}`).expect(204);

    const { body } = await agent.post('/api/company/months/2026-12/recalculate').expect(200);

    const after = await listEntries(agent);
    expect(derivedOf(after, 'das', '2026-12')).toMatchObject({
      valueCents: 46_519,
      adjusted: false,
      description: 'DAS Dezembro 2026',
    });
    expect(derivedOf(after, 'inss', '2026-12')?.valueCents).toBe(17_831);
    expect(body.entries.every((entry: { dismissed: boolean }) => !entry.dismissed)).toBe(true);
  });

  test('leaves a confirmed entry and the pró-labore confirmation alone', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    await agent
      .post('/api/company/months/2026-12/confirm-pro-labore')
      .send({ proLaboreCents: 300_000 })
      .expect(200);
    const das = derivedOf(await listEntries(agent), 'das', '2026-12');
    if (!das) throw new Error('no DAS');
    await agent.patch(`/api/company/entries/${das.id}/confirmed`).send({ confirmed: true }).expect(200);

    await agent.post('/api/company/months/2026-12/recalculate').expect(200);

    expect(derivedOf(await listEntries(agent), 'das', '2026-12')).toMatchObject({ confirmed: true });
    const month = await agent.get('/api/company/months/2026-12').expect(200);
    expect(month.body.values).toMatchObject({ proLaboreConfirmed: true, proLaboreCents: 300_000 });
  });
});
