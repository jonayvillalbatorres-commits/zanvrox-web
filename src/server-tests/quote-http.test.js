import { describe, expect, test, vi } from 'vitest';
import { createMemoryStorage, createMemoryStore, createOutboxMailer } from '../server/quote/memoryBackend';
import {
  clientIp,
  createQuoteMaintenanceHandler,
  createQuoteRequestHandler,
  readQuoteConfig,
  resolveQuoteRuntime,
} from '../server/quote/quoteRuntime';
import { createQuoteService } from '../server/quote/quoteService';
import { createResendMailer, createSupabaseStorage, createSupabaseStore } from '../server/quote/supabaseBackend';
import { validInput } from './quote-fixtures';

const silent = { error: () => {}, info: () => {} };

const mockRes = () => {
  const res = { statusCode: 0, headers: {}, body: undefined };
  res.setHeader = (k, v) => {
    res.headers[k.toLowerCase()] = v;
  };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.body = data;
    return res;
  };
  res.end = () => res;
  return res;
};

const req = ({ method = 'POST', body, headers = {} } = {}) => ({
  method,
  body,
  headers: { 'content-type': 'application/json', host: 'zanvrox.com', ...headers },
});

const localRuntime = () => {
  const deps = { store: createMemoryStore(), storage: createMemoryStorage(), mailer: createOutboxMailer({ log: silent }) };
  const config = { ...readQuoteConfig({}), hashSecret: 'x'.repeat(40) };
  const service = createQuoteService({ ...deps, config, log: silent });
  return { ...deps, runtime: () => ({ mode: 'local', config, service }) };
};

describe('POST /api/quote-request', () => {
  test('creates a request end to end and never caches the response', async () => {
    const { runtime, mailer } = localRuntime();
    const res = mockRes();
    await createQuoteRequestHandler(runtime)(req({ body: { action: 'create', request: validInput() } }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ ok: true, status: 'received' });
    expect(res.headers['cache-control']).toBe('no-store');
    expect(mailer.outbox).toHaveLength(2);
  });

  test.each([
    [{ method: 'GET' }, 405, 'METHOD_NOT_ALLOWED'],
    [{ headers: { 'content-type': 'text/plain' }, body: '{}' }, 415, 'UNSUPPORTED_MEDIA_TYPE'],
    [{ headers: { origin: 'https://evil.example' }, body: {} }, 403, 'FORBIDDEN'],
    [{ headers: { 'content-length': '999999' }, body: {} }, 413, 'PAYLOAD_TOO_LARGE'],
    [{ body: { action: 'create', request: validInput({ description: 'x'.repeat(70000) }) } }, 413, 'PAYLOAD_TOO_LARGE'],
    [{ body: 'not json' }, 400, 'INVALID_INPUT'],
    [{ body: [] }, 400, 'INVALID_INPUT'],
    [{ body: { action: 'delete' } }, 400, 'INVALID_INPUT'],
    [{ body: { action: 'create', request: validInput({ email: 'x' }) } }, 400, 'INVALID_INPUT'],
  ])('rejects %j with %i', async (options, status, code) => {
    const { runtime } = localRuntime();
    const res = mockRes();
    await createQuoteRequestHandler(runtime)(req(options), res);
    expect(res.statusCode).toBe(status);
    expect(res.body.code).toBe(code);
  });

  test('accepts same-site origins and the configured list', async () => {
    const { runtime } = localRuntime();
    for (const origin of ['https://zanvrox.com', 'https://www.zanvrox.com']) {
      const res = mockRes();
      await createQuoteRequestHandler(runtime)(req({ headers: { origin }, body: { action: 'create', request: validInput() } }), res);
      expect(res.statusCode).toBe(200);
    }
  });

  test('rate limiting answers 429 with Retry-After', async () => {
    const { runtime } = localRuntime();
    const handler = createQuoteRequestHandler(runtime);
    let res;
    for (let i = 0; i < 6; i += 1) {
      res = mockRes();
      await handler(req({ headers: { 'x-forwarded-for': '203.0.113.9' }, body: { action: 'create', request: validInput({ email: `p${i}@example.com` }) } }), res);
    }
    expect(res.statusCode).toBe(429);
    expect(res.headers['retry-after']).toBe('3600');
  });

  test('unexpected failures are logged without leaking details', async () => {
    const { runtime } = localRuntime();
    const broken = () => ({ ...runtime(), service: { create: () => Promise.reject(new Error('db password=secret')) } });
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = mockRes();
    await createQuoteRequestHandler(broken)(req({ body: { action: 'create', request: validInput() } }), res);
    expect(res.statusCode).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('secret');
    spy.mockRestore();
  });

  test('responds 503 while the service is not activated and does not reveal configuration', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = mockRes();
    await createQuoteRequestHandler(() => resolveQuoteRuntime({}))(req({ body: { action: 'create', request: validInput() } }), res);
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ ok: false, code: 'QUOTE_SERVICE_NOT_CONFIGURED' });
    spy.mockRestore();
  });

  test('client IP comes from the platform header', () => {
    expect(clientIp({ headers: { 'x-forwarded-for': '203.0.113.1, 10.0.0.1' } })).toBe('203.0.113.1');
    expect(clientIp({ headers: { 'x-real-ip': '203.0.113.2' } })).toBe('203.0.113.2');
  });
});

