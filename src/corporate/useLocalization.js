import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { REGION_CURRENCIES, isValidLocalization } from '../utils/localization';
import { formatPrice } from '../utils/priceDisplay';
import { TRACKED_EVENTS, trackEvent } from '../utils/tagManager';

const REGION_KEY = 'zx-corp-region';
const SIMULATED_COUNTRY_KEY = 'zx-dev-country';

const readStored = () => {
  try {
    const query = new URLSearchParams(window.location.search).get('region');
    if (query === 'auto') { window.localStorage.removeItem(REGION_KEY); return ''; }
    if (Object.hasOwn(REGION_CURRENCIES, query)) { window.localStorage.setItem(REGION_KEY, query); return query; }
    const value = window.localStorage.getItem(REGION_KEY) || '';
    return Object.prototype.hasOwnProperty.call(REGION_CURRENCIES, value) ? value : '';
  } catch {
    return '';
  }
};

// Local development only: `?country=ES` simulates the hosting country (the
// x-vercel-ip-country header that only exists on Vercel) for this tab until
// `?country=auto`. The production build never reads or sends it.
const readSimulatedCountry = () => {
  if (!import.meta.env.DEV) return '';
  try {
    const query = new URLSearchParams(window.location.search).get('country');
    if (query !== null) {
      const value = query.toUpperCase();
      if (Object.hasOwn(REGION_CURRENCIES, value)) window.sessionStorage.setItem(SIMULATED_COUNTRY_KEY, value);
      else window.sessionStorage.removeItem(SIMULATED_COUNTRY_KEY);
    }
    const stored = window.sessionStorage.getItem(SIMULATED_COUNTRY_KEY) || '';
    return Object.hasOwn(REGION_CURRENCIES, stored) ? stored : '';
  } catch {
    return '';
  }
};

function useLocalizationState(language) {
  const [override, setOverrideState] = useState(readStored);
  const [state, setState] = useState({ key: null, country: '', currency: 'CAD', rate: 1, date: '', failed: false });
  const request = useRef(0);
  const simulated = useMemo(() => readSimulatedCountry(), []);
  const key = override || `auto:${simulated}`;

  useEffect(() => {
    if (window.location.pathname === '/demo/start') return undefined;
    const id = ++request.current;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    const qs = new URLSearchParams();
    if (override) qs.set('region', override);
    else if (simulated) qs.set('country', simulated);

    fetch(`/api/localization?${qs}`, { signal: controller.signal, cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error('HTTP');
        return res.json();
      })
      .then((d) => {
        if (id !== request.current) return;
        if (!isValidLocalization(d)) throw new Error('Invalid response');
        setState({ key, country: d.country || '', currency: d.currency, rate: d.rate, date: d.date || '', failed: Boolean(d.fallback) });
      })
      .catch(() => {
        if (id !== request.current) return;
        const country = override || 'CA';
        setState({ key, country, currency: 'CAD', rate: 1, date: '', failed: true });
      })
      .finally(() => clearTimeout(timer));

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, override, simulated]);

  // While a new region is loading, show CAD (never a stale conversion).
  const loading = state.key !== key;
  const view = loading ? { country: state.country, currency: 'CAD', rate: 1, date: '', failed: false } : state;

  const overrideRef = useRef(override);
  useEffect(() => { overrideRef.current = override; }, [override]);
  const setOverride = useCallback((value) => {
    if ((value || '') !== (overrideRef.current || '')) {
      trackEvent(TRACKED_EVENTS.regionChange, {
        region: value || 'auto',
        previous_region: overrideRef.current || 'auto',
        currency: value ? REGION_CURRENCIES[value] || 'CAD' : 'auto',
      });
    }
    try {
      if (value) window.localStorage.setItem(REGION_KEY, value);
      else window.localStorage.removeItem(REGION_KEY);
    } catch {
      /* storage unavailable: keep the choice for this visit only */
    }
    const url=new URL(window.location.href);url.searchParams.delete('region');window.history.replaceState(window.history.state,'',url);
    setOverrideState(value);
  }, []);

  const money = useCallback(
    (cad) => formatPrice(cad, { currency: view.currency, rate: view.rate, language }),
    [language, view.currency, view.rate]
  );

  return { ...view, loading, override, setOverride, money };
}

const LocalizationContext = createContext(null);
export function LocalizationProvider({language, children}) {
  const value = useLocalizationState(language);
  return createElement(LocalizationContext.Provider, {value}, children);
}
export function useLocalization() {
  const value = useContext(LocalizationContext);
  if (!value) throw new Error('LocalizationProvider is required');
  return value;
}
