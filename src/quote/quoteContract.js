// Quote request contract shared by the browser form and the server
// (api/quote-request.js). The server is the authority: the browser runs the
// same checks only to give early feedback. Keep imports relative with explicit
// `.js` extensions: this module is loaded by Vercel Node functions.
import {
  ATTACHMENT_RULES,
  HANDOVER_OPTIONS,
  QUOTE_BUDGETS,
  QUOTE_PROJECT_TYPES,
} from '../corporate/data/studioPricing.js';
import { REGION_CURRENCIES } from '../utils/localization.js';

export const QUOTE_LANGUAGES = Object.freeze(['en', 'es', 'fr', 'de', 'pt', 'zh', 'ar', 'pa', 'tl']);

// Bump when the privacy notice that the consent checkbox refers to changes.
export const PRIVACY_NOTICE_VERSION = '2026-12-05';

export const QUOTE_LIMITS = Object.freeze({
  email: 254,
  name: 120,
  company: 160,
  descriptionMin: 10,
  descriptionMax: 12000,
  fileName: 180,
  maxUrlsInDescription: 8,
  minFillMs: 3000,
  maxBodyBytes: 64 * 1024,
});

// Accepted attachment types. WEBP stays because the approved V7 copy lists it.
export const ATTACHMENT_TYPES = Object.freeze({
  pdf: { mime: 'application/pdf' },
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  png: { mime: 'image/png' },
  jpg: { mime: 'image/jpeg' },
  webp: { mime: 'image/webp' },
});

export const ATTACHMENT_LIMITS = Object.freeze({
  maxFiles: ATTACHMENT_RULES.maxFiles,
  maxFileBytes: ATTACHMENT_RULES.maxFileBytes,
  maxTotalBytes: ATTACHMENT_RULES.maxTotalBytes,
});

const PROJECT_TYPES = new Set(QUOTE_PROJECT_TYPES.map((t) => t.value));
const BUDGETS = new Set(['Not sure yet', ...QUOTE_BUDGETS.map((b) => b.value)]);
const HANDOVERS = new Set(HANDOVER_OPTIONS.map((h) => h.value));
const CURRENCIES = new Set(['CAD', ...Object.values(REGION_CURRENCIES)]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// Deliberately permissive local part (personal and business mailboxes alike),
// but no spaces, angle brackets, quotes or header-breaking characters.
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const LINE_SEPARATORS = String.fromCharCode(0x2028, 0x2029);
const CONTROL_LINE = new RegExp(`[\u0000-\u001f\u007f${LINE_SEPARATORS}]`, 'g');
// eslint-disable-next-line no-control-regex
const CONTROL_TEXT = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
const URL_RE = /\bhttps?:\/\/|\bwww\./gi;

const text = (value) => (typeof value === 'string' ? value.normalize('NFC') : '');
export const cleanLine = (value, max) => text(value).replace(CONTROL_LINE, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const cleanText = (value) => text(value).replace(/\r\n?/g, '\n').replace(CONTROL_TEXT, '').trim();

export const extensionOf = (name) => {
  const match = /\.([a-z0-9]{1,5})$/i.exec(String(name || ''));
  if (!match) return '';
  const ext = match[1].toLowerCase();
  return ext === 'jpeg' ? 'jpg' : ext;
};

// Keep only a display-safe base name; the storage path is generated server-side.
export const safeFileName = (name) =>
  cleanLine(String(name || '').split(/[\\/]/).pop(), QUOTE_LIMITS.fileName).replace(/^\.+/, '') || 'file';

export const isValidEmail = (value) => typeof value === 'string' && value.length <= QUOTE_LIMITS.email && EMAIL_RE.test(value);

export function validateAttachmentList(list) {
  if (list == null) return { error: null, value: [] };
  if (!Array.isArray(list)) return { error: 'invalid', value: [] };
  if (list.length > ATTACHMENT_LIMITS.maxFiles) return { error: 'tooMany', value: [] };
  const value = [];
  let total = 0;
  for (const item of list) {
    const name = safeFileName(item?.name);
    const ext = extensionOf(name);
    const size = Number(item?.size);
    if (!ATTACHMENT_TYPES[ext]) return { error: 'type', value: [] };
    if (!Number.isInteger(size) || size <= 0) return { error: 'invalid', value: [] };
    if (size > ATTACHMENT_LIMITS.maxFileBytes) return { error: 'fileSize', value: [] };
    total += size;
    value.push({ name, ext, size, mime: ATTACHMENT_TYPES[ext].mime });
  }
  if (total > ATTACHMENT_LIMITS.maxTotalBytes) return { error: 'totalSize', value: [] };
  return { error: null, value };
}

// Returns { errors, value }. `errors` maps field → code; empty means valid.
// Unknown fields are ignored; nothing from the input is passed through raw.
export function validateQuoteInput(raw) {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const errors = {};

  const email = cleanLine(input.email, QUOTE_LIMITS.email + 1).toLowerCase();
  if (!email) errors.email = 'required';
  else if (!isValidEmail(email)) errors.email = 'invalid';

  const name = cleanLine(input.name, QUOTE_LIMITS.name);
  const company = cleanLine(input.company, QUOTE_LIMITS.company);

  const projectType = cleanLine(input.projectType, 80);
  if (!PROJECT_TYPES.has(projectType)) errors.projectType = 'invalid';

  const description = cleanText(input.description);
  if (!description) errors.description = 'required';
  else if (description.length < QUOTE_LIMITS.descriptionMin) errors.description = 'tooShort';
  else if (description.length > QUOTE_LIMITS.descriptionMax) errors.description = 'tooLong';

  const budget = cleanLine(input.budget, 80) || 'Not sure yet';
  if (!BUDGETS.has(budget)) errors.budget = 'invalid';

  const handover = cleanLine(input.handover, 40) || 'Not sure yet';
  if (!HANDOVERS.has(handover)) errors.handover = 'invalid';

  if (input.privacyAccepted !== true) errors.privacyAccepted = 'required';

  const language = QUOTE_LANGUAGES.includes(input.language) ? input.language : null;
  if (!language) errors.language = 'invalid';

  const currency = typeof input.currency === 'string' ? input.currency.toUpperCase() : '';
  if (!CURRENCIES.has(currency)) errors.currency = 'invalid';

  const country = typeof input.country === 'string' ? input.country.toUpperCase() : '';
  if (country && !Object.prototype.hasOwnProperty.call(REGION_CURRENCIES, country)) errors.country = 'invalid';

  const idempotencyKey = typeof input.idempotencyKey === 'string' ? input.idempotencyKey.toLowerCase() : '';
  if (!UUID_RE.test(idempotencyKey)) errors.idempotencyKey = 'invalid';

  const attachments = validateAttachmentList(input.attachments);
  if (attachments.error) errors.attachments = attachments.error;

  return {
    errors,
    value: {
      email,
      name,
      company,
      projectType,
      description,
      budget,
      handover,
      privacyAccepted: input.privacyAccepted === true,
      language,
      currency,
      country,
      idempotencyKey,
      attachments: attachments.value,
    },
  };
}

// Bot signals. Never sent back to the client in detail.
export function detectSpam(raw, value) {
  if (typeof raw?.website === 'string' && raw.website.trim() !== '') return 'honeypot';
  const elapsed = Number(raw?.elapsedMs);
  if (!Number.isFinite(elapsed) || elapsed < QUOTE_LIMITS.minFillMs) return 'tooFast';
  const urls = (value.description.match(URL_RE) || []).length;
  if (urls > QUOTE_LIMITS.maxUrlsInDescription) return 'links';
  return null;
}
