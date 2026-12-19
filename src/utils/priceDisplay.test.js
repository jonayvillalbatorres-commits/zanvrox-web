import { describe, expect, test } from 'vitest';
import { charmPrice, displayAmount, formatPrice } from './priceDisplay';
import { STUDIO_PRICING, MANAGED_FROM_MONTHLY } from '../corporate/data/studioPricing';
import { MARKETING_PRICES } from '../commercial/marketingCatalogue';

const plain = (text) => text.replace(/[\u00a0\u202f]/g, ' ').replace(/[\u2068\u2069]/g, '');

const ALL_CAD = [
  ...Object.values(MARKETING_PRICES.erp).flatMap((p) => [p.monthlyCad, p.afterCad]),
  ...Object.values(MARKETING_PRICES.workforce).map((p) => p.monthlyCad),
  ...STUDIO_PRICING.flatMap((s) => [s.from, ...s.range, s.monthly].filter(Boolean)),
  MANAGED_FROM_MONTHLY,
];

describe('charmPrice (converted amounts only)', () => {
  test.each([
    [14.62, 14.99],
    [13.4, 12.99],
    [99.7, 99.99],
    [0.3, 0.99],
    [34.15, 33.99],
  ])('under 100 with decimals: %s → %s', (value, expected) => {
    expect(charmPrice(value, 2)).toBe(expected);
  });

  test.each([
    [3469.66, 3469],
    [172.82, 169],
    [175, 179],
    [103, 99],
    [104, 109], // tie: goes up
    [9994, 9999],
    [36412, 36399],
    [897310, 896999],
    [1234567, 1229999],
  ])('100 or more: %s → %s', (value, expected) => {
    expect(charmPrice(value, 2)).toBe(expected);
  });

  test.each([
    [45, 49],
    [3, 9],
    [5389.4, 5389],
    [32890, 32899],
  ])('currencies without decimals: %s → %s', (value, expected) => {
    expect(charmPrice(value, 0)).toBe(expected);
  });

  test('is monotonic, so ranges keep their order', () => {
    let previous = 0;
    for (let v = 100; v < 2_000_000; v *= 1.0007) {
      const r = charmPrice(v, 2);
      expect(r).toBeGreaterThanOrEqual(previous);
      previous = r;
    }
  });

  test('always lands on a .99 or a 9 ending', () => {
    for (const rate of [0.7123, 0.6311, 13.0977, 2834.5, 108.9, 1.0001]) {
      for (const cad of ALL_CAD) {
        const value = charmPrice(cad * rate, 2);
        if (cad * rate < 100) expect(Math.round(value * 100) % 100).toBe(99);
        else expect(value % 10).toBe(9);
      }
    }
  });
});

describe('formatPrice', () => {
  test('CAD prices are never changed', () => {
    for (const cad of ALL_CAD) {
      expect(displayAmount(cad, 'CAD', 1)).toBe(cad);
    }
    expect(plain(formatPrice(19.99, { language: 'en' }))).toBe('CAD 19.99');
    expect(plain(formatPrice(3499, { language: 'en' }))).toBe('CAD 3,499');
    expect(plain(formatPrice(19.99, { language: 'es' }))).toBe('19,99 CAD');
    expect(plain(formatPrice(49, { language: 'es' }))).toBe('49 CAD');
  });

  test('converted prices: whole amounts without decimals, small ones with .99', () => {
    expect(plain(formatPrice(4999, { currency: 'USD', rate: 0.694, language: 'en' }))).toBe('USD 3,469');
    expect(plain(formatPrice(19.99, { currency: 'USD', rate: 0.7313, language: 'en' }))).toBe('USD 14.99');
    expect(plain(formatPrice(19.99, { currency: 'EUR', rate: 0.65, language: 'es' }))).toBe('12,99 EUR');
    expect(plain(formatPrice(299, { currency: 'JPY', rate: 110, language: 'en' }))).toBe('JPY 32,899');
    expect(plain(formatPrice(19.99, { currency: 'COP', rate: 3000, language: 'es' }))).toBe('59.999 COP');
  });

  test('Arabic keeps the isolation marks', () => {
    const text = formatPrice(49, { currency: 'USD', rate: 0.72, language: 'ar' });
    expect(text.startsWith('\u2068')).toBe(true);
    expect(text.endsWith('\u2069')).toBe(true);
  });
});
