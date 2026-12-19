// Transition preparation for erp.zanvrox.com (no DNS change made yet).
// When this same build is served on an erp.* host, "/" renders the ERP
// commercial home instead of the ZANVROX Technologies corporate home, and the
// short /pricing path aliases to the ERP pricing page. zanvrox.com is unchanged.
const ERP_HOST_PREFIX = 'erp.';

export const isErpHost = (hostname = '') =>
  typeof hostname === 'string' && hostname.toLowerCase().startsWith(ERP_HOST_PREFIX);

const ERP_HOST_ALIASES = Object.freeze({
  '/pricing': '/erp/pricing',
});

export const getErpHostRedirect = (pathname, hostname = '') => {
  if (!isErpHost(hostname)) return null;
  return ERP_HOST_ALIASES[pathname] || null;
};

// On zanvrox.com the former ERP home lives at this path.
export const ERP_OVERVIEW_PATH = '/erp/overview';
