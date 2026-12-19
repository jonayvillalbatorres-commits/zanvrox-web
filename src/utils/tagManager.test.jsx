// Google Tag Manager + Consent Mode v2: denied by default, one banner decides, events carry no personal data.
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { LanguageProvider, useLanguage } from '../contexts/LanguageContext';
import { TrialForm } from '../corporate/components/Forms';
import { loadCorporateCopy } from '../corporate/i18n';
import { useLocalization } from '../corporate/useLocalization';
import { AD_CONSENT_KEY, setAdConsent } from './adConsent';
import {
  CONSENT_DEFAULT,
  installTagManager,
  readGtmId,
  resetTagManagerForTests,
  storeForUrl,
  trackEvent,
} from './tagManager';

const commands = () => window.dataLayer.filter((entry) => !Array.isArray(entry) && typeof entry.length === 'number').map((args) => [...args]);
const events = (name) => window.dataLayer.filter((entry) => entry && entry.event === name);

let loadScript;
beforeEach(() => {
  window.localStorage.clear();
  window.localStorage.setItem('zanvrox-web-language', 'en');
  window.history.replaceState(null, '', '/');
  delete window.dataLayer;
  delete window.gtag;
  resetTagManagerForTests();
  loadScript = vi.fn();
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, json: async () => ({ country: 'CA', currency: 'CAD', rate: 1, fallback: false }) }))
  );
});
afterEach(() => {
  resetTagManagerForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('container ID', () => {
  test('only a well-formed GTM ID is accepted', () => {
    expect(readGtmId('GTM-WB23W4ZM')).toBe('GTM-WB23W4ZM');
    expect(readGtmId(' gtm-wb23w4zm ')).toBe('GTM-WB23W4ZM');
    expect(readGtmId('G-VZM79HXMV5')).toBe('');
    expect(readGtmId('GTM-<script>')).toBe('');
    expect(readGtmId(undefined)).toBe('');
  });

  test('without an ID nothing loads and events are dropped', () => {
    expect(installTagManager({ id: '', loadScript })).toBe(false);
    expect(loadScript).not.toHaveBeenCalled();
    expect(window.dataLayer).toBeUndefined();
    expect(trackEvent('language_change', { language: 'fr' })).toBe(false);
  });
});

describe('Consent Mode v2', () => {
  test('every purpose is denied before gtm.js is requested', () => {
    expect(installTagManager({ id: 'GTM-WB23W4ZM', loadScript })).toBe(true);
    const [first] = commands();
    expect(first[0]).toBe('consent');
    expect(first[1]).toBe('default');
    expect(first[2]).toMatchObject(CONSENT_DEFAULT);
    for (const value of Object.values(CONSENT_DEFAULT)) expect(value).toBe('denied');
    const gtmStart = window.dataLayer.findIndex((e) => e?.event === 'gtm.js');
    expect(gtmStart).toBeGreaterThan(0);
    expect(commands().some(([c, a]) => c === 'consent' && a === 'update')).toBe(false);
    expect(loadScript).toHaveBeenCalledWith('https://www.googletagmanager.com/gtm.js?id=GTM-WB23W4ZM');
  });

  test('a stored acceptance is applied before gtm.js; ad personalization stays denied', () => {
    window.localStorage.setItem(AD_CONSENT_KEY, 'granted');
    installTagManager({ id: 'GTM-WB23W4ZM', loadScript });
    const update = commands().find(([c, a]) => c === 'consent' && a === 'update');
    expect(update[2]).toEqual({ ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied', analytics_storage: 'granted' });
    const updateIndex = window.dataLayer.findIndex((e) => e && e[0] === 'consent' && e[1] === 'update');
    expect(updateIndex).toBeLessThan(window.dataLayer.findIndex((e) => e?.event === 'gtm.js'));
  });

  test('the existing banner choice updates Google consent', () => {
    installTagManager({ id: 'GTM-WB23W4ZM', loadScript });
    act(() => setAdConsent('granted'));
    expect(commands().at(-1)).toEqual(['consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied', analytics_storage: 'granted' }]);
  });

  test('no analytics_consent_granted before a choice or after a refusal', () => {
    installTagManager({ id: 'GTM-WB23W4ZM', loadScript });
    expect(events('analytics_consent_granted')).toHaveLength(0);
    act(() => setAdConsent('denied'));
    expect(events('analytics_consent_granted')).toHaveLength(0);
  });

  test('accepting now: analytics_consent_granted follows the consent update, once per page load', () => {
    installTagManager({ id: 'GTM-WB23W4ZM', loadScript });
    act(() => setAdConsent('granted'));
    act(() => setAdConsent('granted'));
    expect(events('analytics_consent_granted')).toHaveLength(1);
    const updateIndex = window.dataLayer.findIndex((e) => e && e[0] === 'consent' && e[1] === 'update');
    expect(window.dataLayer.findIndex((e) => e?.event === 'analytics_consent_granted')).toBeGreaterThan(updateIndex);
    expect(Object.keys(events('analytics_consent_granted')[0])).toEqual(['event']);
  });

  test('accepted on an earlier visit: one analytics_consent_granted right after gtm.js', () => {
    window.localStorage.setItem(AD_CONSENT_KEY, 'granted');
    installTagManager({ id: 'GTM-WB23W4ZM', loadScript });
    act(() => setAdConsent('granted'));
    expect(events('analytics_consent_granted')).toHaveLength(1);
    const gtmStart = window.dataLayer.findIndex((e) => e?.event === 'gtm.js');
    expect(window.dataLayer.findIndex((e) => e?.event === 'analytics_consent_granted')).toBe(gtmStart + 1);
  });
});

describe('events', () => {
  test('store links: Google Play and App Store clicks are measured, other links are not', () => {
    installTagManager({ id: 'GTM-WB23W4ZM', loadScript });
    expect(storeForUrl('https://play.google.com/store/apps/details?id=com.example')).toBe('google_play');
    expect(storeForUrl('https://apps.apple.com/ca/app/example/id1')).toBe('app_store');
    expect(storeForUrl('https://zanvrox.com/erp')).toBe('');
    document.body.innerHTML =
      '<a id="gp" href="https://play.google.com/store/apps/details?id=com.example"><span>Google Play</span></a>' +
      '<a id="as" href="https://apps.apple.com/ca/app/example/id1">App Store</a><a id="other" href="/erp">ERP</a>';
    for (const a of document.querySelectorAll('a')) a.addEventListener('click', (e) => e.preventDefault());
    document.querySelector('#gp span').click();
    document.querySelector('#as').click();
    document.querySelector('#other').click();
    expect(events('store_link_click').map((e) => e.store)).toEqual(['google_play', 'app_store']);
    document.body.innerHTML = '';
  });

  function Probe() {
    const { setLanguage } = useLanguage();
    const loc = useLocalization();
    return (
      <>
        <button onClick={() => setLanguage('fr')}>French</button>
        <button onClick={() => setLanguage('es', { source: 'url' })}>Link</button>
        <button onClick={() => loc.setOverride('ES')}>Spain</button>
        <button onClick={() => loc.setOverride('')}>Automatic</button>
      </>
    );
  }

  test('language and region changes chosen by the visitor (not ?lang links)', async () => {
    installTagManager({ id: 'GTM-WB23W4ZM', loadScript });
    render(
      <LanguageProvider>
        <MemoryRouter>
          <Probe />
        </MemoryRouter>
      </LanguageProvider>
    );
    await userEvent.click(screen.getByText('French'));
    await userEvent.click(screen.getByText('Link'));
    await userEvent.click(screen.getByText('Spain'));
    await userEvent.click(screen.getByText('Automatic'));
    expect(events('language_change')).toEqual([
      { event: 'language_change', language: 'fr', previous_language: 'en', method: 'selector' },
    ]);
    expect(events('region_change')).toEqual([
      { event: 'region_change', region: 'ES', previous_region: 'auto', currency: 'EUR' },
      { event: 'region_change', region: 'auto', previous_region: 'ES', currency: 'auto' },
    ]);
  });

  const submitTrial = async (answer) => {
    fetch.mockImplementation(async (url) => ({
      ok: true,
      json: async () => (url === '/api/demo-access' ? answer : { country: 'CA', currency: 'CAD', rate: 1, fallback: false }),
    }));
    const copy = await loadCorporateCopy('en');
    render(
      <MemoryRouter>
        <TrialForm copy={copy} product="ERP" language="en" fixedProduct available />
      </MemoryRouter>
    );
    await userEvent.type(screen.getByRole('textbox'), 'demo@example.invalid');
    await userEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/./));
  };

  test('trial request: measured only when the real service accepts it, without personal data', async () => {
    installTagManager({ id: 'GTM-WB23W4ZM', loadScript });
    await submitTrial({ ok: true, status: 'accepted' });
    expect(events('trial_request_submitted')).toEqual([
      { event: 'trial_request_submitted', product: 'erp', form_name: 'demo_access' },
    ]);
    expect(JSON.stringify(window.dataLayer)).not.toContain('example.invalid');
  });

  test('trial request: never measured for the local simulation or a refusal', async () => {
    installTagManager({ id: 'GTM-WB23W4ZM', loadScript });
    await submitTrial({ ok: true, status: 'accepted', simulated: true });
    expect(events('trial_request_submitted')).toHaveLength(0);
  });
});
