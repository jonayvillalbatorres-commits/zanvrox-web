import { createHmac } from 'node:crypto';
import { describe, expect, test, vi } from 'vitest';
import { QUOTE_LANGUAGES } from '../quote/quoteContract';
import { DEMO_EMAIL_COPY, buildDemoLinkEmail } from '../server/demo/demoEmails';
import {
  DEMO_CLEANUP_BACKOFF_MINUTES,
  DEMO_MAX_EMAIL_ATTEMPTS,
  DemoError,
  cleanupBackoffMinutes,
  cleanupVerified,
  createDemoService,
  normalizeEmailForLedger,
} from '../server/demo/demoService';
import { createLocalProvisioner } from '../server/demo/provisioners';
import { createMemoryStore, createOutboxMailer } from '../server/quote/memoryBackend';
import { uuid } from './quote-fixtures';

const silent = { error: () => {}, info: () => {} };
const LEDGER_SECRET = 'l'.repeat(48);
const RETENTION_MONTHS = 18; // test value; the real one is an owner/legal decision
const CLEAN = { verified: true, remaining: { users: 0, organizations: 0, sessions: 0, records: 0, files: 0, conversations: 0 } };

function setup({ failEmail = null, provisioner: custom, ledgerSecret = LEDGER_SECRET, store: shared, config: extra = {} } = {}) {
  let current = new Date('2026-12-05T09:00:00Z');
  const now = () => current;
  const store = shared || createMemoryStore();
  const mailer = createOutboxMailer({ log: silent, fail: failEmail });
  const local = createLocalProvisioner({ origin: 'https://app.zanvrox.com', now });
  const provisioner = custom || { kind: 'http', provision: vi.fn(local.provision), revoke: vi.fn(local.revoke) };
  const service = createDemoService({
    store,
    mailer,
    provisioner,
    config: {
      hashSecret: 's'.repeat(40),
      ledgerSecret,
      ledgerRetentionMonths: RETENTION_MONTHS,
      alertEmail: 'ops@zanvrox.com',
      siteUrl: 'https://zanvrox.com',
      linkTtlMinutes: 720,
      retentionDays: 30,
      dailyLimit: 20,
      privacyUrl: 'https://zanvrox.com/legal/privacy',
      ...extra,
    },
    now,
    log: silent,
    sleep: async () => {},
  });
  const advance = (minutes) => {
    current = new Date(current.getTime() + minutes * 60000);
  };
  const tokenFrom = (message) => /#t=([A-Za-z0-9_-]{43})/.exec(message.text)[1];
  const links = () => mailer.outbox.filter((m) => m.to !== 'ops@zanvrox.com');
  const alerts = () => mailer.outbox.filter((m) => m.to === 'ops@zanvrox.com');
  const lastToken = () => tokenFrom(links().at(-1));
  const onlyRow = () => {
    expect(store.demos.size).toBe(1);
    return [...store.demos.values()][0];
  };
  return { store, mailer, provisioner, service, advance, lastToken, onlyRow, alerts };
}

const input = (over = {}) => ({
  email: 'prospect@example.com',
  product: 'ERP',
  language: 'en',
  idempotencyKey: uuid(),
  website: '',
  elapsedMs: 9000,
  ...over,
});

const expectDemoError = async (promise, status, code) => {
  const error = await promise.catch((e) => e);
  expect(error).toBeInstanceOf(DemoError);
  expect([error.status, error.code]).toEqual([status, code]);
};

const identity = (email, secret = LEDGER_SECRET) => createHmac('sha256', secret).update(normalizeEmailForLedger(email)).digest('hex');

// Runs a full demo: request, activate, end of the 60 minutes, verified cleanup.
async function useDemo(ctx, over = {}) {
  const sent = ctx.mailer.outbox.length;
  await ctx.service.request(input(over), {});
  expect(ctx.mailer.outbox.length).toBe(sent + 1);
  const result = await ctx.service.activate({ token: ctx.lastToken() });
  ctx.advance(61);
  await ctx.service.runMaintenance();
  return result;
}

