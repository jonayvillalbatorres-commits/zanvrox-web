import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { LanguageProvider } from '../contexts/LanguageContext';
import CorporateHomePage from './CorporateHomePage';
import { PRODUCT_LOGOS } from '../commercial/copy';
import { PRODUCT_SITES } from './config';

const renderPage = () =>
  render(
    <LanguageProvider>
      <MemoryRouter initialEntries={['/']}>
        <CorporateHomePage />
      </MemoryRouter>
    </LanguageProvider>
  );

describe('ZANVROX Technologies corporate home (V7)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('zanvrox-web-language', 'en');
    // Localization endpoint unavailable in tests → transparent CAD fallback.
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  });
  afterEach(() => vi.restoreAllMocks());

  test('renders every V7 section and the main navigation', async () => {
    const { container } = renderPage();
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Technology built around your business.');
    for (const id of ['studio', 'pricing', 'products', 'work', 'trial', 'process', 'managed', 'ownership', 'launch', 'terms', 'about', 'faq', 'quote']) {
      expect(container.querySelector(`#${id}`)).not.toBeNull();
    }
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(within(nav).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '#products', '#studio', '#pricing', '#managed', '#work', '#process', '#about',
    ]);
  });

  test('shows approved Studio prices in CAD when conversion is unavailable', async () => {
    renderPage();
    const landing = await screen.findByTestId('price-landing');
    await waitFor(() => expect(landing).toHaveTextContent(/CAD\s?299/));
    expect(landing).toHaveTextContent(/CAD\s?599/);
    expect(landing).toHaveTextContent(/CAD\s?29\/mo/);
    expect(screen.getByTestId('price-ai')).toHaveTextContent('Custom quote');
  });

  test('language selector uses names, not flags, and offers nine languages', async () => {
    const { container } = renderPage();
    const select = await screen.findByRole('combobox', { name: 'Language' });
    expect(within(select).getAllByRole('option')).toHaveLength(9);
    expect(container.querySelector('img[src*="flag"]')).toBeNull();
  });

  test('switching language translates the page', async () => {
    renderPage();
    const select = await screen.findByRole('combobox', { name: 'Language' });
    await userEvent.selectOptions(select, 'es');
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Tecnología creada para tu negocio.');
  });

  const fillQuote = async (form) => {
    await userEvent.type(within(form).getByRole('textbox', { name: /Email address/ }), 'test@example.com');
    await userEvent.type(within(form).getByRole('textbox', { name: /Tell us about your idea/ }), 'A booking app for a small clinic');
    await userEvent.click(within(form).getByRole('checkbox'));
  };

  test('quote form sends the request to the server and shows the reference', async () => {
    const spy = vi.spyOn(Date, 'now');
    renderPage();
    globalThis.fetch.mockImplementation(async (url) => {
      if (String(url).startsWith('/api/quote-request')) {
        return { ok: true, status: 200, json: async () => ({ ok: true, reference: 'ZXQ-261204-ABCDEF', status: 'received' }) };
      }
      throw new Error('offline');
    });
    const form = (await screen.findByText('Send my free quote request →')).closest('form');
    expect(within(form).getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/legal/privacy');
    spy.mockReturnValue(1_000_000);
    await fillQuote(form);
    spy.mockReturnValue(1_010_000);
    await userEvent.click(within(form).getByRole('button', { name: /Send my free quote request/ }));
    await waitFor(() => expect(screen.getByTestId('quote-status')).toHaveTextContent('Reference: ZXQ-261204-ABCDEF'));
    const call = globalThis.fetch.mock.calls.find(([url]) => url === '/api/quote-request');
    const body = JSON.parse(call[1].body);
    expect(body.action).toBe('create');
    expect(body.request).toMatchObject({
      email: 'test@example.com',
      projectType: 'Not sure yet',
      privacyAccepted: true,
      language: 'en',
      currency: 'CAD',
      website: '',
      elapsedMs: 10000,
    });
    expect(body.request.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
  });

  test('quote form explains when the service is not available', async () => {
    renderPage();
    globalThis.fetch.mockImplementation(async (url) => {
      if (String(url).startsWith('/api/quote-request')) {
        return { ok: false, status: 503, json: async () => ({ ok: false, code: 'QUOTE_SERVICE_NOT_CONFIGURED' }) };
      }
      throw new Error('offline');
    });
    const form = (await screen.findByText('Send my free quote request →')).closest('form');
    await fillQuote(form);
    await userEvent.click(within(form).getByRole('button', { name: /Send my free quote request/ }));
    await waitFor(() => expect(screen.getByTestId('quote-status')).toHaveTextContent('temporarily unavailable'));
    expect(screen.getByTestId('quote-status')).toHaveClass('error');
  });

  test('price card "Get a free quote" preselects the project type', async () => {
    renderPage();
    const card = await screen.findByTestId('price-customErp');
    await userEvent.click(within(card).getByRole('link'));
    expect(screen.getByRole('combobox', { name: 'Project type' })).toHaveValue('Custom ERP');
  });

  test('each footer app name and its matching logo share the product link', async () => {
    renderPage();
    const footer = await screen.findByRole('contentinfo');
    for (const [key, name] of Object.entries({ erp: 'ZANVROX ERP', workforce: 'ZANVROX Workforce', vyralzo: 'Vyralzo', gloryleap: 'GloryLeap' })) {
      const link = within(footer).getByRole('link', { name });
      expect(link.href).toContain(PRODUCT_SITES[key]);
      expect(link.querySelector('img')).toHaveAttribute('src', PRODUCT_LOGOS[key]);
    }
  });

  test('Workforce links to stores in both sections and only ERP offers a demo', async () => {
    const { container } = renderPage();
    await screen.findByRole('heading', { level: 1 });
    const row = container.querySelector('#workforce-portfolio .wf-downloads');
    expect(row.querySelector('h3')).toHaveTextContent('ZANVROX Workforce');
    expect([...row.querySelectorAll('a')].map(a => a.dataset.store)).toEqual(['app_store', 'google_play']);
    const badges = [...container.querySelectorAll('#products .workforce [data-store] img')];
    expect(badges).toHaveLength(2);
    expect(badges.map(img => img.src)).toEqual([...row.querySelectorAll('[data-store] img')].map(img => img.src));
    const picker = container.querySelector('#trial select[name="trial-product"]');
    expect(picker).toHaveValue('ERP');
    expect(container.querySelector('#trial')).not.toHaveTextContent(/guided demo|support@/i);
    expect(container.querySelector('#trial')).toHaveTextContent('14 days');
    expect(container.querySelector('#trial')).not.toHaveTextContent(/60.min/i);
    expect(container.querySelector('#trial a[href$="#plans"]')).toBeTruthy();
    expect(container.querySelector('#trial a[href^="mailto:"]')).toBeNull();
    expect([...picker.options].map(o => o.value)).toEqual(['ERP', 'Vyralzo', 'GloryLeap']);
    expect([...picker.options].filter(o => !o.disabled)).toHaveLength(1);
    expect(container.querySelector('#trial [data-store]')).toBeNull();
    expect(container.querySelector('#erp-portfolio a[href="#trial"]')).toBeTruthy();
    expect([...container.querySelectorAll('#products .workforce [data-store]')].map(a => a.href)).toEqual([...row.querySelectorAll('a')].map(a => a.href));
    expect(container.querySelector('#workforce-portfolio a[href*="trial"]')).toBeNull();
    expect(globalThis.fetch.mock.calls.some(([url])=>url==='/api/demo-access')).toBe(false);
  });

  test('galleries contain the 19 approved images and open independently', async () => {
    const { container } = renderPage();
    await screen.findByRole('heading', { level: 1 });
    const wf = container.querySelector('#workforce-portfolio');
    const erp = container.querySelector('#erp-portfolio');
    expect(wf.querySelectorAll('button.wf-shot img')).toHaveLength(10);
    expect(erp.querySelectorAll('button.wf-shot img')).toHaveLength(9);
    await userEvent.click(within(erp).getByRole('button', { name: 'Workforce dashboard' }));
    const dialog = erp.parentElement.querySelector('dialog[open]') || container.querySelector('dialog[open]');
    expect(dialog).not.toBeNull();
    expect(dialog.querySelector('img').getAttribute('src')).toBe('/portfolio/erp/original/07_workforce.png');
    expect(dialog).toHaveTextContent('8 / 9 · Workforce dashboard');
  });

  test('keeps legal links and does not show unreleased products', async () => {
    const { container } = renderPage();
    await screen.findByRole('heading', { level: 1 });
    // Footer and quote consent both link to the privacy policy.
    screen.getAllByRole('link', { name: 'Privacy Policy' }).forEach((a) => expect(a.getAttribute('href').split('?')[0]).toBe('/legal/privacy'));
    expect(screen.getByRole('link', { name: 'Terms of Service' })).toHaveAttribute('href', '/legal/terms?lang=en');
    expect(screen.getByRole('link', { name: 'Account deletion' })).toHaveAttribute('href', '/account-deletion?lang=en');
    expect(container.textContent).not.toMatch(/flovya|migym/i);
  });
});
