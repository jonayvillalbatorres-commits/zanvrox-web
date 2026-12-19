// Per-language approved copy files (src/commercial/data/locales/<code>.json).
const approvedCopy = Object.fromEntries(
  Object.entries(import.meta.glob('./data/locales/*.json', { eager: true })).map(([path, module]) => [
    path.match(/([a-z]+)\.json$/)[1],
    module.default.fichas,
  ])
);
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { loadContent } from '../content';
import { LanguageProvider, useLanguage } from '../contexts/LanguageContext';
import { useLocalization } from '../corporate/useLocalization';
import { TrialForm } from '../corporate/components/Forms';
import { loadCorporateCopy } from '../corporate/i18n';
import { validateDemoInput } from '../server/demo/demoContract';
import { createDemoAccessHandler } from '../server/demo/demoRuntime';
import { clearRateCache, localize, isValidLocalization } from '../utils/localization';
import { COMMERCIAL_PRICES } from './prices';
import { ERP_PLANS, WORKFORCE_PLANS } from '../commercial-config';
import { Plans } from './ProductCommercialPage';
import { getContactDemoContext } from '../utils/contactDemo';
function Probe() {
  const lang = useLanguage();
  const loc = useLocalization();
  return (
    <>
      <p data-testid="locale">{lang.language}</p>
      <p data-testid="currency">{loc.currency}</p>
      <p data-testid="money">{loc.money(19.99)}</p>
      <p data-testid="ready">{String(!loc.loading)}</p>
      <button onClick={() => loc.setOverride('MX')}>Mexico</button>
      <button onClick={() => loc.setOverride('')}>Automatic</button>
      <button onClick={() => lang.setLanguage('fr')}>French</button>
    </>
  );
}
let country = 'CA';
beforeEach(() => {
  country = 'CA';
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['es-CA']);
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('es-CA');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url) => {
      const region = new URL(url, 'http://localhost').searchParams.get('region') || country;
      const currencies = { CA: 'CAD', MX: 'MXN', ES: 'EUR', US: 'USD', BR: 'BRL' };
      return {
        ok: true,
        json: async () => ({
          country: region,
          currency: currencies[region],
          rate: { CA: 1, MX: 13, ES: 0.65, US: 0.7, BR: 3 }[region],
          date: region === 'CA' ? null : new Date().toISOString().slice(0, 10),
          fallback: false,
          source: 'ip',
        }),
      };
    })
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  clearRateCache();
});
const probe = () =>
  render(
    <LanguageProvider>
      <Probe />
    </LanguageProvider>
  );
test.each(['erp', 'workforce'])('%s annual prices save two months and only ERP has sales links', async (product) => {
  vi.stubEnv('VITE_ERP_TRIAL_ENABLED', 'false');
  const { container } = render(
    <LanguageProvider>
      <MemoryRouter><Plans product={product} /></MemoryRouter>
    </LanguageProvider>
  );
  await waitFor(() => expect(container.querySelectorAll('[data-plan]')).toHaveLength(4));
  const toggles = container.querySelectorAll('.billing-options button');
  await userEvent.click(toggles[1]);
  for (const { slug, monthlyCad, annualCad, afterCad } of COMMERCIAL_PRICES[product]) {
    const card = container.querySelector(`[data-plan="${slug}"]`);
    if (monthlyCad !== null) {
      expect(annualCad).toBe(Math.round(monthlyCad * 100) * 10 / 100);
      expect(card.querySelector('[data-price]')).toHaveAttribute('data-price', String(annualCad));
      if (afterCad) expect(card.querySelector('[data-after]')).toHaveAttribute('data-after', String(afterCad * 10));
    }
    if (product === 'workforce') {
      expect(card.querySelector('a,button')).toBeNull();
      continue;
    }
    if (monthlyCad !== null) expect(card.querySelector('button.purchase-paused')).toBeDisabled();
    expect(card.querySelector('a[href*="stripe"],a[href*="subscribe"],a[href*="trial=1"]')).toBeNull();
    const url = new URL(card.querySelector('a.commercial-button').href);
    expect(url.pathname).toBe('/contact');
    expect(url.hash).toBe('#selected-plan');
    expect(getContactDemoContext(url.search)).toMatchObject({
      plan: slug, billing: 'annual', promo: monthlyCad === null ? '' : 'erp-annual-2-months-free',
    });
    expect(Boolean(card.querySelector('a[href$="#tour"]'))).toBe(monthlyCad !== null);
  }
  await userEvent.click(toggles[0]);
  expect(container.querySelector('[data-price]').dataset.price).toBe(String(COMMERCIAL_PRICES[product][0].monthlyCad));
});

