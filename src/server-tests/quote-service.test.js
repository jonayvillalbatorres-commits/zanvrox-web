import { describe, expect, test } from 'vitest';
import { QUOTE_LANGUAGES } from '../quote/quoteContract';
import { createMemoryStorage, createMemoryStore, createOutboxMailer } from '../server/quote/memoryBackend';
import { CUSTOMER_EMAIL_COPY, buildCustomerEmail, buildTeamEmail } from '../server/quote/quoteEmails';
import { MAX_EMAIL_ATTEMPTS, QuoteError, createQuoteService } from '../server/quote/quoteService';
import { exeBytes, pdfBytes, pngBytes, validInput } from './quote-fixtures';

const silent = { error: () => {}, info: () => {} };

function setup({ failEmail = null, start = '2026-12-04T10:00:00Z' } = {}) {
  let current = new Date(start);
  const store = createMemoryStore();
  const storage = createMemoryStorage();
  const mailer = createOutboxMailer({ log: silent, fail: failEmail });
  const service = createQuoteService({
    store,
    storage,
    mailer,
    config: {
      hashSecret: 'test-secret-test-secret-test-secret-123',
      retentionDays: 180,
      attachmentRetentionDays: 90,
      teamEmail: 'sales@zanvrox.test',
      privacyUrl: 'https://zanvrox.com/legal/privacy',
    },
    now: () => current,
    log: silent,
    sleep: async () => {},
  });
  const advance = (minutes) => {
    current = new Date(current.getTime() + minutes * 60000);
  };
  // Simulate the browser PUT to the one-time upload URL.
  const upload = (u, bytes) => storage.acceptUpload(u.url.split('/').pop(), bytes, u.headers['Content-Type'], 20 * 1024 * 1024);
  return { store, storage, mailer, service, advance, upload };
}

const expectQuoteError = async (promise, status, code) => {
  const error = await promise.catch((e) => e);
  expect(error).toBeInstanceOf(QuoteError);
  expect(error.status).toBe(status);
  expect(error.code).toBe(code);
  return error;
};

