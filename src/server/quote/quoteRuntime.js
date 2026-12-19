// Wires the quote service to its backends from environment variables and
// exposes framework-neutral HTTP handlers (Vercel `(req, res)` shape).
import { timingSafeEqual } from 'node:crypto';
import { QUOTE_LIMITS } from '../../quote/quoteContract.js';
import { createMemoryStorage, createMemoryStore, createOutboxMailer } from './memoryBackend.js';
import { QuoteError, createQuoteService } from './quoteService.js';
import { createResendMailer, createSupabaseStorage, createSupabaseStore } from './supabaseBackend.js';

const DEFAULT_ORIGINS = [
  'https://zanvrox.com',
  'https://www.zanvrox.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

export const intEnv = (value, fallback, min, max) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback;
};

// On a Vercel *preview* only, the deployment's own URLs are allowed origins, so an
// isolated preview works without knowing its URL in advance. Never in production.
const previewOrigins = (env) =>
  env.VERCEL_ENV === 'preview'
    ? [env.VERCEL_URL, env.VERCEL_BRANCH_URL].filter((h) => /^[a-z0-9.-]+\.vercel\.app$/i.test(String(h || ''))).map((h) => `https://${h}`)
    : [];

// Local in-memory mode answers like the real service but sends nothing: the browser must not count it
// as a real submission (analytics events fire only for real server answers).
export const markSimulated = (runtime, result) => (runtime.mode === 'local' && result && typeof result === 'object' ? { ...result, simulated: true } : result);

export function readQuoteConfig(env) {
  return {
    hashSecret: env.QUOTE_HASH_SECRET || '',
    retentionDays: intEnv(env.QUOTE_RETENTION_DAYS, 180, 7, 730),
    attachmentRetentionDays: intEnv(env.QUOTE_ATTACHMENT_RETENTION_DAYS, 90, 1, 730),
    // Each request sends 2 emails; Resend free tier allows 100/day.
    dailyLimit: intEnv(env.QUOTE_DAILY_LIMIT, 40, 1, 5000),
    // Kill switch for attachments (e.g. while no malware scanning is available).
    attachmentsEnabled: env.QUOTE_ATTACHMENTS_ENABLED !== 'false',
    teamEmail: env.QUOTE_TEAM_EMAIL || env.CONTACT_NOTIFICATION_EMAIL || 'support@zanvrox.com',
    privacyUrl: env.QUOTE_PRIVACY_URL || 'https://zanvrox.com/legal/privacy',
    allowedOrigins: [...DEFAULT_ORIGINS, ...previewOrigins(env), ...String(env.QUOTE_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)],
  };
}

// Bump when the in-memory backend shape changes (dev servers keep globals across reloads).
const LOCAL_KEY = Symbol.for('zanvrox.commercial.local.v3');

// Local mode: in-memory everything, emails only recorded. Refused on Vercel.
export function getLocalBackends() {
  globalThis[LOCAL_KEY] ||= {
    store: createMemoryStore(),
    storage: createMemoryStorage(),
    mailer: createOutboxMailer(),
  };
  return globalThis[LOCAL_KEY];
}

// Returns { service } or { missing: [...] } describing what is not configured.
export function resolveQuoteRuntime(env = globalThis.process?.env || {}) {
  const config = readQuoteConfig(env);
  if (env.QUOTE_LOCAL_MODE === '1' && !env.VERCEL) {
    const local = getLocalBackends();
    return {
      mode: 'local',
      config,
      service: createQuoteService({ ...local, config: { ...config, hashSecret: config.hashSecret || 'local-development-only-not-a-secret' } }),
    };
  }
  const missing = [];
  if (!env.QUOTE_SUPABASE_URL) missing.push('QUOTE_SUPABASE_URL');
  if (!env.QUOTE_SUPABASE_SERVICE_ROLE_KEY) missing.push('QUOTE_SUPABASE_SERVICE_ROLE_KEY');
  if (config.hashSecret.length < 32) missing.push('QUOTE_HASH_SECRET');
  // Real email is an explicit opt-in so no environment sends mail by accident.
  if (env.QUOTE_EMAIL_MODE !== 'resend') missing.push('QUOTE_EMAIL_MODE=resend');
  if (!env.RESEND_API_KEY) missing.push('RESEND_API_KEY');
  const from = env.QUOTE_EMAIL_FROM || env.CONTACT_EMAIL_FROM || '';
  if (!from) missing.push('QUOTE_EMAIL_FROM');
  if (missing.length) return { mode: 'unconfigured', config, missing };
  const supabase = { url: env.QUOTE_SUPABASE_URL, serviceKey: env.QUOTE_SUPABASE_SERVICE_ROLE_KEY };
  return {
    mode: 'live',
    config,
    service: createQuoteService({
      store: createSupabaseStore(supabase),
      storage: createSupabaseStorage({ ...supabase, bucket: env.QUOTE_STORAGE_BUCKET || 'commercial-quote-attachments' }),
      mailer: createResendMailer({ apiKey: env.RESEND_API_KEY, from }),
      config,
    }),
  };
}

