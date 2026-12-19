import { PRODUCT_SITES } from '../corporate/config';
import { originFor, siteOfHost } from '../utils/siteHosts';
import { getProductLocale, useProductLocale } from './locales';
// Display-size, lossless WebP derived from the approved originals in the same
// folder (pixel-identical to the original scaled down; 192 px covers the
// largest use, 76 px, on 2x screens and the 64 px cards on 3x screens).
export const PRODUCT_LOGOS = Object.freeze({
  erp: '/products/logos/erp-192.webp',
  workforce: '/products/logos/workforce-192.webp',
  vyralzo: '/products/logos/vyralzo-icon-192.webp',
  gloryleap: '/products/logos/gloryleap-192.webp',
});
export const VYRALZO_WORDMARK = '/products/logos/vyralzo-640.webp';
// One stable object per loaded language file (memo-friendly).
const built = new WeakMap();
const build = (locale) => {
  if (!built.has(locale)) {
    built.set(locale, {
      ...locale.fichas,
      vyralzo: locale.vyralzo,
      home: locale.home,
      currency: locale.currency,
    });
  }
  return built.get(locale);
};
// Synchronous read: English until the chosen language file has loaded.
export const productCopy = (language) => build(getProductLocale(language));
// Component hook: loads the language file and re-renders when it arrives.
export const useProductCopy = (language) => build(useProductLocale(language));
export const ERP_ORDER = [
  '03',
  '04',
  '05',
  '02',
  '06',
  '07',
  '08',
  '10',
  '11',
  '09',
  '18',
  '13',
  '14',
  '15',
  '16',
  '12',
  '01',
];
export const WORKFORCE_ORDER = ['06', '07', '03', '01', '02', '04', '05', '09', '08', '10'];
export const productHome = (key) => PRODUCT_SITES[key];
export const corporateHome = () =>
  ['erp', 'workforce', 'vyralzo', 'gloryleap'].includes(siteOfHost(window.location.hostname))
    ? `${originFor('corporate')}/`
    : '/';
export const interpolate = (text, values) =>
  String(text).replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');
