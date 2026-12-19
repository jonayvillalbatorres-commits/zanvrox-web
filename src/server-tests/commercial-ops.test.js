import { describe, expect, test, vi } from 'vitest';
import { createCommercialMaintenanceHandler } from '../server/commercial/maintenance';
import { isRetryableEmailError, sendWithQuickRetry } from '../server/commercial/mailRetry';
import { ProvisionError, provisionCommercialProject } from '../server/commercial/provisionCommercialProject';
import { createDemoAccessHandler, resolveDemoRuntime } from '../server/demo/demoRuntime';
import { createHttpProvisioner, sanitizeAccess, signProvisionerRequest } from '../server/demo/provisioners';
import { createMemoryStorage, createMemoryStore, createOutboxMailer } from '../server/quote/memoryBackend';
import { createQuoteService } from '../server/quote/quoteService';
import { scanQuarantine } from '../server/quote/scanQuarantine';
import { pdfBytes, validInput } from './quote-fixtures';

const silent = { error: () => {}, info: () => {} };
const mockRes = () => {
  const res = { statusCode: 0, headers: {}, body: undefined };
  res.setHeader = (k, v) => {
    res.headers[k.toLowerCase()] = v;
  };
  res.status = (c) => {
    res.statusCode = c;
    return res;
  };
  res.json = (d) => {
    res.body = d;
    return res;
  };
  res.end = () => res;
  return res;
};
const jsonRes = (status, body) => ({ ok: status < 400, status, json: async () => body });

describe('ERP demo provisioner contract (HTTP, signed)', () => {
  test('signs every call with HMAC over timestamp and body', async () => {
    const fetcher = vi.fn(async () =>
      jsonRes(200, { ok: true, tenantRef: 'org_1', expiresAt: '2026-12-05T10:00:00Z', access: [{ app: 'erp', role: 'owner', url: 'https://app.zanvrox.com/auth/callback?token_hash=x&type=magiclink' }] })
    );
    const secret = 'p'.repeat(40);
    const p = createHttpProvisioner({ url: 'https://erp.example/functions/v1/demo-provision', secret, allowedHosts: ['app.zanvrox.com'], fetcher, clock: () => 1_700_000_000_000 });
    const result = await p.provision({ demoId: 'd1', product: 'erp', language: 'es', sessionMinutes: 60, warningMinutes: [10, 2] });
    expect(result.tenantRef).toBe('org_1');
    const [, init] = fetcher.mock.calls[0];
    expect(init.headers['x-zanvrox-timestamp']).toBe('1700000000');
    expect(init.headers['x-zanvrox-signature']).toBe(signProvisionerRequest(secret, '1700000000', init.body));
    expect(JSON.parse(init.body)).toEqual({ action: 'provision', demoId: 'd1', product: 'erp', language: 'es', sessionMinutes: 60, warningMinutes: [10, 2] });
  });

  test('revoke only counts as verified when the ERP says so explicitly', async () => {
    const answer = (body) => createHttpProvisioner({ url: 'https://x', secret: 's', allowedHosts: [], fetcher: async () => jsonRes(200, body) });
    const zero = { users: 0, organizations: 0, sessions: 0, records: 0, files: 0, conversations: 0 };
    expect(await answer({ ok: true, verified: true, remaining: zero }).revoke({ demoId: 'd' })).toEqual({ verified: true, remaining: zero });
    expect((await answer({ ok: true, verified: 'true', remaining: zero }).revoke({ demoId: 'd' })).verified).toBe(false);
    expect((await answer({ ok: true }).revoke({ demoId: 'd' })).verified).toBe(false);
  });

  test('never forwards unsafe access links to the browser', () => {
    const ok = [{ app: 'workforce', role: 'employee', url: 'https://app.zanvrox.com/w' }];
    expect(sanitizeAccess(ok, ['app.zanvrox.com'])).toHaveLength(1);
    for (const bad of [
      [{ app: 'erp', role: 'owner', url: 'http://app.zanvrox.com/' }],
      [{ app: 'erp', role: 'owner', url: 'https://evil.example/' }],
      [{ app: 'erp', role: 'owner', url: 'javascript:alert(1)' }],
      [{ app: 'erp', role: 'admin', url: 'https://app.zanvrox.com/' }],
      [{ app: 'bank', role: 'owner', url: 'https://app.zanvrox.com/' }],
      [],
    ]) {
      expect(() => sanitizeAccess(bad, ['app.zanvrox.com'])).toThrow();
    }
  });

  test('maps failures without leaking the response', async () => {
    const p = createHttpProvisioner({ url: 'https://x', secret: 's', allowedHosts: [], fetcher: async () => jsonRes(500, { error: 'stack trace' }) });
    await expect(p.revoke({ demoId: 'd', tenantRef: 't' })).rejects.toMatchObject({ code: 'PROVISIONER_FAILED' });
    const down = createHttpProvisioner({ url: 'https://x', secret: 's', allowedHosts: [], fetcher: async () => Promise.reject(new Error('ECONNREFUSED')) });
    await expect(down.revoke({ demoId: 'd' })).rejects.toMatchObject({ code: 'PROVISIONER_UNREACHABLE' });
  });
});

