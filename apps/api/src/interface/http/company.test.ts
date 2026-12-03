import { describe, expect, test } from 'bun:test';
import { MAX_ENTRY_CENTS, translator } from '@livro-caixa/domain';
import { buildTestApp, signIn } from '../../test/harness';

const t = translator('pt-BR');

const ENABLE = { enabled: true, firstMonth: '2026-11', minimumWageCents: 162_100, dasRateBps: 600 };

async function signedIn() {
  const ctx = await buildTestApp();
  await signIn(ctx.agent);
  return ctx;
}

async function withCompany(changes: Record<string, unknown> = {}) {
  const ctx = await signedIn();
  const { body } = await ctx.agent
    .put('/api/company/settings')
    .send({ ...ENABLE, ...changes })
    .expect(200);
  return { ...ctx, settings: body };
}

const monthValues = {
  dasRateBps: 600,
  accountingCents: 20_000,
  proLaboreCents: 162_100,
  irrfCents: 0,
  receiptDate: '2026-12-01',
};

describe('GET /api/company/settings', () => {
  test('requires a session', async () => {
    const { agent } = await buildTestApp();
    await agent.get('/api/company/settings').expect(401);
  });

  test('starts disabled with the documented defaults', async () => {
    const { agent } = await signedIn();
    const { body } = await agent.get('/api/company/settings').expect(200);
    expect(body).toEqual({
      enabled: false,
      firstMonth: null,
      minimumWageCents: 0,
      initialMonths: 2,
      dasRateBps: 0,
      accountingCents: 0,
      proLaboreCategoryId: null,
      dividendsCategoryId: null,
    });
  });
});

describe('PUT /api/company/settings', () => {
  test('saves partial changes without enabling', async () => {
    const { agent } = await signedIn();
    const { body } = await agent.put('/api/company/settings').send({ minimumWageCents: 162_100 }).expect(200);
    expect(body).toMatchObject({ enabled: false, minimumWageCents: 162_100 });
    expect(body.proLaboreCategoryId).toBeNull();
  });

  test('creates and selects the default receita categories on the first enable', async () => {
    const { agent, settings } = await withCompany();
    const { body } = await agent.get('/api/categories').expect(200);
    const named = (name: string) =>
      body.categories.find((c: { name: string; type: string }) => c.name === name && c.type === 'receita');
    expect(settings.proLaboreCategoryId).toBe(named('Pró-labore').id);
    expect(settings.dividendsCategoryId).toBe(named('Dividendos').id);
  });

  test('reuses an existing receita category with that name', async () => {
    const { agent } = await signedIn();
    const created = await agent
      .post('/api/categories')
      .send({ name: 'dividendos', type: 'receita', color: '#2A78D6' })
      .expect(201);
    const { body } = await agent.put('/api/company/settings').send(ENABLE).expect(200);
    expect(body.dividendsCategoryId).toBe(created.body.category.id);
  });

  test('does not create categories again after a disable and enable', async () => {
    const { agent, settings } = await withCompany();
    await agent.put('/api/company/settings').send({ enabled: false }).expect(200);
    const { body } = await agent.put('/api/company/settings').send({ enabled: true }).expect(200);
    expect(body.proLaboreCategoryId).toBe(settings.proLaboreCategoryId);
    const categories = await agent.get('/api/categories').expect(200);
    expect(categories.body.categories.filter((c: { name: string }) => c.name === 'Pró-labore')).toHaveLength(
      1,
    );
  });

  test('refuses to enable without the first competência', async () => {
    const { agent } = await signedIn();
    const { body } = await agent.put('/api/company/settings').send({ enabled: true }).expect(400);
    expect(body.error).toEqual({ code: 'validation_error', message: t('company.firstMonthRequired') });
    const categories = await agent.get('/api/categories').expect(200);
    expect(categories.body.categories.some((c: { name: string }) => c.name === 'Pró-labore')).toBe(false);
  });

  test('refuses a category that is not a receita', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .put('/api/company/settings')
      .send({ proLaboreCategoryId: 'c-moradia' })
      .expect(400);
    expect(body.error.message).toBe(t('company.incomeCategoryRequired'));
  });

  test('refuses an unknown category even while disabled', async () => {
    const { agent } = await signedIn();
    await agent.put('/api/company/settings').send({ dividendsCategoryId: 'nope' }).expect(400);
  });

  test.each([
    [{ dasRateBps: 10_001 }, 'company.dasRateRange'],
    [{ dasRateBps: -1 }, 'company.dasRateRange'],
    [{ initialMonths: 13 }, 'company.invalidValue'],
    [{ minimumWageCents: -5 }, 'company.invalidValue'],
    [{ accountingCents: MAX_ENTRY_CENTS + 1 }, 'company.invalidValue'],
  ] as const)('rejects %j with its catalog message', async (changes, key) => {
    const { agent } = await signedIn();
    const { body } = await agent.put('/api/company/settings').send(changes).expect(400);
    expect(body.error.message).toBe(t(key));
  });

  test('rejects a malformed body with the generic 400', async () => {
    const { agent } = await signedIn();
    const { body } = await agent.put('/api/company/settings').send({ firstMonth: '2026-13' }).expect(400);
    expect(body.error.code).toBe('validation_error');
  });

  test('locks the first competência once a competência has values', async () => {
    const { agent } = await withCompany();
    await agent.put('/api/company/months/2026-11').send(monthValues).expect(200);
    const { body } = await agent.put('/api/company/settings').send({ firstMonth: '2026-10' }).expect(400);
    expect(body.error.message).toBe(t('company.firstMonthLocked'));
    await agent.put('/api/company/settings').send({ firstMonth: '2026-11' }).expect(200);
  });

  test('locks the first competência once a competência has revenue only', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/months/2026-12/revenues').send({ valueCents: 100 }).expect(201);
    await agent.put('/api/company/settings').send({ firstMonth: '2026-10' }).expect(400);
  });

  test('lets the first competência change while nothing was recorded', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.put('/api/company/settings').send({ firstMonth: '2026-10' }).expect(200);
    expect(body.firstMonth).toBe('2026-10');
  });
});