describe('demo link request', () => {
  test('emails a one-time link in the URL fragment and stores only its hash', async () => {
    const { service, mailer, lastToken, onlyRow } = setup();
    expect(await service.request(input(), { ip: '203.0.113.4' })).toEqual({ ok: true, status: 'accepted' });
    expect(mailer.outbox).toHaveLength(1);
    expect(mailer.outbox[0].text).toMatch(/^https:\/\/zanvrox\.com\/demo\/start\?lang=en#t=[A-Za-z0-9_-]{43}$/m);
    const row = onlyRow();
    expect(JSON.stringify(row)).not.toContain(lastToken());
    expect(JSON.stringify(row)).not.toContain('203.0.113.4');
    expect(row).toMatchObject({
      status: 'link_sent',
      product: 'erp',
      marketing_opt_in: false,
      identity_hmac: identity('prospect@example.com'),
      token_expires_at: '2026-12-05T21:00:00.000Z', // 12 h
    });
  });

  test('same answer whatever happens: open demo, per-email limit and replays send no extra email', async () => {
    const { service, mailer } = setup();
    const first = input();
    await service.request(first, { ip: '198.51.100.1' });
    expect(await service.request(first, { ip: '198.51.100.1' })).toEqual({ ok: true, status: 'accepted' });
    expect(await service.request(input(), { ip: '198.51.100.2' })).toEqual({ ok: true, status: 'accepted' });
    expect(mailer.outbox).toHaveLength(1);
  });

  test('per-connection and global limits answer 429; bots are rejected', async () => {
    const { service } = setup();
    for (let i = 0; i < 3; i += 1) await service.request(input({ email: `p${i}@example.com` }), { ip: '192.0.2.10' });
    await expectDemoError(service.request(input({ email: 'p9@example.com' }), { ip: '192.0.2.10' }), 429, 'RATE_LIMITED');
    await expectDemoError(service.request(input({ website: 'x' }), {}), 400, 'REJECTED');
    await expectDemoError(service.request(input({ elapsedMs: 100 }), {}), 400, 'REJECTED');
    await expectDemoError(service.request(input({ product: 'Payroll' }), {}), 400, 'INVALID_INPUT');
  });

  test('concurrent duplicate requests for one person create one link and one email', async () => {
    const { service, mailer, store } = setup();
    const results = await Promise.all(
      ['prospect@gmail.com', 'Pro.Spect@gmail.com', 'prospect+a@googlemail.com'].map((email) => service.request(input({ email }), {})),
    );
    expect(results.every((r) => r.status === 'accepted')).toBe(true);
    expect(store.demos.size).toBe(1);
    expect(mailer.outbox).toHaveLength(1);
  });

  test('an expired unused link allows asking for a new one', async () => {
    const { service, mailer, store, lastToken, advance } = setup();
    await service.request(input(), {});
    const oldToken = lastToken();
    advance(721);
    await service.request(input(), {});
    expect(mailer.outbox).toHaveLength(2);
    expect(store.demos.size).toBe(1); // the expired link was deleted
    await expectDemoError(service.activate({ token: oldToken }), 404, 'INVALID_LINK');
    await expect(service.activate({ token: lastToken() })).resolves.toMatchObject({ ok: true });
  });
});

describe('one demo per email and product (ledger)', () => {
  test('the same product can never be tried twice; the other one still can', async () => {
    const ctx = setup();
    await useDemo(ctx, { product: 'ERP' });
    expect(ctx.store.demos.size).toBe(0);
    await ctx.service.request(input({ product: 'ERP' }), {});
    expect(ctx.mailer.outbox).toHaveLength(1); // silent: same answer, no email
    expect(await ctx.service.request(input({ product: 'Workforce' }), {})).toEqual({ ok: true, status: 'accepted' });
    expect(ctx.mailer.outbox).toHaveLength(2);
    expect(ctx.onlyRow().product).toBe('workforce');
  });

  test('aliases are folded only where the provider defines them, so different people never collide', () => {
    const n = normalizeEmailForLedger;
    expect(n(' Pro.Spect+demo@GoogleMail.com ')).toBe('prospect@gmail.com');
    expect(n('Ana.Lopez+trial@outlook.com')).toBe('ana.lopez@outlook.com'); // Outlook: +tag only, dots matter
    expect(n('ana.lopez@outlook.com')).not.toBe(n('analopez@outlook.com'));
    expect(n('ana@hotmail.com')).not.toBe(n('ana@outlook.com')); // different Microsoft mailboxes
    expect(n('ana+x@icloud.com')).toBe('ana@icloud.com');
    expect(n('ana+x@proton.me')).toBe('ana@proton.me');
    // Unknown, company and Yahoo domains: "+" and "-" may be real, different mailboxes.
    expect(n('sales+ca@company.example')).toBe('sales+ca@company.example');
    expect(n('sales+ca@company.example')).not.toBe(n('sales@company.example'));
    expect(n('a.b@company.example')).not.toBe(n('ab@company.example'));
    expect(n('ana-shop@yahoo.com')).not.toBe(n('ana@yahoo.com'));
    expect(n('Ana@Example.COM.')).toBe('ana@example.com');
    expect(n('+tag@gmail.com')).toBe('');
    expect(n('nobody')).toBe('');
  });

  test('case, +tags and Gmail dots do not give a new demo', async () => {
    const ctx = setup();
    await useDemo(ctx, { email: 'prospect@gmail.com', product: 'ERP' });
    for (const email of ['PROSPECT@gmail.com', 'pro.spect@gmail.com', 'prospect+2@googlemail.com']) {
      await ctx.service.request(input({ email, product: 'ERP' }), {});
    }
    expect(ctx.mailer.outbox).toHaveLength(1);
  });

  test('requesting the remaining product after using one preserves its independent entitlement', async () => {
    const ctx = setup();
    await useDemo(ctx, { product: 'Workforce' });
    await ctx.service.request(input({ product: 'ERP' }), {});
    expect(ctx.onlyRow().product).toBe('erp');
    const result = await ctx.service.activate({ token: ctx.lastToken() });
    expect(result.product).toBe('erp');
    expect(result.access.map((a) => a.app)).toEqual(['erp']);
    expect(ctx.provisioner.provision).toHaveBeenLastCalledWith(expect.objectContaining({ product: 'erp' }));
    expect([...ctx.store.ledger.values()].map((l) => l.product).sort()).toEqual(['erp', 'workforce']);
  });

  test('with both products used, nothing is sent and the answer is the same', async () => {
    const ctx = setup();
    await useDemo(ctx, { product:'ERP' });
    await useDemo(ctx, { product:'Workforce' });
    for (const product of ['ERP', 'Workforce']) {
      expect(await ctx.service.request(input({ product }), {})).toEqual({ ok: true, status: 'accepted' });
    }
    expect(ctx.mailer.outbox).toHaveLength(2);
    expect(ctx.store.demos.size).toBe(0);
  });

  test('concurrent activations of two links for one person: only one consumes', async () => {
    const ctx = setup();
    await ctx.service.request(input({ product: 'ERP' }), {});
    const tokenA = ctx.lastToken();
    // A second open link for the same person (the DB unique index prevents
    // this; forced here to prove the ledger alone still holds).
    const a = ctx.onlyRow();
    const { createHash } = await import('node:crypto');
    const tokenB = 'B'.repeat(43);
    ctx.store.demos.set('b', { ...a, id: 'b', product: 'erp', idempotency_key: uuid(), token_hash: createHash('sha256').update(tokenB).digest('hex') });
    const results = await Promise.allSettled([ctx.service.activate({ token: tokenA }), ctx.service.activate({ token: tokenB })]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.find((r) => r.status === 'rejected').reason.code).toBe('ALREADY_CONSUMED');
    expect(ctx.provisioner.provision).toHaveBeenCalledTimes(1);
    expect(ctx.store.demos.size).toBe(1);
  });

  test('ledger consumption is all-or-nothing under concurrency', async () => {
    const store = createMemoryStore();
    const outcomes = await Promise.all([
      store.consumeDemoProducts('x', ['erp', 'workforce'], '2028-12-01'),
      store.consumeDemoProducts('x', ['erp'], '2028-12-01'),
      store.consumeDemoProducts('x', ['workforce'], '2028-12-01'),
    ]);
    expect(outcomes.filter(Boolean)).toHaveLength(1);
    expect(store.ledger.size).toBe(2);
  });

  test('a provisioning failure releases the ledger and keeps the link usable', async () => {
    let fail = true;
    const local = createLocalProvisioner({ failNext: () => fail });
    const ctx = setup({ provisioner: { kind: 'http', provision: local.provision, revoke: local.revoke } });
    await ctx.service.request(input(), {});
    const token = ctx.lastToken();
    await expectDemoError(ctx.service.activate({ token }), 503, 'DEMO_UNAVAILABLE');
    expect(ctx.store.ledger.size).toBe(0);
    expect(ctx.store.demoEvents.some((e) => e.event === 'provision_failed' && e.level === 'error')).toBe(true);
    fail = false;
    await expect(ctx.service.activate({ token })).resolves.toMatchObject({ ok: true });
    expect(ctx.store.ledger.size).toBe(1);
  });

  test('after the demo only HMAC(email) + product remain', async () => {
    const ctx = setup();
    await ctx.service.request(input({ email: 'Real.Person@Example.com', product: 'ERP' }), {});
    await ctx.service.activate({ token: ctx.lastToken() });
    expect(ctx.onlyRow().email).toBeNull(); // dropped at activation
    ctx.advance(61);
    await ctx.service.runMaintenance();
    expect(ctx.store.demos.size).toBe(0);
    expect(ctx.store.demoEvents).toHaveLength(0);
    const entries = [...ctx.store.ledger.values()];
    // 18 months after December 2026, deleted on the first day of the following month.
    expect(entries).toEqual([{ identity_hmac: identity('real.person@example.com'), product: 'erp', expires_on: '2028-07-01' }]);
    expect(JSON.stringify(entries).toLowerCase()).not.toMatch(/real|person|example/);
  });

  test('the HMAC depends on the private server key', async () => {
    const one = setup();
    const two = setup({ ledgerSecret: 'k'.repeat(48) });
    await one.service.request(input(), {});
    await two.service.request(input(), {});
    expect(one.onlyRow().identity_hmac).not.toBe(two.onlyRow().identity_hmac);
    expect(one.onlyRow().identity_hmac).toMatch(/^[0-9a-f]{64}$/);
  });

  test('the retention period must be set explicitly (no assumed default)', () => {
    for (const ledgerRetentionMonths of [undefined, 0, 1.5]) {
      expect(() => setup({ config: { ledgerRetentionMonths } })).toThrow(/ledgerRetentionMonths/);
    }
  });

  test('ledger entries are purged after the configured retention, then a new demo is allowed', async () => {
    const ctx = setup();
    await useDemo(ctx, { product: 'ERP' });
    ctx.advance(18 * 30 * 1440);
    expect((await ctx.service.runMaintenance()).ledgerPurged).toBe(0);
    ctx.advance(60 * 1440);
    expect((await ctx.service.runMaintenance()).ledgerPurged).toBe(1);
    await ctx.service.request(input({ product: 'ERP' }), {});
    expect(ctx.mailer.outbox).toHaveLength(2);
  });
});

describe('activation', () => {
  test('the 60 minutes start at activation, not at request time', async () => {
    const { service, lastToken, advance, onlyRow, provisioner } = setup();
    await service.request(input(), {});
    advance(300); // opened five hours later
    const result = await service.activate({ token: lastToken() });
    expect(result.expiresAt).toBe('2026-12-05T15:00:00.000Z');
    expect(result.access.map((a) => `${a.app}:${a.role}`)).toEqual(['erp:owner']);
    expect(onlyRow()).toMatchObject({ status: 'active', activated_at: '2026-12-05T14:00:00.000Z', tenant_status: 'provisioned' });
    expect(JSON.stringify(onlyRow())).not.toContain('app.zanvrox.com');
    expect(provisioner.provision).toHaveBeenCalledWith(expect.objectContaining({ sessionMinutes: 60, warningMinutes: [10, 2] }));
  });

  test('reopening the link never restarts the clock', async () => {
    const { service, lastToken, advance, onlyRow } = setup();
    await service.request(input(), {});
    const token = lastToken();
    await service.activate({ token });
    const { session_expires_at: before } = onlyRow();
    advance(30); // browser closed and reopened
    await expectDemoError(service.activate({ token }), 410, 'ALREADY_USED');
    expect(onlyRow().session_expires_at).toBe(before);
  });

  test('concurrent activations of one link: exactly one wins, one tenant is created', async () => {
    const { service, provisioner, lastToken } = setup();
    await service.request(input(), {});
    const token = lastToken();
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => service.activate({ token })));
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected').every((r) => r.reason.code === 'ALREADY_USED')).toBe(true);
    expect(provisioner.provision).toHaveBeenCalledTimes(1);
  });

  test('an unused link expires after 12 h and is deleted', async () => {
    const { service, store, lastToken, advance, provisioner } = setup();
    await service.request(input(), {});
    advance(721);
    await expectDemoError(service.activate({ token: lastToken() }), 410, 'EXPIRED');
    expect(provisioner.provision).not.toHaveBeenCalled();
    expect(store.demos.size).toBe(0);
    expect(store.ledger.size).toBe(0);
  });

  test('forged or malformed tokens reveal nothing', async () => {
    const { service } = setup();
    await expectDemoError(service.activate({ token: 'x'.repeat(43) }), 404, 'INVALID_LINK');
    await expectDemoError(service.activate({ token: "' or 1=1 --" }), 404, 'INVALID_LINK');
    await expectDemoError(service.activate({}), 404, 'INVALID_LINK');
  });

  test('a provisioner can never grant more than 60 minutes', async () => {
    const provisioner = {
      kind: 'http',
      provision: async () => ({ tenantRef: 't1', expiresAt: '2030-01-01T00:00:00Z', access: [{ app: 'erp', role: 'owner', url: 'https://app.zanvrox.com/x' }] }),
      revoke: vi.fn(async () => CLEAN),
    };
    const { service, lastToken } = setup({ provisioner });
    await service.request(input({ product: 'ERP' }), {});
    expect((await service.activate({ token: lastToken() })).expiresAt).toBe('2026-12-05T10:00:00.000Z');
  });
});

