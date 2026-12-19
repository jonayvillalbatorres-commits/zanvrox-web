// Browser calls for passwordless demo access (api/demo-access.js).
import { QuoteSubmitError } from './quoteClient';

async function post(body, fetcher = globalThis.fetch) {
  let res;
  try {
    res = await fetcher('/api/demo-access', {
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

export const requestDemoAccess = (request, fetcher) => post({ action: 'request', request }, fetcher);
export const activateDemoAccess = (token, fetcher) => post({ action: 'activate', token }, fetcher);
