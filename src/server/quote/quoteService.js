// Quote request workflow. Storage, database and email are injected so the same
// code runs against Supabase + Resend in production and in-memory fakes in
// local development and tests.
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  ATTACHMENT_LIMITS,
  PRIVACY_NOTICE_VERSION,
  detectSpam,
  validateQuoteInput,
} from '../../quote/quoteContract.js';
import { inspectFile } from './fileInspection.js';
import { buildCustomerEmail, buildTeamEmail } from './quoteEmails.js';
import { sendWithQuickRetry } from '../commercial/mailRetry.js';

export const RATE_LIMITS = Object.freeze([
  { scope: 'ip', windowSeconds: 3600, max: 5 },
  { scope: 'ip', windowSeconds: 86400, max: 20 },
  { scope: 'email', windowSeconds: 86400, max: 3 },
  // Global cap (max overridden by config.dailyLimit): protects the email quota.
  { scope: 'global', windowSeconds: 86400, max: 40 },
]);

// Email retries: attempt n waits RETRY_DELAYS[n-1] before the next try.
export const RETRY_DELAYS_MINUTES = Object.freeze([5, 30, 120, 720]);
export const MAX_EMAIL_ATTEMPTS = RETRY_DELAYS_MINUTES.length + 1;
export const STALE_UPLOAD_MINUTES = 120;
export const UPLOAD_URL_TTL_SECONDS = 2 * 3600;
export const DOWNLOAD_URL_TTL_SECONDS = 600;
const DUPLICATE_WINDOW_HOURS = 24;
const OPPORTUNISTIC_RETRIES = 2;

const REF_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

export class QuoteError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    Object.assign(this, extra);
  }
}

const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const addMinutes = (date, minutes) => new Date(date.getTime() + minutes * 60000);
const addDays = (date, days) => addMinutes(date, days * 1440);

export function createReference(now, random = randomBytes) {
  const d = now.toISOString().slice(2, 10).replaceAll('-', '');
  const bytes = random(6);
  const tail = Array.from(bytes, (b) => REF_ALPHABET[b % REF_ALPHABET.length]).join('');
  return `ZXQ-${d}-${tail}`;
}

const safeError = (error) => String(error?.code || error?.message || error || 'error').slice(0, 300);

