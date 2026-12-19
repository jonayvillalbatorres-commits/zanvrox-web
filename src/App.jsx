import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import MainLayout from './components/layout/MainLayout';
import { usePreviewCopy } from './content/previewCopy';
import { PRODUCT_SUBDOMAINS_LIVE } from './corporate/config';
import { hostRedirect, siteOfHost } from './utils/siteHosts';

const CorporateHomePage = lazy(() => import('./corporate/CorporateHomePage'));
const DemoStartPage = lazy(() => import('./corporate/DemoStartPage'));
const ProductCommercialPage = lazy(() => import('./commercial/ProductCommercialPage'));
const ProductPricingPage = lazy(() => import('./commercial/ProductCommercialPage').then(m=>({default:m.ProductPricingPage})));
const DevelopmentPage = lazy(() => import('./commercial/DevelopmentPage'));
// ERP detail keeps its own page, distinct from the ERP commercial cover.
const ProductPage = lazy(() => import('./pages/ProductPage'));


const WorkforceRestaurantsPage = lazy(() => import('./pages/WorkforceRestaurantsPage'));
const WorkforceBetaPage = lazy(() => import('./pages/WorkforceBetaPage'));


const PricingPage = lazy(() => import('./pages/PricingPage'));
const ResourcesPage = lazy(() => import('./pages/ResourcesPage'));
const SecurityArchitecturePage = lazy(() => import('./pages/SecurityArchitecturePage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactDemoPage = lazy(() => import('./pages/ContactDemoPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const PrivacyPage = lazy(() => import('./pages/legal/PrivacyPage'));
const TermsPage = lazy(() => import('./pages/legal/TermsPage'));
const AccountDeletionPage = lazy(() => import('./pages/legal/AccountDeletionPage'));

function RouteFallback() {
  const t = usePreviewCopy();
  return (
    <div className="section-shell">
      <div className="zx-card py-10 text-center text-sm text-zx-text-muted">{t('Loading...')}</div>
    </div>
  );
}

const currentHost = () => (typeof window !== 'undefined' ? window.location.hostname : '');

// Leaves this site for another host (full navigation; the router cannot).
function CrossSiteRedirect({ to }) {
  useEffect(() => {
    window.location.replace(`${to}${window.location.search}${window.location.hash}`);
  }, [to]);
  return null;
}

function LegacyRedirect({to}) { const location=useLocation(); return <Navigate to={`${to}${location.search}${location.hash}`} replace/>; }

// Domain routing (src/utils/siteHosts.js): long paths become short ones on a
// product host, and move to the owning host once VITE_PRODUCT_SUBDOMAINS_LIVE
// is on. Otherwise the page renders here, exactly as before.
function HostRoute({ path, element }) {
  const location=useLocation();
  const to = hostRedirect(path, { site: siteOfHost(currentHost()), live: PRODUCT_SUBDOMAINS_LIVE });
  if (!to) return element;
  return /^https?:/.test(to) ? <CrossSiteRedirect to={to} /> : <Navigate to={`${to}${location.search}${location.hash}`} replace />;
}

const hostRoute = (path, element) => <Route path={path} element={<HostRoute path={path} element={element} />} />;

export default function App() {
  const site = siteOfHost(currentHost());
  const erp = site === 'erp';
  const development = site === 'vyralzo' || site === 'gloryleap';
  const workforce = site === 'workforce';
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {erp || workforce || development ? null : <Route path="/" element={<CorporateHomePage />} />}
        <Route path="/demo/start" element={<DemoStartPage />} />
        <Route element={<MainLayout />}>
          {hostRoute("/vyralzo",<DevelopmentPage product="vyralzo"/>)}
          {hostRoute("/gloryleap",<DevelopmentPage product="gloryleap"/>)}
          {/* Product hosts: short paths render directly. */}
          {development ? <Route path="/" element={<DevelopmentPage product={site}/>} /> : null}
          {erp ? <Route path="/" element={<ProductCommercialPage product="erp" />} /> : null}
          {erp ? <Route path="/product" element={<ProductPage />} /> : null}
          {erp ? <Route path="/pricing" element={<ProductPricingPage product="erp" />} /> : null}
          {workforce ? <Route path="/" element={<ProductCommercialPage product="workforce" />} /> : null}
          {workforce ? <Route path="/restaurants" element={<WorkforceRestaurantsPage />} /> : null}
          {workforce ? <Route path="/beta" element={<WorkforceBetaPage />} /> : null}
          {workforce ? <Route path="/pricing" element={<ProductPricingPage product="workforce" />} /> : null}

          {/* Long paths (zanvrox.com today). */}
          {hostRoute('/erp/overview', <ProductCommercialPage product="erp" />)}
          {hostRoute('/erp', <ProductPage />)}
          {hostRoute('/erp/pricing', <ProductPricingPage product="erp" />)}
          {hostRoute('/workforce', <ProductCommercialPage product="workforce" />)}
          {hostRoute('/workforce/restaurants', <WorkforceRestaurantsPage />)}
          {hostRoute('/workforce/beta', <WorkforceBetaPage />)}
          {hostRoute('/workforce/pricing', <ProductPricingPage product="workforce" />)}
          {workforce ? null : <Route path="/restaurants" element={<NotFoundPage />} />}
          {workforce ? null : <Route path="/beta" element={<NotFoundPage />} />}
          {erp || workforce || development ? null : <Route path="/pricing" element={<PricingPage />} />}
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/security" element={<SecurityArchitecturePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactDemoPage />} />

          {erp ? null : <Route path="/product" element={<LegacyRedirect to="/erp" replace />} />}
          <Route path="/platform" element={<LegacyRedirect to="/erp" replace />} />
          <Route path="/modules" element={<LegacyRedirect to="/erp" replace />} />
          <Route path="/solutions" element={<LegacyRedirect to="/erp" replace />} />
          <Route path="/solutions/manufacturing" element={<LegacyRedirect to="/erp" replace />} />
          <Route path="/solutions/food-distribution" element={<LegacyRedirect to="/erp" replace />} />
          <Route path="/security-architecture" element={<LegacyRedirect to="/security" replace />} />
          <Route path="/integrations-api" element={<LegacyRedirect to="/resources" replace />} />
          <Route path="/ai" element={<LegacyRedirect to="/erp" replace />} />
          <Route path="/contact-demo" element={<LegacyRedirect to="/contact" replace />} />

          <Route path="/legal/privacy" element={<PrivacyPage />} />
          <Route path="/legal/terms" element={<TermsPage />} />
          <Route path="/account-deletion" element={<AccountDeletionPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
