// Approved monthly offers. The local billing catalogue must match both ERP phases.
// Base currency is CAD, before taxes. No annual prices are offered here.
export const MARKETING_CATALOGUE_APPROVED_ON = '2026-12-14';

export const MARKETING_PRICES = Object.freeze({
  // Introductory price for the first 12 months, then the regular price.
  erp: Object.freeze({
    finance: Object.freeze({ monthlyCad: 49, afterCad: 59 }),
    business: Object.freeze({ monthlyCad: 99, afterCad: 129 }),
    operations: Object.freeze({ monthlyCad: 189, afterCad: 249 }),
  }),
  workforce: Object.freeze({
    starter: Object.freeze({ monthlyCad: 19.99 }),
    team: Object.freeze({ monthlyCad: 39.99 }),
    business: Object.freeze({ monthlyCad: 69.99 }),
  }),
});
