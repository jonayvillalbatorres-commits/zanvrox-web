import { useEffect, useRef, useState } from 'react';
import { DEMO_ACCESS_LIVE, LEGAL_LINKS, QUOTE_ATTACHMENTS_ENABLED } from '../config';
import {
  ATTACHMENT_RULES,
  HANDOVER_OPTIONS,
  QUOTE_BUDGETS,
  QUOTE_PROJECT_TYPES,
  validateAttachments,
} from '../data/studioPricing';
import {SiteLink} from './CorporateChrome';
import { useProductCopy } from '../../commercial/copy';
import { requestDemoAccess } from '../demoClient';
import { QuoteSubmitError, submitQuoteRequest } from '../quoteClient';
import { TRACKED_EVENTS, trackEvent } from '../../utils/tagManager';

const projectLabel = (copy, key) => copy.pricing.items[key]?.name || copy.quote.options[key];

const budgetLabel = (copy, money, budget) => {
  const [a, b] = budget.amounts;
  if (budget.mode === 'under') return `${copy.pricing.under}${money(a)}`;
  if (budget.mode === 'plus') return `${money(a)}+`;
  return `${money(a)} – ${money(b)}`;
};

const PRIVACY_PATH = LEGAL_LINKS.find((l) => l.key === 'privacy').path;

const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));

const newKey = () =>
  globalThis.crypto?.randomUUID?.() ||
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (c ^ (globalThis.crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)
  );

const errorMessage = (q, error) => {
  const e = q.errors;
  if (!(error instanceof QuoteSubmitError)) return e.network;
  if (error.code === 'INVALID_INPUT') {
    const fields = error.fieldErrors || {};
    if (fields.email) return e.email;
    if (fields.description) return e.description;
    return e.invalid;
  }
  if (error.code === 'RATE_LIMITED') return e.rateLimited;
  if (error.code === 'QUOTE_SERVICE_NOT_CONFIGURED' || error.code === 'SERVER_ERROR') return e.unavailable;
  if (error.code === 'REJECTED' || error.code === 'CONFLICT' || error.code === 'FORBIDDEN') return e.rejected;
  return e.network;
};