export function createQuoteService({ store, storage, mailer, config, now = () => new Date(), random = randomBytes, log = console, sleep }) {
  const hmac = (value) => createHmac('sha256', config.hashSecret).update(String(value)).digest('hex');

  const event = async (requestId, level, name, detail = {}) => {
    try {
      await store.logEvent({ request_id: requestId, level, event: name, detail });
    } catch (error) {
      log.error?.(`[quote] could not record event ${name}: ${safeError(error)}`);
    }
    if (level === 'error') log.error?.(`[quote] ${name} request=${requestId || '-'} ${JSON.stringify(detail)}`);
  };

  async function enforceRateLimits({ ipHash, emailHash }) {
    for (const rule of RATE_LIMITS) {
      const key = rule.scope === 'ip' ? ipHash : rule.scope === 'email' ? emailHash : 'all';
      if (!key) continue;
      const max = rule.scope === 'global' ? config.dailyLimit || rule.max : rule.max;
      const allowed = await store.rateLimitHit(`quote:${rule.scope}:${rule.windowSeconds}:${key}`, rule.windowSeconds, max);
      if (!allowed) throw new QuoteError(429, 'RATE_LIMITED', { retryAfter: rule.windowSeconds });
    }
  }

  async function issueUploads(request, attachments) {
    const uploads = [];
    for (const a of attachments.filter((x) => x.status === 'pending_upload')) {
      const signed = await storage.createUploadUrl(a.storage_path, { contentType: a.declared_type });
      uploads.push({ attachmentId: a.id, position: a.position, url: signed.url, method: 'PUT', headers: { 'Content-Type': a.declared_type, ...(signed.headers || {}) } });
    }
    return uploads;
  }

  const publicResult = (request, extra = {}) => ({
    ok: true,
    reference: request.reference,
    requestId: request.id,
    status: request.status === 'awaiting_uploads' ? 'awaiting_uploads' : 'received',
    ...extra,
  });

  async function create(raw, meta = {}) {
    const { errors, value } = validateQuoteInput(raw);
    if (Object.keys(errors).length) throw new QuoteError(400, 'INVALID_INPUT', { fieldErrors: errors });

    if (value.attachments.length && config.attachmentsEnabled === false) {
      throw new QuoteError(400, 'INVALID_INPUT', { fieldErrors: { attachments: 'disabled' } });
    }

    const spam = detectSpam(raw, value);
    if (spam) {
      await event(null, 'warn', 'spam_rejected', { reason: spam });
      throw new QuoteError(400, 'REJECTED');
    }

    // Replay of the same submission (double click, retry after a network
    // error): answer with the original request, never create a second one.
    const replay = await store.findRequestByIdempotencyKey(value.idempotencyKey);
    if (replay) return replayResult(replay, value.email);

    const at = now();
    const emailHash = hmac(`email:${value.email}`);
    const ipHash = meta.ip ? hmac(`ip:${meta.ip}`) : '';
    await enforceRateLimits({ ipHash, emailHash });

    const fingerprint = hmac(
      `fp:${value.email}\n${value.projectType}\n${value.description.replace(/\s+/g, ' ').toLowerCase()}`
    );
    const duplicate = await store.findRecentByFingerprint(
      fingerprint,
      addMinutes(at, -DUPLICATE_WINDOW_HOURS * 60).toISOString()
    );
    if (duplicate) {
      await event(duplicate.id, 'info', 'duplicate_submission', {});
      return publicResult(duplicate, { duplicate: true });
    }

    const finalizeToken = random(32).toString('base64url');
    const id = randomUUID();
    const hasFiles = value.attachments.length > 0;
    const row = {
      id,
      reference: createReference(at, random),
      status: hasFiles ? 'awaiting_uploads' : 'received',
      received_at: at.toISOString(),
      finalized_at: hasFiles ? null : at.toISOString(),
      language: value.language,
      currency: value.currency,
      country: value.country || null,
      email: value.email,
      email_hash: emailHash,
      name: value.name || null,
      company: value.company || null,
      project_type: value.projectType,
      description: value.description,
      budget: value.budget,
      handover: value.handover,
      privacy_accepted_at: at.toISOString(),
      privacy_version: PRIVACY_NOTICE_VERSION,
      marketing_opt_in: false,
      idempotency_key: value.idempotencyKey,
      fingerprint,
      finalize_token_hash: hasFiles ? sha256(finalizeToken) : null,
      ip_hash: ipHash || null,
      user_agent: String(meta.userAgent || '').slice(0, 300) || null,
      customer_email_status: 'pending',
      team_email_status: 'pending',
      email_attempts: 0,
      next_email_attempt_at: null,
      retain_until: addDays(at, config.retentionDays).toISOString(),
    };

    let request;
    try {
      request = await store.insertRequest(row);
    } catch (error) {
      if (error?.code === 'DUPLICATE_KEY') {
        const existing = await store.findRequestByIdempotencyKey(value.idempotencyKey);
        if (existing) return replayResult(existing, value.email);
      }
      throw error;
    }

    const attachmentRows = value.attachments.map((file, position) => {
      const attachmentId = randomUUID();
      return {
        id: attachmentId,
        request_id: id,
        position,
        original_name: file.name,
        declared_type: file.mime,
        declared_size: file.size,
        extension: file.ext,
        // Path never contains user input.
        storage_path: `${id}/${attachmentId}.${file.ext}`,
        status: 'pending_upload',
        retain_until: addDays(at, Math.min(config.attachmentRetentionDays, config.retentionDays)).toISOString(),
      };
    });
    if (attachmentRows.length) await store.insertAttachments(attachmentRows);
    await event(id, 'info', 'request_created', { attachments: attachmentRows.length });

    if (!hasFiles) {
      await deliverEmails(request, []);
      await retryDueEmails(OPPORTUNISTIC_RETRIES);
      return publicResult(request);
    }
    const uploads = await issueUploads(request, attachmentRows);
    return publicResult(request, { finalizeToken, uploads, uploadExpiresIn: UPLOAD_URL_TTL_SECONDS });
  }

  async function replayResult(request, email) {
    // The key alone must not reveal someone else's request.
    if (request.email !== email) throw new QuoteError(409, 'CONFLICT');
    return publicResult(request, { duplicate: true });
  }

  const tokenMatches = (request, token) => {
    if (!request?.finalize_token_hash || typeof token !== 'string' || token.length > 100) return false;
    const a = Buffer.from(sha256(token), 'hex');
    const b = Buffer.from(request.finalize_token_hash, 'hex');
    return a.length === b.length && timingSafeEqual(a, b);
  };

  async function checkAttachment(a) {
    let bytes;
    try {
      bytes = await storage.download(a.storage_path);
    } catch (error) {
      await event(a.request_id, 'error', 'attachment_download_failed', { attachmentId: a.id, error: safeError(error) });
      return { status: 'missing', rejection_reason: 'downloadFailed' };
    }
    if (!bytes) return { status: 'missing', rejection_reason: 'notUploaded' };
    const result = inspectFile(bytes, a.extension, { maxBytes: ATTACHMENT_LIMITS.maxFileBytes });
    const sizeMismatch = result.size !== Number(a.declared_size);
    const ok = result.ok && !sizeMismatch;
    return {
      status: ok ? 'quarantined' : 'rejected',
      detected_type: result.detectedType,
      size_bytes: result.size,
      sha256: result.sha256,
      risk_flags: result.riskFlags,
      rejection_reason: ok ? null : sizeMismatch && result.ok ? 'sizeMismatch' : result.reason,
      scanned_at: now().toISOString(),
    };
  }

  async function completeRequest(request, reason) {
    const attachments = await store.listAttachments(request.id);
    const checked = [];
    let total = 0;
    for (const a of attachments) {
      if (a.status !== 'pending_upload') {
        checked.push(a);
        continue;
      }
      const patch = await checkAttachment(a);
      if (patch.status === 'quarantined') {
        total += patch.size_bytes;
        if (total > ATTACHMENT_LIMITS.maxTotalBytes) Object.assign(patch, { status: 'rejected', rejection_reason: 'totalSize' });
      }
      if (patch.status === 'rejected') {
        // Rejected files are never kept, even in quarantine.
        try {
          await storage.remove([a.storage_path]);
        } catch (error) {
          await event(request.id, 'error', 'attachment_delete_failed', { attachmentId: a.id, error: safeError(error) });
        }
        await event(request.id, 'warn', 'attachment_rejected', { attachmentId: a.id, reason: patch.rejection_reason });
      }
      await store.updateAttachment(a.id, patch);
      checked.push({ ...a, ...patch });
    }
    const updated = await store.updateRequest(request.id, {
      status: 'received',
      finalized_at: now().toISOString(),
      finalize_token_hash: null,
    });
    await event(request.id, 'info', 'request_finalized', { reason });
    await deliverEmails(updated, checked);
    await retryDueEmails(OPPORTUNISTIC_RETRIES);
    return { request: updated, attachments: checked };
  }

  async function finalize(raw) {
    const requestId = typeof raw?.requestId === 'string' ? raw.requestId : '';
    if (!/^[0-9a-f-]{36}$/i.test(requestId)) throw new QuoteError(400, 'INVALID_INPUT');
    const request = await store.getRequest(requestId);
    if (!request) throw new QuoteError(404, 'NOT_FOUND');
    if (request.status !== 'awaiting_uploads') return publicResult(request, { duplicate: true });
    if (!tokenMatches(request, raw.finalizeToken)) throw new QuoteError(404, 'NOT_FOUND');
    const { request: updated, attachments } = await completeRequest(request, 'client');
    return publicResult(updated, {
      attachments: attachments.map((a) => ({ position: a.position, status: a.status === 'quarantined' ? 'received' : a.status })),
    });
  }

  async function sendOne(kind, request, attachments) {
    const message =
      kind === 'customer'
        ? {
            to: request.email,
            ...buildCustomerEmail({
              request,
              attachmentCount: attachments.filter((a) => a.status === 'quarantined' || a.status === 'clean').length,
              privacyUrl: config.privacyUrl,
            }),
          }
        : { to: config.teamEmail, replyTo: request.email, ...buildTeamEmail({ request, attachments }) };
    await sendWithQuickRetry(mailer, { ...message, idempotencyKey: `quote-${request.id}-${kind}` }, sleep ? { sleep } : {});
  }

  async function deliverEmails(request, attachments) {
    const patch = { email_attempts: (request.email_attempts || 0) + 1 };
    const errors = [];
    for (const kind of ['team', 'customer']) {
      const field = `${kind}_email_status`;
      if (request[field] === 'sent') continue;
      try {
        await sendOne(kind, request, attachments);
        patch[field] = 'sent';
      } catch (error) {
        errors.push(`${kind}: ${safeError(error)}`);
        patch[field] = patch.email_attempts >= MAX_EMAIL_ATTEMPTS ? 'failed' : 'pending';
      }
    }
    if (errors.length) {
      const delay = RETRY_DELAYS_MINUTES[patch.email_attempts - 1];
      patch.next_email_attempt_at = delay ? addMinutes(now(), delay).toISOString() : null;
      patch.last_email_error = errors.join(' | ').slice(0, 500);
      await event(request.id, 'error', 'email_delivery_failed', { attempt: patch.email_attempts, errors });
    } else {
      patch.next_email_attempt_at = null;
      patch.last_email_error = null;
    }
    return store.updateRequest(request.id, patch);
  }

  // Due retries are also processed whenever a new request arrives, so they do
  // not wait for the daily cron. Best effort: never fails the caller.
  async function retryDueEmails(limit) {
    let done = 0;
    try {
      const due = await store.listEmailRetries(now().toISOString(), MAX_EMAIL_ATTEMPTS);
      for (const request of due.slice(0, limit)) {
        await deliverEmails(request, await store.listAttachments(request.id));
        done += 1;
      }
    } catch (error) {
      await event(null, 'error', 'email_retry_failed', { error: safeError(error) });
    }
    return done;
  }

  // Scheduled work (api/commercial-maintenance.js).
  async function runMaintenance() {
    const at = now();
    const summary = { finalizedStale: 0, emailRetries: 0, attachmentsPurged: 0, requestsPurged: 0, errors: 0 };

    for (const request of await store.listStaleUploads(addMinutes(at, -STALE_UPLOAD_MINUTES).toISOString())) {
      try {
        await completeRequest(request, 'stale');
        summary.finalizedStale += 1;
      } catch (error) {
        summary.errors += 1;
        await event(request.id, 'error', 'stale_finalize_failed', { error: safeError(error) });
      }
    }

    summary.emailRetries = await retryDueEmails(50);

    const due = await store.listAttachmentsDueForPurge(at.toISOString());
    if (due.length) {
      try {
        await storage.remove(due.map((a) => a.storage_path));
        for (const a of due) await store.updateAttachment(a.id, { status: 'deleted', deleted_at: at.toISOString() });
        summary.attachmentsPurged = due.length;
      } catch (error) {
        summary.errors += 1;
        await event(null, 'error', 'attachment_purge_failed', { error: safeError(error) });
      }
    }
    // Requests are deleted only once none of their files remain in storage.
    summary.requestsPurged = await store.deleteExpiredRequests(at.toISOString());
    await store.pruneRateLimits(addDays(at, -2).toISOString());
    return summary;
  }

  // Temporary, short-lived access to a file. Only files a malware scanner has
  // marked clean can be opened; quarantined files are refused.
  async function getAttachmentLink(attachmentId) {
    const a = await store.getAttachment(attachmentId);
    if (!a || a.status === 'deleted') throw new QuoteError(404, 'NOT_FOUND');
    if (a.status !== 'clean') throw new QuoteError(423, 'QUARANTINED');
    return storage.createSignedUrl(a.storage_path, DOWNLOAD_URL_TTL_SECONDS);
  }

  return { create, finalize, runMaintenance, getAttachmentLink };
}
