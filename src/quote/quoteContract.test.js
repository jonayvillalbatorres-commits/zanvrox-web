import { describe, expect, test } from 'vitest';
import { STUDIO_PRICING } from '../corporate/data/studioPricing';
import { QUOTE_LANGUAGES, detectSpam, safeFileName, validateQuoteInput } from './quoteContract';

const MB = 1024 * 1024;
const validInput = (over = {}) => ({
  email: 'owner@example-business.ca',
  name: 'Maple Test Co.',
  projectType: 'Landing page',
  description: 'A simple landing page with a contact form.',
  budget: '$1,000–$5,000 CAD',
  handover: 'Own & Manage',
  privacyAccepted: true,
  language: 'en',
  currency: 'CAD',
  country: 'CA',
  idempotencyKey: '3f2b8f6e-1c2d-4e5f-8a9b-0c1d2e3f4a5b',
  attachments: [],
  website: '',
  elapsedMs: 15000,
  ...over,
});

describe('quote contract validation', () => {
  test('accepts a complete request and normalizes it', () => {
    const { errors, value } = validateQuoteInput(validInput({ email: '  Owner@Example-Business.CA ' }));
    expect(errors).toEqual({});
    expect(value.email).toBe('owner@example-business.ca');
    expect(value.privacyAccepted).toBe(true);
  });

  test.each(['someone@gmail.com', 'first.last+quotes@outlook.com', 'ventas@empresa.es', 'a@b.co'])(
    'accepts personal and business email %s',
    (email) => expect(validateQuoteInput(validInput({ email })).errors.email).toBeUndefined()
  );

  test.each(['', 'no-at-sign', 'a@b', 'a b@example.com', 'x@example.com\nBcc: victim@example.com', '<a@example.com>'])(
    'rejects invalid email %j',
    (email) => expect(validateQuoteInput(validInput({ email })).errors.email).toBeDefined()
  );

  test('only email, project type, description and consent are required', () => {
    const { errors, value } = validateQuoteInput(
      validInput({ name: undefined, budget: undefined, handover: undefined, attachments: undefined, country: '' })
    );
    expect(errors).toEqual({});
    expect(value.budget).toBe('Not sure yet');
    expect(value.handover).toBe('Not sure yet');
  });

  test('requires privacy acceptance as a real boolean', () => {
    expect(validateQuoteInput(validInput({ privacyAccepted: 'true' })).errors.privacyAccepted).toBe('required');
    expect(validateQuoteInput(validInput({ privacyAccepted: false })).errors.privacyAccepted).toBe('required');
  });

  test('description: up to 12,000 characters', () => {
    expect(validateQuoteInput(validInput({ description: 'x'.repeat(12000) })).errors.description).toBeUndefined();
    expect(validateQuoteInput(validInput({ description: 'x'.repeat(12001) })).errors.description).toBe('tooLong');
    expect(validateQuoteInput(validInput({ description: 'short' })).errors.description).toBe('tooShort');
  });

  test('only approved project types, budgets and handover options', () => {
    for (const p of STUDIO_PRICING) expect(validateQuoteInput(validInput({ projectType: p.project })).errors).toEqual({});
    expect(validateQuoteInput(validInput({ projectType: 'Hack' })).errors.projectType).toBe('invalid');
    expect(validateQuoteInput(validInput({ budget: '$1 CAD' })).errors.budget).toBe('invalid');
    expect(validateQuoteInput(validInput({ handover: 'Free' })).errors.handover).toBe('invalid');
    expect(validateQuoteInput(validInput({ handover: 'Fully Managed' })).errors).toEqual({});
  });

  test('language must be one of the nine and currency a known code', () => {
    for (const language of QUOTE_LANGUAGES) expect(validateQuoteInput(validInput({ language })).errors).toEqual({});
    expect(validateQuoteInput(validInput({ language: 'it' })).errors.language).toBe('invalid');
    expect(validateQuoteInput(validInput({ currency: 'EUR', country: 'DE' })).errors).toEqual({});
    expect(validateQuoteInput(validInput({ currency: 'XYZ' })).errors.currency).toBe('invalid');
    expect(validateQuoteInput(validInput({ country: 'ZZ' })).errors.country).toBe('invalid');
  });

  test('idempotency key must be a v4 UUID', () => {
    expect(validateQuoteInput(validInput({ idempotencyKey: '1' })).errors.idempotencyKey).toBe('invalid');
  });

  test('strips control characters and never passes unknown fields through', () => {
    const { value } = validateQuoteInput(validInput({ name: 'Ana\r\nBcc: x', role: 'admin', status: 'quoted' }));
    expect(value.name).toBe('Ana Bcc: x');
    expect(value).not.toHaveProperty('role');
    expect(value).not.toHaveProperty('status');
  });

  test('rejects non-object input', () => {
    expect(Object.keys(validateQuoteInput(null).errors).length).toBeGreaterThan(0);
    expect(Object.keys(validateQuoteInput([1, 2]).errors).length).toBeGreaterThan(0);
  });
});

describe('attachment limits', () => {
  const file = (name, size = MB) => ({ name, size });
  test.each(['brief.pdf', 'spec.docx', 'budget.xlsx', 'sketch.png', 'photo.jpg', 'photo.JPEG', 'mock.webp'])(
    'accepts %s',
    (name) => expect(validateQuoteInput(validInput({ attachments: [file(name)] })).errors).toEqual({})
  );
  test.each(['virus.exe', 'macro.docm', 'sheet.xlsm', 'page.html', 'script.js', 'archive.zip', 'noext'])(
    'rejects %s',
    (name) => expect(validateQuoteInput(validInput({ attachments: [file(name)] })).errors.attachments).toBe('type')
  );
  test('max 5 files, 20 MB each, 50 MB total', () => {
    const five = Array.from({ length: 5 }, (_, i) => file(`f${i}.pdf`, 10 * MB));
    expect(validateQuoteInput(validInput({ attachments: five })).errors).toEqual({});
    expect(validateQuoteInput(validInput({ attachments: [...five, file('x.pdf')] })).errors.attachments).toBe('tooMany');
    expect(validateQuoteInput(validInput({ attachments: [file('big.pdf', 20 * MB + 1)] })).errors.attachments).toBe('fileSize');
    const total = Array.from({ length: 3 }, (_, i) => file(`t${i}.pdf`, 17 * MB));
    expect(validateQuoteInput(validInput({ attachments: total })).errors.attachments).toBe('totalSize');
    expect(validateQuoteInput(validInput({ attachments: [file('zero.pdf', 0)] })).errors.attachments).toBe('invalid');
  });
  test('file names lose any path', () => {
    expect(safeFileName('../../etc/passwd.pdf')).toBe('passwd.pdf');
    expect(safeFileName('C:\\Users\\me\\brief.pdf')).toBe('brief.pdf');
  });
});

describe('spam signals', () => {
  const check = (over) => {
    const raw = validInput(over);
    return detectSpam(raw, validateQuoteInput(raw).value);
  };
  test('honeypot, too-fast submissions and link floods are flagged', () => {
    expect(check({})).toBeNull();
    expect(check({ website: 'http://spam' })).toBe('honeypot');
    expect(check({ elapsedMs: 500 })).toBe('tooFast');
    expect(check({ elapsedMs: undefined })).toBe('tooFast');
    expect(check({ description: Array.from({ length: 9 }, (_, i) => `https://x${i}.test`).join(' ') })).toBe('links');
  });
});
