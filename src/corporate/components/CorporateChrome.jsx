import SocialLinks from '../../components/layout/SocialLinks';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useLocalization } from '../useLocalization';
import { Link } from 'react-router';
import { LEGAL_LINKS, PRODUCT_SITES } from '../config';
import { PRODUCT_LOGOS } from '../../commercial/copy';
import { CORPORATE_LANGUAGES } from '../i18n';
import { REGION_CURRENCIES } from '../../utils/localization';

const LOGO = '/logo-zanvrox.png';
const FOOTER_PRODUCTS = [
  ['erp', 'ZANVROX ERP'],
  ['workforce', 'ZANVROX Workforce'],
  ['vyralzo', 'Vyralzo'],
  ['gloryleap', 'GloryLeap'],
];

export function SiteLink({ href, children, ...rest }) {
  const { language, automaticLanguage } = useLanguage();
  const loc = useLocalization();
  const url = new URL(href, window.location.origin || `${window.location.protocol || 'http:'}//${window.location.hostname || 'localhost'}${window.location.port ? ':'+window.location.port : ''}`);
  url.searchParams.set('lang',language);
  if(automaticLanguage)url.searchParams.set('langMode','auto');else url.searchParams.delete('langMode');
  if (url.origin !== window.location.origin && (/^(erp|workforce|vyralzo|gloryleap)\./.test(url.hostname) || ['zanvrox.com','www.zanvrox.com','localhost'].includes(url.hostname))) url.searchParams.set('region',loc.override || 'auto');
  href = /^https?:/.test(href) ? url.href : `${url.pathname}${url.search}${url.hash}`;
  if (/^https?:\/\//i.test(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link to={href} {...rest}>
      {children}
    </Link>
  );
}

function Brand({ copy, homeHref = '#home' }) {
  return (
    <a aria-label={copy.brand.home} className="brand" href={homeHref}>
      <img alt={copy.brand.mark} src={LOGO} width="45" height="45" />
      <span>
        <b>ZANVROX</b>
        <small>{copy.brand.sub}</small>
      </span>
    </a>
  );
}

const NAV = ['products', 'studio', 'pricing', 'managed', 'work', 'process', 'about'];

export function CorporateHeader({ copy, language, onLanguageChange }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <div className="wrap nav-inner">
        <Brand copy={copy} />
        <button
          type="button"
          aria-controls="navlinks"
          aria-expanded={open}
          className="menu"
          onClick={() => setOpen((v) => !v)}
        >
          {copy.nav.menu}
        </button>
        <nav aria-label={copy.nav.label} className={`links${open ? ' open' : ''}`} id="navlinks">
          {NAV.map((id) => (
            <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>
              {copy.nav[id]}
            </a>
          ))}
        </nav>
        <a className="btn" href="#quote">
          {copy.nav.cta}
        </a>
        <div className="locale-controls">
          <label>
            <span className="sr-only">{copy.nav.language}</span>
            <select aria-label={copy.nav.language} value={language} onChange={(e) => onLanguageChange(e.target.value)}>
              {CORPORATE_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} lang={l.htmlLang}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </header>
  );
}

const displayNames = (language) => {
  try {
    return new Intl.DisplayNames([language, 'en'], { type: 'region' });
  } catch {
    return { of: (code) => code };
  }
};

export function CorporateFooter({ product, copy, language, region, onRegionChange, sectionRoot = '' }) {
  const regions = useMemo(() => {
    const names = displayNames(language);
    return Object.keys(REGION_CURRENCIES)
      .map((code) => ({ code, name: names.of(code) || code }))
      .sort((a, b) => a.name.localeCompare(b.name, language));
  }, [language]);

  const links = [
    ['#products', copy.nav.products],
    ['#studio', copy.nav.studio],
    ['#work', copy.nav.work],
    ['#quote', copy.footer.contact],
    ['#pricing', copy.nav.pricing],
    ['#managed', copy.nav.managed],
    ['#faq', copy.footer.faq],
  ];

  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footgrid">
          <div>
            <Brand copy={copy} homeHref={sectionRoot || "#home"} />
            <SocialLinks product={product} />
          </div>
          <div className="footlinks">
            {links.map(([href, label]) => (
              <a key={href} href={`${sectionRoot}${href}`}>
                {label}
              </a>
            ))}
          </div>
        </div>
        <div className="footlegal">
          <div className="footer-products">
            {FOOTER_PRODUCTS.map(([key, name]) => (
              <SiteLink key={key} href={PRODUCT_SITES[key]}>
                <span>{name}</span>
                <img src={PRODUCT_LOGOS[key]} alt="" width="52" height="52" loading="lazy" />
              </SiteLink>
            ))}
          </div>
          {LEGAL_LINKS.map((l) => (
            <SiteLink key={l.key} href={l.path}>
              {copy.footer.legal[l.key]}
            </SiteLink>
          ))}
        </div>
        <p>{copy.footer.copyright}</p>
      </div>
      <div className="wrap region-row">
        <label htmlFor="region-choice">{copy.footer.region}</label>{' '}
        <select id="region-choice" value={region} onChange={(e) => onRegionChange(e.target.value)}>
          <option value="">{copy.footer.automatic}</option>
          {regions.map((r) => (
            <option key={r.code} value={r.code}>
              {r.name} · {REGION_CURRENCIES[r.code]}
            </option>
          ))}
        </select>
      </div>
    </footer>
  );
}
