// Generates the per-host sitemaps and robots files for the final domain
// architecture (phase 06) from src/utils/siteHosts.js, so URLs never drift.
//   node scripts/seo/build-sitemaps.mjs          write public/sitemaps/*, public/robots/*
//   node scripts/seo/build-sitemaps.mjs --check  exit 1 if the files are stale
// They are only used once Vercel rewrites /sitemap.xml and /robots.txt per host
// (docs/domain-architecture.md). Until then scripts/seo/single-host.xml (also generated here: every
// indexable page on zanvrox.com with long paths) stays in use.
// hreflang lists only the languages each page really has (pageLanguages in seoLinks.js).
// Vyralzo and GloryLeap are in development and noindex: their sitemaps list no URL.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAlternates, pageLanguages } from '../../src/components/seo/seoLinks.js';
import { SITE_ORIGINS, PRODUCT_PATHS, SHARED_PATHS, longPathFor, sitemapPaths } from '../../src/utils/siteHosts.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const DEVELOPMENT_SITES = new Set(['vyralzo', 'gloryleap']);
const esc = (v) => v.replaceAll('&', '&amp;');

const urlEntry = (loc, longPath) => {
  const links = buildAlternates(loc, pageLanguages(longPath))
    .map((a) => `\n    <xhtml:link rel="alternate" hreflang="${a.hrefLang}" href="${esc(a.href)}" />`)
    .join('');
  return `  <url>\n    <loc>${esc(loc)}</loc>${links}\n  </url>`;
};
const urlset = (entries) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}${entries.length ? '\n' : ''}</urlset>\n`;

export function sitemapXml(site) {
  if (DEVELOPMENT_SITES.has(site)) return urlset([]);
  const product = Boolean(PRODUCT_PATHS[site]);
  return urlset(sitemapPaths(site).map((path) => urlEntry(`${SITE_ORIGINS[site]}${path}`, product ? longPathFor(site, path) || path : path)));
}

// Pre-launch sitemap (scripts/seo/single-host.xml): one host, long paths, every indexable page.
export function singleHostSitemapXml() {
  const paths = ['/', ...Object.keys(PRODUCT_PATHS.erp), ...Object.keys(PRODUCT_PATHS.workforce), '/pricing', ...SHARED_PATHS];
  return urlset(paths.map((path) => urlEntry(`${SITE_ORIGINS.corporate}${path}`, path)));
}

export const robotsTxt = (site) =>
  `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /demo/\n\nSitemap: ${SITE_ORIGINS[site]}/sitemap.xml\n`;

const files = Object.fromEntries([
  ['scripts/seo/single-host.xml', singleHostSitemapXml()],
  ...['corporate','erp','workforce','vyralzo','gloryleap'].flatMap((site) => [
    [`public/sitemaps/${site}.xml`, sitemapXml(site)],
    [`public/robots/${site}.txt`, robotsTxt(site)],
  ]),
]);

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const [rel, content] of Object.entries(files)) {
    const path = resolve(root, rel);
    if (check) {
      let current = '';
      try {
        current = readFileSync(path, 'utf8');
      } catch {
        /* missing */
      }
      if (current !== content) {
        console.error(`stale: ${rel}`);
        stale += 1;
      }
    } else {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
      console.log(`wrote ${rel}`);
    }
  }
  if (stale) process.exit(1);
}
