// One scheduled job for the whole commercial backend (Vercel Cron →
// api/commercial-maintenance.js). Each part runs independently; a part that
// is not configured is reported, not failed.
import { bearerMatches, resolveQuoteRuntime, send } from '../quote/quoteRuntime.js';
import { resolveDemoRuntime } from '../demo/demoRuntime.js';

export function createCommercialMaintenanceHandler({
  resolveQuote = resolveQuoteRuntime,
  resolveDemo = resolveDemoRuntime,
  env = globalThis.process?.env || {},
} = {}) {
  return async function handler(req, res) {
    const secret = env.CRON_SECRET || '';
    if (secret.length < 16 || !bearerMatches(req, secret)) return send(res, 401, { ok: false, code: 'UNAUTHORIZED' });
    const result = { ok: true };
    for (const [name, resolve] of [['quotes', resolveQuote], ['demos', resolveDemo]]) {
      const runtime = resolve();
      if (!runtime.service) {
        result[name] = 'not_configured';
        continue;
      }
      try {
        result[name] = await runtime.service.runMaintenance();
      } catch (error) {
        console.error(`[commercial] ${name} maintenance failed: ${error?.code || error?.message || error}`);
        result[name] = 'error';
        result.ok = false;
      }
    }
    return send(res, result.ok ? 200 : 500, result);
  };
}
