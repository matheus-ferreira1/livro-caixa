import { describe, expect, test } from 'bun:test';
import { buildTestApp } from '../../test/harness';
import { invoice, listEntries, signedIn, syncAt, withCompany, SETTINGS } from '../../test/company-harness';

describe('authorization and the disabled company', () => {
  test('every company endpoint requires a session', async () => {
    const { agent } = await buildTestApp();
    for (const path of ['/settings', '/overview', '/entries', '/months/2026-11', '/categories']) {
      await agent.get(`/api/company${path}`).expect(401);
    }
    await agent.post('/api/company/sync').send({ today: '2026-12-01' }).expect(401);
  });

  test('everything except the settings is a 404 while the company is off', async () => {
    const { agent } = await signedIn();
    await agent.get('/api/company/settings').expect(200);
    await agent.put('/api/company/settings').send({ minimumWageCents: 100 }).expect(200);
    const message = { error: { code: 'not_found', message: 'Área da empresa desativada.' } };

    for (const path of [
      '/overview?month=2026-12&today=2026-12-01',
      '/entries',
      '/months/2026-12',
      '/categories',
    ]) {
      expect((await agent.get(`/api/company${path}`).expect(404)).body).toEqual(message);
    }
    await agent.post('/api/company/sync').send({ today: '2026-12-01' }).expect(404);
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(404);
    await agent.post('/api/company/months/2026-12/recalculate').expect(404);
    await agent.post('/api/company/categories').send({ name: 'X', color: '#2A78D6' }).expect(404);
  });

  test('turning the company off keeps its data and hides it again', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);

    await agent.put('/api/company/settings').send({ enabled: false }).expect(200);
    await agent.get('/api/company/entries').expect(404);
    await agent.put('/api/company/settings').send({ enabled: true }).expect(200);

    expect(await listEntries(agent)).toContainEqual(expect.objectContaining({ kind: 'faturamento' }));
  });
});

describe('GET and PUT /api/company/settings', () => {
  test('start disabled with the documented defaults', async () => {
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
      openingBalanceCents: 0,
      openingBalanceDate: null,
      proLaboreDay: 5,
      accountingDay: 10,
      dividendsDelayDays: 2,
    });
  });

  test('keep the fields a request does not carry', async () => {
    const { agent } = await withCompany();
    const { body } = await agent
      .put('/api/company/settings')
      .send({ openingBalanceCents: -2_500, openingBalanceDate: '2026-11-15', proLaboreDay: 7 })
      .expect(200);
    expect(body).toMatchObject({
      enabled: true,
      firstMonth: '2026-11',
      accountingDay: 10,
      openingBalanceCents: -2_500,
      openingBalanceDate: '2026-11-15',
      proLaboreDay: 7,
    });
    const reread = await agent.get('/api/company/settings').expect(200);
    expect(reread.body).toEqual(body);
  });

  test.each([
    ['a day below 1', { proLaboreDay: 0 }, 'Informe um dia entre 1 e 31.'],
    ['a day above 31', { accountingDay: 32 }, 'Informe um dia entre 1 e 31.'],
    ['a negative delay', { dividendsDelayDays: -1 }, 'Informe um número de dias entre 0 e 31.'],
    ['a delay above 31', { dividendsDelayDays: 32 }, 'Informe um número de dias entre 0 e 31.'],
    ['an invalid opening date', { openingBalanceDate: '2026-02-30' }, 'Informe uma data válida.'],
    ['a rate above 100%', { dasRateBps: 10_001 }, 'Informe uma alíquota entre 0% e 100%.'],
    ['enabling without the first competência', { enabled: true }, 'Escolha a primeira competência.'],
  ])('refuse %s', async (_name, changes, message) => {
    const { agent } = await signedIn();
    const { body } = await agent.put('/api/company/settings').send(changes).expect(400);
    expect(body.error).toEqual({ code: 'validation_error', message });
  });

  test('accept a null opening date to follow the first competência again', async () => {
    const { agent } = await withCompany({ openingBalanceDate: '2026-11-15' });
    const { body } = await agent.put('/api/company/settings').send({ openingBalanceDate: null }).expect(200);
    expect(body.openingBalanceDate).toBeNull();
  });

  test('seed the receita and expense categories on the first enable', async () => {
    const { agent, settings } = await withCompany();
    const personal = (await agent.get('/api/categories').expect(200)).body.categories;
    const named = (name: string) => personal.find((c: { name: string }) => c.name === name);
    expect(settings.proLaboreCategoryId).toBe(named('Pró-labore').id);
    expect(settings.dividendsCategoryId).toBe(named('Dividendos').id);

    const company = (await agent.get('/api/company/categories').expect(200)).body;
    expect(company.categories.map((c: { name: string }) => c.name)).toEqual([
      'Tarifas bancárias',
      'Software',
      'Certificado digital',
      'Outros',
    ]);
  });

  test('do not seed the expense categories again on a later enable', async () => {
    const { agent } = await withCompany();
    await agent.put('/api/company/settings').send({ enabled: false }).expect(200);
    await agent.put('/api/company/settings').send({ enabled: true }).expect(200);
    const { body } = await agent.get('/api/company/categories').expect(200);
    expect(body.categories).toHaveLength(4);
  });

  test('refuse a receita category that is missing or an expense one', async () => {
    const { agent } = await signedIn();
    await agent
      .put('/api/company/settings')
      .send({ ...SETTINGS, proLaboreCategoryId: 'c-mercado' })
      .expect(400);
  });

  test('freeze the first competência once a manual entry exists', async () => {
    const { agent } = await withCompany();
    await agent.put('/api/company/settings').send({ firstMonth: '2026-10' }).expect(200);
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);

    const { body } = await agent.put('/api/company/settings').send({ firstMonth: '2026-09' }).expect(400);
    expect(body.error.message).toBe(
      'A primeira competência não pode mudar depois de registrar uma competência.',
    );
  });

  test('keep protecting a category the company selected from deletion', async () => {
    const { agent, settings } = await withCompany();
    await agent.delete(`/api/categories/${settings.proLaboreCategoryId}`).expect(409);
  });
});

