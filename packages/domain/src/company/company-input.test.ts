import { describe, expect, test } from 'bun:test';
import { localization } from '../i18n/localization';
import { MAX_ENTRY_CENTS } from '../transactions/transaction-input';
import { aCompanySettings } from '../test/builders';
import type { Category } from '../transactions/transaction';
import { validateFirstMonthChange, validateSettings } from './company-input';

const { t } = localization('pt-BR', 'BRL');

const categories: Category[] = [
  { id: 'c-prolabore', name: 'Pró-labore', type: 'receita', color: '#2A78D6' },
  { id: 'c-dividendos', name: 'Dividendos', type: 'receita', color: '#2A78D6' },
  { id: 'c-moradia', name: 'Moradia', type: 'despesa', color: '#EB6834' },
];

describe('validateSettings', () => {
  test('accepts complete settings', () => {
    expect(validateSettings(aCompanySettings(), categories, t)).toBeNull();
  });

  test('accepts a disabled company with nothing chosen yet', () => {
    const empty = aCompanySettings({
      enabled: false,
      firstMonth: null,
      proLaboreCategoryId: null,
      dividendsCategoryId: null,
    });
    expect(validateSettings(empty, categories, t)).toBeNull();
  });

  test('needs the first competência to be enabled', () => {
    expect(validateSettings(aCompanySettings({ firstMonth: null }), categories, t)).toBe(
      t('company.firstMonthRequired'),
    );
  });

  test('refuses a malformed first competência', () => {
    expect(validateSettings(aCompanySettings({ firstMonth: '2026-13' }), categories, t)).toBe(
      t('company.firstMonthRequired'),
    );
  });

  test.each(['proLaboreCategoryId', 'dividendsCategoryId'] as const)('needs the %s', (field) => {
    expect(validateSettings(aCompanySettings({ [field]: null }), categories, t)).toBe(
      t('company.incomeCategoryRequired'),
    );
  });

  test('refuses an expense category', () => {
    expect(validateSettings(aCompanySettings({ proLaboreCategoryId: 'c-moradia' }), categories, t)).toBe(
      t('company.incomeCategoryRequired'),
    );
  });

  test('refuses a category that does not exist', () => {
    expect(validateSettings(aCompanySettings({ dividendsCategoryId: 'gone' }), categories, t)).toBe(
      t('company.incomeCategoryRequired'),
    );
  });

  test('refuses a rate outside 0–100%', () => {
    expect(validateSettings(aCompanySettings({ dasRateBps: 10_001 }), categories, t)).toBe(
      t('company.dasRateRange'),
    );
  });

  test.each([-1, 13, 1.5])('refuses %p initial months', (initialMonths) => {
    expect(validateSettings(aCompanySettings({ initialMonths }), categories, t)).toBe(
      t('company.invalidValue'),
    );
  });

  test.each([0, 12])('accepts %p initial months', (initialMonths) => {
    expect(validateSettings(aCompanySettings({ initialMonths }), categories, t)).toBeNull();
  });

  test('refuses a negative minimum wage or fee', () => {
    expect(validateSettings(aCompanySettings({ minimumWageCents: -1 }), categories, t)).toBe(
      t('company.invalidValue'),
    );
    expect(validateSettings(aCompanySettings({ accountingCents: -1 }), categories, t)).toBe(
      t('company.invalidValue'),
    );
  });
});

describe('validateFirstMonthChange', () => {
  test('allows keeping the same month once months are recorded', () => {
    expect(
      validateFirstMonthChange({ current: '2026-11', next: '2026-11', hasRecordedMonths: true }, t),
    ).toBeNull();
  });

  test('allows a change while nothing is recorded', () => {
    expect(
      validateFirstMonthChange({ current: '2026-11', next: '2026-12', hasRecordedMonths: false }, t),
    ).toBeNull();
  });

  test('refuses a change after a competência has data', () => {
    expect(
      validateFirstMonthChange({ current: '2026-11', next: '2026-12', hasRecordedMonths: true }, t),
    ).toBe(t('company.firstMonthLocked'));
  });
});

describe('amount and rate bounds', () => {
  test('refuses a settings amount above the ledger ceiling', () => {
    expect(validateSettings(aCompanySettings({ minimumWageCents: MAX_ENTRY_CENTS + 1 }), categories, t)).toBe(
      t('company.invalidValue'),
    );
  });

  test('refuses a NaN or fractional settings amount', () => {
    expect(validateSettings(aCompanySettings({ accountingCents: Number.NaN }), categories, t)).toBe(
      t('company.invalidValue'),
    );
    expect(validateSettings(aCompanySettings({ minimumWageCents: 1.5 }), categories, t)).toBe(
      t('company.invalidValue'),
    );
  });

  test('refuses a NaN settings rate', () => {
    expect(validateSettings(aCompanySettings({ dasRateBps: Number.NaN }), categories, t)).toBe(
      t('company.dasRateRange'),
    );
  });
});
