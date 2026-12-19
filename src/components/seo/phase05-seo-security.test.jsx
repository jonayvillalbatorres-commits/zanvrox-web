// Phase 05: SEO (hreflang, canonical, robots, sitemap, schema) and security
// headers. Static files are read from disk so the deployed config is tested.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { LanguageProvider } from '../../contexts/LanguageContext';
import CorporateHomePage from '../../corporate/CorporateHomePage';
import DemoStartPage from '../../corporate/DemoStartPage';
import SeoManager from './SeoManager';
import { PRODUCT_PAGE_LANGUAGES, buildAlternates, languageUrl, pageLanguages } from './seoLinks';

// Vitest runs from the project root.
const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const alternates = () =>
  Object.fromEntries([...document.head.querySelectorAll('link[data-zx-hreflang="true"]')].map((l) => [l.getAttribute('hreflang'), l.getAttribute('href')]));
const canonical = () => document.head.querySelector('link[rel="canonical"]')?.getAttribute('href');
const robots = () => document.head.querySelector('meta[name="robots"]')?.getAttribute('content');

const renderAt = (path, element, language = 'en') => {
  window.localStorage.setItem('zanvrox-web-language', language);
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[path]}>{element}</MemoryRouter>
    </LanguageProvider>
  );
};

describe('hreflang and canonical helpers', () => {
  test('product pages list all nine approved languages; English is the x-default URL', () => {
    const list = buildAlternates('https://zanvrox.com/erp');
    expect(list.map((a) => a.hrefLang)).toEqual(['en-CA','es','fr-CA','de','pt','zh-CN','ar','pa','fil','x-default']);
    expect(list[0].href).toBe('https://zanvrox.com/erp');
    expect(list[2].href).toBe('https://zanvrox.com/erp?lang=fr');
    expect(PRODUCT_PAGE_LANGUAGES).toContain('de');
    expect(languageUrl('https://zanvrox.com/x?a=1', 'pt')).toBe('https://zanvrox.com/x?a=1&lang=pt');
  });
});

describe('corporate home SEO', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  });
  afterEach(() => vi.restoreAllMocks());

  test('nine languages including de/pt, self-referencing canonical, organization schema', async () => {
    renderAt('/', <CorporateHomePage />, 'de');
    await waitFor(() => expect(alternates()['de']).toBe('https://zanvrox.com/?lang=de'));
    expect(Object.keys(alternates())).toEqual(['en-CA', 'es', 'fr-CA', 'de', 'pt', 'zh-CN', 'ar', 'pa', 'fil', 'x-default']);
    expect(canonical()).toBe('https://zanvrox.com/?lang=de');
    expect(document.head.querySelector('meta[property="og:locale"]').getAttribute('content')).toBe('de_DE');
    const schemas = [...document.head.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.text));
    expect(schemas.map((s) => s['@type'])).toEqual(['Organization', 'WebSite', 'SoftwareApplication', 'SoftwareApplication']);
    expect(schemas[0]).toMatchObject({ name: 'ZANVROX Technologies', url: 'https://zanvrox.com' });
    expect(schemas[1].inLanguage).toHaveLength(9);
    expect(schemas[2]).toMatchObject({ name: 'ZANVROX ERP', offers: { priceCurrency: 'CAD', lowPrice: 49, highPrice: 189 } });
    expect(schemas[3]).toMatchObject({ name: 'ZANVROX Workforce', operatingSystem: 'Web, Android, iOS', offers: { priceCurrency: 'CAD', lowPrice: 19.99, highPrice: 69.99 } });
    expect(schemas[3].sameAs).toEqual([
      'https://apps.apple.com/ca/app/zanvrox-workforce/id6841145650',
      'https://play.google.com/store/apps/details?id=com.zanvrox.workforce',
    ]);
    for (const product of schemas.slice(2)) expect(product.publisher['@id']).toBe(schemas[0]['@id']);
    // Preview stays out of search engines until launch.
    expect(robots()).toBe('noindex, nofollow');
  });

  test('a ?lang= link sets the language once; the selector can still change it', async () => {
    renderAt('/?lang=fr', <CorporateHomePage />, 'en');
    await waitFor(() => expect(document.documentElement.lang).toBe('fr-CA'));
    const [selector] = screen.getAllByRole('combobox', { name: /langue|language/i });
    await userEvent.selectOptions(selector, 'es');
    await waitFor(() => expect(document.documentElement.lang).toBe('es'));
    expect(canonical()).toBe('https://zanvrox.com/?lang=es');
  });

  test('English canonical is the plain URL', async () => {
    renderAt('/', <CorporateHomePage />, 'en');
    await waitFor(() => expect(canonical()).toBe('https://zanvrox.com/'));
  });
});

describe('/demo/start is never indexed', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
  });

  test('noindex, no hreflang alternates', async () => {
    window.history.replaceState(null, '', '/demo/start');
    renderAt('/demo/start', <DemoStartPage />);
    await waitFor(() => expect(robots()).toBe('noindex, nofollow'));
    expect(Object.keys(alternates())).toHaveLength(0);
  });
});