describe('runtime configuration', () => {
  const live = {
    QUOTE_SUPABASE_URL: 'https://commercial.supabase.co',
    QUOTE_SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_x',
    QUOTE_HASH_SECRET: 'h'.repeat(40),
    QUOTE_EMAIL_MODE: 'resend',
    RESEND_API_KEY: 're_x',
    QUOTE_EMAIL_FROM: 'ZANVROX <quotes@zanvrox.com>',
  };

  test('live mode needs every secret and an explicit email opt-in', () => {
    expect(resolveQuoteRuntime(live).mode).toBe('live');
    expect(resolveQuoteRuntime({ ...live, QUOTE_EMAIL_MODE: undefined }).missing).toEqual(['QUOTE_EMAIL_MODE=resend']);
    expect(resolveQuoteRuntime({ ...live, QUOTE_HASH_SECRET: 'short' }).missing).toEqual(['QUOTE_HASH_SECRET']);
    expect(resolveQuoteRuntime({}).service).toBeUndefined();
  });

  test('the in-memory local mode can never run on Vercel', () => {
    expect(resolveQuoteRuntime({ QUOTE_LOCAL_MODE: '1' }).mode).toBe('local');
    expect(resolveQuoteRuntime({ QUOTE_LOCAL_MODE: '1', VERCEL: '1' }).mode).toBe('unconfigured');
  });

  test('retention is configurable within safe bounds', () => {
    expect(readQuoteConfig({}).retentionDays).toBe(180);
    const preview = { VERCEL_URL: 'zanvrox-web-abc.vercel.app', VERCEL_BRANCH_URL: 'evil.example.com' };
    expect(readQuoteConfig({ ...preview, VERCEL_ENV: 'preview' }).allowedOrigins).toContain('https://zanvrox-web-abc.vercel.app');
    expect(readQuoteConfig({ ...preview, VERCEL_ENV: 'preview' }).allowedOrigins).not.toContain('https://evil.example.com');
    expect(readQuoteConfig({ ...preview, VERCEL_ENV: 'production' }).allowedOrigins).not.toContain('https://zanvrox-web-abc.vercel.app');
    expect(readQuoteConfig({ QUOTE_RETENTION_DAYS: '30', QUOTE_ATTACHMENT_RETENTION_DAYS: '14' })).toMatchObject({
      retentionDays: 30,
      attachmentRetentionDays: 14,
    });
    expect(readQuoteConfig({ QUOTE_RETENTION_DAYS: '99999' }).retentionDays).toBe(730);
    expect(readQuoteConfig({ QUOTE_RETENTION_DAYS: '0' }).retentionDays).toBe(7);
  });
});

