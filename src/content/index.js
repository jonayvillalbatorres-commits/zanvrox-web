import { SECONDARY_COPY_LANGUAGES, applySecondaryProductCopy, loadSecondaryProductCopy, secondaryProductCopyReady } from './secondaryProductCopy';
import { CORPORATE_LANGUAGES } from '../corporate/i18n/languages';
import siteContentEn from './siteContent.en';
import { applyCanonicalCommercialFacts } from './applyCanonicalCommercialFacts';
import { applyWorkforceProductEnhancements } from './applyWorkforceProductEnhancements';
import { applyWorkforceBetaCampaign } from './workforceBetaCampaign';

export const ERP_LANGUAGE_SET = CORPORATE_LANGUAGES.map(l=>({...l,erpLocale:l.htmlLang,primary:['en','fr'].includes(l.code)}));

const CONTENT_BY_LANGUAGE = {
  en: siteContentEn,
};

const LOADERS_BY_LANGUAGE = {
  fr: () => import('./siteContent.fr'),
  es: () => import('./siteContent.es'),
  zh: () => import('./siteContent.zh'),
  pa: () => import('./siteContent.pa'),
  ar: () => import('./siteContent.ar'),
  tl: () => import('./siteContent.tl'),
};

const ALIASES = {
  en: 'en',
  'en-ca': 'en',
  fr: 'fr',
  'fr-ca': 'fr',
  es: 'es',
  'es-ES': 'es',
  'es-ca': 'es',
  zh: 'zh',
  'zh-cn': 'zh',
  'zh-hans': 'zh',
  pa: 'pa',
  'pa-in': 'pa',
  ar: 'ar',
  'ar-sa': 'ar',
  tl: 'tl',
  fil: 'tl',
  'tl-ph': 'tl',
  'fil-ph': 'tl',
};

// Languages offered by the corporate site (src/corporate) that have no ERP /
// Workforce page copy yet. They are valid preferences; the commercial pages
// render their English content for them.
export const CORPORATE_ONLY_LANGUAGES = Object.freeze(['de', 'pt']);
const isKnownLanguage = (code) =>
  Boolean(CONTENT_BY_LANGUAGE[code] || LOADERS_BY_LANGUAGE[code]) ||
  CORPORATE_ONLY_LANGUAGES.includes(code);

const isObject = (value) => value && typeof value === 'object' && !Array.isArray(value);

const deepMerge = (base, override) => {
  if (Array.isArray(base)) {
    return Array.isArray(override) ? override : base;
  }
  if (isObject(base)) {
    const next = { ...base };
    Object.keys(override || {}).forEach((key) => {
      if (!(key in base)) {
        next[key] = override[key];
        return;
      }
      next[key] = deepMerge(base[key], override[key]);
    });
    return next;
  }
  return override === undefined ? base : override;
};

const collectMissingKeys = (base, override, path = '', out = []) => {
  if (!isObject(base)) return out;
  Object.keys(base).forEach((key) => {
    const nextPath = path ? `${path}.${key}` : key;
    const baseValue = base[key];
    const overrideValue = override ? override[key] : undefined;
    if (overrideValue === undefined) {
      out.push(nextPath);
      return;
    }
    if (isObject(baseValue)) collectMissingKeys(baseValue, overrideValue, nextPath, out);
  });
  return out;
};

export const normalizeLanguageCode = (value) => {
  const raw = String(value || '')
    .trim()
    .toLowerCase();
  if (!raw) return 'en';
  if (isKnownLanguage(raw)) return raw;
  if (ALIASES[raw]) return ALIASES[raw];
  const base = raw.split(/[-_]/)[0];
  if (isKnownLanguage(base)) return base;
  return ALIASES[base] || 'en';
};

export const detectBrowserLanguage = () => {
  if (typeof navigator === 'undefined') return 'en';
  const candidates = [...(navigator.languages || []), navigator.language].filter(Boolean);
  for (const candidate of candidates) {
    const raw = String(candidate).trim().toLowerCase();
    const base = raw.split(/[-_]/)[0];
    if (isKnownLanguage(raw) || ALIASES[raw] || isKnownLanguage(base) || ALIASES[base]) {
      return normalizeLanguageCode(raw);
    }
  }
  return 'en';
};

const mergeCache = new Map();

export const getCachedContent = (languageCode) => {
  const normalized = normalizeLanguageCode(languageCode);
  if (mergeCache.has(normalized)) return mergeCache.get(normalized);

  const english = CONTENT_BY_LANGUAGE.en;
  const localized = CONTENT_BY_LANGUAGE[normalized] || english;
  const merged = applySecondaryProductCopy(applyWorkforceBetaCampaign(
    applyWorkforceProductEnhancements(
      applyCanonicalCommercialFacts(normalized === 'en' ? english : deepMerge(english, localized)),
      normalized
    ),
    normalized
  ),normalized);

  if (normalized !== 'en' && import.meta.env.DEV) {
    const missing = collectMissingKeys(english, localized);
    if (missing.length) {
      console.warn(`[i18n] Missing keys for "${normalized}". Fallback to English for:`, missing);
    }
  }

  // Only cache a complete result. Before a language file has loaded this is
  // the English fallback; caching it under that language would make
  // loadContent() return English for the rest of the visit.
  const languageReady = normalized === 'en' || Boolean(CONTENT_BY_LANGUAGE[normalized]) || !LOADERS_BY_LANGUAGE[normalized];
  const secondaryReady = !SECONDARY_COPY_LANGUAGES.includes(normalized) || secondaryProductCopyReady();
  if (languageReady && secondaryReady) mergeCache.set(normalized, merged);
  return merged;
};

export const loadContent = async (languageCode) => {
  const normalized = normalizeLanguageCode(languageCode);
  if (mergeCache.has(normalized)) return mergeCache.get(normalized);
  if (normalized === 'en') return getCachedContent('en');
  if (SECONDARY_COPY_LANGUAGES.includes(normalized)) await loadSecondaryProductCopy();

  if (!CONTENT_BY_LANGUAGE[normalized] && LOADERS_BY_LANGUAGE[normalized]) {
    const module = await LOADERS_BY_LANGUAGE[normalized]();
    CONTENT_BY_LANGUAGE[normalized] = module.default;
  }

  return getCachedContent(normalized);
};

export const getAllLanguages = () => ERP_LANGUAGE_SET;

export default {
  getCachedContent,
  loadContent,
  getAllLanguages,
  normalizeLanguageCode,
  detectBrowserLanguage,
  ERP_LANGUAGE_SET,
};