// Free quote request (V7 design). Sends to /api/quote-request; files go
// straight to private storage through one-time upload URLs.
export function QuoteForm({ copy, money, language, currency, country, projectType, onProjectTypeChange }) {
  const q = copy.quote;
  const [fileStatus, setFileStatus] = useState('');
  const [status, setStatus] = useState({ kind: 'idle', text: '' });
  const filesRef = useRef(null);
  const startedAt = useRef(0);
  // One key per filled-in form: retries and double clicks reuse it, so the
  // server never stores the same request twice.
  const idempotencyKey = useRef('');

  const markStarted = () => {
    if (!startedAt.current) startedAt.current = Date.now();
  };

  const checkFiles = () => {
    markStarted();
    const input = filesRef.current;
    const { valid, list } = validateAttachments(input?.files);
    input?.setCustomValidity(valid ? '' : q.fileError);
    setFileStatus(
      valid ? list.map((f) => `${f.name} (${(f.size / 1048576).toFixed(2)} MB)`).join('\n') : q.fileInvalid
    );
    return { valid, list };
  };

  const busy = status.kind === 'busy';

  const onSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const { valid, list } = checkFiles();
    if (!valid) {
      form.reportValidity();
      return;
    }
    const d = new FormData(form);
    idempotencyKey.current ||= newKey();
    const request = {
      email: String(d.get('email') || '').trim(),
      name: String(d.get('name') || ''),
      projectType: String(d.get('type') || ''),
      description: String(d.get('idea') || ''),
      budget: String(d.get('budget') || ''),
      handover: String(d.get('handover') || ''),
      privacyAccepted: d.get('consent') === 'on',
      language,
      currency,
      country: country || '',
      idempotencyKey: idempotencyKey.current,
      attachments: list.map((f) => ({ name: f.name, size: f.size })),
      website: String(d.get('website') || ''),
      elapsedMs: Date.now() - (startedAt.current || Date.now()),
    };
    try {
      const result = await submitQuoteRequest({
        request,
        files: list,
        onProgress: (p) =>
          setStatus({ kind: 'busy', text: p.phase === 'uploading' ? fill(q.uploading, p) : q[p.phase] }),
      });
      // Measured only for a real, new request (never the local in-memory simulation or a duplicate).
      if (!result.simulated && !result.duplicate) trackEvent(TRACKED_EVENTS.contactForm, { form_name: 'quote_request' });
      const lines = [fill(result.duplicate ? q.duplicate : q.success, { ref: result.reference })];
      if (result.failedFiles?.length) lines.push(fill(q.filesIssue, { names: result.failedFiles.join(', ') }));
      setStatus({ kind: 'done', text: lines.join('\n\n') });
      form.reset();
      setFileStatus('');
      idempotencyKey.current = '';
      startedAt.current = 0;
    } catch (error) {
      setStatus({ kind: 'error', text: errorMessage(q, error) });
    }
  };

  return (
    <form className="form" id="brief" onSubmit={onSubmit} onInput={markStarted}>
      <label>
        {q.email}
        <input autoComplete="email" maxLength={254} name="email" placeholder="you@example.com" required type="email" />
      </label>
      <label>
        {q.name}
        <input autoComplete="organization" maxLength={120} name="name" placeholder={q.namePlaceholder} />
      </label>
      <label>
        {q.type}
        <select name="type" value={projectType} onChange={(e) => onProjectTypeChange(e.target.value)}>
          {QUOTE_PROJECT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {projectLabel(copy, t.key)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {q.idea}
        <textarea maxLength={12000} minLength={10} name="idea" placeholder={q.ideaPlaceholder} required />
      </label>
      {QUOTE_ATTACHMENTS_ENABLED ? (
      <label>
        {q.attachments}
        <span className="upload">
          <span className="upload-title">{q.attachTitle}</span>
          <input
            ref={filesRef}
            accept={ATTACHMENT_RULES.accept}
            multiple
            name="attachments"
            type="file"
            onChange={checkFiles}
          />
          <small>{q.attachHint}</small>
        </span>
      </label>
      ) : null}
      <output aria-live="polite" className="file-status">
        {fileStatus}
      </output>
      <label>
        {q.budget}
        <select name="budget" defaultValue="Not sure yet">
          <option value="Not sure yet">{q.options.notSure}</option>
          {QUOTE_BUDGETS.map((b) => (
            <option key={b.value} value={b.value}>
              {budgetLabel(copy, money, b)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {q.handover}
        <select name="handover" defaultValue="Not sure yet">
          {HANDOVER_OPTIONS.map((h) => (
            <option key={h.value} value={h.value}>
              {q.options[h.key]}
            </option>
          ))}
        </select>
      </label>
      {/* Honeypot: invisible to people, filled in by naive bots. */}
      <label aria-hidden="true" className="hp">
        Website
        <input autoComplete="off" name="website" tabIndex={-1} />
      </label>
      <label className="consent">
        <input name="consent" required type="checkbox" />{' '}
        <span>
          {q.consent}{' '}
          <a href={PRIVACY_PATH} rel="noopener" target="_blank">
            {q.privacyLink}
          </a>{' '}
          {q.consentAfter}
        </span>
      </label>
      <small>{q.note}</small>
      <button className="btn blue" disabled={busy} type="submit">
        {q.submit}
      </button>
      <output
        aria-live="polite"
        className={`${status.text ? 'show' : ''}${status.kind === 'error' ? ' error' : ''}`}
        data-testid="quote-status"
        role="status"
      >
        {status.text}
      </output>
    </form>
  );
}

export function ErpPlanPicker({ copy, language, href }) {
  const c = useProductCopy(language);
  return (
    <div className="form">
      <label>{copy.trial.product}
        <select name="trial-product" defaultValue="ERP">
          <option value="ERP">ZANVROX ERP</option>
          <option value="Vyralzo" disabled>Vyralzo — {c.inDevelopment.status}</option>
          <option value="GloryLeap" disabled>GloryLeap — {c.inDevelopment.status}</option>
        </select>
      </label>
      <SiteLink className="btn" href={href}>{c.ui.seePlans}</SiteLink>
    </div>
  );
}

// Demo access request: emails a private one-time link (api/demo-access.js).
// The answer is the same whether or not an email is sent (no enumeration).
export function TrialForm({ copy, product, language, fixedProduct = false, available = DEMO_ACCESS_LIVE, tourHref = '#work' }) {
  const t = copy.trial;
  const [status, setStatus] = useState({ kind: 'idle', text: '' });
  const startedAt = useRef(0);
  const idempotencyKey = useRef('');
  const busy = status.kind === 'busy';
  const submitting = useRef(false);
  const currentProduct = useRef(product);
  useEffect(() => { currentProduct.current = product; idempotencyKey.current = ''; }, [product]);
  const c = useProductCopy(language);

  const onSubmit = async (event) => {
    event.preventDefault();
    if (busy || submitting.current || !available || product !== 'ERP') return;
    submitting.current = true;
    const submittedProduct = product;
    const form = event.currentTarget;
    const d = new FormData(form);
    idempotencyKey.current ||= newKey();
    setStatus({ kind: 'busy', text: t.sending });
    try {
      const result = await requestDemoAccess({
        email: String(d.get('trial-email') || '').trim(),
        product,
        language,
        idempotencyKey: idempotencyKey.current,
        website: String(d.get('website') || ''),
        elapsedMs: Date.now() - (startedAt.current || Date.now()),
      });
      // Measured only when the real service accepted it (never the local in-memory simulation).
      if (result?.status === 'accepted' && !result.simulated) {
        trackEvent(TRACKED_EVENTS.trialRequest, { product: submittedProduct.toLowerCase(), form_name: 'demo_access' });
      }
      if (currentProduct.current !== submittedProduct) return;
      setStatus({ kind: 'done', text: t.sent });
      form.reset();
      idempotencyKey.current = '';
      startedAt.current = 0;
    } catch (error) {
      const code = error?.code;
      const text =
        code === 'INVALID_INPUT'
          ? t.errorEmail
          : code === 'RATE_LIMITED'
            ? t.errorRateLimited
            : code === 'NETWORK'
              ? t.errorNetwork
              : t.errorUnavailable;
      if (currentProduct.current === submittedProduct) setStatus({ kind: 'error', text });
    } finally { submitting.current = false; }
  };

  if (product !== 'ERP') return null;
  const productControl = fixedProduct ? <p>{t.product}: ZANVROX {product}</p> : <label>{t.product}<select disabled={busy} defaultValue={product} name="trial-product"><option value="ERP">ZANVROX ERP</option><option value="Vyralzo" disabled>Vyralzo — {c.inDevelopment.status}</option><option value="GloryLeap" disabled>GloryLeap — {c.inDevelopment.status}</option></select></label>;
  if (!available) return <div className="form trial-unavailable">{productControl}<p role="status">{t.errorUnavailable}</p><SiteLink className="btn" href={tourHref}>{c.ui.seeTour}</SiteLink></div>;
  return (
    <form
      id="trial-form"
      className="form"
      onInput={() => {
        if (!startedAt.current) startedAt.current = Date.now();
      }}
      onSubmit={onSubmit}
    >
      {DEMO_ACCESS_LIVE ? null : <span className="preview-flag">{t.previewFlag}</span>}
      <label>
        {t.email}
        <input type="email" name="trial-email" required maxLength={254} autoComplete="email" placeholder="you@example.com" />
      </label>
      {productControl}
      <label aria-hidden="true" className="hp">
        Website
        <input autoComplete="off" name="website" tabIndex={-1} />
      </label>
      <button className="btn" disabled={busy} type="submit">
        {t.submit}
      </button>
      <p className="note">{t.note}</p>
      <output role="status" className={`${status.text ? 'show' : ''}${status.kind === 'error' ? ' error' : ''}`}>
        {status.text}
      </output>
    </form>
  );
}
