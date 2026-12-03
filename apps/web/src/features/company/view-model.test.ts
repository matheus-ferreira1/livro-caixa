import {
  DEFAULT_LOCALIZATION,
  localization,
  type CompanyMonth,
  type CompanySettings,
} from '@livro-caixa/domain';
import { describe, expect, test } from 'vitest';
import {
  costRows,
  fatorRView,
  generateState,
  initialCompetencia,
  monthDraftOf,
  mergeUntouched,
  monthValuesOf,
  parseRateBps,
  resultRows,
  settingsDraftOf,
  settingsFromDraft,
  suggestionHintKey,
} from './view-model';

const pt = DEFAULT_LOCALIZATION;
/** The currency formatter separates the symbol with a no-break space. */
const nb = (text: string) => text.replace(' ', '\u00a0');
const en = localization('en', 'USD');

const settings = (overrides: Partial<CompanySettings> = {}): CompanySettings => ({
  enabled: true,
  firstMonth: '2026-01',
  minimumWageCents: 162_100,
  initialMonths: 2,
  dasRateBps: 600,
  accountingCents: 30_000,
  proLaboreCategoryId: 'c-pro',
  dividendsCategoryId: 'c-div',
  ...overrides,
});

const month = (overrides: Partial<CompanyMonth> = {}): CompanyMonth => ({
  month: '2026-03',
  dasRateBps: 600,
  accountingCents: 30_000,
  proLaboreCents: 162_100,
  irrfCents: 0,
  receiptDate: '2026-04-01',
  dasConfirmed: false,
  inssConfirmed: true,
  irrfConfirmed: false,
  accountingConfirmed: false,
  generatedAt: null,
  ...overrides,
});

const result = (overrides = {}) => ({
  revenueCents: 1_000_000,
  dasCents: 60_000,
  inssCents: 17_831,
  netProLaboreCents: 144_269,
  dividendsCents: 507_900,
  shortfallCents: 0,
  totalToPersonalCents: 652_169,
  ...overrides,
});

describe('rate in basis points', () => {
  test('is typed as a percentage in the currency format', () => {
    expect(parseRateBps('6,00', pt.money)).toBe(600);
    expect(parseRateBps('6,5 %', pt.money)).toBe(650);
    expect(parseRateBps('abc', pt.money)).toBeNull();
    expect(parseRateBps('6.5', en.money)).toBe(650);
    expect(parseRateBps('6.00', en.money)).toBe(600);
  });
});

describe('settings draft', () => {
  test('round-trips through the typed fields', () => {
    const draft = settingsDraftOf(settings(), pt.money);
    expect(draft.dasRate).toBe('6,00');
    expect(draft.minimumWage).toBe('1621,00');
    expect(settingsFromDraft(draft, settings(), pt.money)).toEqual(settings());
  });

  test('an unreadable amount becomes NaN so the domain validation refuses it', () => {
    const draft = { ...settingsDraftOf(settings(), pt.money), minimumWage: 'x', firstMonth: '' };
    const parsed = settingsFromDraft(draft, settings(), pt.money);
    expect(parsed.minimumWageCents).toBeNaN();
    expect(parsed.firstMonth).toBeNull();
  });
});

describe('month values draft', () => {
  test('reads the typed fields, with a blank IRRF as zero', () => {
    const draft = { ...monthDraftOf(month(), pt.money), irrf: '' };
    expect(monthValuesOf(draft, pt.money)).toEqual({
      dasRateBps: 600,
      accountingCents: 30_000,
      proLaboreCents: 162_100,
      irrfCents: 0,
      receiptDate: '2026-04-01',
    });
  });

  test('keeps null for what is not an amount', () => {
    const draft = { ...monthDraftOf(month(), pt.money), proLabore: '-5' };
    expect(monthValuesOf(draft, pt.money).proLaboreCents).toBeNull();
  });
});

describe('suggestion hint', () => {
  test('follows the reason', () => {
    expect(suggestionHintKey('initialMonths')).toBe('company.initialMonthsHint');
    expect(suggestionHintKey('fatorR')).toBe('company.suggestionHint');
    expect(suggestionHintKey('minimumWage')).toBe('company.settingsMinimumWage');
  });
});

