import { localization } from '@livro-caixa/domain';
import { describe, expect, test } from 'vitest';
import { aCompanyEntry, aCompanySettings } from './testing';
import {
  derivedRowView,
  fatorRView,
  initialCompetencia,
  isSettingsSaved,
  monthValuesRequest,
  parseRateBps,
  settingsDraftOf,
  settingsFromDraft,
  shortDate,
  suggestionHintKey,
} from './view-model';

const ptBR = localization('pt-BR', 'BRL');
const draft = { dasRate: '6,00', accounting: '159,00', proLabore: '1621,00', irrf: '' };

describe('parseRateBps', () => {
  test('reads a typed percentage as basis points', () => {
    expect(parseRateBps('6,00', ptBR.money)).toBe(600);
    expect(parseRateBps('7,5%', ptBR.money)).toBe(750);
    expect(parseRateBps('abc', ptBR.money)).toBeNull();
  });
});

describe('monthValuesRequest', () => {
  test('sends only the rate and the fee before the confirmation', () => {
    expect(monthValuesRequest(draft, false, ptBR.money)).toEqual({
      ok: true,
      request: { dasRateBps: 600, accountingCents: 15_900 },
    });
  });

  test('adds the pró-labore and a blank IRRF as zero once confirmed', () => {
    expect(monthValuesRequest(draft, true, ptBR.money)).toEqual({
      ok: true,
      request: { dasRateBps: 600, accountingCents: 15_900, proLaboreCents: 162_100, irrfCents: 0 },
    });
  });

  test('refuses a rate above 100% and an unreadable amount', () => {
    expect(monthValuesRequest({ ...draft, dasRate: '120' }, false, ptBR.money)).toEqual({
      ok: false,
      message: 'company.dasRateRange',
    });
    expect(monthValuesRequest({ ...draft, accounting: 'x' }, false, ptBR.money)).toEqual({
      ok: false,
      message: 'company.invalidValue',
    });
  });
});

describe('fatorRView', () => {
  test('follows the month value for the target when there is one', () => {
    const view = fatorRView({ monthBps: 4182, projectedBps: 2000, met: true }, '2027-01', ptBR);
    expect(view.monthValue).toBe('41,8%');
    expect(view.projectionLabel).toBe('Projeção para Fevereiro 2027');
    expect(view.target).toEqual({ text: 'Meta de 28%: atingida', met: true });
  });

  test('labels the target as a projection when the month is empty', () => {
    const view = fatorRView({ monthBps: null, projectedBps: 1500, met: false }, '2026-12', ptBR);
    expect(view.monthValue).toBe('—');
    expect(view.projectionLabel).toBe('Projeção para Janeiro 2027');
    expect(view.target).toEqual({ text: 'Meta de 28% (projeção): abaixo', met: false });
  });

  test('has no target when both are empty', () => {
    expect(fatorRView({ monthBps: null, projectedBps: null, met: null }, '2026-12', ptBR).target).toBeNull();
  });
});

describe('derivedRowView', () => {
  test('reads dismissed as removed, ahead of confirmed', () => {
    const row = derivedRowView(aCompanyEntry({ dismissed: true, confirmed: false }), ptBR);
    expect(row.status).toEqual({ key: 'removed', label: 'Removido' });
    expect(row.removed).toBe(true);
  });

  test('collects the marks in the order adjusted, computed value, orphaned', () => {
    const row = derivedRowView(
      aCompanyEntry({ adjusted: true, plannedValueCents: 10_000, orphaned: true }),
      ptBR,
    );
    expect(row.marks).toEqual([
      'Ajustado',
      expect.stringMatching(/^Valor calculado: .*100,00$/),
      'Nota excluída',
    ]);
  });
});

describe('dates', () => {
  test('writes dd/mm without going through Date', () => {
    expect(shortDate('2027-01-04')).toBe('04/01');
  });

  test('opens on this month, but never before the first competência', () => {
    expect(initialCompetencia('2026-12-08', '2027-02')).toBe('2027-02');
    expect(initialCompetencia('2026-12-08', '2026-11')).toBe('2026-12');
    expect(initialCompetencia('2026-12-08', null)).toBe('2026-12');
  });
});

test('picks the hint of each suggestion reason', () => {
  expect(suggestionHintKey('initial')).toBe('company.initialMonthsHint');
  expect(suggestionHintKey('factor')).toBe('company.suggestionHint');
  expect(suggestionHintKey('minimum')).toBe('companyLedger.month.factorHint');
});

describe('settings draft', () => {
  test('round-trips the saved settings, so an untouched draft is not a change', () => {
    const saved = aCompanySettings({ openingBalanceCents: -1_000, openingBalanceDate: '2026-11-01' });
    const parsed = settingsFromDraft(settingsDraftOf(saved, ptBR.money), saved, ptBR.money);
    expect(parsed).toEqual(saved);
    expect(isSettingsSaved(parsed, saved)).toBe(true);
  });
});