describe('POST /api/demo-access', () => {
  const req = (body, headers = {}) => ({ method: 'POST', body, headers: { 'content-type': 'application/json', host: 'zanvrox.com', ...headers } });

  test('stays disabled (503) until every piece, including the ERP provisioner, is configured', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const runtime = resolveDemoRuntime({
      QUOTE_SUPABASE_URL: 'https://c.supabase.co',
      QUOTE_SUPABASE_SERVICE_ROLE_KEY: 'k',
      QUOTE_HASH_SECRET: 'h'.repeat(40),
      QUOTE_EMAIL_MODE: 'resend',
      RESEND_API_KEY: 're',
      QUOTE_EMAIL_FROM: 'q@zanvrox.com',
    });
    expect(runtime.missing).toEqual([
      'DEMO_ACCESS_ENABLED=true',
      'DEMO_LEDGER_SECRET',
      'DEMO_LEDGER_RETENTION_MONTHS',
      'DEMO_PROVISIONER_URL',
      'DEMO_PROVISIONER_SECRET',
    ]);
    const full = {
      QUOTE_SUPABASE_URL: 'https://c.supabase.co',
      QUOTE_SUPABASE_SERVICE_ROLE_KEY: 'k',
      QUOTE_HASH_SECRET: 'h'.repeat(40),
      QUOTE_EMAIL_MODE: 'resend',
      RESEND_API_KEY: 're',
      QUOTE_EMAIL_FROM: 'q@zanvrox.com',
      DEMO_ACCESS_ENABLED: 'true',
      DEMO_PROVISIONER_URL: 'https://erp.example/functions/v1/demo-provision',
      DEMO_PROVISIONER_SECRET: 'p'.repeat(40),
      DEMO_LEDGER_RETENTION_MONTHS: '12',
    };
    // The ledger key is mandatory, long and separate from the abuse-hash key.
    expect(resolveDemoRuntime({ ...full, DEMO_LEDGER_SECRET: 'short' }).missing).toEqual(['DEMO_LEDGER_SECRET']);
    expect(resolveDemoRuntime({ ...full, DEMO_LEDGER_SECRET: 'h'.repeat(40) }).missing).toEqual(['DEMO_LEDGER_SECRET']);
    expect(resolveDemoRuntime({ ...full, DEMO_LEDGER_SECRET: 'L'.repeat(40) }).missing).toBeUndefined();
    // Retention is an explicit owner/legal decision: no default, 1–120 months.
    for (const bad of [undefined, '', '0', '121', '12.5', 'abc']) {
      expect(resolveDemoRuntime({ ...full, DEMO_LEDGER_SECRET: 'L'.repeat(40), DEMO_LEDGER_RETENTION_MONTHS: bad }).missing).toEqual([
        'DEMO_LEDGER_RETENTION_MONTHS',
      ]);
    }
    const res = mockRes();
    await createDemoAccessHandler(() => runtime)(req({ action: 'request', request: {} }), res);
    expect([res.statusCode, res.body.code]).toEqual([503, 'DEMO_SERVICE_NOT_CONFIGURED']);
    expect(resolveDemoRuntime({ QUOTE_LOCAL_MODE: '1', VERCEL: '1' }).mode).toBe('unconfigured');
    spy.mockRestore();
  });

  test('only ERP can request demo provisioning', async () => {
    const runtime = resolveDemoRuntime({ QUOTE_LOCAL_MODE: '1' });
    expect(runtime.config.allowedOrigins).toContain('https://erp.zanvrox.com');
    for (const product of ['workforce', 'both']) {
      const res = mockRes();
      await createDemoAccessHandler(() => runtime)(req({ action: 'request', request: { product } }), res);
      expect(res.body.fieldErrors.product).toBe('context');
    }
  });

  test('rejects foreign origins, wrong methods and unknown actions', async () => {
    const runtime = resolveDemoRuntime({ QUOTE_LOCAL_MODE: '1' });
    const handler = createDemoAccessHandler(() => runtime);
    for (const [r, status] of [
      [{ ...req({}), method: 'GET' }, 405],
      [req({ action: 'request' }, { origin: 'https://evil.example' }), 403],
      [req({ action: 'drop' }), 400],
      [req({ action: 'activate', token: 'nope' }), 404],
    ]) {
      const res = mockRes();
      await handler(r, res);
      expect(res.statusCode).toBe(status);
    }
  });
});

