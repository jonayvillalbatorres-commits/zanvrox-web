// Workforce store buttons: official listings, nine languages, measured as store_link_click.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { installTagManager, resetTagManagerForTests } from '../utils/tagManager';
import { MemoryRouter } from 'react-router';
import { LanguageProvider } from '../contexts/LanguageContext';
import ProductCommercialPage, { ProductPricingPage } from './ProductCommercialPage';
import StoreButtons from './StoreButtons';
import { storeCopy } from './storeCopy';

const LANGUAGES = ['en', 'es', 'fr', 'de', 'pt', 'zh', 'ar', 'pa', 'tl'];

describe('StoreButtons', () => {
  beforeEach(() => {
    delete window.dataLayer;
    resetTagManagerForTests();
  });
  afterEach(() => resetTagManagerForTests());

  test('links to the App Store and Google Play listings in a new tab', () => {
    render(<StoreButtons language="es" showTitle />);
    const appStore = screen.getByRole('link', { name: 'Descargar en App Store' });
    const googlePlay = screen.getByRole('link', { name: 'Disponible en Google Play' });
    expect(appStore).toHaveAttribute('href', 'https://apps.apple.com/ca/app/zanvrox-workforce/id6841145650');
    expect(googlePlay).toHaveAttribute('href', 'https://play.google.com/store/apps/details?id=com.zanvrox.workforce');
    for (const link of [appStore, googlePlay]) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    expect(screen.getByRole('group', { name: 'Descarga la app de ZANVROX Workforce' })).toBeInTheDocument();
  });

  test('App Store is the official badge in the active language, English as fallback', () => {
    const { unmount } = render(<StoreButtons language="fr" />);
    const badge = screen.getByRole('img', { name: storeCopy('fr')[1] });
    expect(badge).toHaveAttribute('src', '/badges/app-store-fr.svg');
    expect(badge).toHaveAttribute('height', '44');
    unmount();
    render(<StoreButtons language="xx" />);
    expect(screen.getByRole('img', { name: storeCopy('en')[1] })).toHaveAttribute('src', '/badges/app-store-en.svg');
  });

  test('every site language has its official App Store badge file', () => {
    for (const code of LANGUAGES) {
      expect(existsSync(resolve(process.cwd(), `public/badges/app-store-${code}.svg`))).toBe(true);
    }
  });

  test('Google Play uses the supplied badge with localized alternative text', () => {
    render(<StoreButtons language="es" />);
    const googlePlay = screen.getByRole('link', { name: 'Disponible en Google Play' });
    const image = googlePlay.querySelector('img');
    expect(image).toHaveAttribute('src', '/badges/google-play-en.png');
    expect(image).toHaveAttribute('height', '44');
    expect(existsSync(resolve(process.cwd(), 'public/badges/google-play-en.png'))).toBe(true);
  });

  test('every site language has its own labels', () => {
    for (const code of LANGUAGES) {
      const [title, appStore, googlePlay] = storeCopy(code);
      expect(title).toContain('ZANVROX Workforce');
      expect(appStore).toContain('App Store');
      expect(googlePlay).toContain('Google Play');
      if (code !== 'en') expect([appStore, googlePlay]).not.toEqual(storeCopy('en').slice(1));
    }
  });

  test('a click pushes store_link_click with the store', () => {
    installTagManager({ id: 'GTM-WB23W4ZM', loadScript: vi.fn() });
    render(<StoreButtons language="en" />);
    for (const link of screen.getAllByRole('link')) {
      link.addEventListener('click', (event) => event.preventDefault());
      link.click();
    }
    expect(window.dataLayer.filter((e) => e.event === 'store_link_click').map((e) => e.store)).toEqual(['app_store', 'google_play']);
  });

  test('each Workforce page shows exactly one App Store badge (Apple: one per layout)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })));
    try {
      for (const [ui, path] of [
        [<ProductCommercialPage product="workforce" />, '/workforce'],
        [<ProductPricingPage product="workforce" />, '/workforce/pricing'],
      ]) {
        const { unmount } = render(
          <LanguageProvider>
            <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
          </LanguageProvider>
        );
        await screen.findAllByRole('link', { name: /Google Play/ });
        expect(document.querySelectorAll('img[src^="/badges/app-store-"]')).toHaveLength(1);
        expect(document.querySelectorAll('a[data-store="google_play"]')).toHaveLength(1);
        unmount();
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