describe('deleting a category selected in the company settings', () => {
  test('answers 409 with the in-use message', async () => {
    const { agent, settings } = await withCompany();
    const { body } = await agent.delete(`/api/categories/${settings.proLaboreCategoryId}`).expect(409);
    expect(body.error).toEqual({ code: 'conflict', message: t('category.inUse', 'Pró-labore') });
  });

  test('deletes it again once another category is selected', async () => {
    const { agent, settings } = await withCompany();
    await agent.put('/api/company/settings').send({ proLaboreCategoryId: 'c-salario' }).expect(200);
    await agent.delete(`/api/categories/${settings.proLaboreCategoryId}`).expect(204);
  });
});

describe('while the company is disabled', () => {
  const calls = [
    ['GET', '/api/company/months/2026-11', undefined],
    ['PUT', '/api/company/months/2026-11', monthValues],
    ['PATCH', '/api/company/months/2026-11', { dasConfirmed: true }],
    ['POST', '/api/company/months/2026-11/revenues', { valueCents: 100 }],
    ['PUT', '/api/company/revenues/x', { valueCents: 100 }],
    ['DELETE', '/api/company/revenues/x', undefined],
    ['POST', '/api/company/months/2026-11/generate', undefined],
  ] as const;

  test.each(calls)('%s %s is a 404', async (method, path, body) => {
    const { agent } = await signedIn();
    const response =
      await agent[method.toLowerCase() as 'get' | 'put' | 'patch' | 'post' | 'delete'](path).send(body);
    expect(response.status).toBe(404);
    expect(response.body.error).toEqual({ code: 'not_found', message: t('company.disabled') });
  });

  test('is a 404 before the body is checked', async () => {
    const { agent } = await signedIn();
    await agent.put('/api/company/months/2026-11').send({ nonsense: true }).expect(404);
  });

  test('keeps the data when turned off', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/months/2026-11/revenues').send({ valueCents: 100 }).expect(201);
    await agent.put('/api/company/settings').send({ enabled: false }).expect(200);
    await agent.put('/api/company/settings').send({ enabled: true }).expect(200);
    const { body } = await agent.get('/api/company/months/2026-11').expect(200);
    expect(body.revenues).toHaveLength(1);
  });
});