describe('page languages', () => {
  test('the ERP detail page and shared pages have seven languages; product pages nine', () => {
    expect(pageLanguages('/erp')).not.toContain('de');
    expect(pageLanguages('/legal/privacy')).toHaveLength(7);
    for (const path of ['/', '/pricing', '/erp/overview', '/erp/pricing', '/workforce', '/workforce/beta']) expect(pageLanguages(path)).toHaveLength(9);
  });

  test('a page without German copy is announced as English (canonical and <html lang>)', async () => {
    renderAt('/resources', <SeoManager meta={{ title: 'Resources', description: 'x', path: '/resources' }} />, 'de');
    await waitFor(() => expect(canonical()).toBe('https://zanvrox.com/resources'));
    expect(document.documentElement.lang).toBe('en-CA');
    expect(alternates().de).toBeUndefined();
  });
});

describe('static SEO files', () => {
  test('robots.txt keeps API and demo links out; sitemap lists each page in the languages it has', () => {
    const robotsTxt = read('public/robots/corporate.txt');
    expect(robotsTxt).toMatch(/^Disallow: \/api\/$/m);
    expect(robotsTxt).toMatch(/^Disallow: \/demo\/$/m);
    const sitemap = read('scripts/seo/single-host.xml');
    const entry = (path) => sitemap.split('<url>').find((u) => u.includes(`<loc>https://zanvrox.com${path}</loc>`)) || '';
    const count = (path) => (entry(path).match(/hreflang="/g) || []).length;
    expect(count('/')).toBe(10); // 9 languages + x-default
    expect(count('/erp/overview')).toBe(10);
    expect(count('/workforce')).toBe(10);
    expect(count('/erp')).toBe(8); // ERP detail page: 7 languages + x-default (no DE/PT copy)
    expect(entry('/erp')).not.toContain('hreflang="de"');
    expect(count('/legal/privacy')).toBe(8);
    expect(sitemap).not.toContain('/demo/');
    expect(sitemap).not.toContain('/vyralzo');
    expect(sitemap).not.toContain('/gloryleap');
  });

  test('index.html describes the corporate site, not the ERP', () => {
    const html = read('index.html');
    expect(html).toContain('<title>ZANVROX Technologies');
    expect(html).not.toContain('industry-agnostic ERP');
  });
});

describe('security headers', () => {
  const vercel = JSON.parse(read('vercel.json'));
  // The site-wide rule covers every path except the isolated prototype documents, which get their own CSP.
  const ruleFor = (source) => Object.fromEntries(vercel.headers.find((h) => h.source === source).headers.map((h) => [h.key, h.value]));
  const all = ruleFor('/((?!prototypes/).*)');
  const prototype = ruleFor('/prototypes/(.*)');

  test('CSP has no unused third parties and blocks framing, objects and inline scripts', () => {
    const csp = all['Content-Security-Policy'];
    expect(csp).not.toContain('flagcdn');
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toMatch(/script-src 'self' https:\/\/connect\.facebook\.net https:\/\/www\.googletagmanager\.com;/);
    expect(csp.match(/script-src[^;]*/)[0]).not.toContain('unsafe');
    expect(csp).not.toContain('*.supabase.co');
    expect(all['Cross-Origin-Opener-Policy']).toBe('same-origin');
    expect(all['Permissions-Policy']).toContain('payment=()');
  });

  test('the static-host _headers file matches vercel.json', () => {
    const headersFile = read('public/_headers');
    for (const [key, value] of Object.entries(all)) expect(headersFile).toContain(`${key}: ${value}`);
    const prototypeBlock = headersFile.slice(headersFile.indexOf('/prototypes/*'));
    expect(prototypeBlock).toContain('! Content-Security-Policy');
    for (const key of ['Content-Security-Policy', 'X-Frame-Options', 'Referrer-Policy', 'X-Robots-Tag']) {
      expect(prototypeBlock).toContain(`${key}: ${prototype[key]}`);
    }
  });

  test('only Google Tag Manager and GA4 hosts are added for measurement', () => {
    const hosts = (directive) => all['Content-Security-Policy'].match(new RegExp(`${directive} ([^;]*)`))[1].split(' ');
    const google = (directive) => hosts(directive).filter((h) => /google/.test(h));
    expect(google('script-src')).toEqual(['https://www.googletagmanager.com']);
    expect(google('img-src')).toEqual(['https://www.googletagmanager.com', 'https://*.google-analytics.com']);
    expect(google('connect-src')).toEqual(['https://www.googletagmanager.com', 'https://*.google-analytics.com', 'https://*.analytics.google.com']);
  });

  test('the prototype document is sandboxed, offline and frameable only by this site', () => {
    const csp = prototype['Content-Security-Policy'];
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("connect-src 'none'");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).toMatch(/sandbox allow-scripts[^;]*$/);
    expect(csp).not.toContain('allow-same-origin');
    expect(prototype['X-Frame-Options']).toBe('SAMEORIGIN');
    expect(prototype['X-Robots-Tag']).toBe('noindex');
  });

  test('the generated prototype file is up to date', () => {
    expect(() => execFileSync(process.execPath, ['scripts/prototypes/build-gloryleap.mjs', '--check'], { stdio: 'pipe' })).not.toThrow();
  });

  test('hashed assets are cached immutably', () => {
    const assets = vercel.headers.find((h) => h.source === '/assets/(.*)');
    expect(assets.headers[0].value).toContain('immutable');
  });
});
