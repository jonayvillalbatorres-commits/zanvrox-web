#!/usr/bin/env node
// Generates docs/launch/vercel.launch.json: the server-side 301s and per-host sitemap/robots rewrites to merge
// into vercel.json AT LAUNCH (owner step, after DNS). Derived from src/utils/siteHosts.js so it cannot drift.
//   node scripts/seo/build-launch-config.mjs [--check]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { PRODUCT_PATHS, SITE_ORIGINS } from '../../src/utils/siteHosts.js';

const host = (site) => new URL(SITE_ORIGINS[site]).hostname;
const has = (site) => [{ type: 'host', value: host(site) }];
// Existing beta bookmarks now lead to the released app and both stores.
const redirects = [
  { source: '/workforce/beta', destination: SITE_ORIGINS.workforce + '/', permanent: true },
  { source: '/beta', has: has('workforce'), destination: '/', permanent: true },
];
for (const [site, paths] of Object.entries(PRODUCT_PATHS)) {
  for (const [long, short] of Object.entries(paths)) {
    // zanvrox.com long path → product host short path.
    redirects.push({ source: long, has: has('corporate'), destination: `${SITE_ORIGINS[site]}${short}`, permanent: true });
    // Own long path on the product host → short path.
    redirects.push({ source: long, has: has(site), destination: short, permanent: true });
    // The other product's long path on a product host → its owner.
    for(const other of Object.keys(PRODUCT_PATHS).filter(other=>other!==site))redirects.push({ source: long, has: has(other), destination: `${SITE_ORIGINS[site]}${short}`, permanent: true });
  }
}
const rewrites = ['corporate','erp','workforce','vyralzo','gloryleap'].flatMap((site) => [
  { source: '/sitemap.xml', has: has(site), destination: `/sitemaps/${site}.xml` },
  { source: '/robots.txt', has: has(site), destination: `/robots/${site}.txt` },
]);
const config = {
  _comment: 'Merge at launch only: redirects before existing ones, rewrites BEFORE the SPA catch-all. Delete public/sitemap.xml and public/robots.txt in the same change. See docs/domain-architecture.md.',
  env: { VITE_PRODUCT_SUBDOMAINS_LIVE: 'true', VITE_CORPORATE_PREVIEW: 'false' },
  redirects,
  rewrites,
};
const text = `${JSON.stringify(config, null, 2)}\n`;
const out = 'docs/launch/vercel.launch.json';
if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(out, 'utf8');
  } catch {
    /* missing */
  }
  if (current !== text) {
    console.error(`${out} is stale: run node scripts/seo/build-launch-config.mjs`);
    process.exit(1);
  }
} else {
  mkdirSync('docs/launch', { recursive: true });
  writeFileSync(out, text);
  console.log(`${out}: ${redirects.length} redirects, ${rewrites.length} rewrites`);
}