export const header = (req, name) => {
  const v = req.headers?.[name];
  return Array.isArray(v) ? v[0] : v || '';
};

export const clientIp = (req) =>
  header(req, 'x-forwarded-for').split(',')[0].trim() || header(req, 'x-real-ip') || req.socket?.remoteAddress || '';

export function originAllowed(req, allowed) {
  const origin = header(req, 'origin');
  if (!origin) return true; // same-origin navigations and server-to-server
  if (allowed.includes(origin)) return true;
  try {
    return new URL(origin).host === (header(req, 'x-forwarded-host') || header(req, 'host'));
  } catch {
    return false;
  }
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !(req.body instanceof Uint8Array)) return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  return null;
}

export const send = (res, status, body, headers = {}) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  Object.entries(headers).forEach(([k, v]) => res.setHeader(k, v));
  return res.status(status).json(body);
};

export function createQuoteRequestHandler(resolve = resolveQuoteRuntime) {
  return async function handler(req, res) {
    const runtime = resolve();
    if (req.method === 'OPTIONS') {
      const origin = header(req, 'origin');
      if (originAllowed(req, runtime.config.allowedOrigins) && origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Methods', 'POST');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        res.setHeader('Vary', 'Origin');
      }
      return res.status(204).end();
    }
    if (req.method !== 'POST') return send(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED' }, { Allow: 'POST' });
    if (!originAllowed(req, runtime.config.allowedOrigins)) return send(res, 403, { ok: false, code: 'FORBIDDEN' });
    if (!String(header(req, 'content-type')).toLowerCase().startsWith('application/json')) {
      return send(res, 415, { ok: false, code: 'UNSUPPORTED_MEDIA_TYPE' });
    }
    if (Number(header(req, 'content-length')) > QUOTE_LIMITS.maxBodyBytes) {
      return send(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE' });
    }
    if (!runtime.service) {
      console.error(`[quote] service not configured; missing: ${runtime.missing.join(', ')}`);
      return send(res, 503, { ok: false, code: 'QUOTE_SERVICE_NOT_CONFIGURED' });
    }

    let body;
    try {
      body = await readBody(req);
    } catch {
      body = null;
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return send(res, 400, { ok: false, code: 'INVALID_INPUT' });
    if (JSON.stringify(body).length > QUOTE_LIMITS.maxBodyBytes) return send(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE' });

    try {
      if (body.action === 'create') {
        const result = await runtime.service.create(body.request, { ip: clientIp(req), userAgent: header(req, 'user-agent') });
        return send(res, 200, markSimulated(runtime, result));
      }
      if (body.action === 'finalize') return send(res, 200, markSimulated(runtime, await runtime.service.finalize(body)));
      return send(res, 400, { ok: false, code: 'INVALID_INPUT' });
    } catch (error) {
      if (error instanceof QuoteError) {
        return send(
          res,
          error.status,
          { ok: false, code: error.code, ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}) },
          error.retryAfter ? { 'Retry-After': String(error.retryAfter) } : {}
        );
      }
      console.error(`[quote] unexpected failure: ${error?.code || error?.message || error}`);
      return send(res, 500, { ok: false, code: 'SERVER_ERROR' });
    }
  };
}

export const bearerMatches = (req, secret) => {
  const given = Buffer.from(header(req, 'authorization'));
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
};

// Vercel Cron calls this with `Authorization: Bearer $CRON_SECRET`.
export function createQuoteMaintenanceHandler(resolve = resolveQuoteRuntime, env = globalThis.process?.env || {}) {
  return async function handler(req, res) {
    const secret = env.CRON_SECRET || '';
    if (secret.length < 16 || !bearerMatches(req, secret)) return send(res, 401, { ok: false, code: 'UNAUTHORIZED' });
    const runtime = resolve();
    if (!runtime.service) return send(res, 503, { ok: false, code: 'QUOTE_SERVICE_NOT_CONFIGURED' });
    try {
      return send(res, 200, { ok: true, ...(await runtime.service.runMaintenance()) });
    } catch (error) {
      console.error(`[quote] maintenance failed: ${error?.code || error?.message || error}`);
      return send(res, 500, { ok: false, code: 'SERVER_ERROR' });
    }
  };
}