describe('the first competência', () => {
  test('is required by the sync, the overview, the entries and the months', async () => {
    const { agent, container } = await signedIn();
    container.company.saveSettings({ ...container.company.getSettings(), enabled: true, firstMonth: null });
    const message = 'Escolha a primeira competência.';

    await agent.post('/api/company/sync').send({ today: '2026-12-01' }).expect(400);
    for (const path of ['/overview?month=2026-12&today=2026-12-01', '/entries', '/months/2026-12']) {
      const { body } = await agent.get(`/api/company${path}`).expect(400);
      expect(body.error.message).toBe(message);
    }
  });

  test('bounds the months', async () => {
    const { agent } = await withCompany();
    const { body } = await agent.get('/api/company/months/2026-10').expect(400);
    expect(body.error.message).toBe('A competência é anterior à primeira competência.');
    await agent.put('/api/company/months/2026-10').send({ dasRateBps: 600 }).expect(400);
    await agent.post('/api/company/months/2026-10/confirm-pro-labore').send({}).expect(400);
    await agent.post('/api/company/months/2026-10/recalculate').expect(400);
  });
});

describe('POST /api/company/sync', () => {
  test('creates the competências up to the month of today and is idempotent', async () => {
    // Turning the company on already created the first competência.
    const { agent } = await withCompany();

    const first = await syncAt(agent, '2027-01-15');
    expect(first.body).toEqual({ createdMonths: ['2026-12', '2027-01'] });
    expect((await syncAt(agent, '2027-01-15')).body).toEqual({ createdMonths: [] });
    expect((await syncAt(agent, '2027-02-01')).body).toEqual({ createdMonths: ['2027-02'] });
  });

  test('reaches the month of the last invoice when it is later than today', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2027-03-01')).expect(201);

    const { body } = await syncAt(agent, '2026-12-01');
    expect(body.createdMonths).toEqual([]);
    const month = await agent.get('/api/company/months/2027-03').expect(200);
    expect(month.body).toMatchObject({ saved: true, lastMonth: '2027-03' });
  });

  test('refuses a today that is not a date', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/sync').send({ today: 'ontem' }).expect(400);
  });

  test('creates no entry twice', async () => {
    const { agent } = await withCompany();
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);
    await syncAt(agent, '2026-12-15');
    const before = await listEntries(agent);

    await syncAt(agent, '2026-12-15');

    expect(await listEntries(agent)).toEqual(before);
  });
});

