// Demo provisioners: the component that creates and removes an isolated demo
// tenant inside ERP/Workforce. The real one is an HTTP call to an ERP edge
// function that does NOT exist yet (see docs/demo-erp-integration.md); until
// it is deployed the demo service stays disabled (503). The local one is for
// `npm run dev` only and is refused on Vercel.
import { createHmac } from 'node:crypto';

const TIMEOUT_MS = 30000;

export class ProvisionerError extends Error {
  constructor(code, status) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

export const signProvisionerRequest = (secret, timestamp, body) =>
  createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');

const ROLES = new Set(['owner', 'manager', 'employee']);
const APPS = new Set(['erp', 'workforce']);

// Never trust what comes back: only https URLs on approved hosts are passed
// to the browser (prevents an open redirect if the ERP side misbehaves).
export function sanitizeAccess(access, allowedHosts) {
  if (!Array.isArray(access) || access.length === 0 || access.length > 4) throw new ProvisionerError('BAD_RESPONSE');
  return access.map((a) => {
    let url;
    try {
      url = new URL(a?.url);
    } catch {
      throw new ProvisionerError('BAD_RESPONSE');
    }
    if (url.protocol !== 'https:' || !allowedHosts.includes(url.host)) throw new ProvisionerError('BAD_RESPONSE');
    if (!APPS.has(a.app) || !ROLES.has(a.role)) throw new ProvisionerError('BAD_RESPONSE');
    return { app: a.app, role: a.role, url: url.toString() };
  });
}

export function createHttpProvisioner({ url, secret, allowedHosts, fetcher = globalThis.fetch, clock = () => Date.now() }) {
  async function call(payload) {
    const body = JSON.stringify(payload);
    const timestamp = String(Math.floor(clock() / 1000));
    let res;
    try {
      res = await fetcher(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-zanvrox-timestamp': timestamp,
          'x-zanvrox-signature': signProvisionerRequest(secret, timestamp, body),
        },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new ProvisionerError('PROVISIONER_UNREACHABLE');
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) throw new ProvisionerError('PROVISIONER_FAILED', res.status);
    return data;
  }

  return {
    kind: 'http',
    async provision({ demoId, product, language, sessionMinutes, warningMinutes }) {
      const data = await call({ action: 'provision', demoId, product, language, sessionMinutes, warningMinutes });
      if (typeof data.tenantRef !== 'string' || !data.tenantRef || data.tenantRef.length > 120) {
        throw new ProvisionerError('BAD_RESPONSE');
      }
      return { tenantRef: data.tenantRef, expiresAt: data.expiresAt, access: sanitizeAccess(data.access, allowedHosts) };
    },
    // Must be idempotent and report what is left: { verified, remaining: {…: 0} }.
    async revoke({ demoId, tenantRef }) {
      const data = await call({ action: 'revoke', demoId, tenantRef: tenantRef || null });
      return { verified: data.verified === true, remaining: data.remaining };
    },
  };
}

// LOCAL TEST ONLY: no tenant is created; links point to the public product pages.
export function createLocalProvisioner({ origin = 'http://127.0.0.1:5173', now = () => new Date(), failNext = null } = {}) {
  const tenants = new Map();
  return {
    kind: 'local',
    tenants,
    async provision({ demoId, product, sessionMinutes, language = 'en' }) {
      if (failNext?.()) throw new ProvisionerError('PROVISIONER_FAILED', 503);
      const tenantRef = `local-${demoId.slice(0, 8)}`;
      tenants.set(tenantRef, { demoId, active: true });
      const access = [];
      if (product !== 'workforce') access.push({ app: 'erp', role: 'owner', url: `${origin}/erp/overview?lang=${encodeURIComponent(language)}#tour` });
      if (product !== 'erp') {
        access.push({ app: 'workforce', role: 'manager', url: `${origin}/workforce?lang=${encodeURIComponent(language)}#tour` });
        access.push({ app: 'workforce', role: 'employee', url: `${origin}/workforce?lang=${encodeURIComponent(language)}#tour` });
      }
      return { tenantRef, expiresAt: new Date(now().getTime() + sessionMinutes * 60000).toISOString(), access };
    },
    async revoke({ tenantRef }) {
      if (tenantRef) tenants.delete(tenantRef);
      return { verified: true, remaining: { users: 0, organizations: 0, sessions: 0, records: 0, files: 0, conversations: 0 } };
    },
  };
}
