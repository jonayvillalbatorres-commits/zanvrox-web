// Passwordless demo access (web side). Rules (owner, 2026-12-05):
//  - one 60-minute demo per email and product, for life of the ledger;
//    asking for "both" after using one gives only the remaining product;
//  - one-time activation link valid 12 h; if it expires unused, a new one
//    may be requested;
//  - the 60 minutes start at activation; nothing happens on a plain GET
//    (mail scanners), only on an explicit POST from the Start button;
//  - atomic: one open request per person, one winning activation, ledger
//    consumption all-or-nothing;
//  - after the demo, only HMAC-SHA256(normalized email) + product remain
//    (demo_consumption ledger) for the retention period the owner sets
//    (DEMO_LEDGER_RETENTION_MONTHS, no default); everything else is deleted
//    once the ERP confirms the tenant is gone (verified, idempotent);
//  - failed cleanup is retried with backoff, in bounded batches, with
//    operator alerts, and is never abandoned.
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { PRIVACY_NOTICE_VERSION } from '../../quote/quoteContract.js';
import { sendWithQuickRetry } from '../commercial/mailRetry.js';
import { DEMO_SESSION_MINUTES, DEMO_WARNING_MINUTES, TOKEN_RE, detectDemoSpam, validateDemoInput } from './demoContract.js';
import { buildDemoLinkEmail } from './demoEmails.js';

export const DEMO_RATE_LIMITS = Object.freeze([
  { scope: 'ip', windowSeconds: 3600, max: 3 },
  { scope: 'ip', windowSeconds: 86400, max: 6 },
  { scope: 'email', windowSeconds: 86400, max: 3 },
  { scope: 'global', windowSeconds: 86400, max: 20 },
]);
export const DEMO_RETRY_DELAYS_MINUTES = Object.freeze([2, 10, 30]);
export const DEMO_MAX_EMAIL_ATTEMPTS = DEMO_RETRY_DELAYS_MINUTES.length + 1;
export const DEMO_LINK_TTL_MINUTES = 12 * 60;
const STUCK_ACTIVATION_MINUTES = 10;
// Cleanup retries: backoff capped at one day, never abandoned.
export const DEMO_CLEANUP_BACKOFF_MINUTES = Object.freeze([5, 15, 60, 240, 720, 1440]);
export const DEMO_CLEANUP_BATCH_LIMIT = 25; // teardowns per maintenance run
export const DEMO_CLEANUP_TIME_BUDGET_MS = 40000; // Vercel maxDuration is 60 s
export const DEMO_CLEANUP_ALERT_ATTEMPTS = 3;
export const DEMO_CLEANUP_ALERT_AGE_HOURS = 24;
export const cleanupBackoffMinutes = (attempts) =>
  DEMO_CLEANUP_BACKOFF_MINUTES[Math.min(Math.max(attempts, 1), DEMO_CLEANUP_BACKOFF_MINUTES.length) - 1];
const PRODUCTS_OF = { erp: ['erp'], workforce: ['workforce'], both: ['erp', 'workforce'] };

export class DemoError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    Object.assign(this, extra);
  }
}

const sha256 = (v) => createHash('sha256').update(v).digest('hex');
const addMinutes = (d, m) => new Date(d.getTime() + m * 60000);
const safeError = (e) => String(e?.code || e?.message || e || 'error').slice(0, 300);

// Canonical mailbox for the "one demo per email and product" rule. Aliases
// are folded ONLY where the provider documents that they reach the same
// mailbox, so two different people never collide:
//  - Gmail: dots ignored, "+tag" removed, googlemail.com = gmail.com;
//  - Microsoft consumer, iCloud, Proton, Fastmail: "+tag" removed (dots matter;
//    domains are NOT merged: hotmail.com and outlook.com are different mailboxes);
//  - any other domain (company, Yahoo "-" aliases, unknown): nothing removed,
//    because "+" or "-" may be part of a real, different mailbox.
// Case is folded everywhere (no mainstream provider distinguishes it).
// Remaining evasion (new mailboxes, custom domains) is bounded by rate limits.
export const EMAIL_ALIAS_RULES = Object.freeze({
  'gmail.com': { plus: true, dots: true },
  'googlemail.com': { plus: true, dots: true, canonical: 'gmail.com' },
  'outlook.com': { plus: true },
  'hotmail.com': { plus: true },
  'live.com': { plus: true },
  'msn.com': { plus: true },
  'icloud.com': { plus: true },
  'me.com': { plus: true },
  'mac.com': { plus: true },
  'proton.me': { plus: true },
  'protonmail.com': { plus: true },
  'pm.me': { plus: true },
  'fastmail.com': { plus: true },
});