describe('resultRows', () => {
  test('lists the dividends and the total', () => {
    const rows = resultRows(result(), pt);
    expect(rows.map((row) => row.label)).toEqual([
      'Faturamento',
      'DAS',
      'INSS',
      'Pró-labore líquido',
      'Dividendos',
      'Total para a conta pessoal',
    ]);
    expect(rows[4]?.value).toBe(nb('R$ 5.079,00'));
  });

  test('shows the shortfall instead of the dividends', () => {
    const rows = resultRows(result({ dividendsCents: 0, shortfallCents: 12_345 }), pt);
    expect(rows[4]).toMatchObject({ label: 'valor a cobrir', value: nb('R$ 123,45'), warning: true });
  });
});

describe('fatorRView', () => {
  test('shows a dash without revenue', () => {
    expect(fatorRView({ revenueCents: 0, proLaboreCents: 0, ratio: null, met: false }, pt)).toEqual({
      ratio: '—',
      target: null,
      met: false,
    });
  });

  test('says whether the target is met', () => {
    const view = fatorRView({ revenueCents: 100, proLaboreCents: 30, ratio: 0.3, met: true }, pt);
    expect(view).toMatchObject({ ratio: '30%', target: 'Meta de 28%: atingida', met: true });
    expect(fatorRView({ revenueCents: 100, proLaboreCents: 10, ratio: 0.1, met: false }, pt).target).toBe(
      'Meta de 28%: abaixo',
    );
  });
});

describe('costRows', () => {
  test('hides the IRRF while it is zero', () => {
    const rows = costRows(month(), result(), pt);
    expect(rows.map((row) => row.flag)).toEqual(['dasConfirmed', 'inssConfirmed', 'accountingConfirmed']);
    expect(rows[1]).toMatchObject({ label: 'INSS', amount: nb('R$ 178,31'), confirmed: true });
  });

  test('shows the IRRF once it is above zero', () => {
    const rows = costRows(month({ irrfCents: 5_000 }), result(), pt);
    expect(rows.map((row) => row.label)).toEqual(['DAS', 'INSS', 'IRRF', 'Honorários contábeis']);
  });
});

describe('initialCompetencia', () => {
  test('is the current month, never before the first competência', () => {
    expect(initialCompetencia('2026-05-10', '2026-01')).toBe('2026-05');
    expect(initialCompetencia('2025-12-10', '2026-01')).toBe('2026-01');
    expect(initialCompetencia('2025-12-10', null)).toBe('2025-12');
  });
});

describe('generateState', () => {
  const categories = [
    { id: 'c-pro', name: 'Pró-labore', type: 'receita' as const, color: '#2A78D6' },
    { id: 'c-div', name: 'Dividendos', type: 'receita' as const, color: '#1BAF7A' },
  ];
  const check = (overrides = {}) =>
    generateState({ settings: settings(), categories, values: month(), result: result(), ...overrides }, pt);

  test('is ready when the domain finds nothing in the way', () => {
    expect(check()).toEqual({ kind: 'ready' });
  });

  test('tells when the entries were generated, with the date', () => {
    const state = check({ values: month({ generatedAt: new Date(2026, 3, 1, 12).getTime() }) });
    expect(state).toEqual({ kind: 'generated', label: 'Lançamentos gerados em 01/04/2026' });
  });

  test('explains what blocks it', () => {
    expect(check({ result: result({ netProLaboreCents: 0, dividendsCents: 0 }) })).toEqual({
      kind: 'blocked',
      reason: 'Não há valores para gerar.',
    });
    expect(check({ categories: [] })).toEqual({
      kind: 'blocked',
      reason: 'Escolha uma categoria de receita.',
    });
  });
});

describe('mergeUntouched', () => {
  test('takes the server value only for fields the user has not changed', () => {
    const merged = mergeUntouched({ a: 'typed', b: 'old' }, { a: 'old', b: 'old' }, { a: 'new', b: 'new' });
    expect(merged).toEqual({ a: 'typed', b: 'new' });
  });
});
