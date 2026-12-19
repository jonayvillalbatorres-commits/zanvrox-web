// Browser side of the quote request flow:
// 1) POST create → server validates, stores, returns one-time upload URLs;
// 2) each file is PUT straight to private storage (never through Vercel);
// 3) POST finalize → server checks the uploaded bytes and sends the emails.
const ENDPOINT = '/api/quote-request';

export class QuoteSubmitError extends Error {
  constructor(code, extra = {}) {
    super(code);
    this.code = code;
    Object.assign(this, extra);
  }
}

async function post(body, fetcher) {
  let res;
  try {
    res = await fetcher(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
    });
  } catch {
    throw new QuoteSubmitError('NETWORK');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) throw new QuoteSubmitError(data?.code || (res.status >= 500 ? 'SERVER_ERROR' : 'NETWORK'), data || {});
  return data;
}

export async function submitQuoteRequest({ request, files = [], onProgress = () => {}, fetcher = globalThis.fetch }) {
  onProgress({ phase: 'sending' });
  const created = await post({ action: 'create', request }, fetcher);
  if (!created.uploads?.length) return { ...created, failedFiles: [] };

  const failedFiles = [];
  for (const [i, upload] of created.uploads.entries()) {
    onProgress({ phase: 'uploading', n: i + 1, total: created.uploads.length });
    const file = files[upload.position];
    try {
      const res = await fetcher(upload.url, { method: upload.method || 'PUT', headers: upload.headers, body: file });
      if (!res.ok) failedFiles.push(file?.name);
    } catch {
      failedFiles.push(file?.name);
    }
  }

  onProgress({ phase: 'checking' });
  const finalized = await post({ action: 'finalize', requestId: created.requestId, finalizeToken: created.finalizeToken }, fetcher);
  const rejected = (finalized.attachments || [])
    .filter((a) => a.status !== 'received')
    .map((a) => files[a.position]?.name)
    .filter(Boolean);
  return { ...finalized, failedFiles: [...new Set([...failedFiles.filter(Boolean), ...rejected])] };
}