describe('the month horizon', () => {
  const TOO_FAR = 'A data está muito distante.';

  test('refuses an entry dated far ahead, and an issue date too', async () => {
    const { agent } = await withCompany();
    const dated = await agent
      .post('/api/company/entries')
      .send(invoice('2026-12-01', { date: '2062-01-04' }));
    expect(dated.status).toBe(400);
    expect(dated.body.error.message).toBe(TOO_FAR);
    const issued = await agent.post('/api/company/entries').send(invoice('2062-01-04'));
    expect(issued.status).toBe(400);
    expect(issued.body.error.message).toBe(TOO_FAR);
  });

  test('refuses a month, an overview month and a sync day far ahead', async () => {
    const { agent } = await withCompany();
    const month = await agent.get('/api/company/months/9999-12');
    expect(month.status).toBe(400);
    expect(month.body.error.message).toBe(TOO_FAR);
    await agent.get('/api/company/overview?month=9999-12&today=2026-12-01').expect(400);
    await agent.post('/api/company/sync').send({ today: '9999-12-31' }).expect(400);
    await agent.put('/api/company/months/9999-12').send({ dasRateBps: 600 }).expect(400);
  });

  test('gives one month of slack past the limit so a client ahead of UTC is never refused', async () => {
    const { agent, clock } = await withCompany();
    const utcMonth = new Date(clock.now()).toISOString().slice(0, 7);
    const monthsAhead = (count: number) => {
      const index = Number(utcMonth.slice(0, 4)) * 12 + (Number(utcMonth.slice(5)) - 1) + count;
      return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
    };

    await agent.get(`/api/company/months/${monthsAhead(25)}`).expect(200);
    await agent.get(`/api/company/months/${monthsAhead(26)}`).expect(400);
  });

  describe('far in the past', () => {
    const TOO_OLD = 'A data está muito no passado.';

    test('refuses a first competência and an opening date that would make the sync store thousands of months', async () => {
      const { agent } = await withCompany();
      const first = await agent.put('/api/company/settings').send({ firstMonth: '0001-01' });
      expect(first.status).toBe(400);
      expect(first.body.error.message).toBe(TOO_OLD);
      await agent.put('/api/company/settings').send({ openingBalanceDate: '1900-01-01' }).expect(400);
    });

    test('refuses a month long ago, which no entry rule bounds', async () => {
      const { agent } = await withCompany();
      const month = await agent.get('/api/company/months/1990-01');
      expect(month.status).toBe(400);
      expect(month.body.error.message).toBe(TOO_OLD);
    });
  });

  test('leaves a stored first competência that has since aged out of the window alone', async () => {
    const { agent, container } = await withCompany();
    container.company.saveSettings({ ...container.company.getSettings(), firstMonth: '2000-01' });

    await agent.put('/api/company/settings').send({ enabled: false }).expect(200);
    await agent.put('/api/company/settings').send({ firstMonth: '2000-02' }).expect(400);
  });

  test('allows exactly MAX_MONTHS_BEHIND months back from the UTC month, with no slack', async () => {
    const { agent, clock } = await withCompany();
    const utcMonth = new Date(clock.now()).toISOString().slice(0, 7);
    const index = Number(utcMonth.slice(0, 4)) * 12 + (Number(utcMonth.slice(5)) - 1) - 120;
    const edge = (offset: number) => {
      const at = index + offset;
      return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, '0')}`;
    };

    await agent
      .put('/api/company/settings')
      .send({ firstMonth: edge(0) })
      .expect(200);
    await agent
      .put('/api/company/settings')
      .send({ firstMonth: edge(-1) })
      .expect(400);
  });

  test('refuses an opening balance date far ahead', async () => {
    const { agent } = await withCompany();
    await agent.put('/api/company/settings').send({ openingBalanceDate: '2062-01-01' }).expect(400);
  });
});
