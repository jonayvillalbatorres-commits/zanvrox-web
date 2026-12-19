import { expect, test } from 'vitest';
import { erpSubscriptionUrl } from '../utils/publicApp';

test.each(['finance', 'business', 'operations'])('passes only ERP selection for %s', slug => {
  for (const annual of [true, false]) {
    const url = new URL(erpSubscriptionUrl(slug, annual, 'es'));
    expect(url.pathname).toBe('/erp/subscription');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      plan: slug, period: annual ? 'annual' : 'monthly', lang: 'es',
    });
  }
});

test.each(['enterprise', 'starter', 'workforce-business', 'custom'])('no self-service for %s', slug => {
  expect(erpSubscriptionUrl(slug, true, 'es')).toBeNull();
});
