// Display of approved CAD prices in the visitor's currency.
//
// CAD amounts are shown exactly as approved and never rounded. A converted amount
// is an indicative figure (the page always states the CAD base and the reference
// rate), so it is rounded to a commercial price in the same style as the CAD list:
//
//   - Currencies with decimals, converted amount under 100: the nearest X.99
//     (14.62 → 14.99, 13.40 → 12.99; never below 0.99).
//   - Amounts of 100 or more, and every amount in a currency without decimals
//     (JPY, KRW, CLP…): a whole number ending in 9s, nearest first. The step keeps
//     three leading digits, so large amounts get a clean ending by magnitude:
//       100 – 9,999          → ends in 9      (3,469.66 → 3,469; 172.82 → 169)
//       10,000 – 99,999      → ends in 99     (36,412 → 36,399)
//       100,000 – 999,999    → ends in 999    (897,310 → 896,999)
//       1,000,000 – 9,999,999 → ends in 9,999 (1,234,567 → 1,229,999), and so on
//     Never below 9.
//   - Ties go up. The rounding is monotonic, so "from" and range figures keep
//     their order.

const LOCALES = { en: 'en-CA', fr: 'fr-CA', zh: 'zh-CN', tl: 'fil' };
export const priceLocale = (language) => LOCALES[language] || language || 'en-CA';

const currencyDigits = (currency) =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits;

export function charmPrice(value, fractionDigits = 2) {
  if (!Number.isFinite(value) || value <= 0) return value;
  if (fractionDigits > 0 && value < 100) {
    const whole = Math.max(1, Math.round(value + 0.01));
    return Math.round(whole * 100 - 1) / 100;
  }
  const digits = String(Math.floor(value)).length; // avoids Math.log10 float edge cases
  const step = Math.max(10, 10 ** (digits - 3));
  const units = Math.max(1, Math.round((value + 1) / step));
  return units * step - 1;
}

// The amount shown for a CAD price: exact in CAD, commercially rounded otherwise.
export function displayAmount(cad, currency = 'CAD', rate = 1) {
  const value = Number(cad);
  if (currency === 'CAD') return value;
  return charmPrice(value * rate, currencyDigits(currency));
}

export function formatPrice(cad, { currency = 'CAD', rate = 1, language = 'en' } = {}) {
  const locale = priceLocale(language);
  const value = displayAmount(cad, currency, rate);
  const fractional = Math.abs(value - Math.round(value)) > 0.0000001;
  let options;
  if (currency === 'CAD') {
    // Unchanged approved style: whole CAD amounts without decimals, cents when present.
    const digits = currencyDigits('CAD');
    options = { minimumFractionDigits: fractional ? digits : 0, maximumFractionDigits: digits };
  } else {
    const digits = fractional ? 2 : 0;
    options = { minimumFractionDigits: digits, maximumFractionDigits: digits };
  }
  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    ...options,
  }).format(value);
  return language === 'ar' ? `\u2068${formatted}\u2069` : formatted;
}
