// Visitor currency localization for the corporate site (approved V7 design).
// Prices are always defined in CAD. This only converts for display using a
// public reference rate; it never applies regional price differences. Any
// failure falls back to CAD — a converted price is never invented.

// Country (ISO 3166-1 alpha-2) → currency (ISO 4217). Copied from V7 lib/regions.mjs.
export const REGION_CURRENCIES = Object.freeze({
  CA: 'CAD', US: 'USD', GB: 'GBP', CH: 'CHF', MX: 'MXN', BR: 'BRL', AU: 'AUD', CO: 'COP',
  CL: 'CLP', PE: 'PEN', IN: 'INR', AE: 'AED', PH: 'PHP', CN: 'CNY', AR: 'ARS', JP: 'JPY',
  NZ: 'NZD', SE: 'SEK', NO: 'NOK', DK: 'DKK', PL: 'PLN', CZ: 'CZK', RO: 'RON', KR: 'KRW',
  SG: 'SGD', HK: 'HKD', ZA: 'ZAR', SA: 'SAR', PK: 'PKR', UY: 'UYU', CR: 'CRC', DO: 'DOP',
  GT: 'GTQ', HN: 'HNL', BO: 'BOB', PY: 'PYG', NI: 'NIO', IS: 'ISK', HU: 'HUF', IL: 'ILS',
  TR: 'TRY', MY: 'MYR', ID: 'IDR', TH: 'THB', VN: 'VND', MA: 'MAD', EG: 'EGP', AT: 'EUR',
  BE: 'EUR', HR: 'EUR', CY: 'EUR', EE: 'EUR', FI: 'EUR', FR: 'EUR', DE: 'EUR', GR: 'EUR',
  IE: 'EUR', IT: 'EUR', LV: 'EUR', LT: 'EUR', LU: 'EUR', MT: 'EUR', NL: 'EUR', PT: 'EUR',
  SK: 'EUR', SI: 'EUR', ES: 'EUR', BG: 'EUR', EC: 'USD', PA: 'USD', SV: 'USD', PR: 'USD',
  MC: 'EUR', AD: 'EUR', SM: 'EUR', VA: 'EUR', ME: 'EUR', XK: 'EUR', LI: 'CHF', TW: 'TWD',
  NG: 'NGN', KE: 'KES', GH: 'GHS', BD: 'BDT', LK: 'LKR', UA: 'UAH', RS: 'RSD', BA: 'BAM',
  AL: 'ALL', MK: 'MKD', GE: 'GEL', AM: 'AMD', KZ: 'KZT', QA: 'QAR', KW: 'KWD', BH: 'BHD',
  OM: 'OMR', JO: 'JOD', TN: 'TND', DZ: 'DZD', BZ: 'BZD', JM: 'JMD', TT: 'TTD', GY: 'GYD',
  BS: 'BSD', BB: 'BBD',
});

const FRESH_MS = 6 * 3600000; // reuse a fetched rate for 6 hours
const MAX_AGE_MS = 7 * 86400000; // accept a rate dated up to 7 days ago
const inFlightRates = new Map();
const rateCache = new Map(); // per server instance; not shared across instances

export const clearRateCache = () => {rateCache.clear();inFlightRates.clear();};

const countryCode = (v) =>
  typeof v === 'string' && /^[A-Z]{2}$/.test(v.toUpperCase()) ? v.toUpperCase() : '';

const validDate = (date) => {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed=Date.parse(date);
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0,10)!==date) return false;
  const age = Date.now() - parsed;
  return Number.isFinite(age) && age >= -86400000 && age <= MAX_AGE_MS;
};

const has = (country) => Object.prototype.hasOwnProperty.call(REGION_CURRENCIES, country);

// Priority: manual footer override → hosting country (Vercel x-vercel-ip-country)
// → Canada. The browser's own region is deliberately ignored: without a hosting
// country (local dev, or a header Vercel could not fill) prices stay in CAD.
export async function localize({ override, geo } = {}, fetcher = globalThis.fetch) {
  const manual = countryCode(override);
  const detected = countryCode(geo);
  const country = has(manual) ? manual : detected || 'CA';
  const currency = REGION_CURRENCIES[country] || 'CAD';
  const source = manual === country ? 'manual' : detected === country ? 'ip' : 'default';
  const base = { country, source };

  if (currency === 'CAD') return { ...base, currency, rate: 1, date: null, fallback: !has(country) };

  const existing = rateCache.get(currency);
  if (existing && Date.now() - existing.at < FRESH_MS && validDate(existing.date)) {
    return { ...base, currency, rate: existing.rate, date: existing.date, fallback: false };
  }

  try {
    if (!inFlightRates.has(currency)) {
      const pending = (async () => {
        const res=await fetcher(`https://api.frankfurter.dev/v2/rate/cad/${currency.toLowerCase()}`,{signal:AbortSignal.timeout(6500)});
        if(!res.ok)throw new Error('Rate unavailable');
        return res.json();
      })();
      inFlightRates.set(currency,pending);
      pending.finally(()=>{if(inFlightRates.get(currency)===pending)inFlightRates.delete(currency);}).catch(()=>{});
    }
    const data=await inFlightRates.get(currency);
    if (
      data.base !== 'CAD' ||
      data.quote !== currency ||
      !Number.isFinite(data.rate) ||
      data.rate <= 0 ||
      !validDate(data.date)
    ) {
      throw new Error('Invalid rate');
    }
    rateCache.set(currency, { rate: data.rate, date: data.date, at: Date.now() });
    return { ...base, currency, rate: data.rate, date: data.date, fallback: false };
  } catch {
    if (existing && validDate(existing.date)) {
      return { ...base, currency, rate: existing.rate, date: existing.date, fallback: false };
    }
    return { ...base, currency: 'CAD', rate: 1, date: null, fallback: true };
  }
}

// Client-side check of a /api/localization response before trusting it.
export const isValidLocalization = (d) =>
  Boolean(d) && /^[A-Z]{2}$/.test(d.country) && /^[A-Z]{3}$/.test(d.currency) &&
  Number.isFinite(d.rate) && d.rate > 0 &&
  (d.currency === 'CAD' ? d.rate === 1 : !d.fallback && validDate(d.date)) &&
  (d.fallback ? d.currency === 'CAD' : d.currency === (REGION_CURRENCIES[d.country] || 'CAD'));
