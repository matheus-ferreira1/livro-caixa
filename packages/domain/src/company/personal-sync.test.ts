import { describe, expect, test } from 'bun:test';
import { aDerivedEntry } from '../test/builders';
import {
  decideConfirmationPropagation,
  decidePersonalRemoval,
  decidePersonalSync,
  decideRecreate,
  type PersonalReceita,
} from './personal-sync';

const syncedEntry = (overrides = {}) =>
  aDerivedEntry({
    kind: 'pro_labore',
    date: '2026-12-03',
    valueCents: 144_269,
    personalTransactionId: 't1',
    personalSyncedCents: 144_269,
    personalSyncedDate: '2026-12-03',
    ...overrides,
  });

const receita = (overrides: Partial<PersonalReceita> = {}): PersonalReceita => ({
  id: 't1',
  date: '2026-12-03',
  valueCents: 144_269,
  confirmed: false,
  ...overrides,
});

describe('decidePersonalSync', () => {
  test('a pró-labore or dividend that was never synced creates its receita', () => {
    const entry = aDerivedEntry({ kind: 'dividendos', date: '2026-12-03', valueCents: 550_801 });
    expect(decidePersonalSync(entry, null)).toEqual({
      action: 'create',
      date: '2026-12-03',
      valueCents: 550_801,
    });
  });

  test('other kinds have no receita', () => {
    expect(decidePersonalSync(aDerivedEntry({ kind: 'das' }), null)).toEqual({ action: 'none' });
  });

  test('a deleted receita is not created again: it waits for "Recriar na PF"', () => {
    const entry = syncedEntry({ personalTransactionId: null });
    expect(decidePersonalSync(entry, null)).toEqual({ action: 'none' });
  });

  test('a pending receita still equal to the last synced values follows the entry', () => {
    const entry = syncedEntry({ date: '2026-12-04', valueCents: 150_000 });
    expect(decidePersonalSync(entry, receita())).toEqual({
      action: 'update',
      date: '2026-12-04',
      valueCents: 150_000,
    });
  });

  test('nothing to update when the entry did not change', () => {
    expect(decidePersonalSync(syncedEntry(), receita())).toEqual({ action: 'none' });
  });

  test('an edited receita is kept', () => {
    const entry = syncedEntry({ valueCents: 150_000 });
    expect(decidePersonalSync(entry, receita({ valueCents: 140_000 }))).toEqual({ action: 'none' });
    expect(decidePersonalSync(entry, receita({ date: '2026-12-09' }))).toEqual({ action: 'none' });
  });

  test('a confirmed receita is kept', () => {
    const entry = syncedEntry({ valueCents: 150_000 });
    expect(decidePersonalSync(entry, receita({ confirmed: true }))).toEqual({ action: 'none' });
  });
});

describe('decidePersonalRemoval', () => {
  test('deletes a pending unchanged receita', () => {
    expect(decidePersonalRemoval(syncedEntry(), receita())).toBe('delete');
  });

  test('keeps an edited or confirmed receita and only clears the link', () => {
    expect(decidePersonalRemoval(syncedEntry(), receita({ valueCents: 1 }))).toBe('unlink');
    expect(decidePersonalRemoval(syncedEntry(), receita({ confirmed: true }))).toBe('unlink');
  });

  test('nothing to do without a receita', () => {
    expect(decidePersonalRemoval(syncedEntry({ personalTransactionId: null }), null)).toBe('none');
  });
});

describe('decideConfirmationPropagation', () => {
  test('confirming the entry confirms a pending receita and remembers it', () => {
    expect(decideConfirmationPropagation(syncedEntry(), receita(), true)).toEqual({
      receitaConfirmed: true,
      personalConfirmedBySync: true,
    });
  });

  test('a receita that was already confirmed is left alone and the flag stays off', () => {
    expect(decideConfirmationPropagation(syncedEntry(), receita({ confirmed: true }), true)).toEqual({
      receitaConfirmed: null,
      personalConfirmedBySync: false,
    });
  });

  test('unconfirming reverts a receita the sync confirmed and that is still unchanged', () => {
    const entry = syncedEntry({ confirmed: true, personalConfirmedBySync: true });
    expect(decideConfirmationPropagation(entry, receita({ confirmed: true }), false)).toEqual({
      receitaConfirmed: false,
      personalConfirmedBySync: false,
    });
  });

  test('unconfirming leaves a receita the user confirmed or edited', () => {
    const entry = syncedEntry({ confirmed: true, personalConfirmedBySync: false });
    expect(
      decideConfirmationPropagation(entry, receita({ confirmed: true }), false).receitaConfirmed,
    ).toBeNull();
    const bySync = { ...entry, personalConfirmedBySync: true };
    expect(
      decideConfirmationPropagation(bySync, receita({ confirmed: true, valueCents: 1 }), false)
        .receitaConfirmed,
    ).toBeNull();
  });

  test('without a receita nothing changes', () => {
    expect(decideConfirmationPropagation(syncedEntry({ personalTransactionId: null }), null, true)).toEqual({
      receitaConfirmed: null,
      personalConfirmedBySync: false,
    });
  });
});

describe('decideRecreate', () => {
  test('only pró-labore and dividends have a receita', () => {
    expect(decideRecreate(aDerivedEntry({ kind: 'das' }))).toEqual({
      problem: 'companyLedger.api.onlyProLaboreDividendsPersonal',
    });
  });

  test('refuses a dismissed entry', () => {
    const entry = syncedEntry({ personalTransactionId: null, dismissed: true });
    expect('problem' in decideRecreate(entry)).toBe(true);
  });

  test('refuses while the receita exists', () => {
    expect(decideRecreate(syncedEntry())).toEqual({ problem: 'companyLedger.api.personalAlreadyExists' });
  });

  test('recreates with the entry date and value', () => {
    const entry = syncedEntry({ personalTransactionId: null });
    expect(decideRecreate(entry)).toEqual({ date: '2026-12-03', valueCents: 144_269 });
  });
});
