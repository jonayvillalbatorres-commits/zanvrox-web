// Phase 06: final domain architecture (zanvrox.com / erp. / workforce.; app. untouched).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { vi } from 'vitest';
import { canonicalUrl, hostRedirect, originFor, siteOfHost, sitemapPaths } from './siteHosts';

describe('host map', () => {
  test('recognizes the four hosts; app. is never a site of this build', () => {
    expect(['zanvrox.com', 'www.zanvrox.com', 'localhost', 'erp.zanvrox.com', 'workforce.localhost', 'app.zanvrox.com'].map(siteOfHost)).toEqual([
      'corporate',
      'corporate',
      'corporate',
      'erp',
      'workforce',
      'app',
    ]);
  });

  test('sibling origins work in production and on *.localhost', () => {
    expect(originFor('erp', { hostname: 'zanvrox.com', protocol: 'https:', port: '' })).toBe('https://erp.zanvrox.com');
    expect(originFor('corporate', { hostname: 'workforce.localhost', protocol: 'http:', port: '5173' })).toBe('http://localhost:5173');
    expect(originFor('workforce', { hostname: 'erp.localhost', protocol: 'http:', port: '5173' })).toBe('http://workforce.localhost:5173');
  });

  test('before launch nothing moves: no redirects on zanvrox.com, canonical stays there', () => {
    expect(hostRedirect('/erp/pricing', { site: 'corporate', live: false })).toBeNull();
    expect(canonicalUrl('/erp/pricing', { live: false })).toBe('https://zanvrox.com/erp/pricing');
    expect(canonicalUrl('/pricing', { site: 'workforce', live: false })).toBe('https://zanvrox.com/workforce/pricing');
  });

  test('after launch: long paths move to the product hosts with short paths', () => {
    const live = { site: 'corporate', live: true, location: { hostname: 'zanvrox.com', protocol: 'https:', port: '' } };
    expect(hostRedirect('/erp', live)).toBe('https://erp.zanvrox.com/product');
    expect(hostRedirect('/erp/overview', live)).toBe('https://erp.zanvrox.com/');
    expect(hostRedirect('/workforce/pricing/', live)).toBe('https://workforce.zanvrox.com/pricing');
    expect(canonicalUrl('/erp/pricing', { live: true })).toBe('https://erp.zanvrox.com/pricing');
    expect(canonicalUrl('/pricing', { site: 'erp', live: true })).toBe('https://erp.zanvrox.com/pricing');
  });

  test('legal and shared links are preserved on every host and canonical on zanvrox.com', () => {
    for (const site of ['corporate', 'erp', 'workforce']) {
      for (const path of ['/legal/privacy', '/legal/terms', '/account-deletion', '/contact']) {
        expect(hostRedirect(path, { site, live: true })).toBeNull();
        expect(canonicalUrl(path, { site, live: true })).toBe(`https://zanvrox.com${path}`);
      }
    }
  });

  test('product hosts shorten their own long paths and hand the other product over', () => {
    const erp = { site: 'erp', live: true, location: { hostname: 'erp.zanvrox.com', protocol: 'https:', port: '' } };
    expect(hostRedirect('/erp/pricing', erp)).toBe('/pricing');
    expect(hostRedirect('/workforce', erp)).toBe('https://workforce.zanvrox.com/');
    expect(hostRedirect('/workforce', { ...erp, live: false })).toBeNull();
  });

  test('per-host sitemaps list only the pages each host owns', () => {
    expect(sitemapPaths('erp')).toEqual(['/', '/product', '/pricing']);
    expect(sitemapPaths('workforce')).toEqual(['/', '/restaurants', '/beta', '/pricing']);
    expect(sitemapPaths('corporate')).toContain('/legal/privacy');
    expect(sitemapPaths('corporate').some((p) => p.startsWith('/erp'))).toBe(false);
  });

  test('generated sitemap and robots files are up to date', () => {
    expect(() => execFileSync(process.execPath, ['scripts/seo/build-sitemaps.mjs', '--check'], { stdio: 'pipe' })).not.toThrow();
  });

  test('launch config (301s + per-host rewrites) is generated from the host map and never touches app.', () => {
    expect(() => execFileSync(process.execPath, ['scripts/seo/build-launch-config.mjs', '--check'], { stdio: 'pipe' })).not.toThrow();
    const launch = readFileSync('docs/launch/vercel.launch.json', 'utf8');
    expect(launch).not.toContain('app.zanvrox.com');
    const { redirects } = JSON.parse(launch);
    expect(redirects).toContainEqual({ source: '/erp/pricing', has: [{ type: 'host', value: 'zanvrox.com' }], destination: 'https://erp.zanvrox.com/pricing', permanent: true });
    expect(redirects.every((r) => r.permanent && !r.source.startsWith('/legal'))).toBe(true);
  });
});

describe('routing per host (rendered)', () => {
  const Where = () => <output data-testid="path">{useLocation().pathname}</output>;
  const renderOn = async (hostname, path) => {
    vi.stubGlobal('location', { ...window.location, hostname, protocol: 'http:', port: '', search: '', hash: '', replace: vi.fn() });
    vi.resetModules();
    const { default: App } = await import('../App');
    const { LanguageProvider } = await import('../contexts/LanguageContext');
    window.localStorage.setItem('zanvrox-web-language', 'en');
    return render(
      <LanguageProvider>
        <MemoryRouter initialEntries={[path]}>
          <App />
          <Where />
        </MemoryRouter>
      </LanguageProvider>
    );
  };
  afterEach(() => vi.unstubAllGlobals());

  test('erp. host: / is the ERP home, /erp/pricing becomes /pricing', async () => {
    await renderOn('erp.localhost', '/erp/pricing');
    await waitFor(() => expect(screen.getByTestId('path').textContent).toBe('/pricing'), { timeout: 5000 });
  });

  test('workforce. host: /workforce/beta becomes /beta; legal pages render in place', async () => {
    await renderOn('workforce.localhost', '/workforce/beta');
    await waitFor(() => expect(screen.getByTestId('path').textContent).toBe('/beta'), { timeout: 5000 });
  });

  test('workforce. host keeps /legal/privacy', async () => {
    await renderOn('workforce.localhost', '/legal/privacy');
    expect(await screen.findByRole('heading', { level: 1, name: /Privacy Policy/ }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByTestId('path').textContent).toBe('/legal/privacy');
  });
});
