// Supabase adapters over plain HTTP (PostgREST + Storage API), server-side
// only, with the service key of the COMMERCIAL project/schema. Tables live in
// the `commercial` schema (see supabase/commercial/migrations).
const SCHEMA = 'commercial';
const TIMEOUT_MS = 15000;

class BackendError extends Error {
  constructor(code, status, detail) {
    super(code);
    this.code = code;
    this.status = status;
    this.detail = detail;
  }
}

const authHeaders = (key) => ({
  apikey: key,
  // Legacy service_role keys are JWTs; new `sb_secret_…` keys go in apikey only.
  ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}),
});

const q = (v) => encodeURIComponent(v);

export function createSupabaseStore({ url, serviceKey, fetcher = globalThis.fetch }) {
  const base = `${url.replace(/\/$/, '')}/rest/v1`;

  async function call(method, path, { body, prefer, read = true } = {}) {
    const headers = {
      ...authHeaders(serviceKey),
      'Accept-Profile': SCHEMA,
      'Content-Profile': SCHEMA,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(prefer ? { Prefer: prefer } : {}),
    };
    const res = await fetcher(`${base}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = read ? await res.json().catch(() => null) : null;
    if (!res.ok) {
      if (res.status === 409 || data?.code === '23505') throw new BackendError('DUPLICATE_KEY', res.status);
      throw new BackendError('DB_ERROR', res.status, data?.code || null);
    }
    return data;
  }

  const one = (rows) => (Array.isArray(rows) ? rows[0] || null : rows);

  return {
    insertRequest: async (row) => one(await call('POST', '/quote_requests', { body: row, prefer: 'return=representation' })),
    findRequestByIdempotencyKey: async (key) =>
      one(await call('GET', `/quote_requests?idempotency_key=eq.${q(key)}&limit=1`)),
    findRecentByFingerprint: async (fp, sinceIso) =>
      one(
        await call(
          'GET',
          `/quote_requests?fingerprint=eq.${q(fp)}&received_at=gte.${q(sinceIso)}&order=received_at.desc&limit=1`
        )
      ),
    getRequest: async (id) => one(await call('GET', `/quote_requests?id=eq.${q(id)}&limit=1`)),
    updateRequest: async (id, patch) =>
      one(await call('PATCH', `/quote_requests?id=eq.${q(id)}`, { body: patch, prefer: 'return=representation' })),
    insertAttachments: (rows) => call('POST', '/quote_attachments', { body: rows, prefer: 'return=minimal', read: false }),
    listAttachments: (requestId) =>
      call('GET', `/quote_attachments?request_id=eq.${q(requestId)}&order=position.asc`),
    listQuarantined: (limit) => call('GET', `/quote_attachments?status=eq.quarantined&order=created_at.asc&limit=${Number(limit) || 50}`),
    getAttachment: async (id) => one(await call('GET', `/quote_attachments?id=eq.${q(id)}&limit=1`)),
    updateAttachment: (id, patch) =>
      call('PATCH', `/quote_attachments?id=eq.${q(id)}`, { body: patch, prefer: 'return=minimal', read: false }),
    logEvent: (e) => call('POST', '/quote_events', { body: e, prefer: 'return=minimal', read: false }),
    rateLimitHit: async (bucket, windowSeconds, max) =>
      Boolean(
        await call('POST', '/rpc/quote_rate_limit_hit', {
          body: { p_bucket: bucket, p_window_seconds: windowSeconds, p_max: max },
        })
      ),
    listStaleUploads: (beforeIso) =>
      call('GET', `/quote_requests?status=eq.awaiting_uploads&received_at=lt.${q(beforeIso)}&limit=50`),
    listEmailRetries: (nowIso, maxAttempts) =>
      call(
        'GET',
        `/quote_requests?status=neq.awaiting_uploads&or=(team_email_status.eq.pending,customer_email_status.eq.pending)&email_attempts=gt.0&email_attempts=lt.${maxAttempts}&next_email_attempt_at=lte.${q(nowIso)}&limit=50`
      ),
    listAttachmentsDueForPurge: (nowIso) => call('POST', '/rpc/quote_attachments_due_for_purge', { body: { p_now: nowIso } }),
    deleteExpiredRequests: async (nowIso) =>
      Number(await call('POST', '/rpc/quote_delete_expired_requests', { body: { p_now: nowIso } })) || 0,
    pruneRateLimits: (beforeIso) =>
      call('DELETE', `/quote_rate_limits?window_start=lt.${q(beforeIso)}`, { prefer: 'return=minimal', read: false }),

    // Demo access.
    insertDemo: async (row) => one(await call('POST', '/demo_requests', { body: row, prefer: 'return=representation' })),
    findDemoByIdempotencyKey: async (key) => one(await call('GET', `/demo_requests?idempotency_key=eq.${q(key)}&limit=1`)),
    findDemoByTokenHash: async (hash) => one(await call('GET', `/demo_requests?token_hash=eq.${q(hash)}&limit=1`)),
    deleteExpiredLinks: (identity, nowIso) =>
      call('DELETE', `/demo_requests?identity_hmac=eq.${q(identity)}&status=eq.link_sent&token_expires_at=lte.${q(nowIso)}`, {
        prefer: 'return=minimal',
        read: false,
      }),
    // Conditional UPDATE: atomic in Postgres, so only one activation can win.
    claimDemo: async (id, tokenHash, nowIso) =>
      one(
        await call(
          'PATCH',
          `/demo_requests?id=eq.${q(id)}&token_hash=eq.${q(tokenHash)}&status=eq.link_sent&consumed_at=is.null&token_expires_at=gt.${q(nowIso)}`,
          { body: { status: 'activating', consumed_at: nowIso }, prefer: 'return=representation' }
        )
      ),
    getDemo: async (id) => one(await call('GET', `/demo_requests?id=eq.${q(id)}&limit=1`)),
    updateDemo: async (id, patch) =>
      one(await call('PATCH', `/demo_requests?id=eq.${q(id)}`, { body: patch, prefer: 'return=representation' })),
    updateDemoIf: async (id, expectedStatus, patch) =>
      one(
        await call('PATCH', `/demo_requests?id=eq.${q(id)}&status=eq.${q(expectedStatus)}`, {
          body: patch,
          prefer: 'return=representation',
        })
      ),
    deleteDemo: (id) => call('DELETE', `/demo_requests?id=eq.${q(id)}`, { prefer: 'return=minimal', read: false }),
    deleteDemoIf: async (id, expectedStatus) =>
      ((await call('DELETE', `/demo_requests?id=eq.${q(id)}&status=eq.${q(expectedStatus)}&select=id`, { prefer: 'return=representation' })) || [])
        .length > 0,
    listConsumedProducts: async (identity) =>
      ((await call('GET', `/demo_consumption?identity_hmac=eq.${q(identity)}&select=product`)) || []).map((r) => r.product),
    // All-or-nothing in one transaction (RPC); false if any product was already used.
    consumeDemoProducts: async (identity, products, expiresOn) =>
      Boolean(await call('POST', '/rpc/demo_consume', { body: { p_identity: identity, p_products: products, p_expires_on: expiresOn } })),
    releaseDemoProducts: (identity, products) =>
      call('DELETE', `/demo_consumption?identity_hmac=eq.${q(identity)}&product=in.(${products.map(q).join(',')})`, {
        prefer: 'return=minimal',
        read: false,
      }),
    purgeDemoLedger: async (today) =>
      ((await call('DELETE', `/demo_consumption?expires_on=lte.${q(today)}&select=product`, { prefer: 'return=representation' })) || []).length,
    listDemos: (f) => {
      const parts = [];
      if (f.status) parts.push(`status=eq.${q(f.status)}`);
      if (f.tenantStatus) parts.push(`tenant_status=eq.${q(f.tenantStatus)}`);
      if (f.tokenExpiredBefore) parts.push(`token_expires_at=lt.${q(f.tokenExpiredBefore)}`);
      if (f.sessionEndedBefore) parts.push(`session_expires_at=lte.${q(f.sessionEndedBefore)}`);
      if (f.consumedBefore) parts.push(`consumed_at=lt.${q(f.consumedBefore)}`);
      if (f.cleanupDueBefore) {
        parts.push(`or=(next_cleanup_at.is.null,next_cleanup_at.lte.${q(f.cleanupDueBefore)})`, 'order=next_cleanup_at.asc.nullsfirst');
      }
      if (f.emailDueBefore) {
        parts.push('email_status=eq.pending', `next_email_attempt_at=lte.${q(f.emailDueBefore)}`, `email_attempts=lt.${f.maxEmailAttempts}`);
      }
      return call('GET', `/demo_requests?${parts.join('&')}&limit=${Math.min(Math.max(f.limit || 100, 1), 1000)}`);
    },
    deleteExpiredDemos: async (nowIso) =>
      (
        (await call(
          'DELETE',
          `/demo_requests?retain_until=lte.${q(nowIso)}&tenant_status=in.(none,deleted)&status=in.(expired,revoked,failed)&select=id`,
          { prefer: 'return=representation' }
        )) || []
      ).length,
    logDemoEvent: (e) => call('POST', '/demo_events', { body: e, prefer: 'return=minimal', read: false }),
  };
}

export function createSupabaseStorage({ url, serviceKey, bucket, fetcher = globalThis.fetch }) {
  const base = `${url.replace(/\/$/, '')}/storage/v1`;
  const objectPath = (path) => `${q(bucket)}/${path.split('/').map(q).join('/')}`;

  async function call(method, path, body) {
    return fetcher(`${base}${path}`, {
      method,
      headers: { ...authHeaders(serviceKey), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS * 4),
    });
  }

  return {
    // Signed upload URL: the browser PUTs the file straight to Storage, so
    // large files never pass through a Vercel function. One use, ~2 h validity.
    async createUploadUrl(path) {
      const res = await call('POST', `/object/upload/sign/${objectPath(path)}`, {});
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) throw new BackendError('STORAGE_SIGN_FAILED', res.status);
      return { url: `${base}${data.url}`, headers: { 'x-upsert': 'false' } };
    },
    async download(path) {
      const res = await call('GET', `/object/authenticated/${objectPath(path)}`);
      if (res.status === 400 || res.status === 404) return null;
      if (!res.ok) throw new BackendError('STORAGE_READ_FAILED', res.status);
      return new Uint8Array(await res.arrayBuffer());
    },
    async remove(paths) {
      if (!paths.length) return;
      const res = await call('DELETE', `/object/${q(bucket)}`, { prefixes: paths });
      if (!res.ok) throw new BackendError('STORAGE_DELETE_FAILED', res.status);
    },
    async createSignedUrl(path, seconds) {
      const res = await call('POST', `/object/sign/${objectPath(path)}`, { expiresIn: seconds });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.signedURL) throw new BackendError('STORAGE_SIGN_FAILED', res.status);
      return { url: `${base}${data.signedURL}`, expiresIn: seconds };
    },
  };
}

export function createResendMailer({ apiKey, from, fetcher = globalThis.fetch }) {
  return {
    async send({ to, replyTo, subject, text, html, idempotencyKey }) {
      const res = await fetcher('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
        },
        body: JSON.stringify({ from, to: [to], ...(replyTo ? { reply_to: replyTo } : {}), subject, text, html }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new BackendError('EMAIL_FAILED', res.status, data?.name || null);
      return { id: data?.id || null };
    },
  };
}
