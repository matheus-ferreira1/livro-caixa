import { buildTestApp, signIn } from './harness';

export type Agent = Awaited<ReturnType<typeof buildTestApp>>['agent'];

export interface EntryBody {
  id: string;
  kind: string;
  month: string;
  date: string;
  issueDate: string | null;
  valueCents: number;
  description: string;
  categoryId: string | null;
  confirmed: boolean;
  derived: boolean;
  adjusted: boolean;
  complement: boolean;
  plannedValueCents: number | null;
  orphaned: boolean;
  personal: string | null;
}

export const SETTINGS = {
  enabled: true,
  firstMonth: '2026-11',
  minimumWageCents: 162_100,
  initialMonths: 2,
  dasRateBps: 600,
  accountingCents: 15_900,
  proLaboreDay: 3,
  accountingDay: 10,
  dividendsDelayDays: 2,
};

export const INVOICE_CENTS = 775_320;

export async function signedIn() {
  const ctx = await buildTestApp();
  await signIn(ctx.agent);
  return ctx;
}

export async function withCompany(changes: Record<string, unknown> = {}) {
  const ctx = await signedIn();
  const { body } = await ctx.agent
    .put('/api/company/settings')
    .send({ ...SETTINGS, ...changes })
    .expect(200);
  return { ...ctx, settings: body };
}

export const invoice = (issueDate: string, extra: Record<string, unknown> = {}) => ({
  kind: 'faturamento',
  date: issueDate,
  issueDate,
  valueCents: INVOICE_CENTS,
  description: '',
  confirmed: false,
  ...extra,
});

export async function listEntries(agent: Agent, query = ''): Promise<EntryBody[]> {
  const { body } = await agent.get(`/api/company/entries?pageSize=100&${query}`).expect(200);
  return body.items;
}

export const derivedOf = (items: EntryBody[], kind: string, month: string, complement = false) =>
  items.find(
    (entry) =>
      entry.derived && entry.kind === kind && entry.month === month && entry.complement === complement,
  );

export async function syncAt(agent: Agent, today: string) {
  return agent.post('/api/company/sync').send({ today }).expect(200);
}
