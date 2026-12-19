// Wiring and HTTP handler for demo access (api/demo-access.js).
import { DemoError, createDemoService } from './demoService.js';
import { createHttpProvisioner, createLocalProvisioner } from './provisioners.js';
import {
  clientIp,
  getLocalBackends,
  header,
  intEnv,
  markSimulated,
  originAllowed,
  readBody,
  readQuoteConfig,
  send,
} from '../quote/quoteRuntime.js';
import { QUOTE_LIMITS } from '../../quote/quoteContract.js';
import { createResendMailer, createSupabaseStore } from '../quote/supabaseBackend.js';

const DEFAULT_ACCESS_HOSTS = ['app.zanvrox.com', 'erp.zanvrox.com', 'workforce.zanvrox.com'];
const LOCAL_PROVISIONER = Symbol.for('zanvrox.demo.localProvisioner');

export function readDemoConfig(env) {
  const base = readQuoteConfig(env);
  return {
    hashSecret: base.hashSecret,
    privacyUrl: base.privacyUrl,
    allowedOrigins: [...base.allowedOrigins, 'https://erp.zanvrox.com'],
    siteUrl: (env.DEMO_SITE_URL || 'https://zanvrox.com').replace(/\/$/, ''),
    // Long-lived key for the consumption ledger. Rotating it forgets who already
    // had a demo; never reuse QUOTE_HASH_SECRET.
    ledgerSecret: env.DEMO_LEDGER_SECRET || '',
    // Owner/legal decision, published in the privacy notice. No default:
    // live mode refuses to start without it (1–120 months).
    ledgerRetentionMonths: /^\d{1,3}$/.test(env.DEMO_LEDGER_RETENTION_MONTHS || '') && +env.DEMO_LEDGER_RETENTION_MONTHS >= 1 && +env.DEMO_LEDGER_RETENTION_MONTHS <= 120
      ? +env.DEMO_LEDGER_RETENTION_MONTHS
      : null,
    cleanupBatchLimit: intEnv(env.DEMO_CLEANUP_BATCH_LIMIT, 25, 1, 100),
    // Operator alerts for stuck cleanups (IDs and counts only).
    alertEmail: env.DEMO_ALERT_EMAIL || base.teamEmail,
    // Time to press "Start" after the email is sent (the 60 minutes start later).
    linkTtlMinutes: 720, // owner rule: activation link valid 12 h
    retentionDays: intEnv(env.DEMO_RETENTION_DAYS, 30, 1, 365),
    dailyLimit: intEnv(env.DEMO_DAILY_LIMIT, 20, 1, 500),
    accessHosts: [
      ...DEFAULT_ACCESS_HOSTS,
      ...String(env.DEMO_ALLOWED_ACCESS_HOSTS || '').split(',').map((s) => s.trim()).filter(Boolean),
    ],
  };
}