describe('scheduled maintenance (quotes + demos)', () => {
  test('requires CRON_SECRET and reports parts that are not configured', async () => {
    const env = { CRON_SECRET: 'c'.repeat(32) };
    const handler = createCommercialMaintenanceHandler({
      resolveQuote: () => ({ service: { runMaintenance: async () => ({ emailRetries: 0 }) } }),
      resolveDemo: () => ({ service: null }),
      env,
    });
    let res = mockRes();
    await handler({ headers: {} }, res);
    expect(res.statusCode).toBe(401);
    res = mockRes();
    await handler({ headers: { authorization: `Bearer ${env.CRON_SECRET}` } }, res);
    expect(res.body).toEqual({ ok: true, quotes: { emailRetries: 0 }, demos: 'not_configured' });
  });
});

describe('email retries without extra cost', () => {
  test('transient errors are retried once immediately; permanent ones are not', async () => {
    expect(isRetryableEmailError({ status: 503 })).toBe(true);
    expect(isRetryableEmailError({ status: 429 })).toBe(true);
    expect(isRetryableEmailError(new Error('timeout'))).toBe(true);
    expect(isRetryableEmailError({ status: 422 })).toBe(false);
    let calls = 0;
    const flaky = { send: async () => (++calls === 1 ? Promise.reject(Object.assign(new Error('x'), { status: 502 })) : { id: 'ok' }) };
    await expect(sendWithQuickRetry(flaky, {}, { sleep: async () => {} })).resolves.toEqual({ id: 'ok' });
    calls = 0;
    const invalid = { send: async () => (++calls, Promise.reject(Object.assign(new Error('x'), { status: 422 }))) };
    await expect(sendWithQuickRetry(invalid, {}, { sleep: async () => {} })).rejects.toBeDefined();
    expect(calls).toBe(1);
  });

  test('due retries are also processed when a new request arrives (no need to wait for the cron)', async () => {
    let failing = true;
    let current = new Date('2026-12-05T10:00:00Z');
    const store = createMemoryStore();
    const mailer = createOutboxMailer({ log: silent, fail: (m) => failing && m.to === 'first@example.com' });
    const service = createQuoteService({
      store,
      storage: createMemoryStorage(),
      mailer,
      config: { hashSecret: 'k'.repeat(40), retentionDays: 180, attachmentRetentionDays: 90, teamEmail: 't@zanvrox.test', privacyUrl: 'x' },
      now: () => current,
      log: silent,
      sleep: async () => {},
    });
    const first = await service.create(validInput({ email: 'first@example.com' }), {});
    expect((await store.getRequest(first.requestId)).customer_email_status).toBe('pending');
    failing = false;
    current = new Date('2026-12-05T10:06:00Z');
    await service.create(validInput({ email: 'second@example.com' }), {});
    expect((await store.getRequest(first.requestId)).customer_email_status).toBe('sent');
  });

  test('attachments can be switched off server-side', async () => {
    const service = createQuoteService({
      store: createMemoryStore(),
      storage: createMemoryStorage(),
      mailer: createOutboxMailer({ log: silent }),
      config: { hashSecret: 'k'.repeat(40), retentionDays: 180, attachmentRetentionDays: 90, attachmentsEnabled: false },
      log: silent,
    });
    const error = await service.create(validInput({ attachments: [{ name: 'a.pdf', size: 10 }] }), {}).catch((e) => e);
    expect(error.fieldErrors).toEqual({ attachments: 'disabled' });
    await expect(service.create(validInput(), {})).resolves.toMatchObject({ ok: true });
  });
});

