// ZANVROX Studio pricing — approved commercial design V7. All amounts are CAD
// base prices before applicable taxes. Do not change without owner approval:
// src/corporate/data/studioPricing.test.js locks every value.
export const STUDIO_PRICING = Object.freeze([
  { key: 'landing', project: 'Landing page', from: 299, range: [299, 599], plus: false, monthly: 29 },
  { key: 'professional', project: 'Professional website', from: 599, range: [599, 1199], plus: false, monthly: 49 },
  { key: 'corporate', project: 'Corporate website', from: 1199, range: [1199, 2499], plus: false, monthly: 79 },
  { key: 'ecommerce', project: 'E-commerce', from: 1199, range: [1199, 3499], plus: false, monthly: 99 },
  { key: 'mobile', project: 'Mobile application', from: 1799, range: [1799, 4999], plus: false, monthly: 99 },
  { key: 'crossPlatform', project: 'Android + iOS', from: 2999, range: [2999, 7999], plus: false, monthly: 149 },
  { key: 'webApp', project: 'Web application', from: 2499, range: [2499, 6999], plus: false, monthly: 129 },
  { key: 'webMobile', project: 'Web + Android + iOS', from: 4999, range: [4999, 14999], plus: false, monthly: 199 },
  { key: 'crm', project: 'CRM & business software', from: 4999, range: [4999, 19999], plus: false, monthly: 249 },
  { key: 'customErp', project: 'Custom ERP', from: 9999, range: [9999, 49999], plus: true, monthly: 299 },
  { key: 'ai', project: 'AI & automation', from: 999, range: [999, 9999], plus: true, monthly: null },
]);

// Lowest managed-services monthly price ("From CAD 29/mo" in the support panel).
export const MANAGED_FROM_MONTHLY = 29;

// Quote form project types, in V7 order. Values are submitted verbatim (English).
export const QUOTE_PROJECT_TYPES = Object.freeze([
  { value: 'Not sure yet', key: 'notSure' },
  ...STUDIO_PRICING.map(({ key, project }) => ({ value: project, key })),
  { value: 'Maintenance & support', key: 'maintenance' },
  { value: 'Other', key: 'other' },
]);

// Quote form budget brackets (CAD), rendered in the visitor's currency.
export const QUOTE_BUDGETS = Object.freeze([
  { value: 'Under $1,000 CAD', mode: 'under', amounts: [1000] },
  { value: '$1,000–$5,000 CAD', mode: 'range', amounts: [1000, 5000] },
  { value: '$5,000–$10,000 CAD', mode: 'range', amounts: [5000, 10000] },
  { value: '$10,000–$25,000 CAD', mode: 'range', amounts: [10000, 25000] },
  { value: '$25,000+ CAD', mode: 'plus', amounts: [25000] },
]);

export const HANDOVER_OPTIONS = Object.freeze([
  { value: 'Not sure yet', key: 'notSure' },
  { value: 'Own & Manage', key: 'own' },
  { value: 'Fully Managed', key: 'managed' },
]);

// Attachment limits shown in the V7 quote form (validated locally only).
export const ATTACHMENT_RULES = Object.freeze({
  maxFiles: 5,
  maxFileBytes: 20 * 1024 * 1024,
  maxTotalBytes: 50 * 1024 * 1024,
  pattern: /\.(pdf|docx|xlsx|png|jpe?g|webp)$/i,
  accept: '.pdf,.docx,.xlsx,.png,.jpg,.jpeg,.webp',
});

export const validateAttachments = (files) => {
  const list = Array.from(files || []);
  const valid =
    list.length <= ATTACHMENT_RULES.maxFiles &&
    list.every((f) => ATTACHMENT_RULES.pattern.test(f.name) && f.size <= ATTACHMENT_RULES.maxFileBytes) &&
    list.reduce((n, f) => n + f.size, 0) <= ATTACHMENT_RULES.maxTotalBytes;
  return { valid, list };
};
