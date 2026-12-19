// In-memory store, storage and email outbox. Used by tests and by the local
// dev server (QUOTE_LOCAL_MODE=1). Nothing leaves the process: emails are only
// recorded in the outbox, uploads live in memory.
import { randomBytes } from 'node:crypto';

const clone = (v) => (v == null ? v : structuredClone(v));

export function createMemoryStore() {
  const requests = new Map();
  const attachments = new Map();
  const events = [];
  const rate = new Map();
  const demos = new Map();
  const demoEvents = [];
  const ledger = new Map();
  const OPEN = new Set(['link_sent', 'activating', 'active']);

  const matchDemo = (d, f) =>
    (!f.status || d.status === f.status) &&
    (!f.tenantStatus || d.tenant_status === f.tenantStatus) &&
    (!f.tokenExpiredBefore || d.token_expires_at < f.tokenExpiredBefore) &&
    (!f.sessionEndedBefore || (d.session_expires_at && d.session_expires_at <= f.sessionEndedBefore)) &&
    (!f.consumedBefore || (d.consumed_at && d.consumed_at < f.consumedBefore)) &&
    (!f.cleanupDueBefore || !d.next_cleanup_at || d.next_cleanup_at <= f.cleanupDueBefore) &&
    (!f.emailDueBefore ||
      (d.email_status === 'pending' && d.next_email_attempt_at && d.next_email_attempt_at <= f.emailDueBefore && d.email_attempts < f.maxEmailAttempts));

  return {
    requests,
    attachments,
    events,
    demos,
    demoEvents,
    async insertRequest(row) {
      for (const r of requests.values()) {
        if (r.idempotency_key === row.idempotency_key || r.reference === row.reference) {
          const error = new Error('duplicate');
          error.code = 'DUPLICATE_KEY';
          throw error;
        }
      }
      requests.set(row.id, clone(row));
      return clone(row);
    },
    async findRequestByIdempotencyKey(key) {
      return clone([...requests.values()].find((r) => r.idempotency_key === key) || null);
    },
    async findRecentByFingerprint(fp, sinceIso) {
      return clone([...requests.values()].find((r) => r.fingerprint === fp && r.received_at >= sinceIso) || null);
    },
    async getRequest(id) {
      return clone(requests.get(id) || null);
    },
    async updateRequest(id, patch) {
      const next = { ...requests.get(id), ...patch };
      requests.set(id, next);
      return clone(next);
    },
    async insertAttachments(rows) {
      rows.forEach((r) => attachments.set(r.id, clone({ risk_flags: [], ...r })));
    },
    async listAttachments(requestId) {
      return clone([...attachments.values()].filter((a) => a.request_id === requestId).sort((a, b) => a.position - b.position));
    },
    async listQuarantined(limit) {
      return clone([...attachments.values()].filter((a) => a.status === 'quarantined').slice(0, limit));
    },
    async getAttachment(id) {
      return clone(attachments.get(id) || null);
    },
    async updateAttachment(id, patch) {
      attachments.set(id, { ...attachments.get(id), ...patch });
    },
    async logEvent(e) {
      events.push({ ...clone(e), created_at: new Date().toISOString() });
    },
    async rateLimitHit(bucket, windowSeconds, max) {
      const windowStart = Math.floor(Date.now() / 1000 / windowSeconds) * windowSeconds;
      const key = `${bucket}@${windowStart}`;
      const hits = (rate.get(key) || 0) + 1;
      rate.set(key, hits);
      return hits <= max;
    },
    async listStaleUploads(beforeIso) {
      return clone([...requests.values()].filter((r) => r.status === 'awaiting_uploads' && r.received_at < beforeIso));
    },
    async listEmailRetries(nowIso, maxAttempts) {
      return clone(
        [...requests.values()].filter(
          (r) =>
            r.status !== 'awaiting_uploads' &&
            (r.team_email_status === 'pending' || r.customer_email_status === 'pending') &&
            r.email_attempts > 0 &&
            r.email_attempts < maxAttempts &&
            r.next_email_attempt_at &&
            r.next_email_attempt_at <= nowIso
        )
      );
    },
    async listAttachmentsDueForPurge(nowIso) {
      return clone(
        [...attachments.values()].filter((a) => {
          if (a.status === 'deleted') return false;
          const r = requests.get(a.request_id);
          return a.retain_until <= nowIso || (r && r.retain_until <= nowIso);
        })
      );
    },
    async deleteExpiredRequests(nowIso) {
      let n = 0;
      for (const r of [...requests.values()]) {
        const files = [...attachments.values()].filter((a) => a.request_id === r.id);
        if (r.retain_until <= nowIso && files.every((a) => a.status === 'deleted')) {
          files.forEach((a) => attachments.delete(a.id));
          requests.delete(r.id);
          n += 1;
        }
      }
      return n;
    },
    async pruneRateLimits() {
      /* windows expire naturally in memory */
    },
    // Demo access.
    ledger,
    async insertDemo(row) {
      for (const d of demos.values()) {
        const openClash = d.identity_hmac === row.identity_hmac && OPEN.has(d.status);
        if (d.idempotency_key === row.idempotency_key || d.token_hash === row.token_hash || openClash) {
          throw Object.assign(new Error('duplicate'), { code: 'DUPLICATE_KEY' });
        }
      }
      demos.set(row.id, clone(row));
      return clone(row);
    },
    async findDemoByIdempotencyKey(key) {
      return clone([...demos.values()].find((d) => d.idempotency_key === key) || null);
    },
    async findDemoByTokenHash(hash) {
      return clone([...demos.values()].find((d) => d.token_hash === hash) || null);
    },
    async deleteExpiredLinks(identity, nowIso) {
      for (const d of [...demos.values()]) {
        if (d.identity_hmac === identity && d.status === 'link_sent' && d.token_expires_at <= nowIso) demos.delete(d.id);
      }
    },
    // Single atomic step, like the conditional UPDATE in PostgREST.
    async claimDemo(id, tokenHash, nowIso) {
      const d = demos.get(id);
      if (!d || d.token_hash !== tokenHash || d.status !== 'link_sent' || d.consumed_at || d.token_expires_at <= nowIso) return null;
      const next = { ...d, status: 'activating', consumed_at: nowIso };
      demos.set(id, next);
      return clone(next);
    },
    async getDemo(id) {
      return clone(demos.get(id) || null);
    },
    async updateDemo(id, patch) {
      if (!demos.has(id)) return null;
      const next = { ...demos.get(id), ...patch };
      demos.set(id, next);
      return clone(next);
    },
    async updateDemoIf(id, expectedStatus, patch) {
      const d = demos.get(id);
      if (!d || d.status !== expectedStatus) return null;
      const next = { ...d, ...patch };
      demos.set(id, next);
      return clone(next);
    },
    async deleteDemo(id) {
      demos.delete(id);
      for (let i = demoEvents.length - 1; i >= 0; i -= 1) if (demoEvents[i].demo_id === id) demoEvents.splice(i, 1);
    },
    async deleteDemoIf(id, expectedStatus) {
      const d = demos.get(id);
      if (!d || d.status !== expectedStatus) return false;
      demos.delete(id);
      return true;
    },
    async listDemos(filter) {
      const rows = [...demos.values()].filter((d) => matchDemo(d, filter));
      // Oldest due cleanup first, like `order=next_cleanup_at.asc.nullsfirst`.
      if (filter.cleanupDueBefore) rows.sort((a, b) => String(a.next_cleanup_at || '').localeCompare(String(b.next_cleanup_at || '')));
      return clone(rows.slice(0, filter.limit || 100));
    },
    async deleteExpiredDemos(nowIso) {
      let n = 0;
      for (const d of [...demos.values()]) {
        if (d.retain_until <= nowIso && ['none', 'deleted'].includes(d.tenant_status) && ['expired', 'revoked', 'failed'].includes(d.status)) {
          demos.delete(d.id);
          n += 1;
        }
      }
      return n;
    },
    // Ledger: only HMAC(normalized email) + product (+ retention month).
    async listConsumedProducts(identity) {
      return [...ledger.values()].filter((l) => l.identity_hmac === identity).map((l) => l.product);
    },
    async consumeDemoProducts(identity, products, expiresOn) {
      if (products.some((p) => ledger.has(`${identity}:${p}`))) return false;
      products.forEach((p) => ledger.set(`${identity}:${p}`, { identity_hmac: identity, product: p, expires_on: expiresOn }));
      return true;
    },
    async releaseDemoProducts(identity, products) {
      products.forEach((p) => ledger.delete(`${identity}:${p}`));
    },
    async purgeDemoLedger(today) {
      let n = 0;
      for (const [k, l] of [...ledger.entries()]) {
        if (l.expires_on <= today) {
          ledger.delete(k);
          n += 1;
        }
      }
      return n;
    },
    async logDemoEvent(e) {
      demoEvents.push({ ...clone(e), created_at: new Date().toISOString() });
    },
  };
}