export function normalizeEmailForLedger(email) {
  const value = String(email || '').normalize('NFC').trim().toLowerCase();
  const at = value.lastIndexOf('@');
  if (at < 1 || at === value.length - 1) return '';
  let local = value.slice(0, at);
  let domain = value.slice(at + 1).replace(/\.$/, '');
  const rule = EMAIL_ALIAS_RULES[domain];
  if (rule) {
    if (rule.plus) local = local.split('+')[0];
    if (rule.dots) local = local.replaceAll('.', '');
    if (rule.canonical) domain = rule.canonical;
  }
  return local ? `${local}@${domain}` : '';
}

// The ERP must prove the tenant is gone: every counter it reports is zero.
export const cleanupVerified = (result) =>
  result?.verified === true &&
  result.remaining &&
  typeof result.remaining === 'object' &&
  Object.values(result.remaining).every((n) => n === 0);

// Same answer whatever happened: no enumeration of addresses or consumption.
const ACCEPTED = Object.freeze({ ok: true, status: 'accepted' });

export function createDemoService({ store, mailer, provisioner, config, now = () => new Date(), random = randomBytes, log = console, sleep }) {
  const hmac = (v) => createHmac('sha256', config.hashSecret).update(String(v)).digest('hex');
  // Ledger identity: separate, long-lived server key (DEMO_LEDGER_SECRET).
  const identityOf = (email) => createHmac('sha256', config.ledgerSecret).update(normalizeEmailForLedger(email)).digest('hex');
  const linkTtl = config.linkTtlMinutes || DEMO_LINK_TTL_MINUTES;

  const event = async (demoId, level, name, detail = {}) => {
    try {
      await store.logDemoEvent({ demo_id: demoId, level, event: name, detail });
    } catch (error) {
      log.error?.(`[demo] could not record ${name}: ${safeError(error)}`);
    }
    if (level === 'error') log.error?.(`[demo] ${name} demo=${demoId || '-'} ${JSON.stringify(detail)}`);
  };

  async function limited(scope, key, windowSeconds, max) {
    return !(await store.rateLimitHit(`demo:${scope}:${windowSeconds}:${key}`, windowSeconds, max));
  }

  // Owner/legal decision, no default: the runtime refuses to start without it.
  if (!Number.isInteger(config.ledgerRetentionMonths) || config.ledgerRetentionMonths < 1) {
    throw new Error('ledgerRetentionMonths must be set explicitly');
  }
  // Deleted on the first day of the month after the period ends (month granularity).
  const ledgerExpiry = (at) =>
    new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + config.ledgerRetentionMonths + 1, 1)).toISOString().slice(0, 10);
  const cleanupBatch = config.cleanupBatchLimit || DEMO_CLEANUP_BATCH_LIMIT;
  const cleanupBudgetMs = config.cleanupTimeBudgetMs || DEMO_CLEANUP_TIME_BUDGET_MS;

  async function sendLink(demo, token) {
    const link = `${config.siteUrl}/demo/start?lang=${encodeURIComponent(demo.language)}#t=${token}`;
    const message = { to: demo.email, ...buildDemoLinkEmail({ demo, link, privacyUrl: config.privacyUrl }), idempotencyKey: `demo-${demo.id}-link-${demo.email_attempts || 0}` };
    const attempts = (demo.email_attempts || 0) + 1;
    try {
      await sendWithQuickRetry(mailer, message, sleep ? { sleep } : {});
      return store.updateDemo(demo.id, { email_status: 'sent', email_attempts: attempts, next_email_attempt_at: null, last_email_error: null });
    } catch (error) {
      const delay = DEMO_RETRY_DELAYS_MINUTES[attempts - 1];
      await event(demo.id, 'error', 'email_delivery_failed', { attempt: attempts, error: safeError(error) });
      return store.updateDemo(demo.id, {
        email_status: delay ? 'pending' : 'failed',
        email_attempts: attempts,
        next_email_attempt_at: delay ? addMinutes(now(), delay).toISOString() : null,
        last_email_error: safeError(error),
      });
    }
  }

  async function request(raw, meta = {}) {
    const { errors, value } = validateDemoInput(raw);
    if (Object.keys(errors).length) throw new DemoError(400, 'INVALID_INPUT', { fieldErrors: errors });
    const spam = detectDemoSpam(raw);
    if (spam) {
      await event(null, 'warn', 'spam_rejected', { reason: spam });
      throw new DemoError(400, 'REJECTED');
    }
    if (await store.findDemoByIdempotencyKey(value.idempotencyKey)) return ACCEPTED;

    const at = now();
    const ipHash = meta.ip ? hmac(`ip:${meta.ip}`) : '';
    const identity = identityOf(value.email);
    for (const rule of DEMO_RATE_LIMITS) {
      if (rule.scope === 'email') continue;
      const key = rule.scope === 'ip' ? ipHash : 'all';
      if (!key) continue;
      const max = rule.scope === 'global' ? config.dailyLimit || rule.max : rule.max;
      if (await limited(rule.scope, key, rule.windowSeconds, max)) throw new DemoError(429, 'RATE_LIMITED', { retryAfter: rule.windowSeconds });
    }
    const emailRule = DEMO_RATE_LIMITS.find((r) => r.scope === 'email');
    if (await limited('email', identity, emailRule.windowSeconds, emailRule.max)) {
      await event(null, 'warn', 'email_rate_limited', {});
      return ACCEPTED;
    }

    // Only products this person has never consumed.
    const consumed = new Set(await store.listConsumedProducts(identity));
    const remaining = PRODUCTS_OF[value.product].filter((p) => !consumed.has(p));
    if (remaining.length === 0) {
      await event(null, 'info', 'already_consumed', {});
      return ACCEPTED;
    }
    const product = remaining.length === 2 ? 'both' : remaining[0];

    // A link that expired unused never blocks a new request.
    await store.deleteExpiredLinks(identity, at.toISOString());

    const token = random(32).toString('base64url');
    const row = {
      id: randomUUID(),
      product,
      language: value.language,
      email: value.email,
      identity_hmac: identity,
      status: 'link_sent',
      token_hash: sha256(token),
      token_expires_at: addMinutes(at, linkTtl).toISOString(),
      consumed_at: null,
      tenant_status: 'none',
      cleanup_attempts: 0,
      idempotency_key: value.idempotencyKey,
      ip_hash: ipHash || null,
      user_agent: String(meta.userAgent || '').slice(0, 300) || null,
      privacy_notice_version: PRIVACY_NOTICE_VERSION,
      marketing_opt_in: false,
      email_status: 'pending',
      email_attempts: 0,
      retain_until: addMinutes(at, (config.retentionDays || 30) * 1440).toISOString(),
      created_at: at.toISOString(),
    };
    let demo;
    try {
      // Unique open request per identity (DB partial unique index): two
      // concurrent requests cannot both create a link.
      demo = await store.insertDemo(row);
    } catch (error) {
      if (error?.code === 'DUPLICATE_KEY') {
        await event(null, 'info', 'open_demo_exists', {});
        return ACCEPTED;
      }
      throw error;
    }
    await event(demo.id, 'info', 'link_issued', { product });
    await sendLink(demo, token);
    return ACCEPTED;
  }

  async function activate(raw) {
    const token = typeof raw?.token === 'string' ? raw.token : '';
    if (!TOKEN_RE.test(token)) throw new DemoError(404, 'INVALID_LINK');
    const tokenHash = sha256(token);
    const demo = await store.findDemoByTokenHash(tokenHash);
    if (!demo) throw new DemoError(404, 'INVALID_LINK');
    const at = now();
    if (demo.status === 'revoked') throw new DemoError(410, 'REVOKED');
    if (demo.consumed_at || demo.status !== 'link_sent') throw new DemoError(410, 'ALREADY_USED');
    if (demo.token_expires_at <= at.toISOString()) {
      await store.deleteDemoIf(demo.id, 'link_sent');
      throw new DemoError(410, 'EXPIRED');
    }
    // Atomic single use: only one concurrent activation can win the link.
    const claimed = await store.claimDemo(demo.id, tokenHash, at.toISOString());
    if (!claimed) throw new DemoError(410, 'ALREADY_USED');

    // Atomic, all-or-nothing consumption in the ledger (one demo per person
    // and product, even across different links or concurrent requests).
    const products = PRODUCTS_OF[demo.product];
    if (!(await store.consumeDemoProducts(demo.identity_hmac, products, ledgerExpiry(at)))) {
      await store.deleteDemoIf(demo.id, 'activating');
      throw new DemoError(410, 'ALREADY_CONSUMED');
    }

    let result;
    try {
      result = await provisioner.provision({
        demoId: demo.id,
        product: demo.product,
        language: demo.language,
        sessionMinutes: DEMO_SESSION_MINUTES,
        warningMinutes: [...DEMO_WARNING_MINUTES],
      });
    } catch (error) {
      // Nothing was consumed: release the ledger and keep the link usable.
      await store.releaseDemoProducts(demo.identity_hmac, products);
      await store.updateDemoIf(demo.id, 'activating', { status: 'link_sent', consumed_at: null });
      await event(demo.id, 'error', 'provision_failed', { error: safeError(error) });
      throw new DemoError(503, 'DEMO_UNAVAILABLE');
    }
    const started = now();
    const latest = addMinutes(started, DEMO_SESSION_MINUTES);
    const reported = Date.parse(result.expiresAt);
    // Never longer than 60 minutes from effective activation.
    const expiresAt = Number.isFinite(reported) && reported <= latest.getTime() ? new Date(reported) : latest;
    const active = await store.updateDemoIf(demo.id, 'activating', {
      status: 'active',
      activated_at: started.toISOString(),
      session_expires_at: expiresAt.toISOString(),
      tenant_ref: result.tenantRef,
      tenant_status: 'provisioned',
      email: null, // not needed any more; the ledger keeps only the HMAC
    });
    if (!active) {
      // Revoked while provisioning: tear the tenant down now.
      await teardown({ ...demo, status: 'revoked', tenant_ref: result.tenantRef, tenant_status: 'provisioned' }, 'revoked', 'revoked_during_activation');
      throw new DemoError(410, 'REVOKED');
    }
    await event(demo.id, 'info', 'activated', { products });
    // Access URLs carry one-time ERP sign-in tokens: returned once, never stored or logged.
    return { ok: true, product: demo.product, expiresAt: expiresAt.toISOString(), access: result.access, localTest: provisioner.kind === 'local' };
  }

  // Idempotent and verifiable: the ERP deletes the account, organization,
  // records, files, conversations and sessions and reports zero leftovers.
  // Only then is the commercial record deleted (the ledger row stays).
  // Any failure leaves `cleanup_pending` for the next run; never purged.
  async function teardown(demo, finalStatus, reason) {
    const needsTenantCleanup = demo.tenant_status !== 'none' || demo.status === 'activating';
    try {
      if (needsTenantCleanup) {
        const result = await provisioner.revoke({ demoId: demo.id, tenantRef: demo.tenant_ref || null });
        if (!cleanupVerified(result)) throw Object.assign(new Error('cleanup not verified'), { code: 'CLEANUP_UNVERIFIED' });
      }
      if (!demo.activated_at && finalStatus !== 'revoked') {
        // Never became usable (stuck/failed activation): the person keeps
        // the right to a demo. An operator revocation keeps it consumed.
        await store.releaseDemoProducts(demo.identity_hmac, PRODUCTS_OF[demo.product]);
      }
      await store.deleteDemo(demo.id);
      log.info?.(`[demo] ${finalStatus} and deleted (${reason})`);
      return true;
    } catch (error) {
      const attempts = (demo.cleanup_attempts || 0) + 1;
      const at = now();
      await store.updateDemo(demo.id, {
        status: finalStatus,
        tenant_status: 'cleanup_pending',
        cleanup_attempts: attempts,
        cleanup_pending_since: demo.cleanup_pending_since || at.toISOString(),
        next_cleanup_at: addMinutes(at, cleanupBackoffMinutes(attempts)).toISOString(),
        email: null,
        ...(finalStatus === 'revoked' ? { revoked_at: now().toISOString(), revoke_reason: String(reason).slice(0, 80) } : {}),
      });
      await event(demo.id, 'error', attempts >= DEMO_CLEANUP_ALERT_ATTEMPTS ? 'cleanup_needs_operator' : 'cleanup_failed', { attempts, error: safeError(error) });
      return false;
    }
  }

  async function revoke(demoId, reason = 'operator') {
    const demo = await store.getDemo(demoId);
    if (!demo) return { ok: true, status: 'gone' }; // idempotent
    const done = await teardown(demo, 'revoked', String(reason).slice(0, 80));
    return { ok: done, status: done ? 'revoked' : 'cleanup_pending' };
  }

  // One digest per day to the team: IDs and counts only, no personal data.
  async function alertCleanup(backlog, deferred) {
    const at = now();
    const ageLimit = addMinutes(at, -DEMO_CLEANUP_ALERT_AGE_HOURS * 60).toISOString();
    const stuck = backlog.filter((d) => d.cleanup_attempts >= DEMO_CLEANUP_ALERT_ATTEMPTS || (d.cleanup_pending_since && d.cleanup_pending_since <= ageLimit));
    if (!stuck.length && !deferred) return false;
    const detail = { pending: backlog.length, needsAttention: stuck.length, deferred };
    await event(null, 'error', 'cleanup_alert', detail);
    if (!config.alertEmail) return true;
    const lines = stuck.slice(0, 50).map((d) => `- ${d.id}: ${d.cleanup_attempts} attempts, pending since ${d.cleanup_pending_since || '?'}`);
    try {
      await sendWithQuickRetry(
        mailer,
        {
          to: config.alertEmail,
          subject: '[ZANVROX] Demo cleanup needs attention',
          text: [
            `Pending demo cleanups: ${backlog.length}. Need attention: ${stuck.length}. Deferred by run limits: ${deferred ? 'yes' : 'no'}.`,
            'They are retried automatically (backoff up to 24 h) and never dropped. Check the ERP demo-provision logs.',
            ...lines,
          ].join('\n'),
          idempotencyKey: `demo-cleanup-alert-${at.toISOString().slice(0, 10)}`,
        },
        sleep ? { sleep } : {}
      );
    } catch (error) {
      log.error?.(`[demo] cleanup alert not sent: ${safeError(error)}`);
    }
    return true;
  }

  async function runMaintenance() {
    const at = now();
    const iso = at.toISOString();
    const started = Date.now();
    const handled = new Set();
    const summary = {
      linksExpired: 0,
      sessionsEnded: 0,
      stuckCleared: 0,
      cleanupRetried: 0,
      cleanupPending: 0,
      cleanupDeferred: false,
      alerted: false,
      emailRetries: 0,
      purged: 0,
      ledgerPurged: 0,
      errors: 0,
    };
    // Operational limits: bounded teardowns per run and a time budget. What
    // does not fit stays queued for the next run; nothing is dropped.
    let budget = cleanupBatch;
    const canTeardown = () => {
      if (budget > 0 && Date.now() - started < cleanupBudgetMs) return true;
      summary.cleanupDeferred = true;
      return false;
    };
    const run = async (demo, finalStatus, reason, key) => {
      handled.add(demo.id);
      budget -= 1;
      if (await teardown(demo, finalStatus, reason)) summary[key] += 1;
      else summary.errors += 1;
    };

    // Unused expired links: nothing was provisioned, delete them outright.
    for (const demo of await store.listDemos({ status: 'link_sent', tokenExpiredBefore: iso })) {
      if (await store.deleteDemoIf(demo.id, 'link_sent')) summary.linksExpired += 1;
    }
    // Safety net only: the ERP itself denies access at expiry and runs its
    // own minute-level job; this verifies and deletes. Sessions first.
    for (const demo of await store.listDemos({ status: 'active', sessionEndedBefore: iso, limit: cleanupBatch + 1 })) {
      if (!canTeardown()) break;
      await run(demo, 'expired', 'session_over', 'sessionsEnded');
    }
    for (const demo of await store.listDemos({ status: 'activating', consumedBefore: addMinutes(at, -STUCK_ACTIVATION_MINUTES).toISOString(), limit: cleanupBatch + 1 })) {
      if (!canTeardown()) break;
      await run(demo, 'failed', 'stuck_activation', 'stuckCleared');
    }
    // Retries whose backoff has elapsed, oldest first.
    for (const demo of await store.listDemos({ tenantStatus: 'cleanup_pending', cleanupDueBefore: iso, limit: cleanupBatch + 1 })) {
      if (handled.has(demo.id)) continue;
      if (!canTeardown()) break;
      await run(demo, demo.status, demo.revoke_reason || 'cleanup_retry', 'cleanupRetried');
    }
    for (const demo of await store.listDemos({ status: 'link_sent', emailDueBefore: iso, maxEmailAttempts: DEMO_MAX_EMAIL_ATTEMPTS })) {
      const token = random(32).toString('base64url');
      const rotated = await store.updateDemoIf(demo.id, 'link_sent', { token_hash: sha256(token) });
      if (rotated) {
        await sendLink(rotated, token);
        summary.emailRetries += 1;
      }
    }
    summary.purged = await store.deleteExpiredDemos(iso);
    summary.ledgerPurged = await store.purgeDemoLedger(iso.slice(0, 10));
    const backlog = await store.listDemos({ tenantStatus: 'cleanup_pending', limit: 1000 });
    summary.cleanupPending = backlog.length;
    summary.alerted = await alertCleanup(backlog, summary.cleanupDeferred);
    return summary;
  }

  return { request, activate, revoke, runMaintenance };
}
