import { MANAGED_FROM_MONTHLY, QUOTE_BUDGETS, STUDIO_PRICING, validateAttachments } from './studioPricing';

// Locks the owner-approved V7 Studio prices (CAD). A change here needs owner approval.
const APPROVED_V7 = [
  ['landing', 299, 299, 599, false, 29],
  ['professional', 599, 599, 1199, false, 49],
  ['corporate', 1199, 1199, 2499, false, 79],
  ['ecommerce', 1199, 1199, 3499, false, 99],
  ['mobile', 1799, 1799, 4999, false, 99],
  ['crossPlatform', 2999, 2999, 7999, false, 149],
  ['webApp', 2499, 2499, 6999, false, 129],
  ['webMobile', 4999, 4999, 14999, false, 199],
  ['crm', 4999, 4999, 19999, false, 249],
  ['customErp', 9999, 9999, 49999, true, 299],
  ['ai', 999, 999, 9999, true, null],
];

describe('Studio pricing (approved V7)', () => {
  test('every price, range and managed fee matches V7, in V7 order', () => {
    expect(
      STUDIO_PRICING.map((p) => [p.key, p.from, p.range[0], p.range[1], p.plus, p.monthly])
    ).toEqual(APPROVED_V7);
    expect(MANAGED_FROM_MONTHLY).toBe(29);
  });

  test('budget brackets match V7', () => {
    expect(QUOTE_BUDGETS.map((b) => [b.mode, ...b.amounts])).toEqual([
      ['under', 1000],
      ['range', 1000, 5000],
      ['range', 5000, 10000],
      ['range', 10000, 25000],
      ['plus', 25000],
    ]);
  });

  test('attachment rules: up to 5 files, 20 MB each, 50 MB total, listed types only', () => {
    const mb = 1024 * 1024;
    const f = (name, size) => ({ name, size });
    expect(validateAttachments([f('a.pdf', mb)]).valid).toBe(true);
    expect(validateAttachments([f('a.exe', mb)]).valid).toBe(false);
    expect(validateAttachments([f('a.pdf', 21 * mb)]).valid).toBe(false);
    expect(validateAttachments(Array.from({ length: 6 }, (_, i) => f(`${i}.png`, 1))).valid).toBe(false);
    expect(validateAttachments([f('a.pdf', 19 * mb), f('b.pdf', 19 * mb), f('c.pdf', 19 * mb)]).valid).toBe(false);
  });
});
