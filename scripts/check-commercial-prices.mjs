// Read-only local comparison. Does not query Stripe or authorize checkout.
import { ERP_PLANS, WORKFORCE_PLANS } from '../src/commercial-config/index.js';
import { MARKETING_PRICES } from '../src/commercial/marketingCatalogue.js';

const rows = [];
for (const [product, plans] of Object.entries({ erp: ERP_PLANS, workforce: WORKFORCE_PLANS })) {
  const fixed = new Map(Object.values(plans).filter(p => p.pricingKind === 'fixed').map(p => [p.slug, p]));
  const offers = MARKETING_PRICES[product];
  for (const slug of new Set([...fixed.keys(), ...Object.keys(offers)])) {
    const plan = fixed.get(slug);
    const offer = offers[slug];
    const first = offer?.monthlyCad;
    const regular = product === 'erp' ? offer?.afterCad : first;
    const match = plan?.currency === 'CAD' && Number.isFinite(first) &&
      first === plan.monthlyCad && (product === 'erp'
        ? plan.introMonths === 12 && regular === plan.afterCad && plan.afterAnnualCad === regular * 10
        : regular === plan.monthlyCad) &&
      plan.annualCad === Math.round(first * 100) * 10 / 100;
    rows.push({ product, slug, first, regular, annual: plan?.annualCad, renewal: plan?.afterAnnualCad ?? plan?.annualCad, match });
  }
}
console.log('Monthly CAD, local catalogues only. Promotions require separate Stripe verification.');
console.table(rows);
if (rows.some(row => !row.match)) process.exitCode = 1;
