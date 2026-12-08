import { Database } from 'bun:sqlite';
import { describe, expect, test } from 'bun:test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from '../../infrastructure/db/database';
import { MIGRATIONS } from '../../infrastructure/db/migrations';
import { SETTINGS, derivedOf, invoice, listEntries } from '../../test/company-harness';
import { buildTestApp, signIn } from '../../test/harness';

const LEGACY_MONTH = '2026-11';

/** A database left by the release before the ledger rewrite: US-15 had generated November's receitas. */
function databaseUpgradedFromUs15() {
  const path = join(mkdtempSync(join(tmpdir(), 'lc-legacy-')), 'legacy.sqlite');
  const old = new Database(path, { create: true });
  old.exec('CREATE TABLE schema_migrations (id TEXT PRIMARY KEY)');
  for (const migration of MIGRATIONS.filter((candidate) => candidate.id < '008')) {
    old.exec(migration.sql);
    old.query('INSERT INTO schema_migrations (id) VALUES (?)').run(migration.id);
  }
  old.exec(`INSERT INTO company_months
    (month, das_rate_bps, accounting_cents, pro_labore_cents, receipt_date, generated_at)
    VALUES ('${LEGACY_MONTH}', 600, 15900, 162100, '2026-12-03', 1)`);
  old.exec(`INSERT INTO company_months
    (month, das_rate_bps, accounting_cents, pro_labore_cents, receipt_date)
    VALUES ('2026-10', 600, 15900, 162100, '2026-11-03')`);
  old.close();
  return openDatabase(path);
}

async function upgradedApp() {
  const ctx = await buildTestApp({ db: databaseUpgradedFromUs15() });
  await signIn(ctx.agent);
  await ctx.agent.put('/api/company/settings').send(SETTINGS).expect(200);
  return ctx;
}

async function receitaCount(agent: Awaited<ReturnType<typeof upgradedApp>>['agent'], month: string) {
  const { body } = await agent.get(`/api/transactions?month=${month}`).expect(200);
  return body.transactions.length as number;
}

describe('a database upgraded from US-15', () => {
  test('does not send the months US-15 generated to the personal ledger again', async () => {
    const { agent } = await upgradedApp();

    await agent.post('/api/company/entries').send(invoice('2026-11-10')).expect(201);
    await agent.post('/api/company/entries').send(invoice('2026-12-01')).expect(201);

    const entries = await listEntries(agent);
    expect(derivedOf(entries, 'pro_labore', LEGACY_MONTH)?.personal).toBe('missing');
    expect(derivedOf(entries, 'dividendos', LEGACY_MONTH)?.personal).toBe('missing');
    expect(derivedOf(entries, 'pro_labore', '2026-12')?.personal).toBe('linked');
    expect(await receitaCount(agent, '2026-12')).toBe(1);
  });

  test('offers "Recriar na PF" for such an entry', async () => {
    const { agent } = await upgradedApp();
    await agent.post('/api/company/entries').send(invoice('2026-11-10')).expect(201);
    const dividend = derivedOf(await listEntries(agent), 'dividendos', LEGACY_MONTH);
    if (!dividend) throw new Error('no dividend');

    const recreated = await agent.post(`/api/company/entries/${dividend.id}/personal`).expect(201);

    expect(recreated.body.entry.personal).toBe('linked');
  });

  test('keeps such an entry detached after it is dismissed and recalculated', async () => {
    const { agent } = await upgradedApp();
    await agent.post('/api/company/entries').send(invoice('2026-11-10')).expect(201);
    const dividend = derivedOf(await listEntries(agent), 'dividendos', LEGACY_MONTH);
    if (!dividend) throw new Error('no dividend');
    const receitasBefore = await receitaCount(agent, '2026-12');

    await agent.delete(`/api/company/entries/${dividend.id}`).expect(204);
    await agent.post(`/api/company/months/${LEGACY_MONTH}/recalculate`).expect(200);

    const after = derivedOf(await listEntries(agent), 'dividendos', LEGACY_MONTH);
    expect(after?.personal).toBe('missing');
    expect(await receitaCount(agent, '2026-12')).toBe(receitasBefore);
  });
});
