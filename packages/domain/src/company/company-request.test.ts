import { describe, expect, test } from 'bun:test';
import {
  companyMonthConfirmedRequestSchema,
  companyMonthValuesRequestSchema,
  companyRevenueRequestSchema,
  companySettingsRequestSchema,
} from './company-request';

const validValues = {
  dasRateBps: 600,
  accountingCents: 30_000,
  proLaboreCents: 162_100,
  irrfCents: 0,
  receiptDate: '2026-12-01',
};

describe('companySettingsRequestSchema', () => {
  test('accepts an empty patch', () => {
    expect(companySettingsRequestSchema.safeParse({}).success).toBe(true);
  });

  test('accepts a null first month and null categories', () => {
    const patch = { firstMonth: null, proLaboreCategoryId: null, dividendsCategoryId: null };
    expect(companySettingsRequestSchema.safeParse(patch).success).toBe(true);
  });

  test('refuses a first month that is not YYYY-MM', () => {
    expect(companySettingsRequestSchema.safeParse({ firstMonth: '2026-13' }).success).toBe(false);
  });

  test('refuses fractional cents', () => {
    expect(companySettingsRequestSchema.safeParse({ minimumWageCents: 10.5 }).success).toBe(false);
  });

  test('refuses a non-boolean enabled flag', () => {
    expect(companySettingsRequestSchema.safeParse({ enabled: 'yes' }).success).toBe(false);
  });
});

describe('companyMonthValuesRequestSchema', () => {
  test('accepts the full set of values', () => {
    expect(companyMonthValuesRequestSchema.parse(validValues)).toEqual(validValues);
  });

  test('defaults the IRRF to 0 when it is left out', () => {
    const withoutIrrf: Partial<typeof validValues> = { ...validValues };
    delete withoutIrrf.irrfCents;
    expect(companyMonthValuesRequestSchema.parse(withoutIrrf).irrfCents).toBe(0);
  });

  test('refuses a missing receipt date', () => {
    const withoutDate: Partial<typeof validValues> = { ...validValues };
    delete withoutDate.receiptDate;
    expect(companyMonthValuesRequestSchema.safeParse(withoutDate).success).toBe(false);
  });

  test('refuses a receipt date that is not a calendar date', () => {
    expect(
      companyMonthValuesRequestSchema.safeParse({ ...validValues, receiptDate: '2026-02-30' }).success,
    ).toBe(false);
  });

  test('refuses a fractional rate', () => {
    expect(companyMonthValuesRequestSchema.safeParse({ ...validValues, dasRateBps: 6.5 }).success).toBe(
      false,
    );
  });
});

describe('companyMonthConfirmedRequestSchema', () => {
  test('accepts a single flag', () => {
    expect(companyMonthConfirmedRequestSchema.parse({ dasConfirmed: true })).toEqual({ dasConfirmed: true });
  });

  test('refuses an empty body', () => {
    expect(companyMonthConfirmedRequestSchema.safeParse({}).success).toBe(false);
  });

  test('refuses a non-boolean flag', () => {
    expect(companyMonthConfirmedRequestSchema.safeParse({ inssConfirmed: 1 }).success).toBe(false);
  });
});

describe('companyRevenueRequestSchema', () => {
  test('trims the description', () => {
    expect(companyRevenueRequestSchema.parse({ valueCents: 500_000, description: ' NF 12 ' })).toEqual({
      valueCents: 500_000,
      description: 'NF 12',
    });
  });

  test('defaults the description to empty', () => {
    expect(companyRevenueRequestSchema.parse({ valueCents: 500_000 }).description).toBe('');
  });

  test('refuses a missing value', () => {
    expect(companyRevenueRequestSchema.safeParse({ description: 'NF 12' }).success).toBe(false);
  });

  test('leaves the range rules to validateRevenueInput', () => {
    expect(companyRevenueRequestSchema.safeParse({ valueCents: 0 }).success).toBe(true);
  });
});
