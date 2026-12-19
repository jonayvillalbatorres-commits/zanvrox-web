import { useEffect } from 'react';
import { useLocation } from 'react-router';
import defaultOgImagePath from '../../assets/og/og-image.png';
import { useLanguage } from '../../contexts/LanguageContext';
import { PRODUCT_SUBDOMAINS_LIVE } from '../../corporate/config';
import { SITE_ORIGINS, canonicalUrl, longPathFor, siteOfHost } from '../../utils/siteHosts';
import { HREFLANG_BY_CODE, OG_LOCALE_BY_CODE, buildAlternates, languageUrl, pageLanguages } from './seoLinks';

const DEFAULT_SITE_URL = 'https://zanvrox.com';
const setMeta = (attribute, key, value) => {
  if (!value) return;
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', value);
};

const setCanonical = (href) => {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
};

const clearAlternateLinks = () => {
  document.head.querySelectorAll('link[data-zx-hreflang="true"]').forEach((tag) => tag.remove());
};

const setAlternateLinks = (href, languages) => {
  clearAlternateLinks();
  buildAlternates(href, languages).forEach(({ hrefLang, href: alternate }) => {
    const tag = document.createElement('link');
    tag.setAttribute('rel', 'alternate');
    tag.setAttribute('hreflang', hrefLang);
    tag.dataset.zxHreflang = 'true';
    tag.setAttribute('href', alternate);
    document.head.appendChild(tag);
  });
};

const clearExistingSchemas = () => {
  document.head.querySelectorAll('script[data-zx-schema="true"]').forEach((tag) => tag.remove());
};

const injectSchemas = (schemas) => {
  clearExistingSchemas();
  const list = Array.isArray(schemas) ? schemas : [schemas];
  list.filter(Boolean).forEach((schema) => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.zxSchema = 'true';
    script.text = JSON.stringify(schema);
    document.head.appendChild(script);
  });
};

export default function SeoManager({ meta, schema }) {
  const location = useLocation();
  const { language } = useLanguage();

  useEffect(() => {
    if (!meta) return;

    const siteUrl = String(import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/$/, '');
    const path = meta.path || location.pathname;
    // Canonical host per page (zanvrox.com, erp. or workforce.); VITE_SITE_URL
    // only replaces zanvrox.com before the product subdomains are live.
    const site = siteOfHost(window.location.hostname);
    const owned = canonicalUrl(path, { site, live: PRODUCT_SUBDOMAINS_LIVE });
    const url = PRODUCT_SUBDOMAINS_LIVE ? owned : owned.replace(SITE_ORIGINS.corporate, siteUrl);
    // Product hosts render short paths: their languages are looked up by the long path.
    const longPath = ['erp', 'workforce', 'vyralzo', 'gloryleap'].includes(site) ? longPathFor(site, path) || path : path;
    const languages = meta.languages || pageLanguages(longPath);
    // Self-referencing canonical per language version (?lang=xx), as hreflang requires.
    const pageLanguage = languages.includes(language) ? language : 'en';
    // A page without copy in the chosen language renders English: say so to browsers and crawlers.
    document.documentElement.lang = HREFLANG_BY_CODE[pageLanguage] || 'en-CA';
    document.documentElement.dir = pageLanguage === 'ar' ? 'rtl' : 'ltr';
    const canonical = languageUrl(url, pageLanguage);
    const defaultImage = `${siteUrl}${defaultOgImagePath}`;
    document.title = meta.title;

    setMeta('name', 'description', meta.description);
    setMeta('name', 'robots', meta.noIndex ? 'noindex, nofollow' : 'index, follow');
    setMeta('property', 'og:site_name', 'ZANVROX Technologies');
    setMeta('property', 'og:type', meta.ogType || 'website');
    setMeta('property', 'og:locale', meta.ogLocale || OG_LOCALE_BY_CODE[pageLanguage] || 'en_CA');
    setMeta('property', 'og:title', meta.ogTitle || meta.title);
    setMeta('property', 'og:description', meta.ogDescription || meta.description);
    setMeta('property', 'og:url', canonical);
    setMeta('property', 'og:image', meta.ogImage || defaultImage);
    setMeta('property', 'og:image:width', '1200');
    setMeta('property', 'og:image:height', '630');
    setMeta('property', 'og:image:alt', meta.ogImageAlt || meta.title);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', meta.twitterTitle || meta.title);
    setMeta('name', 'twitter:description', meta.twitterDescription || meta.description);
    setMeta('name', 'twitter:image', meta.twitterImage || meta.ogImage || defaultImage);
    setCanonical(canonical);
    // No hreflang on pages that must not be indexed (e.g. /demo/start).
    if (meta.noIndex && !meta.languages) clearAlternateLinks();
    else setAlternateLinks(url, languages);

    injectSchemas(schema);
  }, [language, location.pathname, meta, schema]);

  return null;
}
