import { describe, expect, test } from 'bun:test';
import { aCompanyEntry, aDerivedEntry } from '../test/builders';
import {
  adjustedAfterEdit,
  validateDerivedEntryInput,
  validateEntryDeletion,
  validateEntryInput,
  validateLedgerMonthValues,
  validateLedgerSettingsFields,
  validateProLaboreConfirmation,
  type EntryContext,
  type EntryInput,
} from './ledger-input';

const context: EntryContext = {
  firstMonth: '2026-11',
  openingDate: '2026-11-01',
  expenseCategoryIds: ['cc-outros'],
};

const despesa = (overrides: Partial<EntryInput> = {}): EntryInput => ({
  kind: 'despesa',
  date: '2026-12-10',
  issueDate: null,
  valueCents: 5_000,
  description: 'Tarifa',
  categoryId: 'cc-outros',
  ...overrides,
});

const faturamento = (overrides: Partial<EntryInput> = {}): EntryInput => ({
  kind: 'faturamento',
  date: '2026-12-01',
  issueDate: '2026-12-01',
  valueCents: 775_320,
  description: '',
  categoryId: null,
  ...overrides,
});

describe('validateEntryInput', () => {
  test('accepts a complete despesa and a faturamento without description', () => {
    expect(validateEntryInput(despesa(), context)).toBeNull();
    expect(validateEntryInput(faturamento(), context)).toBeNull();
  });

  test('checks in the order of the sheet: dates, description, value, category', () => {
    const empty = despesa({ date: '', description: '', valueCents: 0, categoryId: null });
    expect(validateEntryInput(empty, context)).toBe('companyLedger.validation.date');
    expect(validateEntryInput({ ...empty, date: '2026-12-10' }, context)).toBe(
      'companyLedger.validation.description',
    );
    expect(validateEntryInput({ ...empty, date: '2026-12-10', description: 'x' }, context)).toBe(
      'companyLedger.validation.amountNotPositive',
    );
    expect(
      validateEntryInput({ ...empty, date: '2026-12-10', description: 'x', valueCents: 1 }, context),
    ).toBe('companyLedger.validation.category');
  });

  test('a faturamento asks for the issue date first', () => {
    expect(validateEntryInput(faturamento({ issueDate: null }), context)).toBe(
      'companyLedger.validation.issueDate',
    );
    expect(validateEntryInput(faturamento({ date: '' }), context)).toBe('companyLedger.validation.date');
  });

  test('a malformed amount is not the same as a zero one', () => {
    expect(validateEntryInput(despesa({ valueCents: null }), context)).toBe('company.invalidValue');
    expect(validateEntryInput(despesa({ valueCents: 1.5 }), context)).toBe('company.invalidValue');
  });

  test('refuses a long description', () => {
    expect(validateEntryInput(despesa({ description: 'x'.repeat(201) }), context)).toBe(
      'company.descriptionTooLong',
    );
  });

  test('a faturamento issued before the first competência is refused, even with an earlier opening date', () => {
    const early = { ...context, openingDate: '2026-01-01' };
    expect(validateEntryInput(faturamento({ issueDate: '2026-10-31', date: '2026-11-02' }), early)).toBe(
      'company.monthBeforeFirst',
    );
  });

  test('a date before the opening balance is refused, an earlier opening date allows an earlier aporte', () => {
    expect(validateEntryInput(despesa({ date: '2026-10-31' }), context)).toBe(
      'companyLedger.api.dateBeforeOpening',
    );
    expect(
      validateEntryInput(despesa({ date: '2026-10-31' }), { ...context, openingDate: '2026-10-01' }),
    ).toBeNull();
  });

  test('a faturamento is judged by its receipt date against the opening', () => {
    expect(validateEntryInput(faturamento({ date: '2026-10-30', issueDate: '2026-11-02' }), context)).toBe(
      'companyLedger.api.dateBeforeOpening',
    );
  });
});

describe('derived entries', () => {
  test('may only change date, value and description', () => {
    expect(validateDerivedEntryInput({ date: '2026-12-10', valueCents: 1, description: '' })).toBeNull();
    expect(validateDerivedEntryInput({ date: 'x', valueCents: 1, description: '' })).toBe(
      'companyLedger.validation.date',
    );
    expect(validateDerivedEntryInput({ date: '2026-12-10', valueCents: 0, description: '' })).toBe(
      'companyLedger.validation.amountNotPositive',
    );
  });

  test('may not be moved before the opening date', () => {
    expect(
      validateDerivedEntryInput({ date: '2026-10-31', valueCents: 1, description: '' }, '2026-11-01'),
    ).toBe('companyLedger.api.dateBeforeOpening');
    expect(
      validateDerivedEntryInput({ date: '2026-11-01', valueCents: 1, description: '' }, '2026-11-01'),
    ).toBeNull();
  });

  test('editing a pending one adjusts it, and a confirmed one is already fixed', () => {
    expect(adjustedAfterEdit({ adjusted: false, confirmed: false })).toBe(true);
    expect(adjustedAfterEdit({ adjusted: false, confirmed: true })).toBe(false);
  });

  test('a confirmed derived entry cannot be deleted, a manual one can', () => {
    expect(validateEntryDeletion(aDerivedEntry({ confirmed: true }))).toBe(
      'companyLedger.api.uncheckBeforeDelete',
    );
    expect(validateEntryDeletion(aDerivedEntry({ confirmed: false }))).toBeNull();
    expect(validateEntryDeletion(aCompanyEntry({ confirmed: true }))).toBeNull();
  });
});