describe('quote request creation', () => {
  test('stores the request with id, reference, date, language, currency and status; notifies team and customer', async () => {
    const { service, store, mailer } = setup();
    const result = await service.create(validInput({ language: 'es', currency: 'EUR', country: 'ES' }), { ip: '203.0.113.5' });
    expect(result).toMatchObject({ ok: true, status: 'received' });
    expect(result.reference).toMatch(/^ZXQ-261204-[2-9A-HJKMNP-Z]{6}$/);
    const row = await store.getRequest(result.requestId);
    expect(row).toMatchObject({
      status: 'received',
      received_at: '2026-12-04T10:00:00.000Z',
      language: 'es',
      currency: 'EUR',
      country: 'ES',
      marketing_opt_in: false,
      team_email_status: 'sent',
      customer_email_status: 'sent',
    });
    // Personal data is not stored raw where it is not needed.
    expect(row.ip_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain('203.0.113.5');
    expect(row.retain_until).toBe('2027-06-02T10:00:00.000Z');
    expect(mailer.outbox.map((m) => m.to)).toEqual(['sales@zanvrox.test', 'owner@example-business.ca']);
    expect(mailer.outbox[0].replyTo).toBe('owner@example-business.ca');
    expect(mailer.outbox[1].subject).toContain(result.reference);
    expect(mailer.outbox[1].text).toMatch(/24 horas/);
  });

  test('server-side validation rejects tampered requests with field codes', async () => {
    const { service, store } = setup();
    const error = await expectQuoteError(
      service.create(validInput({ email: 'bad', projectType: 'Free ERP', privacyAccepted: false }), {}),
      400,
      'INVALID_INPUT'
    );
    expect(error.fieldErrors).toMatchObject({ email: 'invalid', projectType: 'invalid', privacyAccepted: 'required' });
    expect(store.requests.size).toBe(0);
  });

  test('bots are rejected without storing anything', async () => {
    const { service, store } = setup();
    await expectQuoteError(service.create(validInput({ website: 'https://spam.test' }), {}), 400, 'REJECTED');
    await expectQuoteError(service.create(validInput({ elapsedMs: 200 }), {}), 400, 'REJECTED');
    expect(store.requests.size).toBe(0);
    expect(store.events.map((e) => e.event)).toEqual(['spam_rejected', 'spam_rejected']);
  });
});

describe('duplicates', () => {
  test('replaying the same idempotency key returns the original request and sends nothing new', async () => {
    const { service, store, mailer } = setup();
    const input = validInput();
    const first = await service.create(input, { ip: '198.51.100.1' });
    const again = await service.create(input, { ip: '198.51.100.1' });
    expect(again).toMatchObject({ reference: first.reference, duplicate: true });
    expect(store.requests.size).toBe(1);
    expect(mailer.outbox).toHaveLength(2);
  });

  test('the same content resent with a new key within 24 h is recognised as a duplicate', async () => {
    const { service, store, advance } = setup();
    const input = validInput({ description: 'Exactly the same project description.' });
    const first = await service.create(input, {});
    const second = await service.create({ ...input, idempotencyKey: '3f2b8f6e-1c2d-4e5f-8a9b-aaaaaaaaaaaa' }, {});
    expect(second).toMatchObject({ reference: first.reference, duplicate: true });
    advance(25 * 60);
    const later = await service.create({ ...input, idempotencyKey: '3f2b8f6e-1c2d-4e5f-8a9b-bbbbbbbbbbbb' }, {});
    expect(later.reference).not.toBe(first.reference);
    expect(store.requests.size).toBe(2);
  });

  test('a reused key with another email does not reveal the original request', async () => {
    const { service } = setup();
    const input = validInput();
    await service.create(input, {});
    await expectQuoteError(service.create({ ...input, email: 'other@example.com' }, {}), 409, 'CONFLICT');
  });
});

describe('rate limiting', () => {
  test('per email: 3 per day', async () => {
    const { service } = setup();
    for (let i = 0; i < 3; i += 1) await service.create(validInput({ email: 'same@example.com' }), { ip: `192.0.2.${i}` });
    const error = await expectQuoteError(
      service.create(validInput({ email: 'same@example.com' }), { ip: '192.0.2.99' }),
      429,
      'RATE_LIMITED'
    );
    expect(error.retryAfter).toBe(86400);
  });

  test('global daily cap protects the email quota', async () => {
    const { service } = setup();
    const capped = createQuoteService({ ...service, store: createMemoryStore(), storage: createMemoryStorage(), mailer: createOutboxMailer({ log: silent }), config: { hashSecret: 'k'.repeat(40), retentionDays: 180, attachmentRetentionDays: 90, teamEmail: 't@x.test', privacyUrl: 'x', dailyLimit: 2 }, log: silent });
    await capped.create(validInput({ email: 'g1@example.com' }), { ip: '192.0.2.1' });
    await capped.create(validInput({ email: 'g2@example.com' }), { ip: '192.0.2.2' });
    await expectQuoteError(capped.create(validInput({ email: 'g3@example.com' }), { ip: '192.0.2.3' }), 429, 'RATE_LIMITED');
  });

  test('per connection: 5 per hour', async () => {
    const { service } = setup();
    for (let i = 0; i < 5; i += 1) await service.create(validInput({ email: `u${i}@example.com` }), { ip: '192.0.2.7' });
    await expectQuoteError(service.create(validInput({ email: 'u9@example.com' }), { ip: '192.0.2.7' }), 429, 'RATE_LIMITED');
    await expect(service.create(validInput({ email: 'u9@example.com' }), { ip: '192.0.2.8' })).resolves.toMatchObject({ ok: true });
  });
});

describe('attachments', () => {
  const withFiles = (files) => validInput({ attachments: files.map(([name, bytes]) => ({ name, size: bytes.length })) });

  test('direct upload, content check on finalize, quarantine, team notified without links', async () => {
    const { service, store, storage, mailer, upload } = setup();
    const files = [
      ['brief.pdf', pdfBytes()],
      ['sketch.png', pngBytes()],
    ];
    const created = await service.create(withFiles(files), {});
    expect(created.status).toBe('awaiting_uploads');
    expect(created.uploads).toHaveLength(2);
    expect(mailer.outbox).toHaveLength(0);
    // Storage paths are server generated: no user input, no request data in URLs.
    const rows = await store.listAttachments(created.requestId);
    rows.forEach((a) => expect(a.storage_path).toMatch(new RegExp(`^${created.requestId}/[0-9a-f-]{36}\\.(pdf|png)$`)));
    created.uploads.forEach((u) => expect(u.url).not.toMatch(/brief|sketch|example|Landing/i));
    created.uploads.forEach((u, i) => expect(upload(u, files[i][1])).toBe(200));

    const done = await service.finalize({ requestId: created.requestId, finalizeToken: created.finalizeToken });
    expect(done.status).toBe('received');
    expect(done.attachments.map((a) => a.status)).toEqual(['received', 'received']);
    const after = await store.listAttachments(created.requestId);
    expect(after.map((a) => a.status)).toEqual(['quarantined', 'quarantined']);
    expect(after[0].sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(storage.objects.size).toBe(2);
    const team = mailer.outbox.find((m) => m.to === 'sales@zanvrox.test');
    expect(team.text).toMatch(/QUARANTINED/);
    expect(team.text).not.toMatch(/https?:\/\/[^\s]*(storage|quote-upload|quote-file)/);
    const customer = mailer.outbox.find((m) => m.to !== 'sales@zanvrox.test');
    expect(customer.text).not.toContain('brief.pdf');
  });

  test('quarantined files cannot be opened; temporary links only for scanned-clean files', async () => {
    const { service, store, upload } = setup();
    const created = await service.create(withFiles([['brief.pdf', pdfBytes()]]), {});
    upload(created.uploads[0], pdfBytes());
    await service.finalize({ requestId: created.requestId, finalizeToken: created.finalizeToken });
    const [a] = await store.listAttachments(created.requestId);
    await expectQuoteError(service.getAttachmentLink(a.id), 423, 'QUARANTINED');
    await store.updateAttachment(a.id, { status: 'clean' });
    const link = await service.getAttachmentLink(a.id);
    expect(link.url).toContain('expires=600');
  });

  test('a disguised executable is rejected and deleted; the request still goes through', async () => {
    const { service, store, storage, upload } = setup();
    const created = await service.create(withFiles([['photo.png', exeBytes()]]), {});
    upload(created.uploads[0], exeBytes());
    const done = await service.finalize({ requestId: created.requestId, finalizeToken: created.finalizeToken });
    expect(done.attachments[0].status).toBe('rejected');
    const [a] = await store.listAttachments(created.requestId);
    expect(a).toMatchObject({ status: 'rejected', rejection_reason: 'signature', detected_type: 'exe' });
    expect(storage.objects.size).toBe(0);
  });

  test('declared size must match the uploaded bytes; missing uploads are reported', async () => {
    const { service, store, upload } = setup();
    const created = await service.create(
      validInput({ attachments: [{ name: 'a.pdf', size: 999 }, { name: 'b.png', size: 50 }] }),
      {}
    );
    upload(created.uploads[0], pdfBytes());
    await service.finalize({ requestId: created.requestId, finalizeToken: created.finalizeToken });
    const rows = await store.listAttachments(created.requestId);
    expect(rows.map((r) => [r.status, r.rejection_reason])).toEqual([
      ['rejected', 'sizeMismatch'],
      ['missing', 'notUploaded'],
    ]);
  });

  test('upload URLs are single use and enforce the declared content type', async () => {
    const { service, upload, storage } = setup();
    const created = await service.create(withFiles([['brief.pdf', pdfBytes()]]), {});
    const u = created.uploads[0];
    expect(storage.acceptUpload(u.url.split('/').pop(), pdfBytes(), 'text/html', 1e9)).toBe(415);
    expect(upload(u, pdfBytes())).toBe(200);
    expect(upload(u, pdfBytes())).toBe(403);
  });

  test('finalize requires the one-time token and is idempotent', async () => {
    const { service, mailer, upload } = setup();
    const created = await service.create(withFiles([['brief.pdf', pdfBytes()]]), {});
    upload(created.uploads[0], pdfBytes());
    await expectQuoteError(service.finalize({ requestId: created.requestId, finalizeToken: 'guess' }), 404, 'NOT_FOUND');
    await expectQuoteError(service.finalize({ requestId: 'not-a-uuid' }), 400, 'INVALID_INPUT');
    await service.finalize({ requestId: created.requestId, finalizeToken: created.finalizeToken });
    const again = await service.finalize({ requestId: created.requestId, finalizeToken: created.finalizeToken });
    expect(again.duplicate).toBe(true);
    expect(mailer.outbox).toHaveLength(2);
  });
});

describe('email failures and retries', () => {
  test('a failed email keeps the request, logs the error and schedules a retry', async () => {
    let failing = true;
    const { service, store, mailer, advance } = setup({ failEmail: (m) => failing && m.to !== 'sales@zanvrox.test' });
    const created = await service.create(validInput(), {});
    let row = await store.getRequest(created.requestId);
    expect(row).toMatchObject({ team_email_status: 'sent', customer_email_status: 'pending', email_attempts: 1 });
    expect(row.next_email_attempt_at).toBe('2026-12-04T10:05:00.000Z');
    expect(store.events.some((e) => e.event === 'email_delivery_failed' && e.level === 'error')).toBe(true);

    // Not due yet: nothing happens.
    expect((await service.runMaintenance()).emailRetries).toBe(0);
    failing = false;
    advance(6);
    expect((await service.runMaintenance()).emailRetries).toBe(1);
    row = await store.getRequest(created.requestId);
    expect(row).toMatchObject({ customer_email_status: 'sent', email_attempts: 2, next_email_attempt_at: null });
    // The team email was not sent twice.
    expect(mailer.outbox.filter((m) => m.to === 'sales@zanvrox.test')).toHaveLength(1);
    expect(mailer.outbox.every((m) => m.idempotencyKey.startsWith(`quote-${created.requestId}-`))).toBe(true);
  });

  test('retries stop after the maximum number of attempts', async () => {
    const { service, store, advance } = setup({ failEmail: () => true });
    const created = await service.create(validInput(), {});
    for (let i = 0; i < 10; i += 1) {
      advance(13 * 60);
      await service.runMaintenance();
    }
    const row = await store.getRequest(created.requestId);
    expect(row.email_attempts).toBe(MAX_EMAIL_ATTEMPTS);
    expect(row).toMatchObject({ team_email_status: 'failed', customer_email_status: 'failed', next_email_attempt_at: null });
  });
});

describe('maintenance: abandoned uploads and retention', () => {
  test('requests whose files never arrive are finalized after 2 hours so the team still hears about them', async () => {
    const { service, store, mailer, advance } = setup();
    const created = await service.create(validInput({ attachments: [{ name: 'a.pdf', size: 100 }] }), {});
    advance(60);
    expect((await service.runMaintenance()).finalizedStale).toBe(0);
    advance(61);
    expect((await service.runMaintenance()).finalizedStale).toBe(1);
    expect((await store.getRequest(created.requestId)).status).toBe('received');
    expect(mailer.outbox).toHaveLength(2);
  });

  test('files are deleted after the attachment retention and requests after the request retention', async () => {
    const { service, store, storage, advance, upload } = setup();
    const created = await service.create(validInput({ attachments: [{ name: 'a.pdf', size: pdfBytes().length }] }), {});
    upload(created.uploads[0], pdfBytes());
    await service.finalize({ requestId: created.requestId, finalizeToken: created.finalizeToken });
    advance(91 * 1440);
    const first = await service.runMaintenance();
    expect(first).toMatchObject({ attachmentsPurged: 1, requestsPurged: 0 });
    expect(storage.objects.size).toBe(0);
    expect((await store.listAttachments(created.requestId))[0].status).toBe('deleted');
    advance(90 * 1440);
    expect((await service.runMaintenance()).requestsPurged).toBe(1);
    expect(await store.getRequest(created.requestId)).toBeNull();
  });
});

describe('email templates (i18n and safety)', () => {
  const request = {
    id: 'r1',
    reference: 'ZXQ-261204-ABCDEF',
    received_at: '2026-12-04T10:00:00.000Z',
    email: 'owner@example.com',
    name: '<b>Zyxwname</b>',
    company: 'Evil "Co" <script>',
    project_type: 'Custom ERP',
    description: 'Line 1\n<script>alert(1)</script> http://phish.test',
    budget: 'Not sure yet',
    handover: 'Own & Manage',
    currency: 'EUR',
    country: 'DE',
    status: 'received',
  };

  test.each(QUOTE_LANGUAGES)('%s confirmation: reference, 24 h, not a final quote, no echoed free text', (language) => {
    const mail = buildCustomerEmail({ request: { ...request, language }, attachmentCount: 2, privacyUrl: 'https://zanvrox.com/legal/privacy' });
    expect(mail.subject).toContain(request.reference);
    expect(mail.subject).not.toContain('{ref}');
    expect(mail.text).toContain('24');
    expect(mail.text).toContain(CUSTOMER_EMAIL_COPY[language].notQuote);
    expect(mail.html).toContain(`lang="${language}"`);
    for (const out of [mail.text, mail.html]) {
      expect(out).not.toContain('Zyxwname');
      expect(out).not.toContain('phish.test');
      expect(out).not.toContain('<script>');
    }
  });

  test('Arabic is right-to-left and project types are localized', () => {
    expect(buildCustomerEmail({ request: { ...request, language: 'ar' }, attachmentCount: 0, privacyUrl: 'x' }).html).toContain('dir="rtl"');
    expect(buildCustomerEmail({ request: { ...request, language: 'es' }, attachmentCount: 0, privacyUrl: 'x' }).text).toMatch(/ERP personalizado/);
  });

  test('every language has every key', () => {
    const keys = Object.keys(CUSTOMER_EMAIL_COPY.en).sort();
    for (const language of QUOTE_LANGUAGES) expect(Object.keys(CUSTOMER_EMAIL_COPY[language]).sort()).toEqual(keys);
  });

  test('team notification escapes everything the visitor typed', () => {
    const mail = buildTeamEmail({ request: { ...request, language: 'de' }, attachments: [] });
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('&lt;script&gt;');
    expect(mail.html).toContain('&lt;b&gt;Zyxwname&lt;/b&gt;');
    expect(mail.subject).not.toMatch(/[\r\n]/);
  });
});