export function resolveDemoRuntime(env = globalThis.process?.env || {}) {
  const config = readDemoConfig(env);
  if (env.QUOTE_LOCAL_MODE === '1' && !env.VERCEL) {
    const local = getLocalBackends();
    globalThis[LOCAL_PROVISIONER] ||= createLocalProvisioner({ origin: env.DEMO_LOCAL_ORIGIN || 'http://127.0.0.1:5173' });
    return {
      mode: 'local',
      config,
      service: createDemoService({
        store: local.store,
        mailer: local.mailer,
        provisioner: globalThis[LOCAL_PROVISIONER],
        config: {
          ...config,
          siteUrl: env.DEMO_LOCAL_ORIGIN || 'http://127.0.0.1:5173',
          hashSecret: config.hashSecret || 'local-development-only-not-a-secret',
          ledgerSecret: config.ledgerSecret || 'local-development-ledger-not-a-secret',
          ledgerRetentionMonths: config.ledgerRetentionMonths || 1, // local test value only
        },
      }),
    };
  }
  const missing = [];
  if (env.DEMO_ACCESS_ENABLED !== 'true') missing.push('DEMO_ACCESS_ENABLED=true');
  if (!env.QUOTE_SUPABASE_URL) missing.push('QUOTE_SUPABASE_URL');
  if (!env.QUOTE_SUPABASE_SERVICE_ROLE_KEY) missing.push('QUOTE_SUPABASE_SERVICE_ROLE_KEY');
  if (config.hashSecret.length < 32) missing.push('QUOTE_HASH_SECRET');
  if (config.ledgerSecret.length < 32 || config.ledgerSecret === config.hashSecret) missing.push('DEMO_LEDGER_SECRET');
  if (!config.ledgerRetentionMonths) missing.push('DEMO_LEDGER_RETENTION_MONTHS');
  if (env.QUOTE_EMAIL_MODE !== 'resend' || !env.RESEND_API_KEY) missing.push('QUOTE_EMAIL_MODE=resend + RESEND_API_KEY');
  const from = env.DEMO_EMAIL_FROM || env.QUOTE_EMAIL_FROM || env.CONTACT_EMAIL_FROM || '';
  if (!from) missing.push('DEMO_EMAIL_FROM');
  if (!/^https:\/\//.test(env.DEMO_PROVISIONER_URL || '')) missing.push('DEMO_PROVISIONER_URL');
  if ((env.DEMO_PROVISIONER_SECRET || '').length < 32) missing.push('DEMO_PROVISIONER_SECRET');
  if (missing.length) return { mode: 'unconfigured', config, missing };
  return {
    mode: 'live',
    config,
    service: createDemoService({
      store: createSupabaseStore({ url: env.QUOTE_SUPABASE_URL, serviceKey: env.QUOTE_SUPABASE_SERVICE_ROLE_KEY }),
      mailer: createResendMailer({ apiKey: env.RESEND_API_KEY, from }),
      provisioner: createHttpProvisioner({ url: env.DEMO_PROVISIONER_URL, secret: env.DEMO_PROVISIONER_SECRET, allowedHosts: config.accessHosts }),
      config,
    }),
  };
}

export function createDemoAccessHandler(resolve = resolveDemoRuntime) {
  return async function handler(req, res) {
    const runtime = resolve();
    if (req.method !== 'POST') return send(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED' }, { Allow: 'POST' });
    if (!originAllowed(req, runtime.config.allowedOrigins)) return send(res, 403, { ok: false, code: 'FORBIDDEN' });
    if (!String(header(req, 'content-type')).toLowerCase().startsWith('application/json')) {
      return send(res, 415, { ok: false, code: 'UNSUPPORTED_MEDIA_TYPE' });
    }
    if (Number(header(req, 'content-length')) > QUOTE_LIMITS.maxBodyBytes) return send(res, 413, { ok: false, code: 'PAYLOAD_TOO_LARGE' });
    if (!runtime.service) {
      console.error(`[demo] service not configured; missing: ${runtime.missing.join(', ')}`);
      return send(res, 503, { ok: false, code: 'DEMO_SERVICE_NOT_CONFIGURED' });
    }
    let body;
    try {
      body = await readBody(req);
    } catch {
      body = null;
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return send(res, 400, { ok: false, code: 'INVALID_INPUT' });
    try {
      if (body.action === 'request') {
        let productContext='';
        try {
          const url=new URL(header(req,'referer') || header(req,'origin'));
          const domain=url.hostname.split('.')[0];
          productContext=['erp','workforce'].includes(domain) ? domain : /^\/erp(?:\/|$)/.test(url.pathname)?'erp':/^\/workforce(?:\/|$)/.test(url.pathname)?'workforce':'';
        } catch { /* The ERP-only restriction also applies without a referrer. */ }
        const requested=String(body.request?.product || '').toLowerCase();
        if(requested !== 'erp' || (productContext && requested !== productContext))return send(res,400,{ok:false,code:'INVALID_INPUT',fieldErrors:{product:'context'}});

        return send(res, 200, markSimulated(runtime, await runtime.service.request(body.request, { ip: clientIp(req), userAgent: header(req, 'user-agent') })));
      }
      if (body.action === 'activate') return send(res, 200, await runtime.service.activate(body));
      return send(res, 400, { ok: false, code: 'INVALID_INPUT' });
    } catch (error) {
      if (error instanceof DemoError) {
        return send(
          res,
          error.status,
          { ok: false, code: error.code, ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}) },
          error.retryAfter ? { 'Retry-After': String(error.retryAfter) } : {}
        );
      }
      console.error(`[demo] unexpected failure: ${error?.code || error?.message || error}`);
      return send(res, 500, { ok: false, code: 'SERVER_ERROR' });
    }
  };
}
