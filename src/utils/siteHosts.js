// Final domain architecture (phase 06). One build serves three sites:
//   zanvrox.com            corporate site (V7) + shared pages (legal, about…)
//   erp.zanvrox.com        ERP commercial site
//   workforce.zanvrox.com  Workforce commercial site
//   app.zanvrox.com        the existing application: NEVER served by this build.
//
// Until DNS is live (VITE_PRODUCT_SUBDOMAINS_LIVE !== 'true') everything keeps
// working on zanvrox.com with today's long paths (/erp/*, /workforce/*), and no
// cross-site redirect happens. With the flag on, the long paths move to the
// product hosts with short paths; shared pages stay on zanvrox.com.

export const SITE_ORIGINS = Object.freeze({
  corporate: 'https://zanvrox.com',
  erp: 'https://erp.zanvrox.com',
  workforce: 'https://workforce.zanvrox.com',
  vyralzo:'https://vyralzo.zanvrox.com',gloryleap:'https://gloryleap.zanvrox.com',
});
export const APP_ORIGIN = 'https://app.zanvrox.com';

// Long path on zanvrox.com → short path on the product host.
export const PRODUCT_PATHS = Object.freeze({
  erp: Object.freeze({ '/erp/overview': '/', '/erp': '/product', '/erp/pricing': '/pricing' }),
  vyralzo:Object.freeze({'/vyralzo':'/'}),
  gloryleap:Object.freeze({'/gloryleap':'/'}),
  workforce: Object.freeze({
    '/workforce': '/',
    '/workforce/restaurants': '/restaurants',
    '/workforce/beta': '/beta',
    '/workforce/pricing': '/pricing',
  }),
});

// Served on every host (links never break) but canonical on zanvrox.com.
// Legal URLs are referenced by app stores and the app: they must not move.
export const SHARED_PATHS = Object.freeze([
  '/legal/privacy',
  '/legal/terms',
  '/account-deletion',
  '/about',
  '/contact',
  '/resources',
  '/security',
]);

const trimSlash = (path) => (path.length > 1 ? path.replace(/\/+$/, '') : path);

export function siteOfHost(hostname = '') {
  const host = String(hostname || '').toLowerCase();
  if (host.startsWith('erp.')) return 'erp';
  if (host.startsWith('workforce.')) return 'workforce';
  if (host.startsWith('vyralzo.')) return 'vyralzo';
  if (host.startsWith('gloryleap.')) return 'gloryleap';
  if (host.startsWith('app.')) return 'app';
  return 'corporate';
}

// Sibling origin for another site, derived from the current host so the same
// logic works on zanvrox.com and locally on *.localhost (e.g. erp.localhost:5173).
export function originFor(site, location = globalThis.location) {
  const host = String(location?.hostname || '').toLowerCase();
  const isLocal = host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1';
  if (!isLocal || host === '127.0.0.1') return SITE_ORIGINS[site];
  const base = host.replace(/^(www|erp|workforce|vyralzo|gloryleap)\./, '');
  const port = location.port ? `:${location.port}` : '';
  return `${location.protocol}//${site === 'corporate' ? '' : `${site}.`}${base}${port}`;
}

// Which site owns a long (zanvrox.com) path, and its short path there.
export function productOfLongPath(pathname) {
  const path = trimSlash(pathname);
  for (const site of ['erp', 'workforce','vyralzo','gloryleap']) {
    if (PRODUCT_PATHS[site][path] !== undefined) return { site, path: PRODUCT_PATHS[site][path] };
  }
  return null;
}

// Long path for a short path on a product host (inverse map).
export function longPathFor(site, shortPath) {
  const entry = Object.entries(PRODUCT_PATHS[site] || {}).find(([, short]) => short === trimSlash(shortPath));
  return entry ? entry[0] : null;
}

// Canonical absolute URL of a page. `site` is the host it is rendered on;
// `pathname` may be a long path or (on a product host) a short one.
export function canonicalUrl(pathname, { site = 'corporate', live = false } = {}) {
  const path = trimSlash(pathname || '/');
  if (!live) {
    // Pre-launch: everything is canonical on zanvrox.com with long paths.
    const long = ['erp','workforce','vyralzo','gloryleap'].includes(site) ? longPathFor(site, path) : null;
    return `${SITE_ORIGINS.corporate}${long || path}`;
  }
  const owned = productOfLongPath(path);
  if (owned) return `${SITE_ORIGINS[owned.site]}${owned.path}`;
  if ((['erp','workforce','vyralzo','gloryleap'].includes(site)) && longPathFor(site, path)) return `${SITE_ORIGINS[site]}${path}`;
  return `${SITE_ORIGINS.corporate}${path}`;
}

// Where a request must go instead of being rendered here (null = render).
// Same-host results are paths; cross-host results are absolute URLs.
export function hostRedirect(pathname, { site = 'corporate', live = false, location } = {}) {
  const path = trimSlash(pathname || '/');
  if (['erp','workforce','vyralzo','gloryleap'].includes(site)) {
    const owned = productOfLongPath(path);
    if (owned?.site === site) return owned.path; // /erp/pricing → /pricing on erp.*
    if (owned && live) return `${originFor(owned.site, location)}${owned.path}`; // other product
    return null;
  }
  if (site === 'corporate' && live) {
    const owned = productOfLongPath(path);
    if (owned) return `${originFor(owned.site, location)}${owned.path}`;
  }
  return null;
}

// Every indexable URL per site, for the per-host sitemaps.
export function sitemapPaths(site) {
  if (['erp','workforce','vyralzo','gloryleap'].includes(site)) return Object.values(PRODUCT_PATHS[site]);
  return ['/', '/pricing', ...SHARED_PATHS];
}