// Upload URLs point at the dev-only route served by vite.config.js.
export function createMemoryStorage({ uploadBase = '/api/_dev/quote-upload' } = {}) {
  const objects = new Map();
  const tokens = new Map();
  return {
    objects,
    async createUploadUrl(path, { contentType } = {}) {
      const token = randomBytes(18).toString('base64url');
      tokens.set(token, { path, contentType, expires: Date.now() + 2 * 3600 * 1000 });
      return { url: `${uploadBase}/${token}` };
    },
    // Called by the dev upload route. Mirrors Supabase: one write per token,
    // no overwrite, size and content type enforced by the bucket.
    acceptUpload(token, bytes, contentType, maxBytes) {
      const entry = tokens.get(token);
      if (!entry || entry.expires < Date.now()) return 403;
      if (objects.has(entry.path)) return 409;
      if (bytes.length > maxBytes) return 413;
      if (entry.contentType && contentType !== entry.contentType) return 415;
      tokens.delete(token);
      objects.set(entry.path, new Uint8Array(bytes));
      return 200;
    },
    async download(path) {
      return objects.get(path) || null;
    },
    async remove(paths) {
      paths.forEach((p) => objects.delete(p));
    },
    async createSignedUrl(path, seconds) {
      return { url: `/api/_dev/quote-file/${encodeURIComponent(path)}?expires=${seconds}` };
    },
  };
}

export function createOutboxMailer({ log = console, fail = null } = {}) {
  const outbox = [];
  return {
    outbox,
    async send(message) {
      if (fail && fail(message)) throw Object.assign(new Error('simulated email failure'), { code: 'EMAIL_FAILED' });
      outbox.push(message);
      log.info?.(`[quote outbox] NOT SENT (local/test) to=${message.to} subject="${message.subject}"`);
      return { id: `outbox-${outbox.length}` };
    },
  };
}
