import { lazy, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { normalizeLanguageCode } from '../../content';
import { useLanguage } from '../../contexts/LanguageContext';
import { siteOfHost } from '../../utils/siteHosts';
import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';

// Product chrome ships with the (lazy) product pages, not in the main bundle.
// The route's Suspense boundary covers both, so nothing flashes on first load.
const ProductHeader = lazy(() => import('../../commercial/Components').then((m) => ({ default: m.ProductHeader })));
const ProductFooter = lazy(() => import('../../commercial/Components').then((m) => ({ default: m.ProductFooter })));

export default function MainLayout() {
  const location = useLocation();
  const { setLanguage } = useLanguage();

  // Applied when the URL changes only, so the selector works on a ?lang= URL.
  useEffect(() => {
    const nextLanguage = new URLSearchParams(location.search).get('lang');
    if (nextLanguage && /^(en|es|fr|de|pt|zh|ar|pa|tl|fil)([-_].*)?$/i.test(nextLanguage)) setLanguage(normalizeLanguageCode(nextLanguage),{automatic:new URLSearchParams(location.search).get('langMode')==='auto',source:'url'});
  }, [location.search, setLanguage]);

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      return;
    }

    const targetId = decodeURIComponent(location.hash.slice(1));
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.pathname]);

  const hostProduct = siteOfHost(window.location.hostname);
  const product = /^\/erp(?:\/|$)/.test(location.pathname) ? 'erp' : /^\/workforce(?:\/|$)/.test(location.pathname) ? 'workforce' : /^\/vyralzo(?:\/|$)/.test(location.pathname) ? 'vyralzo' : /^\/gloryleap(?:\/|$)/.test(location.pathname) ? 'gloryleap' : ['erp','workforce','vyralzo','gloryleap'].includes(hostProduct) ? hostProduct : null;
  return (
    <div className="min-h-screen bg-zx-bg text-zx-text">
      {product ? <ProductHeader product={product}/> : <SiteHeader />}
      <main>
        <Outlet />
      </main>
      {product ? <ProductFooter product={product} /> : <SiteFooter />}
    </div>
  );
}