describe('revocation, expiry and verified cleanup', () => {
  test('cleanupVerified needs an explicit verified flag and zero leftovers', () => {
    expect(cleanupVerified(CLEAN)).toBe(true);
    expect(cleanupVerified(undefined)).toBe(false);
    expect(cleanupVerified({ verified: true })).toBeFalsy();
    expect(cleanupVerified({ verified: 'yes', remaining: {} })).toBe(false);
    expect(cleanupVerified({ verified: true, remaining: { ...CLEAN.remaining, files: 1 } })).toBe(false);
  });

  test('revoking an unused link deletes it', async () => {
    const { service, store, lastToken, onlyRow } = setup();
    await service.request(input(), {});
    await service.revoke(onlyRow().id, 'abuse');
    expect(store.demos.size).toBe(0);
    await expectDemoError(service.activate({ token: lastToken() }), 404, 'INVALID_LINK');
  });

  test('revoking a running demo removes its tenant and is idempotent', async () => {
    const { service, store, provisioner, lastToken, onlyRow } = setup();
    await service.request(input(), {});
    await service.activate({ token: lastToken() });
    const row = onlyRow();
    expect(await service.revoke(row.id, 'operator')).toEqual({ ok: true, status: 'revoked' });
    expect(provisioner.revoke).toHaveBeenCalledWith({ demoId: row.id, tenantRef: row.tenant_ref });
    expect(await store.getDemo(row.id)).toBeNull();
    expect(await service.revoke(row.id, 'operator')).toEqual({ ok: true, status: 'gone' });
    expect(provisioner.revoke).toHaveBeenCalledTimes(1);
    expect(store.ledger.size).toBe(1); // still consumed
  });

  test('a revocation during provisioning tears the new tenant down and keeps the product consumed', async () => {
    let store;
    const revoke = vi.fn(async () => CLEAN);
    const provisioner = {
      kind: 'http',
      provision: async ({ demoId }) => {
        await store.updateDemo(demoId, { status: 'revoked' });
        return { tenantRef: 'late', expiresAt: null, access: [{ app: 'erp', role: 'owner', url: 'https://app.zanvrox.com/' }] };
      },
      revoke,
    };
    const ctx = setup({ provisioner });
    store = ctx.store;
    await ctx.service.request(input(), {});
    await expectDemoError(ctx.service.activate({ token: ctx.lastToken() }), 410, 'REVOKED');
    expect(revoke).toHaveBeenCalledWith(expect.objectContaining({ tenantRef: 'late' }));
    expect(store.demos.size).toBe(0);
    expect(store.ledger.size).toBe(1);
  });

  test('sessions end exactly at 60 minutes; expired links and finished demos are deleted', async () => {
    const { service, store, provisioner, lastToken, advance } = setup();
    await service.request(input({ email: 'a@example.com' }), {});
    await service.activate({ token: lastToken() });
    await service.request(input({ email: 'b@example.com' }), {});
    advance(59);
    expect((await service.runMaintenance()).sessionsEnded).toBe(0);
    advance(1);
    expect((await service.runMaintenance()).sessionsEnded).toBe(1);
    expect(provisioner.revoke).toHaveBeenCalledTimes(1);
    expect(store.demos.size).toBe(1);
    advance(720);
    expect((await service.runMaintenance()).linksExpired).toBe(1);
    expect(store.demos.size).toBe(0);
  });

  test('unverified cleanup (leftovers or errors) stays pending, keeps no email and is retried until verified', async () => {
    let answer = { verified: true, remaining: { ...CLEAN.remaining, files: 2 } };
    const local = createLocalProvisioner();
    const provisioner = {
      kind: 'http',
      provision: local.provision,
      revoke: vi.fn(async () => {
        if (answer instanceof Error) throw answer;
        return answer;
      }),
    };
    const { service, store, lastToken, advance, onlyRow } = setup({ provisioner });
    await service.request(input(), {});
    await service.activate({ token: lastToken() });
    advance(61);
    await service.runMaintenance();
    expect(onlyRow()).toMatchObject({ status: 'expired', tenant_status: 'cleanup_pending', cleanup_attempts: 1, email: null });
    answer = new Error('ERP down');
    advance(40 * 1440);
    expect(await service.runMaintenance()).toMatchObject({ cleanupRetried: 0, purged: 0, errors: 1 });
    expect(onlyRow().cleanup_attempts).toBe(2);
    answer = CLEAN;
    expect(await service.runMaintenance()).toMatchObject({ cleanupRetried: 0 }); // backoff: not due yet
    advance(cleanupBackoffMinutes(2));
    expect(await service.runMaintenance()).toMatchObject({ cleanupRetried: 1, cleanupPending: 0 });
    expect(store.demos.size).toBe(0);
    // Already gone: running again is harmless.
    expect(await service.runMaintenance()).toMatchObject({ cleanupRetried: 0, errors: 0 });
  });

  test('cleanup retries back off (5 min … 24 h cap) and are never abandoned', async () => {
    expect([1, 2, 3, 4, 5, 6, 7, 50].map(cleanupBackoffMinutes)).toEqual([5, 15, 60, 240, 720, 1440, 1440, 1440]);
    const local = createLocalProvisioner();
    const revoke = vi.fn(async () => {
      throw new Error('ERP down');
    });
    const { service, lastToken, advance, onlyRow } = setup({ provisioner: { kind: 'http', provision: local.provision, revoke } });
    await service.request(input(), {});
    await service.activate({ token: lastToken() });
    advance(60);
    await service.runMaintenance();
    expect(onlyRow()).toMatchObject({ cleanup_attempts: 1, next_cleanup_at: '2026-12-05T10:05:00.000Z', cleanup_pending_since: '2026-12-05T10:00:00.000Z' });
    advance(4);
    await service.runMaintenance();
    expect(revoke).toHaveBeenCalledTimes(1); // not due yet
    for (let i = 0; i < 25; i += 1) {
      advance(DEMO_CLEANUP_BACKOFF_MINUTES.at(-1));
      await service.runMaintenance();
    }
    expect(onlyRow()).toMatchObject({ tenant_status: 'cleanup_pending', cleanup_attempts: 26, cleanup_pending_since: '2026-12-05T10:00:00.000Z' });
    revoke.mockImplementation(async () => CLEAN);
    advance(DEMO_CLEANUP_BACKOFF_MINUTES.at(-1));
    await service.runMaintenance();
    expect(revoke).toHaveBeenCalledTimes(27);
  });

  test('each run is bounded; the rest is deferred, alerted and processed later without loss', async () => {
    const ctx = setup({ config: { cleanupBatchLimit: 2 } });
    for (let i = 0; i < 5; i += 1) {
      await ctx.service.request(input({ email: `user${i}@example.com` }), {});
      await ctx.service.activate({ token: ctx.lastToken() });
    }
    ctx.advance(61);
    const first = await ctx.service.runMaintenance();
    expect(first).toMatchObject({ sessionsEnded: 2, cleanupDeferred: true, alerted: true });
    expect(ctx.store.demos.size).toBe(3);
    expect(ctx.alerts()).toHaveLength(1);
    await ctx.service.runMaintenance();
    expect(await ctx.service.runMaintenance()).toMatchObject({ sessionsEnded: 1, cleanupDeferred: false });
    expect(ctx.store.demos.size).toBe(0);
    expect(ctx.provisioner.revoke).toHaveBeenCalledTimes(5);
  });

  test('stuck cleanups alert the team once a day with IDs only, never personal data', async () => {
    const local = createLocalProvisioner();
    const provisioner = { kind: 'http', provision: local.provision, revoke: vi.fn(async () => ({ verified: false })) };
    const ctx = setup({ provisioner });
    await ctx.service.request(input({ email: 'secret.person@example.com' }), {});
    await ctx.service.activate({ token: ctx.lastToken() });
    ctx.advance(60);
    expect((await ctx.service.runMaintenance()).alerted).toBe(false); // first failure: just retried
    ctx.advance(5);
    await ctx.service.runMaintenance();
    ctx.advance(15);
    expect((await ctx.service.runMaintenance()).alerted).toBe(true); // 3 attempts
    const [alert] = ctx.alerts();
    expect(alert.subject).toBe('[ZANVROX] Demo cleanup needs attention');
    expect(alert.text).toContain(ctx.onlyRow().id);
    expect(alert.text).not.toMatch(/secret|person|example\.com/);
    expect(alert.idempotencyKey).toBe('demo-cleanup-alert-2026-12-05');
    expect(ctx.store.demoEvents.some((e) => e.event === 'cleanup_alert' && e.level === 'error')).toBe(true);
    expect(ctx.store.demoEvents.some((e) => e.event === 'cleanup_needs_operator')).toBe(true);
  });

  test('stuck activations (crash mid-provisioning) are cleaned up and the demo right is released', async () => {
    const { service, store, provisioner, lastToken, advance, onlyRow } = setup();
    await service.request(input(), {});
    const row = onlyRow();
    await store.claimDemo(row.id, row.token_hash, new Date('2026-12-05T09:00:00Z').toISOString());
    await store.consumeDemoProducts(row.identity_hmac, ['erp'], '2028-12-01');
    advance(11);
    expect((await service.runMaintenance()).stuckCleared).toBe(1);
    expect(provisioner.revoke).toHaveBeenCalledWith({ demoId: row.id, tenantRef: null });
    expect(store.ledger.size).toBe(0);
    await expectDemoError(service.activate({ token: lastToken() }), 404, 'INVALID_LINK');
    await service.request(input(), {});
    expect(store.demos.size).toBe(1);
  });
});