describe('shared presentation preferences', () => {
  test('Spanish in Canada preserves exact cents and does not store an automatic language', async () => {
    probe();
    await screen.findByText('true');
    expect(screen.getByTestId('locale')).toHaveTextContent('es');
    expect(screen.getByTestId('money')).toHaveTextContent(/19,99\s*CAD/);
    expect(localStorage.getItem('zanvrox-web-language')).toBeNull();
  });
  test('manual region, automatic reset and a language-only change remain independent', async () => {
    probe();
    await screen.findByText('true');
    await userEvent.click(screen.getByText('Mexico'));
    await waitFor(() => expect(screen.getByTestId('currency')).toHaveTextContent('MXN'));
    // 19.99 CAD × 13 = 259.87 MXN → commercial price 259 (no decimals, ends in 9).
    expect(screen.getByTestId('money')).toHaveTextContent(/^259\s*MXN$/);
    await userEvent.click(screen.getByText('French'));
    expect(screen.getByTestId('currency')).toHaveTextContent('MXN');
    await userEvent.click(screen.getByText('Automatic'));
    await waitFor(() => expect(screen.getByTestId('currency')).toHaveTextContent('CAD'));
    expect(localStorage.getItem('zx-corp-region')).toBeNull();
  });
  test('valid URL language wins over storage, without overriding country', async () => {
    country = 'US';
    window.history.replaceState(null, '', '/?lang=pt');
    localStorage.setItem('zanvrox-web-language', 'fr');
    probe();
    await screen.findByText('true');
    expect(screen.getByTestId('locale')).toHaveTextContent('pt');
    expect(screen.getByTestId('currency')).toHaveTextContent('USD');
  });
  test('first supported browser language wins and fil is normalized', async () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ja-JP', 'fil-PH', 'en-CA']);
    probe();
    await screen.findByText('true');
    expect(screen.getByTestId('locale')).toHaveTextContent('tl');
    expect(document.documentElement.lang).toBe('fil');
  });
  test('unsupported browser language uses the detected country only as last language fallback', async () => {
    country = 'BR';
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ja-JP']);
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ja-JP');
    probe();
    await waitFor(() => expect(screen.getByTestId('locale')).toHaveTextContent('pt'));
    expect(localStorage.getItem('zanvrox-web-language')).toBeNull();
  });
  test('transport failure always exposes original CAD, never a fabricated rate', async () => {
    fetch.mockRejectedValue(new Error('offline'));
    probe();
    await screen.findByText('true');
    expect(screen.getByTestId('currency')).toHaveTextContent('CAD');
    expect(screen.getByTestId('money')).toHaveTextContent(/19,99\s*CAD/);
  });
});
describe('approved catalogue and request boundaries', () => {
  test('public monthly prices match the billing catalogue through renewal', () => {
    for (const [product, plans] of Object.entries({ erp: ERP_PLANS, workforce: WORKFORCE_PLANS })) {
      for (const plan of Object.values(plans)) {
        if (plan.pricingKind !== 'fixed') continue;
        const offer = COMMERCIAL_PRICES[product].find(({ slug }) => slug === plan.slug);
        expect(offer.monthlyCad).toBe(plan.monthlyCad);
        if (product === 'erp') {
          expect(plan.introMonths).toBe(12);
          expect(offer.afterCad).toBe(plan.afterCad);
          expect(plan.afterAnnualCad).toBe(plan.afterCad * 10);
        }
      }
    }
    expect(COMMERCIAL_PRICES.erp.map((p) => [p.monthlyCad, p.afterCad])).toEqual([
      [49, 59],
      [99, 129],
      [189, 249],
      [null, null],
    ]);
    expect(COMMERCIAL_PRICES.workforce.map((p) => p.monthlyCad)).toEqual([
      19.99,
      39.99,
      69.99,
      null,
    ]);
  });
  test.each(['Both', 'both', 'Vyralzo', 'GloryLeap'])(
    'rejects unsupported request %s',
    (product) => {
      expect(validateDemoInput({ product }).errors.product).toBe('invalid');
    }
  );
  test('fixed product route cannot request the other application', async () => {
    const request = vi.fn();
    const handler = createDemoAccessHandler(() => ({
      config: { allowedOrigins: ['http://localhost'] },
      service: { request },
    }));
    const res = { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn() };
    await handler(
      {
        method: 'POST',
        headers: {
          origin: 'http://localhost',
          referer: 'http://localhost/workforce',
          'content-type': 'application/json',
        },
        body: { action: 'request', request: { product: 'ERP' } },
      },
      res
    );
    expect(res.status).toHaveBeenCalledWith(400);
    expect(request).not.toHaveBeenCalled();
  });
  test('isolated enabled form prevents duplicate submissions and uses its fixed product', async () => {
    const copy = await loadCorporateCopy('en');
    fetch.mockImplementation(async (url) => ({
      ok: true,
      json: async () =>
        url === '/api/demo-access'
          ? { ok: true, status: 'accepted' }
          : { country: 'CA', currency: 'CAD', rate: 1, fallback: false },
    }));
    render(
      <MemoryRouter>
        <TrialForm copy={copy} product="ERP" language="en" fixedProduct available />
      </MemoryRouter>
    );
    await userEvent.type(screen.getByRole('textbox'), 'demo@example.invalid');
    await userEvent.dblClick(screen.getByRole('button'));
    await waitFor(() =>
      expect(fetch.mock.calls.filter(([u]) => u === '/api/demo-access')).toHaveLength(1)
    );
    expect(
      JSON.parse(fetch.mock.calls.find(([u]) => u === '/api/demo-access')[1].body).request.product
    ).toBe('ERP');
  });
  test('rate cache coalesces FX without sharing visitor country/source', async () => {
    const date = new Date().toISOString().slice(0, 10);
    const provider = vi.fn(async () => ({
      ok: true,
      json: async () => ({ base: 'CAD', quote: 'EUR', rate: 0.65, date }),
    }));
    const [a, b] = await Promise.all([
      localize({ geo: 'ES' }, provider),
      localize({ override: 'DE' }, provider),
    ]);
    expect(provider).toHaveBeenCalledTimes(1);
    expect([a.country, a.source, b.country, b.source]).toEqual(['ES', 'ip', 'DE', 'manual']);
    expect(isValidLocalization({ ...a, date: null })).toBe(false);
    expect(isValidLocalization({ ...a, currency: 'CAD', rate: 0.65, fallback: true })).toBe(false);
  });
});

