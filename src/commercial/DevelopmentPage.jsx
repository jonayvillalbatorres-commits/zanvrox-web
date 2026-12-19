import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { SiteLink } from '../corporate/components/CorporateChrome';
import SeoManager from '../components/seo/SeoManager';
import { PRODUCT_LOGOS, VYRALZO_WORDMARK, useProductCopy, corporateHome } from './copy';
import { ImageViewer } from './Components';
// Served as its own document with a route-specific CSP (scripts/prototypes/build-gloryleap.mjs).
const PROTOTYPE_URL = '/prototypes/gloryleap.html';
// The opaque sandbox communicates sample state only; it never receives access to the parent document.
let prototypeMemory = null;
function PrototypeFrame({ language, title }) {
  const iframe = useRef(null);
  useEffect(() => {
    const receive = (event) => {
      if (
        event.source !== iframe.current?.contentWindow ||
        event.data?.type !== 'zanvrox-gloryleap-save' ||
        typeof event.data.value !== 'string' ||
        event.data.value.length > 200000
      )
        return;
      try {
        const data = JSON.parse(event.data.value);
        if (!data || typeof data !== 'object' || Array.isArray(data)) return;
        prototypeMemory = event.data.value;
        window.localStorage.setItem('zanvrox-gloryleap-prototype', event.data.value);
      } catch {
        /* do not persist malformed state */
      }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);
  // The saved sample state travels in window.name: the sandbox (opaque origin) has no storage.
  const frameName = useMemo(() => {
    let saved = prototypeMemory;
    try {
      saved = window.localStorage.getItem('zanvrox-gloryleap-prototype') || saved;
    } catch {
      /* private session */
    }
    return JSON.stringify({ state: typeof saved === 'string' ? saved : null });
    // A new frame per language reads the latest saved state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);
  return (
    <iframe
      ref={iframe}
      key={language}
      className="prototype-frame"
      title={title}
      name={frameName}
      sandbox="allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox"
      src={`${PROTOTYPE_URL}?lang=${encodeURIComponent(language)}`}
    />
  );
}
export default function DevelopmentPage({ product }) {
  const { language } = useLanguage();
  const c = useProductCopy(language);
  const [ratio, setRatio] = useState('1 / 1');
  const [viewer, setViewer] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let link = document.querySelector('link[rel="icon"]');
    const previous = link?.getAttribute('href');
    const created = !link;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.append(link);
    }
    link.href = PRODUCT_LOGOS[product];
    return () => {
      if (created) link.remove();
      else link.setAttribute('href', previous);
    };
  }, [product]);
  const isVyralzo = product === 'vyralzo';
  const name = isVyralzo ? 'Vyralzo' : 'GloryLeap';

  return (
    <div className={`commercial-page development-page ${product}`}>
      <SeoManager
        meta={{
          title: `${name} · ${c.inDevelopment.status}`,
          description: isVyralzo ? c.vyralzo.intro : c.home.fitnessIntro,
          path: `/${product}`,
          noIndex: true,
          languages: ['en', 'es', 'fr', 'de', 'pt', 'zh', 'ar', 'pa', 'tl'],
        }}
      />
      {!isVyralzo && (
        <button
          className="banner-button"
          type="button"
          aria-label={c.ui.enlarge}
          onClick={() => setViewer(true)}
        >
          <img
            className="glory-banner"
            src="/products/gloryleap-banner.webp"
            width="2033"
            height="774"
            alt={`${name} · ${c.ui.promotional}`}
            fetchPriority="high"
          />
        </button>
      )}
      <section className="commercial-hero">
        <div className="commercial-wrap development-intro">
          <span className="development-status">{c.inDevelopment.status}</span>
          <h1>
            {isVyralzo && <img src={PRODUCT_LOGOS.vyralzo} alt="" width="76" height="76" />}
            {name}
          </h1>
          <p>{isVyralzo ? c.vyralzo.intro : c.home.fitnessIntro}</p>
          {isVyralzo ? <p>{c.vyralzo.detail}</p> : <p>{c.inDevelopment.prototypeDescription}</p>}
          <div className="commercial-actions">
            <a className="commercial-button" href={isVyralzo ? '#formats' : '#prototype'}>
              {isVyralzo ? c.inDevelopment.formatAction : c.inDevelopment.openPrototype}
            </a>
            <SiteLink className="commercial-button outline" href={corporateHome()}>
              ZANVROX Technologies ↗
            </SiteLink>
          </div>
        </div>
      </section>
      {isVyralzo ? (
        <section className="commercial-section" id="formats">
          <div className="commercial-wrap">
            <h2>{c.inDevelopment.formatAction}</h2>
            <p>{c.inDevelopment.formatDescription}</p>
            <div className="commercial-actions">
              {['1 / 1', '4 / 5', '9 / 16'].map((value) => (
                <button
                  type="button"
                  className="commercial-button"
                  aria-pressed={ratio === value}
                  key={value}
                  onClick={() => setRatio(value)}
                >
                  {value.replace(' / ', ':')}
                </button>
              ))}
            </div>
            <div className="format-grid">
              <div
                className="format-preview"
                style={{
                  aspectRatio: ratio,
                  width: ratio === '9 / 16' ? 220 : 320,
                  maxWidth: '100%',
                  marginTop: 28,
                }}
              >
                <img src={VYRALZO_WORDMARK} alt="Vyralzo" width="640" height="213" />
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="commercial-section" id="prototype">
          <div className="commercial-wrap">
            <h2>{c.inDevelopment.openPrototype} · V4</h2>
            <p>{c.inDevelopment.prototypeDescription}</p>
            <button
              className="commercial-button"
              type="button"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? c.ui.close : c.inDevelopment.openPrototype}
            </button>
            {open && (
              <>
                <p>
                  <a href="#prototype" onClick={() => setOpen(false)}>
                    {c.ui.back}
                  </a>
                </p>
                <PrototypeFrame
                  language={language}
                  title={'GloryLeap V4 - ' + c.inDevelopment.status}
                />
              </>
            )}
          </div>
        </section>
      )}
      {viewer && (
        <ImageViewer
          screen={{
            asset: 'gloryleap-banner.webp',
            caption: 'GloryLeap',
            purpose: c.ui.promotional,
            kind: 'promotional',
          }}
          ui={c.ui}
          onClose={() => setViewer(false)}
        />
      )}
    </div>
  );
}
