import { localize } from '../src/utils/localization.js';

// GET /api/localization?region=XX
// Returns { country, source, currency, rate, date, fallback } for displaying
// CAD prices in the visitor's currency. Priority: manual region → Vercel's
// x-vercel-ip-country → Canada (CAD). The header is trusted only on Vercel.
// Simulating a country is a local-dev feature of vite.config.js, never here.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const env = globalThis.process?.env || {};
  const result = await localize({
    override: req.query?.region,
    geo: env.VERCEL ? req.headers?.['x-vercel-ip-country'] : undefined,
  });
  return res.status(200).json(result);
}
