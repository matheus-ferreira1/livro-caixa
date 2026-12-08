import { describe, expect, test } from 'bun:test';
import { inssOf, dasOf } from './month-computation';

describe('dasOf', () => {
  test('applies the rate in basis points to the revenue', () => {
    expect(dasOf(1_000_000, 600)).toBe(60_000);
  });

  test('rounds half up to the cent', () => {
    // 0,01% of 50,00 is 0,005: rounds up to one cent.
    expect(dasOf(5_000, 1)).toBe(1);
  });

  test('rounds below half down', () => {
    expect(dasOf(4_999, 1)).toBe(0);
  });

  test('is zero at a zero rate', () => {
    expect(dasOf(1_000_000, 0)).toBe(0);
  });

  test('keeps a 100% rate exact', () => {
    expect(dasOf(123_456, 10_000)).toBe(123_456);
  });
});

describe('inssOf', () => {
  test('is 11% of the gross pró-labore', () => {
    expect(inssOf(162_100)).toBe(17_831);
  });

  test('rounds half up', () => {
    // 11% of 0,50 is 0,055 cents: 5.5 rounds to 6.
    expect(inssOf(50)).toBe(6);
  });

  test('has no ceiling', () => {
    expect(inssOf(10_000_000)).toBe(1_100_000);
  });
});