describe('validateLedgerMonthValues', () => {
  const unconfirmed = { proLaboreConfirmed: false, currentProLaboreCents: 162_100, currentIrrfCents: 0 };
  const confirmed = { proLaboreConfirmed: true, currentProLaboreCents: 162_100, currentIrrfCents: 0 };

  test('accepts a rate and a fee before confirmation', () => {
    expect(validateLedgerMonthValues({ dasRateBps: 600, accountingCents: 0 }, unconfirmed)).toBeNull();
  });

  test('a rate outside 0-100% and a malformed amount are refused', () => {
    expect(validateLedgerMonthValues({ dasRateBps: 10_001 }, unconfirmed)).toBe('company.dasRateRange');
    expect(validateLedgerMonthValues({ accountingCents: -1 }, unconfirmed)).toBe('company.invalidValue');
  });

  test('the pró-labore and the IRRF are only kept once confirmed', () => {
    expect(validateLedgerMonthValues({ proLaboreCents: 100 }, unconfirmed)).toBe(
      'companyLedger.api.confirmProLaboreToFix',
    );
    expect(validateLedgerMonthValues({ irrfCents: 100 }, unconfirmed)).toBe(
      'companyLedger.api.confirmProLaboreForIrrf',
    );
    expect(validateLedgerMonthValues({ irrfCents: 0 }, unconfirmed)).toBeNull();
  });

  test('the IRRF cannot pass the pró-labore minus the INSS', () => {
    expect(validateLedgerMonthValues({ irrfCents: 144_270 }, confirmed)).toBe('company.irrfTooHigh');
    expect(validateLedgerMonthValues({ irrfCents: 144_269 }, confirmed)).toBeNull();
  });

  test('lowering the pró-labore below the stored IRRF is refused', () => {
    const withIrrf = { proLaboreConfirmed: true, currentProLaboreCents: 162_100, currentIrrfCents: 100_000 };
    expect(validateLedgerMonthValues({ proLaboreCents: 100_000 }, withIrrf)).toBe('company.irrfTooHigh');
  });

  test('a corrected pró-labore is checked with the IRRF it carries', () => {
    expect(validateLedgerMonthValues({ proLaboreCents: 100_000, irrfCents: 95_000 }, confirmed)).toBe(
      'company.irrfTooHigh',
    );
  });
});

describe('validateProLaboreConfirmation', () => {
  test('refuses a second confirmation', () => {
    expect(validateProLaboreConfirmation({}, { alreadyConfirmed: true })).toBe(
      'companyLedger.api.proLaboreAlreadyConfirmed',
    );
  });

  test('accepts the shown value or a valid typed one, refuses a bad one', () => {
    expect(validateProLaboreConfirmation({}, { alreadyConfirmed: false })).toBeNull();
    expect(validateProLaboreConfirmation({ proLaboreCents: 0 }, { alreadyConfirmed: false })).toBeNull();
    expect(validateProLaboreConfirmation({ proLaboreCents: -5 }, { alreadyConfirmed: false })).toBe(
      'company.invalidValue',
    );
  });
});

describe('validateLedgerSettingsFields', () => {
  const valid = {
    openingBalanceCents: -5_000,
    openingBalanceDate: null,
    proLaboreDay: 5,
    accountingDay: 31,
    dividendsDelayDays: 0,
  };

  test('accepts the defaults and a negative opening balance', () => {
    expect(validateLedgerSettingsFields(valid)).toBeNull();
  });

  test('days are 1 to 31, the delay 0 to 31, the opening date a real date', () => {
    expect(validateLedgerSettingsFields({ ...valid, proLaboreDay: 0 })).toBe(
      'companyLedger.settings.dayRange',
    );
    expect(validateLedgerSettingsFields({ ...valid, accountingDay: 32 })).toBe(
      'companyLedger.settings.dayRange',
    );
    expect(validateLedgerSettingsFields({ ...valid, dividendsDelayDays: 32 })).toBe(
      'companyLedger.settings.daysRange',
    );
    expect(validateLedgerSettingsFields({ ...valid, openingBalanceDate: '2026-02-30' })).toBe(
      'companyLedger.settings.invalidDate',
    );
    expect(validateLedgerSettingsFields({ ...valid, openingBalanceCents: 1.5 })).toBe('company.invalidValue');
  });
});
