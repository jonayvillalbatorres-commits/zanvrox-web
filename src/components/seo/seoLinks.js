// hreflang / canonical helpers shared by SeoManager and its tests.
export const HREFLANG_BY_CODE = {
  en: 'en-CA',
  fr: 'fr-CA',
  es: 'es',
  de: 'de',
  pt: 'pt',
  zh: 'zh-CN',
  pa: 'pa',
  ar: 'ar',
  tl: 'fil',
};
export const OG_LOCALE_BY_CODE = {
  en: 'en_CA',
  fr: 'fr_CA',
  es: 'es_ES',
  de: 'de_DE',
  pt: 'pt_PT',
  zh: 'zh_CN',
  pa: 'pa_IN',
  ar: 'ar_AR',
  tl: 'tl_PH',
};
// The commercial product pages (and /pricing, Workforce restaurants/beta) exist in all nine languages.
export const PRODUCT_PAGE_LANGUAGES = Object.freeze(['en','es','fr','de','pt','zh','ar','pa','tl']);

export const languageUrl = (href, code) => (code === 'en' ? href : `${href}${href.includes('?') ? '&' : '?'}lang=${code}`);

// hreflang alternates only for languages the page really has, plus x-default.
export const buildAlternates = (href, languages = PRODUCT_PAGE_LANGUAGES) => [
  ...languages.filter((code) => HREFLANG_BY_CODE[code]).map((code) => ({ hrefLang: HREFLANG_BY_CODE[code], href: languageUrl(href, code) })),
  { hrefLang: 'x-default', href },
];

// Existing shared/legal pages retain their approved seven-language content.
export const LEGACY_PAGE_LANGUAGES=Object.freeze(['en','fr','es','zh','pa','ar','tl']);

// Product pages whose copy exists only in the seven legacy languages (DE/PT visitors see English):
// /erp is the ERP detail page (pages/ProductPage.jsx).
const SEVEN_LANGUAGE_PRODUCT_PATHS = new Set(['/erp']);

// Languages a page really has, by its long path (zanvrox.com/...). Single source for hreflang,
// canonical language, <html lang> (SeoManager) and the sitemaps (scripts/seo/build-sitemaps.mjs).
export function pageLanguages(longPath) {
  const path = String(longPath || '/').replace(/\/+$/, '') || '/';
  if (SEVEN_LANGUAGE_PRODUCT_PATHS.has(path)) return LEGACY_PAGE_LANGUAGES;
  if (path === '/' || path === '/pricing' || /^\/(erp|workforce|vyralzo|gloryleap)(\/|$)/.test(path)) return PRODUCT_PAGE_LANGUAGES;
  return LEGACY_PAGE_LANGUAGES;
}
