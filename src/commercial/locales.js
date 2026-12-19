import { useEffect, useSyncExternalStore } from 'react';
import en from './data/locales/en.json';

// Approved commercial copy (product pages, home texts, currency notices),
// one JSON file per language. English is the fallback and ships with the
// pages that use it; the other eight load only when they are chosen, so no
// language file sits in the main bundle.
const LOADERS = {
  es: () => import('./data/locales/es.json'),
  fr: () => import('./data/locales/fr.json'),
  de: () => import('./data/locales/de.json'),
  pt: () => import('./data/locales/pt.json'),
  zh: () => import('./data/locales/zh.json'),
  ar: () => import('./data/locales/ar.json'),
  pa: () => import('./data/locales/pa.json'),
  tl: () => import('./data/locales/tl.json'),
};

const cache = new Map([['en', en]]);
const pending = new Map();
const listeners = new Set();

export const getProductLocale = (code) => cache.get(code) || en;
export const hasProductLocale = (code) => cache.has(code) || !LOADERS[code];

export function loadProductLocale(code) {
  if (hasProductLocale(code)) return Promise.resolve(getProductLocale(code));
  if (!pending.has(code)) {
    const request = LOADERS[code]()
      .then((module) => {
        cache.set(code, module.default);
        listeners.forEach((notify) => notify());
        return module.default;
      })
      .catch(() => en)
      .finally(() => pending.delete(code));
    pending.set(code, request);
  }
  return pending.get(code);
}

const subscribe = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

// Re-renders when the language file arrives; English is shown meanwhile.
export function useProductLocale(code) {
  const locale = useSyncExternalStore(subscribe, () => getProductLocale(code), () => getProductLocale(code));
  useEffect(() => {
    loadProductLocale(code);
  }, [code]);
  return locale;
}
