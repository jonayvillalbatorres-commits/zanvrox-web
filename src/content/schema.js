import { WORKFORCE_APP_LINKS } from '../commercial/appLinks.js';
import { MARKETING_PRICES } from '../commercial/marketingCatalogue.js';
import { CORPORATE_LANGUAGES } from '../corporate/i18n/languages.js';

const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://zanvrox.com').replace(/\/$/, '');

export const createFaqSchema = (items = []) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: (items || []).map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.answer,
    },
  })),
});

// One Organization and one WebSite node for the whole site (same @id everywhere). Facts only: the legal
// entity name is still pending (docs/launch/legal-gaps.md), so the trading name is used.
export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'ZANVROX Technologies',
  alternateName: 'ZANVROX',
  url: SITE_URL,
  logo: `${SITE_URL}/logo-zanvrox.png`,
  email: 'support@zanvrox.com',
  contactPoint: [
    {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: 'support@zanvrox.com',
      areaServed: 'CA',
      availableLanguage: ['English', 'French', 'Spanish'],
    },
  ],
};

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: SITE_URL,
  name: 'ZANVROX Technologies',
  inLanguage: CORPORATE_LANGUAGES.map((language) => language.htmlLang),
  publisher: { '@id': `${SITE_URL}/#organization` },
};

const priceRange = (prices) => {
  const values = Object.values(prices).map((plan) => plan.monthlyCad);
  return { lowPrice: Math.min(...values), highPrice: Math.max(...values), offerCount: values.length };
};

// Monthly prices from the approved marketing catalogue (src/commercial/marketingCatalogue.js), in CAD.
export const softwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': `${SITE_URL}/#software`,
  name: 'ZANVROX ERP',
  url: `${SITE_URL}/erp/overview`,
  description: 'Business management software that connects sales, inventory, production, finance and the team in one system.',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  publisher: { '@id': `${SITE_URL}/#organization` },
  offers: {
    '@type': 'AggregateOffer',
    priceCurrency: 'CAD',
    ...priceRange(MARKETING_PRICES.erp),
  },
  featureList: [
    'Accounting and invoicing',
    'Expenses and financial reporting',
    'Inventory and warehouse workflows',
    'Production and BOM support',
    'Approvals and governance',
    'Canadian tax workflows',
    'Payroll add-on',
    'Multi-company support',
  ],
};

export const workforceSoftwareSchema = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  '@id': `${SITE_URL}/#software-workforce`,
  name: 'ZANVROX Workforce',
  url: `${SITE_URL}/workforce`,
  description: 'Workforce software for schedules, time clock, timesheets, tasks and team communication.',
  applicationCategory: 'BusinessApplication',
  // The web is published only once both store listings are public (owner, 2026-12-15).
  operatingSystem: 'Web, Android, iOS',
  sameAs: [WORKFORCE_APP_LINKS.appStore, WORKFORCE_APP_LINKS.googlePlay],
  publisher: { '@id': `${SITE_URL}/#organization` },
  offers: {
    '@type': 'AggregateOffer',
    priceCurrency: 'CAD',
    ...priceRange(MARKETING_PRICES.workforce),
  },
  featureList: [
    'Location-aware clock in and clock out',
    'Schedules and shifts',
    'Timesheets',
    'Tasks and checklists',
    'Team communication',
    'Manager review and approvals',
  ],
};

export const faqSchema = createFaqSchema([]);