describe('GET /api/company/months/:month', () => {
  test('rejects a bad month key', async () => {
    const { agent } = await withCompany();
    await agent.get('/api/company/months/2026-13').expect(400);
  });

  test('returns the unsaved defaults for a competência nobody wrote to', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.get('/api/company/months/2026-11').expect(200);
    expect(body.saved).toBe(false);
    expect(body.values).toMatchObject({
      month: '2026-11',
      dasRateBps: 600,
      accountingCents: 0,
      proLaboreCents: 162_100,
      irrfCents: 0,
      receiptDate: '2026-12-01',
      generatedAt: null,
    });
    expect(body.revenues).toEqual([]);
    expect(body.initialPeriod).toBe(true);
    expect(body.suggestion).toEqual({ cents: 162_100, reason: 'initialMonths' });
    expect(body.fatorR).toMatchObject({ ratio: null, met: false });
    expect(body.result).toMatchObject({ revenueCents: 0, dasCents: 0, inssCents: 17_831 });
  });

  test('does not store anything', async () => {
    const { agent } = await withCompany();
    await agent.get('/api/company/months/2026-11').expect(200);
    const { body } = await agent.put('/api/company/settings').send({ firstMonth: '2026-10' }).expect(200);
    expect(body.firstMonth).toBe('2026-10');
  });

  test('suggests the Fator R minimum after the initial months', async () => {
    const { agent } = await withCompany({ initialMonths: 0 });
    await agent.post('/api/company/months/2026-11/revenues').send({ valueCents: 2_000_000 }).expect(201);
    const { body } = await agent.get('/api/company/months/2026-11').expect(200);
    expect(body.initialPeriod).toBe(false);
    expect(body.suggestion).toEqual({ cents: 560_000, reason: 'fatorR' });
    // The record the revenue created starts from that suggestion, so December needs no more than the floor.
    expect(body.values.proLaboreCents).toBe(560_000);
    const next = await agent.get('/api/company/months/2026-12').expect(200);
    expect(next.body.suggestion.reason).toBe('minimumWage');
  });
});

describe('PUT /api/company/months/:month', () => {
  test('stores the values and keeps the confirmed flags', async () => {
    const { agent } = await withCompany();
    await agent.patch('/api/company/months/2026-11').send({ dasConfirmed: true }).expect(200);
    const { body } = await agent
      .put('/api/company/months/2026-11')
      .send({ ...monthValues, proLaboreCents: 300_000 })
      .expect(200);
    expect(body.saved).toBe(true);
    expect(body.values).toMatchObject({
      proLaboreCents: 300_000,
      accountingCents: 20_000,
      dasConfirmed: true,
    });
  });

  test('defaults the IRRF to 0', async () => {
    const { agent } = await withCompany();
    const withoutIrrf = { ...monthValues, irrfCents: undefined };
    const { body } = await agent.put('/api/company/months/2026-11').send(withoutIrrf).expect(200);
    expect(body.values.irrfCents).toBe(0);
  });

  test.each([
    [{ dasRateBps: 10_001 }, 'company.dasRateRange'],
    [{ accountingCents: -1 }, 'company.invalidValue'],
    [{ proLaboreCents: -1 }, 'company.invalidValue'],
    [{ irrfCents: 150_000 }, 'company.irrfTooHigh'],
  ] as const)('rejects %j', async (changes, key) => {
    const { agent } = await withCompany();
    const { body } = await agent
      .put('/api/company/months/2026-11')
      .send({ ...monthValues, ...changes })
      .expect(400);
    expect(body.error.message).toBe(t(key));
  });

  test('rejects a malformed receipt date with the generic 400', async () => {
    const { agent } = await withCompany();
    await agent
      .put('/api/company/months/2026-11')
      .send({ ...monthValues, receiptDate: '2026-02-30' })
      .expect(400);
  });

  test('refuses a competência before the first', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.put('/api/company/months/2026-10').send(monthValues).expect(400);
    expect(body.error.message).toBe(t('company.monthBeforeFirst'));
  });
});

describe('PATCH /api/company/months/:month', () => {
  test('creates the record and toggles only the flags sent', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .patch('/api/company/months/2026-11')
      .send({ inssConfirmed: true, accountingConfirmed: true })
      .expect(200);
    expect(body.saved).toBe(true);
    expect(body.values).toMatchObject({
      dasConfirmed: false,
      inssConfirmed: true,
      irrfConfirmed: false,
      accountingConfirmed: true,
      proLaboreCents: 162_100,
    });
  });

  test('needs at least one flag', async () => {
    const { agent } = await withCompany();
    await agent.patch('/api/company/months/2026-11').send({}).expect(400);
  });
});

