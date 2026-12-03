import { describe, expect, test } from 'bun:test';
import { localization } from '../i18n/localization';
import { MAX_ENTRY_CENTS } from '../transactions/transaction-input';
import { aCompanyMonth, aCompanySettings } from '../test/builders';
import type { Category } from '../transactions/transaction';
import {
  validateFirstMonthChange,
  validateGenerate,
  validateMonthValues,
  validateRevenueInput,
  validateSettings,
} from './company-input';

const { t } = localization('pt-BR', 'BRL');

const categories: Category[] = [
  { id: 'c-prolabore', name: 'Pró-labore', type: 'receita', color: '#2A78D6' },
  { id: 'c-dividendos', name: 'Dividendos', type: 'receita', color: '#2A78D6' },
  { id: 'c-moradia', name: 'Moradia', type: 'despesa', color: '#EB6834' },
];

describe('validateRevenueInput', () => {
  test('accepts a positive value with a short description', () => {
    expect(validateRevenueInput({ valueCents: 100, description: 'NF 12' }, t)).toBeNull();
  });

  test.each([null, 0, -1, Number.NaN, 1.5])('refuses %p as a value', (valueCents) => {
    expect(validateRevenueInput({ valueCents, description: '' }, t)).toBe(t('form.value'));
  });

  test('accepts a 200 character description', () => {
    expect(validateRevenueInput({ valueCents: 100, description: 'a'.repeat(200) }, t)).toBeNull();
  });

  test('refuses a 201 character description', () => {
    expect(validateRevenueInput({ valueCents: 100, description: 'a'.repeat(201) }, t)).toBe(
      t('company.descriptionTooLong'),
    );
  });
});

describe('validateMonthValues', () => {
  const valid = {
    dasRateBps: 600,
    accountingCents: 30_000,
    proLaboreCents: 162_100,
    irrfCents: 0,
    receiptDate: '2026-12-01',
  };

  test('accepts the defaults of a month', () => {
    expect(validateMonthValues(valid, t)).toBeNull();
  });

  test('accepts zero pró-labore, IRRF and accounting', () => {
    expect(validateMonthValues({ ...valid, proLaboreCents: 0, accountingCents: 0 }, t)).toBeNull();
  });

  test.each(['accountingCents', 'proLaboreCents', 'irrfCents'] as const)(
    'refuses a malformed %s',
    (field) => {
      expect(validateMonthValues({ ...valid, [field]: null }, t)).toBe(t('company.invalidValue'));
    },
  );

  test.each(['accountingCents', 'proLaboreCents', 'irrfCents'] as const)('refuses a negative %s', (field) => {
    expect(validateMonthValues({ ...valid, [field]: -1 }, t)).toBe(t('company.invalidValue'));
  });

  test('accepts the rate range ends', () => {
    expect(validateMonthValues({ ...valid, dasRateBps: 0 }, t)).toBeNull();
    expect(validateMonthValues({ ...valid, dasRateBps: 10_000 }, t)).toBeNull();
  });

  test.each([-1, 10_001, 1.5, null])('refuses the rate %p', (dasRateBps) => {
    expect(validateMonthValues({ ...valid, dasRateBps }, t)).toBe(t('company.dasRateRange'));
  });

  test('accepts an IRRF equal to the pró-labore minus the INSS', () => {
    expect(validateMonthValues({ ...valid, proLaboreCents: 100_000, irrfCents: 89_000 }, t)).toBeNull();
  });

  test('refuses an IRRF one cent over the pró-labore minus the INSS', () => {
    expect(validateMonthValues({ ...valid, proLaboreCents: 100_000, irrfCents: 89_001 }, t)).toBe(
      t('company.irrfTooHigh'),
    );
  });

  test('refuses a receipt date that does not exist', () => {
    expect(validateMonthValues({ ...valid, receiptDate: '2026-02-31' }, t)).toBe(t('form.date'));
  });
});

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

describe('validateGenerate', () => {
  const ready = {
    settings: aCompanySettings(),
    categories,
    month: aCompanyMonth({ month: '2026-12', generatedAt: null }),
    netProLaboreCents: 144_269,
    dividendsCents: 0,
  };

  test('accepts a month with something to generate', () => {
    expect(validateGenerate(ready, t)).toBeNull();
  });

  test('refuses while the company is disabled', () => {
    expect(validateGenerate({ ...ready, settings: aCompanySettings({ enabled: false }) }, t)).toBe(
      t('company.disabled'),
    );
  });

  test('refuses a month before the first competência', () => {
    expect(validateGenerate({ ...ready, month: aCompanyMonth({ month: '2026-10' }) }, t)).toBe(
      t('company.monthBeforeFirst'),
    );
  });

  test('refuses a month already generated', () => {
    expect(validateGenerate({ ...ready, month: aCompanyMonth({ generatedAt: 1 }) }, t)).toBe(
      t('company.alreadyGenerated'),
    );
  });

  test('refuses a missing or non-income category', () => {
    const settings = aCompanySettings({ dividendsCategoryId: 'c-moradia' });
    expect(validateGenerate({ ...ready, settings }, t)).toBe(t('company.incomeCategoryRequired'));
  });

  test('refuses when both values are zero', () => {
    expect(validateGenerate({ ...ready, netProLaboreCents: 0, dividendsCents: 0 }, t)).toBe(
      t('company.nothingToGenerate'),
    );
  });

  test('accepts when only the dividends are above zero', () => {
    expect(validateGenerate({ ...ready, netProLaboreCents: 0, dividendsCents: 1 }, t)).toBeNull();
  });
});

describe('amount and rate bounds', () => {
  const monthValues = {
    dasRateBps: 600,
    accountingCents: 30_000,
    proLaboreCents: 162_100,
    irrfCents: 0,
    receiptDate: '2026-12-01',
  };

  test('refuses a month amount above the ledger ceiling', () => {
    expect(validateMonthValues({ ...monthValues, accountingCents: MAX_ENTRY_CENTS + 1 }, t)).toBe(
      t('company.invalidValue'),
    );
  });

  test('refuses a NaN month amount', () => {
    expect(validateMonthValues({ ...monthValues, proLaboreCents: Number.NaN }, t)).toBe(
      t('company.invalidValue'),
    );
  });

  test('refuses a NaN month rate', () => {
    expect(validateMonthValues({ ...monthValues, dasRateBps: Number.NaN }, t)).toBe(
      t('company.dasRateRange'),
    );
  });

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

  test('refuses a revenue value above the ledger ceiling', () => {
    expect(validateRevenueInput({ valueCents: MAX_ENTRY_CENTS + 1, description: '' }, t)).toBe(
      t('form.value'),
    );
  });
});