describe('demo email delivery', () => {
  test('a failed send is retried with a fresh token; the undelivered one never works', async () => {
    let failing = true;
    const { service, store, mailer, advance, lastToken, onlyRow } = setup({ failEmail: () => failing });
    await service.request(input(), {});
    const row = onlyRow();
    expect(row).toMatchObject({ email_status: 'pending', email_attempts: 1 });
    failing = false;
    advance(3);
    expect((await service.runMaintenance()).emailRetries).toBe(1);
    expect(mailer.outbox).toHaveLength(1);
    const updated = await store.getDemo(row.id);
    expect(updated.token_hash).not.toBe(row.token_hash);
    expect(updated.email_status).toBe('sent');
    await expect(service.activate({ token: lastToken() })).resolves.toMatchObject({ ok: true });
  });

  test('retries stop after the maximum attempts', async () => {
    const { service, advance, onlyRow } = setup({ failEmail: () => true });
    await service.request(input(), {});
    for (let i = 0; i < 8; i += 1) {
      advance(31);
      await service.runMaintenance();
    }
    expect(onlyRow().email_attempts).toBe(DEMO_MAX_EMAIL_ATTEMPTS);
    expect(onlyRow().email_status).toBe('failed');
  });

  test.each(QUOTE_LANGUAGES)('%s email: link, single-use deadline, 60 minutes, scope, no placeholders', (language) => {
    const mail = buildDemoLinkEmail({
      demo: { language, product: 'both', token_expires_at: '2026-12-05T21:00:00.000Z' },
      link: 'https://zanvrox.com/demo/start#t=abc',
      privacyUrl: 'https://zanvrox.com/legal/privacy',
    });
    expect(mail.text).toContain('https://zanvrox.com/demo/start#t=abc');
    expect(mail.text).toContain('2026-12-05 21:00');
    expect(mail.text).toContain('60');
    expect(mail.text).toContain(DEMO_EMAIL_COPY[language].scope);
    expect(`${mail.subject}${mail.text}`).not.toMatch(/\{(time|product)\}/);
    expect(mail.html).toContain(language === 'ar' ? 'dir="rtl"' : 'dir="ltr"');
  });
});
