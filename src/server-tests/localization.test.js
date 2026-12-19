import { afterEach, describe, expect, test, vi } from 'vitest';
import handler from '../../api/localization.js';
import { clearRateCache, isValidLocalization, localize } from '../utils/localization.js';

const today = () => new Date().toISOString().slice(0, 10);
const rate = (quote, value) => async () => ({
  ok: true,
  json: async () => ({ base: 'CAD', quote, rate: value, date: today() }),
});

describe('localize (V7 currency rules)', () => {
  afterEach(() => clearRateCache());

  test('IP country wins over browser region', async () => {
    const r = await localize({ geo: 'ES', fallback: 'US' }, rate('EUR', 0.65));
    expect(r).toMatchObject({ country: 'ES', currency: 'EUR', rate: 0.65, source: 'ip', fallback: false });
  });

  test('manual region wins over IP', async () => {
    const r = await localize({ override: 'MX', geo: 'ES' }, rate('MXN', 13));
    expect(r).toMatchObject({ currency: 'MXN', source: 'manual' });
  });

  test('without a hosting country the default is Canada/CAD, whatever the browser region', async () => {
    const r = await localize({ fallback: 'US' }, () => {
      throw new Error('Unexpected fetch');
    });
    expect(r).toMatchObject({ country: 'CA', currency: 'CAD', rate: 1, source: 'default', fallback: false });
  });

  test('an invalid hosting country also defaults to Canada', async () => {
    const r = await localize({ geo: 'XX1' }, () => {
      throw new Error('Unexpected fetch');
    });
    expect(r).toMatchObject({ country: 'CA', currency: 'CAD', source: 'default' });
  });

  test('Canada never calls the rate provider', async () => {
    const r = await localize({ geo: 'CA' }, () => {
      throw new Error('Unexpected fetch');
    });
    expect(r).toMatchObject({ currency: 'CAD', rate: 1, fallback: false });
  });

  test('provider failure never invents a price: transparent CAD fallback', async () => {
    const r = await localize({ geo: 'JP' }, async () => {
      throw new Error('Offline');
    });
    expect(r).toMatchObject({ currency: 'CAD', rate: 1, fallback: true });
  });

  test('a cached rate survives a later provider error', async () => {
    await localize({ geo: 'DE' }, rate('EUR', 0.65));
    const r = await localize({ geo: 'FR' }, async () => {
      throw new Error('Offline');
    });
    expect(r).toMatchObject({ currency: 'EUR', rate: 0.65 });
  });

  test('a mismatched provider response is rejected', async () => {
    const r = await localize({ geo: 'CH' }, rate('EUR', 0.8));
    expect(r).toMatchObject({ currency: 'CAD', fallback: true });
  });

  test('unknown countries fall back to CAD', async () => {
    const r = await localize({ geo: 'AQ' }, rate('XXX', 1));
    expect(r).toMatchObject({ currency: 'CAD', fallback: true });
  });

  test('client validator accepts only consistent responses', () => {
    expect(isValidLocalization({ country: 'ES', currency: 'EUR', rate: 0.6, date:new Date().toISOString().slice(0,10), fallback: false })).toBe(true);
    expect(isValidLocalization({ country: 'ES', currency: 'USD', rate: 0.6, fallback: false })).toBe(false);
    expect(isValidLocalization({ country: 'JP', currency: 'CAD', rate: 1, fallback: true })).toBe(true);
    expect(isValidLocalization({ country: 'ES', currency: 'EUR', rate: -1 })).toBe(false);
  });
});

describe('GET /api/localization handler', () => {
  const harness = () => {
    const out = { status: 200, headers: {}, body: null };
    const res = {
      setHeader: (k, v) => (out.headers[k] = v),
      status: (s) => {
        out.status = s;
        return res;
      },
      json: (b) => {
        out.body = b;
        return res;
      },
    };
    return { out, res };
  };

  test('rejects non-GET methods', async () => {
    const { out, res } = harness();
    await handler({ method: 'POST', query: {}, headers: {} }, res);
    expect(out.status).toBe(405);
    expect(out.headers.Allow).toBe('GET');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    clearRateCache();
  });

  test('on Vercel, x-vercel-ip-country CA gives CAD prices without calling the rate provider', async () => {
    vi.stubEnv('VERCEL', '1');
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);
    const { out, res } = harness();
    await handler({ method: 'GET', query: {}, headers: { 'x-vercel-ip-country': 'CA' } }, res);
    expect(out.body).toMatchObject({ country: 'CA', currency: 'CAD', rate: 1, source: 'ip', fallback: false });
    expect(isValidLocalization(out.body)).toBe(true);
    expect(provider).not.toHaveBeenCalled();
  });

  test('on Vercel, another hosting country converts, and a manual region still wins', async () => {
    vi.stubEnv('VERCEL', '1');
    vi.stubGlobal('fetch', vi.fn(rate('EUR', 0.65)));
    const first = harness();
    await handler({ method: 'GET', query: {}, headers: { 'x-vercel-ip-country': 'ES' } }, first.res);
    expect(first.out.body).toMatchObject({ country: 'ES', currency: 'EUR', source: 'ip' });
    const second = harness();
    await handler({ method: 'GET', query: { region: 'CA' }, headers: { 'x-vercel-ip-country': 'ES' } }, second.res);
    expect(second.out.body).toMatchObject({ country: 'CA', currency: 'CAD', source: 'manual' });
  });

  test('outside Vercel the header is not trusted, and the dev-only ?country is ignored', async () => {
    vi.stubEnv('VERCEL', '');
    const { out, res } = harness();
    await handler({ method: 'GET', query: { country: 'ES', fallback: 'US' }, headers: { 'x-vercel-ip-country': 'ES' } }, res);
    expect(out.body).toMatchObject({ country: 'CA', currency: 'CAD', source: 'default' });
  });

  test('returns CAD for Canada without caching publicly', async () => {
    const { out, res } = harness();
    await handler({ method: 'GET', query: { region: 'CA' }, headers: {} }, res);
    expect(out.status).toBe(200);
    expect(out.body).toMatchObject({ country: 'CA', currency: 'CAD', rate: 1 });
    expect(out.headers['Cache-Control']).toBe('private, no-store');
  });
});
