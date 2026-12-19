// Google Tag Manager with Google Consent Mode v2.
//
// - The container ID comes from VITE_GTM_ID (e.g. GTM-XXXXXXX). Without a valid ID nothing loads and
//   trackEvent() is a no-op, so local development and tests stay offline by default.
// - Every consent purpose is "denied" by default. The existing banner (components/analytics/MetaPixel.jsx,
//   utils/adConsent.js) is the only place a visitor decides; "Accept" grants measurement, "Reject" or no
//   choice keeps everything denied. Ad personalization (remarketing) is never granted by this banner.
// - No inline script: gtm.js is added from here, so the site CSP keeps script-src without 'unsafe-inline'.
//   GTM "Custom HTML" tags therefore cannot run; use built-in tag templates (GA4) only.
// - Events never carry personal data (no e-mail, name, free text or form contents).
// - "analytics_consent_granted" is pushed once per page load when measurement is allowed: right after gtm.js for a
//   visitor who accepted before, or right after the consent update when the visitor accepts now. GTM uses it as the
//   second trigger of the Google tag (set to fire once per page), so a visitor who accepts after the page loaded is
//   counted, and the page view is never sent twice.
import { AD_CONSENT_EVENT, getAdConsent } from './adConsent';

const GTM_ID_PATTERN = /^GTM-[A-Z0-9]{4,12}$/;

export function readGtmId(value = import.meta.env.VITE_GTM_ID) {
  const id = String(value || '').trim().toUpperCase();
  return GTM_ID_PATTERN.test(id) ? id : '';
}

export const CONSENT_DEFAULT = Object.freeze({
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
  functionality_storage: 'denied',
  personalization_storage: 'denied',
  security_storage: 'denied',
});

// What "Accept" in the banner covers: measuring visits and the results of our advertising.
export const CONSENT_ACCEPTED = Object.freeze({
  ad_storage: 'granted',
  ad_user_data: 'granted',
  ad_personalization: 'denied',
  analytics_storage: 'granted',
});

const CONSENT_REJECTED = Object.freeze({
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
});

export const consentFor = (choice) => (choice === 'granted' ? CONSENT_ACCEPTED : CONSENT_REJECTED);

let installedId = '';
let consentEventSent = false;

// gtag() must push the Arguments object itself: that is the shape GTM reads consent commands from.
function gtag() {
  window.dataLayer.push(arguments);
}

const STORE_HOSTS = {
  'play.google.com': 'google_play',
  'apps.apple.com': 'app_store',
  'itunes.apple.com': 'app_store',
};

export function storeForUrl(href) {
  try {
    const url = new URL(href, window.location.href);
    if (url.protocol === 'itms-apps:') return 'app_store';
    if (url.protocol === 'market:') return 'google_play';
    return STORE_HOSTS[url.hostname.toLowerCase()] || '';
  } catch {
    return '';
  }
}

// One delegated listener: any link to Google Play or the App Store, wherever it is added, is measured.
function onDocumentClick(event) {
  const link = event.target?.closest?.('a[href]');
  if (!link) return;
  const store = storeForUrl(link.getAttribute('href'));
  if (!store) return;
  trackEvent('store_link_click', { store, link_url: link.href });
}

function announceAnalyticsConsent() {
  if (consentEventSent) return;
  consentEventSent = trackEvent(TRACKED_EVENTS.analyticsConsentGranted);
}

function onConsentChange(event) {
  window.gtag('consent', 'update', consentFor(event.detail));
  if (event.detail === 'granted') announceAnalyticsConsent();
}

function appendScript(src) {
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

export function installTagManager({ id = readGtmId(), loadScript = appendScript } = {}) {
  if (typeof window === 'undefined' || !id || installedId) return false;
  installedId = id;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || gtag;
  window.gtag('consent', 'default', { ...CONSENT_DEFAULT, wait_for_update: 500 });
  window.gtag('set', 'ads_data_redaction', true);
  window.gtag('set', 'url_passthrough', false);
  const acceptedBefore = getAdConsent() === 'granted';
  if (acceptedBefore) window.gtag('consent', 'update', CONSENT_ACCEPTED);
  window.addEventListener(AD_CONSENT_EVENT, onConsentChange);
  document.addEventListener('click', onDocumentClick, true);
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  if (acceptedBefore) announceAnalyticsConsent();
  loadScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`);
  return true;
}

// Pushes a custom event for GTM triggers. A no-op until the container is installed.
export function trackEvent(name, params = {}) {
  if (typeof window === 'undefined' || !installedId || !Array.isArray(window.dataLayer)) return false;
  window.dataLayer.push({ event: name, ...params });
  return true;
}

export const TRACKED_EVENTS = Object.freeze({
  storeLinkClick: 'store_link_click',
  trialRequest: 'trial_request_submitted',
  contactForm: 'contact_form_submitted',
  languageChange: 'language_change',
  regionChange: 'region_change',
  analyticsConsentGranted: 'analytics_consent_granted',
});

// Tests only.
export function resetTagManagerForTests() {
  if (typeof document !== 'undefined') document.removeEventListener('click', onDocumentClick, true);
  if (typeof window !== 'undefined') window.removeEventListener(AD_CONSENT_EVENT, onConsentChange);
  installedId = '';
  consentEventSent = false;
}
