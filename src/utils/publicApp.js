const DEFAULT_DEMO_PATH = '/resources#demo-environment';
const DEFAULT_PUBLIC_APP_URL = 'https://app.zanvrox.com';

const normalizeBaseUrl = (value) =>
  String(value || '')
    .trim()
    .replace(/\/+$/, '');

const resolveRuntimePublicAppUrl = () => {
  const configured = normalizeBaseUrl(
    import.meta.env.VITE_PUBLIC_APP_URL || import.meta.env.VITE_APP_URL || ''
  );
  if (configured) return configured;

  if (typeof window !== 'undefined') {
    const { protocol, hostname } = window.location;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return `${protocol}//${hostname}:3000`;
    }
  }

  return DEFAULT_PUBLIC_APP_URL;
};

const PUBLIC_APP_URL = resolveRuntimePublicAppUrl();

export function erpSubscriptionUrl(slug, annual, language) {
  if (!['finance', 'business', 'operations'].includes(slug)) return null;
  const url = new URL('/erp/subscription', PUBLIC_APP_URL);
  url.searchParams.set('plan', slug);
  url.searchParams.set('period', annual ? 'annual' : 'monthly');
  url.searchParams.set('lang', language || 'en');
  return url.href;
}

export function erpTrialUrl(slug, annual, language) {
  const target = erpSubscriptionUrl(slug, annual, language);
  if (!target) return null;
  const url = new URL(target);
  url.searchParams.set('trial', '1');
  return url.href;
}

const buildDemoUrl = (path = '/login', params = {}) => {
  const url = new URL(path, PUBLIC_APP_URL.endsWith('/') ? PUBLIC_APP_URL : `${PUBLIC_APP_URL}/`);
  url.searchParams.set('demo', '1');

  if (params.language) url.searchParams.set('lang', String(params.language).trim().toLowerCase());
  if (params.source) url.searchParams.set('source', String(params.source).trim().toLowerCase());

  return url.toString();
};

export const isDemoWorkspaceCtaPath = (path) => String(path || '').trim() === DEFAULT_DEMO_PATH;
export const isGuidedDemoLoginUrl = (path) =>
  /\/login(?:\?|$)/i.test(String(path || '')) && /[?&]demo=1(?:&|$)/i.test(String(path || ''));

export const resolvePublicAppLink = (path, params = {}) => {
  if (isDemoWorkspaceCtaPath(path)) {
    return buildDemoUrl('/login', params);
  }

  return path;
};

export const createDemoWorkspaceUrl = (params = {}) => buildDemoUrl('/login', params);

// Workforce subscriptions are handled in the mobile apps. Web login carries no purchase intent.
export const createWorkforceLoginUrl = ({ language, source } = {}) => {
  const url = new URL(
    '/manager/login',
    PUBLIC_APP_URL.endsWith('/') ? PUBLIC_APP_URL : `${PUBLIC_APP_URL}/`
  );
  if (source) url.searchParams.set('source', String(source).trim().toLowerCase());
  if (language) url.searchParams.set('lang', String(language).trim().toLowerCase());
  return url.toString();
};
