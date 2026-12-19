// Explicit consent for measurement: Google Analytics (through Google Tag Manager, Consent Mode v2,
// utils/tagManager.js) and the Meta Pixel. Until the visitor accepts, Google consent stays denied and the
// Meta Pixel is not loaded. Stored only in this browser. Withdrawing removes the Meta and Google Analytics
// first-party cookies and reloads the page so the pixel script is gone.
export const AD_CONSENT_KEY = 'zanvrox-ad-consent';
export const AD_CONSENT_EVENT = 'zx-ad-consent';
export const AD_CONSENT_OPEN_EVENT = 'zx-ad-consent-open';

export function getAdConsent() {
  try {
    const value = window.localStorage.getItem(AD_CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null; // storage blocked → treated as "not given"
  }
}

export function setAdConsent(value) {
  const previous = getAdConsent();
  try {
    window.localStorage.setItem(AD_CONSENT_KEY, value);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(AD_CONSENT_EVENT, { detail: value }));
  if (value === 'denied' && previous === 'granted') {
    const host = window.location.hostname.split('.').slice(-2).join('.');
    const measurementCookies = document.cookie
      .split(';')
      .map((c) => c.split('=')[0].trim())
      .filter((name) => /^(_ga(_.*)?|_gid|_gat.*|_gcl_.*)$/.test(name));
    for (const name of ['_fbp', '_fbc', ...measurementCookies]) {
      for (const domain of ['', `; domain=.${host}`]) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
    window.location.reload();
  }
}

export const openAdConsent = () => window.dispatchEvent(new Event(AD_CONSENT_OPEN_EVENT));