describe('company revenues', () => {
  test('adds, edits and removes an entry, creating the competência record', async () => {
    const { agent } = await withCompany();
    const created = await agent
      .post('/api/company/months/2026-11/revenues')
      .send({ valueCents: 1_000_000, description: '  NF 12 ' })
      .expect(201);
    expect(created.body).toEqual({
      id: expect.any(String),
      month: '2026-11',
      valueCents: 1_000_000,
      description: 'NF 12',
    });
    const month = await agent.get('/api/company/months/2026-11').expect(200);
    expect(month.body.saved).toBe(true);
    expect(month.body.result.revenueCents).toBe(1_000_000);

    const updated = await agent
      .put(`/api/company/revenues/${created.body.id}`)
      .send({ valueCents: 2_000_000 })
      .expect(200);
    expect(updated.body).toMatchObject({ valueCents: 2_000_000, description: '', month: '2026-11' });

    await agent.delete(`/api/company/revenues/${created.body.id}`).expect(204);
    const after = await agent.get('/api/company/months/2026-11').expect(200);
    expect(after.body.revenues).toEqual([]);
  });

  test.each([0, -5, 1.5])('rejects the value %p', async (valueCents) => {
    const { agent } = await withCompany();
    await agent.post('/api/company/months/2026-11/revenues').send({ valueCents }).expect(400);
  });

  test('rejects a zero value with the form.value message', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .post('/api/company/months/2026-11/revenues')
      .send({ valueCents: 0 })
      .expect(400);
    expect(body.error.message).toBe(t('form.value'));
  });

  test('rejects a description over 200 characters', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .post('/api/company/months/2026-11/revenues')
      .send({ valueCents: 100, description: 'x'.repeat(201) })
      .expect(400);
    expect(body.error.message).toBe(t('company.descriptionTooLong'));
  });

  test('refuses a revenue before the first competência', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .post('/api/company/months/2026-10/revenues')
      .send({ valueCents: 100 })
      .expect(400);
    expect(body.error.message).toBe(t('company.monthBeforeFirst'));
  });

  test('keeps a month total small enough for revenue times the DAS rate to stay exact', async () => {
    const { agent } = await withCompany();
    for (let entry = 0; entry < 9; entry += 1) {
      await agent
        .post('/api/company/months/2026-11/revenues')
        .send({ valueCents: MAX_ENTRY_CENTS })
        .expect(201);
    }
    const { body } = await agent
      .post('/api/company/months/2026-11/revenues')
      .send({ valueCents: MAX_ENTRY_CENTS })
      .expect(400);
    expect(body.error.message).toBe(t('company.invalidValue'));
  });

  test('applies the bound when editing an entry too', async () => {
    const { agent } = await withCompany();
    for (let entry = 0; entry < 9; entry += 1) {
      await agent
        .post('/api/company/months/2026-11/revenues')
        .send({ valueCents: MAX_ENTRY_CENTS })
        .expect(201);
    }
    const small = await agent
      .post('/api/company/months/2026-11/revenues')
      .send({ valueCents: 1 })
      .expect(201);
    const { body } = await agent
      .put(`/api/company/revenues/${small.body.id}`)
      .send({ valueCents: MAX_ENTRY_CENTS })
      .expect(400);
    expect(body.error.message).toBe(t('company.invalidValue'));
  });

  test('answers 404 for an unknown revenue id', async () => {
    const { agent } = await withCompany();
    await agent.put('/api/company/revenues/nope').send({ valueCents: 100 }).expect(404);
    await agent.delete('/api/company/revenues/nope').expect(404);
  });
});

