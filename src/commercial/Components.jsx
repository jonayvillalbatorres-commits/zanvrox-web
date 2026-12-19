import { exploreErp } from './billingCopy';
import { useEffect, useRef, useState } from 'react';
import { SiteLink, CorporateFooter } from '../corporate/components/CorporateChrome';
import { useLanguage } from '../contexts/LanguageContext';
import { useLocalization } from '../corporate/useLocalization';
import { CORPORATE_LANGUAGES, useCorporateCopy } from '../corporate/i18n';
import { PRODUCT_LOGOS, useProductCopy, productHome, corporateHome } from './copy';
import '../corporate/corporate.css';
import './commercial.css';
export function ProductHeader({ product }) {
  const { language, setLanguage } = useLanguage();
  const c = useProductCopy(language);
  const [open, setOpen] = useState(false);
  const name = { erp: 'ERP', workforce: 'Workforce', vyralzo: 'Vyralzo', gloryleap: 'GloryLeap' }[
    product
  ];
  const home = productHome(product);
  const supported = ['erp', 'workforce'].includes(product);
  return (
    <header className={`commercial-header ${product}`}>
      <div className="commercial-header-inner">
        <SiteLink className="product-brand" href={home}>
          <img src={PRODUCT_LOGOS[product]} width="56" height="56" alt="" />
          <span>
            <b>ZANVROX</b>
            <small>{name}</small>
          </span>
        </SiteLink>
        <button
          className="mobile-menu"
          type="button"
          aria-label={c.ui.menu}
          aria-expanded={open}
          aria-controls="product-navigation"
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>
        <nav
          id="product-navigation"
          className={open ? 'open' : ''}
          aria-label={c.home.nav}
          onClick={(e) => {
            if (e.target.closest('a')) setOpen(false);
          }}
        >
          {supported && (
            <>
              <SiteLink href={`${home}#tour`}>{c.ui.tour}</SiteLink>
              <SiteLink href={`${home}#features`}>{c.ui.features}</SiteLink>
              <SiteLink href={`${home}#plans`}>{c.ui.plans}</SiteLink>
              <SiteLink href={`${home}#faq`}>{c.ui.faq}</SiteLink>
            </>
          )}
          <details>
            <summary>{c.ui.products}</summary>
            <div className="product-list">
              {['erp', 'workforce', 'vyralzo', 'gloryleap'].map((key) => (
                <SiteLink href={productHome(key)} key={key}>
                  <img src={PRODUCT_LOGOS[key]} alt="" width="32" height="32" />
                  {key === 'erp'
                    ? 'ERP'
                    : key === 'workforce'
                      ? 'Workforce'
                      : key === 'vyralzo'
                        ? 'Vyralzo'
                        : 'GloryLeap'}
                </SiteLink>
              ))}
            </div>
          </details>
          <label>
            <span className="sr-only">{c.ui.language}</span>
            <select
              aria-label={c.ui.language}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {CORPORATE_LANGUAGES.map((l) => (
                <option value={l.code} lang={l.htmlLang} key={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          {product === 'erp' && (
            <SiteLink className="header-trial" href={`${home}#trial`}>
              {exploreErp(language)}
            </SiteLink>
          )}
          <SiteLink className="corporate-return" href={corporateHome()}>
            ZANVROX Technologies ↗
          </SiteLink>
        </nav>
      </div>
    </header>
  );
}
export function ProductFooter({ product }) {
  const { language, automaticLanguage } = useLanguage();
  const copy = useCorporateCopy(language);
  const loc = useLocalization();
  return (
    <div className="zx-corp commercial-footer">
      <CorporateFooter
        product={product}
        copy={copy}
        language={language}
        region={loc.override}
        onRegionChange={loc.setOverride}
        sectionRoot={`${corporateHome()}?lang=${language}${automaticLanguage ? '&langMode=auto' : ''}`}
      />
    </div>
  );
}
export function Screenshot({ screen, ui, priority = false, onOpen }) {
  return (
    <figure className={`commercial-screen ${screen.kind === 'promotional' ? 'promotional' : ''}`}>
      <button type="button" onClick={onOpen} aria-label={`${ui.enlarge}: ${screen.caption}`}>
        <img
          src={`/products/${screen.asset}`}
          alt={screen.caption}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
        />
      </button>
      <figcaption>
        {screen.kind === 'promotional' ? `${ui.promotional} · ` : ''}
        {screen.caption} · {screen.purpose}
      </figcaption>
    </figure>
  );
}
export function ImageViewer({ screen, ui, onClose, onStep }) {
  const ref = useRef(null);
  const opener = useRef(document.activeElement);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    ref.current?.showModal();
    const origin = opener.current;
    return () => origin?.focus?.();
  }, []);
  return (
    <dialog
      ref={ref}
      className="commercial-viewer"
      aria-label={screen.caption}
      onCancel={onClose}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onStep?.(1);
        if (e.key === 'ArrowLeft') onStep?.(-1);
      }}
    >
      <div className="viewer-controls">
        {onStep && (
          <button type="button" onClick={() => onStep(-1)}>
            {ui.previous}
          </button>
        )}
        <button type="button" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
          {ui.enlarge}
        </button>
        {onStep && (
          <button type="button" onClick={() => onStep(1)}>
            {ui.next}
          </button>
        )}
        <button autoFocus type="button" onClick={onClose}>
          {ui.close} ×
        </button>
      </div>
      <div className={`viewer-scroll ${zoom ? 'zoomed' : ''}`}>
        <img src={`/products/${screen.asset}`} alt={screen.caption} />
      </div>
      <p>
        {screen.kind === 'promotional' ? `${ui.promotional} · ` : ''}
        {screen.caption} · {screen.purpose}
      </p>
    </dialog>
  );
}
