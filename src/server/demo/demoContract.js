// Demo access request contract (server authority; the form mirrors it).
import { QUOTE_LANGUAGES, cleanLine, isValidEmail } from '../../quote/quoteContract.js';

export const DEMO_PRODUCTS = Object.freeze({ ERP: 'erp', Workforce: 'workforce' });
export const DEMO_SESSION_MINUTES = 60;
// In-product warnings before the absolute end of the session (ERP side).
export const DEMO_WARNING_MINUTES = Object.freeze([10, 2]);
export const DEMO_MIN_FILL_MS = 2000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export function validateDemoInput(raw) {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const errors = {};
  const email = cleanLine(input.email, 255).toLowerCase();
  if (!email) errors.email = 'required';
  else if (!isValidEmail(email)) errors.email = 'invalid';
  const product = DEMO_PRODUCTS[input.product] || (Object.values(DEMO_PRODUCTS).includes(input.product) ? input.product : null);
  if (!product) errors.product = 'invalid';
  const language = QUOTE_LANGUAGES.includes(input.language) ? input.language : null;
  if (!language) errors.language = 'invalid';
  const idempotencyKey = typeof input.idempotencyKey === 'string' ? input.idempotencyKey.toLowerCase() : '';
  if (!UUID_RE.test(idempotencyKey)) errors.idempotencyKey = 'invalid';
  return { errors, value: { email, product, language, idempotencyKey } };
}

export function detectDemoSpam(raw) {
  if (typeof raw?.website === 'string' && raw.website.trim() !== '') return 'honeypot';
  const elapsed = Number(raw?.elapsedMs);
  if (!Number.isFinite(elapsed) || elapsed < DEMO_MIN_FILL_MS) return 'tooFast';
  return null;
}