describe('POST /api/company/months/:month/generate', () => {
  async function withRevenue() {
    const ctx = await withCompany({ accountingCents: 20_000 });
    await ctx.agent.post('/api/company/months/2026-11/revenues').send({ valueCents: 1_000_000 }).expect(201);
    return ctx;
  }

  test('creates the pending pró-labore and dividends receitas and marks the month', async () => {
    const { agent, settings } = await withRevenue();
    const { body } = await agent.post('/api/company/months/2026-11/generate').expect(201);
    // DAS 60.000, fee 20.000, gross 162.100 -> dividends 757.900; INSS 17.831 -> net 144.269.
    expect(body.transactions).toHaveLength(2);
    expect(body.transactions[0]).toMatchObject({
      description: 'Pró-labore Novembro 2026',
      date: '2026-12-01',
      type: 'receita',
      categoryId: settings.proLaboreCategoryId,
      valueCents: 144_269,
      confirmed: false,
      split: false,
      recurring: false,
      seriesId: null,
    });
    expect(body.transactions[1]).toMatchObject({
      description: 'Dividendos Novembro 2026',
      categoryId: settings.dividendsCategoryId,
      valueCents: 757_900,
      confirmed: false,
    });
    const ledger = await agent.get('/api/transactions?month=2026-12').expect(200);
    expect(ledger.body.transactions).toHaveLength(2);
    const month = await agent.get('/api/company/months/2026-11').expect(200);
    expect(month.body.values.generatedAt).toEqual(expect.any(Number));
  });

  test('writes the descriptions in the instance language', async () => {
    const { agent } = await withRevenue();
    await agent.put('/api/settings').send({ language: 'en' }).expect(200);
    const { body } = await agent.post('/api/company/months/2026-11/generate').expect(201);
    expect(body.transactions[0].description).toBe('Pro-labore November 2026');
  });

  test('omits a zero receita', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.post('/api/company/months/2026-11/generate').expect(201);
    expect(body.transactions).toHaveLength(1);
    expect(body.transactions[0].description).toBe('Pró-labore Novembro 2026');
  });

  test('answers 409 the second time and creates nothing more', async () => {
    const { agent } = await withRevenue();
    await agent.post('/api/company/months/2026-11/generate').expect(201);
    const { body } = await agent.post('/api/company/months/2026-11/generate').expect(409);
    expect(body.error).toEqual({ code: 'conflict', message: t('company.alreadyGenerated') });
    const ledger = await agent.get('/api/transactions?month=2026-12').expect(200);
    expect(ledger.body.transactions).toHaveLength(2);
  });

  test('still accepts edits to a generated month without touching the ledger', async () => {
    const { agent } = await withRevenue();
    await agent.post('/api/company/months/2026-11/generate').expect(201);
    const before = await agent.get('/api/transactions?month=2026-12').expect(200);

    await agent
      .put('/api/company/months/2026-11')
      .send({ ...monthValues, irrfCents: 1_000 })
      .expect(200);
    await agent.post('/api/company/months/2026-11/revenues').send({ valueCents: 500_000 }).expect(201);

    const after = await agent.get('/api/transactions?month=2026-12').expect(200);
    expect(after.body.transactions).toEqual(before.body.transactions);
    await agent.post('/api/company/months/2026-11/generate').expect(409);
  });

  test('keeps the 409 and the 404 in English', async () => {
    const { agent } = await withRevenue();
    await agent.put('/api/settings').send({ language: 'en' }).expect(200);
    await agent.post('/api/company/months/2026-11/generate').expect(201);
    const conflict = await agent.post('/api/company/months/2026-11/generate').expect(409);
    expect(conflict.body.error).toEqual({
      code: 'conflict',
      message: translator('en')('company.alreadyGenerated'),
    });
    await agent.put('/api/company/settings').send({ enabled: false }).expect(200);
    const missing = await agent.post('/api/company/months/2026-11/generate').expect(404);
    expect(missing.body.error).toEqual({ code: 'not_found', message: translator('en')('company.disabled') });
  });

  test('refuses a competência before the first', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.post('/api/company/months/2026-10/generate').expect(400);
    expect(body.error.message).toBe(t('company.monthBeforeFirst'));
  });

  test('refuses when there is nothing to generate and leaves the month ungenerated', async () => {
    const { agent } = await withCompany({ minimumWageCents: 0 });
    const { body } = await agent.post('/api/company/months/2026-11/generate').expect(400);
    expect(body.error.message).toBe(t('company.nothingToGenerate'));
    const month = await agent.get('/api/company/months/2026-11').expect(200);
    expect(month.body.values.generatedAt).toBeNull();
  });

  test('refuses when a selected category is no longer a receita category', async () => {
    const { agent, container } = await withRevenue();
    container.company.saveSettings({
      ...container.company.getSettings(),
      dividendsCategoryId: null,
    });
    const { body } = await agent.post('/api/company/months/2026-11/generate').expect(400);
    expect(body.error.message).toBe(t('company.incomeCategoryRequired'));
  });

  test('generates from the stored values', async () => {
    const { agent } = await withRevenue();
    await agent
      .put('/api/company/months/2026-11')
      .send({ ...monthValues, proLaboreCents: 0, receiptDate: '2026-12-09' })
      .expect(200);
    const { body } = await agent.post('/api/company/months/2026-11/generate').expect(201);
    expect(body.transactions).toHaveLength(1);
    expect(body.transactions[0]).toMatchObject({
      description: 'Dividendos Novembro 2026',
      date: '2026-12-09',
    });
  });
});