describe('GET /api/quote-maintenance', () => {
  test('requires the cron secret', async () => {
    const { runtime } = localRuntime();
    const env = { CRON_SECRET: 'c'.repeat(32) };
    const handler = createQuoteMaintenanceHandler(runtime, env);
    let res = mockRes();
    await handler({ method: 'GET', headers: {} }, res);
    expect(res.statusCode).toBe(401);
    res = mockRes();
    await handler({ method: 'GET', headers: { authorization: `Bearer ${'d'.repeat(32)}` } }, res);
    expect(res.statusCode).toBe(401);
    res = mockRes();
    await handler({ method: 'GET', headers: { authorization: `Bearer ${env.CRON_SECRET}` } }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ ok: true, emailRetries: 0 });
    res = mockRes();
    await createQuoteMaintenanceHandler(runtime, {})({ method: 'GET', headers: { authorization: 'Bearer ' } }, res);
    expect(res.statusCode).toBe(401);
  });
});

describe('Supabase and Resend adapters (no network)', () => {
  const recorder = (responses) => {
    const calls = [];
    const fetcher = vi.fn(async (url, init) => {
      calls.push({ url, init });
      const r = responses.shift() || { status: 200, json: [] };
      return {
        ok: r.status < 400,
        status: r.status,
        json: async () => r.json,
        arrayBuffer: async () => r.bytes || new ArrayBuffer(0),
      };
    });
    return { calls, fetcher };
  };

  test('store talks to the commercial schema with server-only credentials', async () => {
    const { calls, fetcher } = recorder([{ status: 201, json: [{ id: 'r1' }] }, { status: 200, json: true }]);
    const store = createSupabaseStore({ url: 'https://c.supabase.co/', serviceKey: 'sb_secret_abc', fetcher });
    expect(await store.insertRequest({ id: 'r1' })).toEqual({ id: 'r1' });
    expect(await store.rateLimitHit('b', 60, 5)).toBe(true);
    expect(calls[0].url).toBe('https://c.supabase.co/rest/v1/quote_requests');
    expect(calls[0].init.headers).toMatchObject({ apikey: 'sb_secret_abc', 'Content-Profile': 'commercial', 'Accept-Profile': 'commercial' });
    expect(calls[0].init.headers.Authorization).toBeUndefined();
    expect(calls[1].url).toContain('/rpc/quote_rate_limit_hit');
  });

  test('unique violations surface as DUPLICATE_KEY', async () => {
    const { fetcher } = recorder([{ status: 409, json: { code: '23505' } }]);
    const store = createSupabaseStore({ url: 'https://c.supabase.co', serviceKey: 'eyJhbGciOi.x.y', fetcher });
    await expect(store.insertRequest({})).rejects.toMatchObject({ code: 'DUPLICATE_KEY' });
  });

  test('storage issues signed upload URLs and treats a missing object as not uploaded', async () => {
    const { calls, fetcher } = recorder([
      { status: 200, json: { url: '/object/upload/sign/bucket/r/a.pdf?token=t' } },
      { status: 400, json: { statusCode: '404' } },
    ]);
    const storage = createSupabaseStorage({ url: 'https://c.supabase.co', serviceKey: 'eyJx', bucket: 'commercial-quote-attachments', fetcher });
    const signed = await storage.createUploadUrl('r/a.pdf');
    expect(signed.url).toBe('https://c.supabase.co/storage/v1/object/upload/sign/bucket/r/a.pdf?token=t');
    expect(signed.headers['x-upsert']).toBe('false');
    expect(calls[0].init.headers.Authorization).toBe('Bearer eyJx');
    expect(await storage.download('r/a.pdf')).toBeNull();
  });

  test('Resend mailer sends an idempotency key and reports failures', async () => {
    const { calls, fetcher } = recorder([{ status: 200, json: { id: 'em_1' } }, { status: 422, json: { name: 'validation_error' } }]);
    const mailer = createResendMailer({ apiKey: 're_test', from: 'ZANVROX <q@zanvrox.com>', fetcher });
    await mailer.send({ to: 'a@example.com', subject: 's', text: 't', html: 'h', idempotencyKey: 'quote-1-team' });
    expect(calls[0].init.headers['Idempotency-Key']).toBe('quote-1-team');
    expect(JSON.parse(calls[0].init.body).to).toEqual(['a@example.com']);
    await expect(mailer.send({ to: 'a@example.com', subject: 's', text: 't', html: 'h' })).rejects.toMatchObject({ code: 'EMAIL_FAILED' });
  });
});