describe('preference provenance and race recovery', () => {
  test('automatic language arriving from another commercial host clears its old manual preference', async () => {
    localStorage.setItem('zanvrox-web-language', 'fr');
    window.history.replaceState(null, '', '/?lang=es&langMode=auto');
    probe();
    await screen.findByText('true');
    expect(screen.getByTestId('locale')).toHaveTextContent('es');
    expect(localStorage.getItem('zanvrox-web-language')).toBeNull();
  });
  test('a slow old country result cannot replace the new automatic currency', async () => {
    let finishMexico;
    const normal = fetch.getMockImplementation();
    fetch.mockImplementation((url) =>
      new URL(url, 'http://localhost').searchParams.get('region') === 'MX'
        ? new Promise((resolve) => {
            finishMexico = resolve;
          })
        : normal(url)
    );
    probe();
    await screen.findByText('true');
    await userEvent.click(screen.getByText('Mexico'));
    await userEvent.click(screen.getByText('Automatic'));
    await waitFor(() => expect(screen.getByTestId('currency')).toHaveTextContent('CAD'));
    finishMexico({
      ok: true,
      json: async () => ({
        country: 'MX',
        currency: 'MXN',
        rate: 13,
        date: new Date().toISOString().slice(0, 10),
        fallback: false,
      }),
    });
    await waitFor(() => expect(screen.getByTestId('ready')).toHaveTextContent('true'));
    expect(screen.getByTestId('currency')).toHaveTextContent('CAD');
  });
});

describe('approved product locale coverage', () => {
  test.each(['en', 'es', 'fr', 'de', 'pt', 'zh', 'ar', 'pa', 'tl'])(
    '%s contains the complete approved product UI and all tour captions',
    (language) => {
      const c = approvedCopy[language];
      expect(Object.keys(c.ui).sort()).toEqual(Object.keys(approvedCopy.en.ui).sort());
      for (const product of ['erp', 'workforce']) {
        expect(Object.keys(c[product].screens).sort()).toEqual(
          Object.keys(approvedCopy.en[product].screens).sort()
        );
        expect(c[product].topics.length).toBe(approvedCopy.en[product].topics.length);
        for (const screen of Object.values(c[product].screens)) {
          expect(screen.caption.trim()).not.toBe('');
          expect(screen.purpose.trim()).not.toBe('');
        }
        if (language !== 'en')
          expect(c[product].hero.lead).not.toBe(approvedCopy.en[product].hero.lead);
      }
    }
  );
});

test.each(['de', 'pt'])(
  'preserves translated secondary product pages and form contracts in %s',
  async (language) => {
    const c = await loadContent(language);
    expect(c.pages.workforceBeta.heroTitle).not.toBe(
      (await loadContent('en')).pages.workforceBeta.heroTitle
    );
    expect(JSON.stringify(c.pages.workforceBeta.form)).not.toContain(
      'Enter a valid business email.'
    );
    expect(c.pages.workforceRestaurants.heroTitle).not.toBe(
      (await loadContent('en')).pages.workforceRestaurants.heroTitle
    );
  }
);

test.each(['erp', 'workforce'])('trial flag only links eligible ERP plans for %s', async product => {
  vi.stubEnv('VITE_ERP_TRIAL_ENABLED', 'true');
  try {
    const { container } = render(<LanguageProvider><MemoryRouter><Plans product={product} /></MemoryRouter></LanguageProvider>);
    await waitFor(() => expect(container.querySelectorAll('[data-plan]')).toHaveLength(4));
    for (const period of ['monthly', 'annual']) {
      if (period === 'annual') await userEvent.click(container.querySelectorAll('.billing-options button')[1]);
      const links = [...container.querySelectorAll('a[href*="trial=1"]')];
      expect(links).toHaveLength(product === 'erp' ? 3 : 0);
      for (const link of links) {
        const url = new URL(link.href);
        expect(url.pathname).toBe('/erp/subscription');
        expect(url.searchParams.get('plan')).toBe(link.closest('article').dataset.plan);
        expect(url.searchParams.get('period')).toBe(period);
      }
      expect(container.querySelector('[data-plan="enterprise"] a[href*="trial=1"]')).toBeNull();
    }
  } finally {
    vi.unstubAllEnvs();
  }
});