describe('local antivirus scan of the quarantine', () => {
  const quarantine = async () => {
    const store = createMemoryStore();
    const storage = createMemoryStorage();
    const rows = ['clean', 'infected', 'error'].map((name, position) => ({
      id: `00000000-0000-4000-8000-00000000000${position}`,
      request_id: 'r',
      position,
      extension: 'pdf',
      storage_path: `r/${name}.pdf`,
      status: 'quarantined',
    }));
    await store.insertAttachments(rows);
    for (const r of rows) storage.objects.set(r.storage_path, pdfBytes());
    return { store, storage, rows };
  };

  test('only an explicit clean verdict unlocks a file; infected files are deleted; temp files always removed', async () => {
    const { store, storage, rows } = await quarantine();
    const written = new Set();
    let counter = 0;
    const summary = await scanQuarantine({
      store,
      storage,
      scanner: { engine: 'ClamAV test', scan: async (path) => (path.includes('0') ? 'clean' : path.includes('1') ? 'infected' : 'error') },
      writeTemp: async (bytes, ext) => {
        const p = `/tmp/${counter++}.${ext}`;
        written.add(p);
        return p;
      },
      removeTemp: async (p) => written.delete(p),
      log: silent,
    });
    expect(summary).toEqual({ scanned: 3, clean: 1, infected: 1, errors: 1 });
    expect(written.size).toBe(0);
    const after = await store.listAttachments('r');
    expect(after.map((a) => [a.status, a.scan_result])).toEqual([
      ['clean', 'clean'],
      ['rejected', 'infected'],
      ['quarantined', 'error'],
    ]);
    expect(after[0].scan_engine).toBe('ClamAV test');
    expect(storage.objects.has(rows[1].storage_path)).toBe(false);
  });
});

describe('zanvrox-commercial provisioning (cost guard)', () => {
  const api = (routes) => {
    const calls = [];
    const fetcher = vi.fn(async (url, init) => {
      const key = `${init.method} ${url.replace('https://api.supabase.com/v1', '')}`;
      calls.push(key);
      const hit = Object.entries(routes).find(([k]) => key.startsWith(k));
      return hit ? jsonRes(200, typeof hit[1] === 'function' ? hit[1](init) : hit[1]) : jsonRes(404, {});
    });
    return { calls, fetcher };
  };
  const migrations = [{ name: '0001.sql', sql: 'select 1' }];

  test('refuses any organization that is not on the Free plan', async () => {
    const { fetcher, calls } = api({ 'GET /organizations/zanvrox': { plan: 'pro' } });
    await expect(provisionCommercialProject({ token: 't', orgSlug: 'zanvrox', migrations, apply: true, fetcher })).rejects.toBeInstanceOf(ProvisionError);
    expect(calls.some((c) => c.startsWith('POST'))).toBe(false);
  });

  test('dry run changes nothing', async () => {
    const { fetcher, calls } = api({ 'GET /organizations/free-org': { plan: 'free' }, 'GET /projects': [] });
    const result = await provisionCommercialProject({ token: 't', orgSlug: 'free-org', migrations, fetcher });
    expect(result).toMatchObject({ dryRun: true, plan: { region: 'ca-central-1', project: 'create zanvrox-commercial' } });
    expect(calls.every((c) => c.startsWith('GET'))).toBe(true);
  });

  test('apply: creates in Canada, applies migrations, exposes the schema and verifies isolation', async () => {
    const bodies = [];
    const { fetcher, calls } = api({
      'GET /organizations/free-org': { plan: 'free' },
      'GET /projects/abc/api-keys': [{ type: 'secret', api_key: 'sb_secret_x' }],
      'GET /projects/abc': { status: 'ACTIVE_HEALTHY' },
      'GET /projects': [],
      'POST /projects/abc/database/query': (init) => {
        bodies.push(JSON.parse(init.body).query);
        return [{ private_bucket: 1, rls_on: true, policies: 0, anon_usage: false }];
      },
      'POST /projects': (init) => {
        expect(JSON.parse(init.body)).toMatchObject({ name: 'zanvrox-commercial', region: 'ca-central-1', organization_id: 'free-org' });
        return { id: 'abc' };
      },
      'PATCH /projects/abc/postgrest': {},
    });
    const result = await provisionCommercialProject({ token: 't', orgSlug: 'free-org', migrations, apply: true, dbPassword: 'x'.repeat(30), fetcher, sleep: async () => {} });
    expect(result).toMatchObject({ ref: 'abc', url: 'https://abc.supabase.co', serviceKey: 'sb_secret_x' });
    expect(bodies[0]).toBe('select 1');
    expect(calls).toContain('PATCH /projects/abc/postgrest');
  });

  test('fails loudly if isolation checks do not pass', async () => {
    const { fetcher } = api({
      'GET /organizations/free-org': { plan: 'free' },
      'GET /projects/abc': { status: 'ACTIVE_HEALTHY' },
      'GET /projects': [{ id: 'abc', name: 'zanvrox-commercial' }],
      'POST /projects/abc/database/query': [{ private_bucket: 1, rls_on: true, policies: 1, anon_usage: true }],
      'PATCH /projects/abc/postgrest': {},
    });
    await expect(provisionCommercialProject({ token: 't', orgSlug: 'free-org', migrations, apply: true, fetcher, sleep: async () => {} })).rejects.toThrow(/Isolation checks failed/);
  });
});
