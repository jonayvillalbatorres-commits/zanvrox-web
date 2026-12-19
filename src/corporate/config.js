import { originFor } from '../utils/siteHosts';

// Corporate-site switches. Defaults keep this phase safe: preview banner on,
// search engines told not to index the preview, product links on the routes
// that already exist on zanvrox.com (no DNS change has been made yet).

// Set VITE_CORPORATE_PREVIEW=false only once the quote and demo backends are
// live and validated.
export const CORPORATE_PREVIEW = import.meta.env.VITE_CORPORATE_PREVIEW !== 'false';

// Set VITE_PRODUCT_SUBDOMAINS_LIVE=true once erp.zanvrox.com and
// workforce.zanvrox.com resolve to the product sites.
export const PRODUCT_SUBDOMAINS_LIVE = import.meta.env.VITE_PRODUCT_SUBDOMAINS_LIVE === 'true';

// Sibling hosts are derived from the current one (erp.localhost locally).
export const PRODUCT_SITES = Object.freeze(
  PRODUCT_SUBDOMAINS_LIVE
    ? { erp: `${originFor('erp')}/`, workforce: `${originFor('workforce')}/`, vyralzo: `${originFor('vyralzo')}/`, gloryleap: `${originFor('gloryleap')}/` }
    : { erp: '/erp/overview', workforce: '/workforce', vyralzo:'/vyralzo', gloryleap:'/gloryleap' }
);

export const LEGAL_LINKS = Object.freeze([
  { key: 'privacy', path: '/legal/privacy' },
  { key: 'terms', path: '/legal/terms' },
  { key: 'accountDeletion', path: '/account-deletion' },
]);

// Set VITE_DEMO_ACCESS_LIVE=true once the ERP demo provisioner and the
// commercial backend are active: hides the "not connected yet" flag.
export const DEMO_ACCESS_LIVE = import.meta.env.VITE_DEMO_ACCESS_LIVE === 'true';

// Temporary kill switch for quote attachments (pair with the server variable
// QUOTE_ATTACHMENTS_ENABLED=false). Hides the upload field.
export const QUOTE_ATTACHMENTS_ENABLED = import.meta.env.VITE_QUOTE_ATTACHMENTS_ENABLED !== 'false';
