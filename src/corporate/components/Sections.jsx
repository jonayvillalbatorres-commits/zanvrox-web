import { guidedDemo } from '../../commercial/billingCopy';
import { useLanguage } from '../../contexts/LanguageContext';
import { useProductCopy, PRODUCT_LOGOS } from '../../commercial/copy';
import { DEMO_ACCESS_LIVE, PRODUCT_SITES } from '../config';
import { ERP_SHOTS, WORKFORCE_SHOTS } from '../data/portfolio';
import { MANAGED_FROM_MONTHLY, STUDIO_PRICING } from '../data/studioPricing';
import { format } from '../i18n';
import { ErpGallery, WorkforceGallery } from './Gallery';
import { QuoteForm, TrialForm } from './Forms';
import { SiteLink } from './CorporateChrome';
import StoreButtons from '../../commercial/StoreButtons';

const pad = (n) => String(n).padStart(2, '0');

function SectionHead({ eyebrow, title, body }) {
  return (
    <div className="section-head">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {body ? <p>{body}</p> : null}
    </div>
  );
}

const lines = (...parts) =>
  parts.map((part, i) => (
    <span key={i}>
      {i > 0 ? <br /> : null}
      {part}
    </span>
  ));

export function Hero({ copy }) {
  const h = copy.hero;
  return (
    <section className="hero">
      <div className="wrap">
        <div aria-hidden="true" className="orb">
          <div className="orbit" />
          <div className="orbit" />
          <div className="orbit" />
          <div className="core" />
          <i className="dot d1" />
          <i className="dot d2" />
          <i className="dot d3" />
        </div>
        <div className="hero-copy">
          <span className="eyebrow">{h.eyebrow}</span>
          <h1>
            {h.title1} <span>{h.title2}</span>
          </h1>
          <p>{h.body}</p>
          <div className="actions">
            <a className="btn blue" href="#quote">
              {h.cta1}
            </a>
            <a className="btn outline" href="#work">
              {h.cta2}
            </a>
          </div>
          <small>{h.note}</small>
        </div>
      </div>
      <div className="wrap">
        <div className="hero-foot">
          {[h.foot1, h.foot2, h.foot3].map((text, i) => (
            <div key={i}>
              <b>{pad(i + 1)} /</b> {text}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Studio({ copy }) {
  const s = copy.studio;
  const cards = [
    { num: '01 / ZANVROX PRODUCTS', title: s.s1Title, body: s.s1Body, link: s.s1Link, href: '#products' },
    { num: '02 / ZANVROX STUDIO', title: s.s2Title, body: s.s2Body, link: s.s2Link, href: '#pricing' },
    { num: '03 / MANAGED SERVICES', title: s.s3Title, body: s.s3Body, link: s.s3Link, href: '#managed' },
  ];
  return (
    <section className="section" id="studio">
      <div className="wrap">
        <SectionHead eyebrow={s.eyebrow} title={lines(s.title1, s.title2)} body={s.body} />
        <div className="grid">
          {cards.map((c) => (
            <article className="service" key={c.num}>
              <span className="num">{c.num}</span>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
              <a href={c.href}>{c.link}</a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Pricing({ copy, loc, onChooseProject }) {
  const p = copy.pricing;
  const status = loc.loading
    ? p.fxLoading
    : loc.failed
      ? p.fxFailed
      : loc.currency === 'CAD'
        ? p.fxCad
        : format(p.fxConverted, { date: loc.date, currency:loc.currency });
  return (
    <section className="section soft" id="pricing">
      <div className="wrap">
        <SectionHead eyebrow={p.eyebrow} title={lines(p.title1, p.title2)} body={p.body} />
        <p className="fx-status" role="status">
          {status}
        </p>
        <div className="price-grid">
          {STUDIO_PRICING.map((item, i) => (
            <article className="price-card" key={item.key} data-testid={`price-${item.key}`}>
              <span className="num">{pad(i + 1)} / STUDIO</span>
              <h3>{p.items[item.key].name}</h3>
              <p>{p.items[item.key].desc}</p>
              <div className="price-label">{p.developmentFrom}</div>
              <div className="price-number">{loc.money(item.from)}</div>
              <div className="range">
                {p.rangePrefix}
                {loc.money(item.range[0])} – {loc.money(item.range[1])}
                {item.plus ? '+' : ''}
              </div>
              <div className="maintenance-label">{p.managedOptional}</div>
              <strong>
                {item.monthly ? `${p.from}${loc.money(item.monthly)}${p.perMonth}` : p.customQuote}
              </strong>
              <a className="price-link" href="#quote" onClick={() => onChooseProject(item.project)}>
                {p.getQuote}
              </a>
            </article>
          ))}
        </div>
        <p className="note price-note">{p.note}</p>
      </div>
    </section>
  );
}

export function Products({ copy }) {
  const p = copy.products;
  const {language} = useLanguage();
  const c = useProductCopy(language);
  const items = [
    { key:'erp',tag:p.erpTag,name:'ZANVROX ERP',body:p.erpBody },
    { key:'workforce',tag:p.wfTag,name:'ZANVROX Workforce',body:p.wfBody },
    { key:'vyralzo',tag:c.vyralzo.category,name:'Vyralzo',body:c.vyralzo.card,development:true },
    { key:'gloryleap',tag:c.home.fitnessCategory,name:'GloryLeap',body:c.home.fitnessIntro,development:true },
  ];
  return (
    <section className="section soft" id="products">
      <div className="wrap">
        <SectionHead eyebrow={p.eyebrow} title={p.title} body={p.body} />
        <div className="products">
          {items.map((it) => (
            <article className={`product ${it.key}`} key={it.key}>
              <div aria-hidden="true" className="pattern" />
              <span className="tag">{it.tag}</span>
              <div className="product-heading"><img src={PRODUCT_LOGOS[it.key]} alt="" width="64" height="64"/><h3>{it.name}</h3></div>
              <p>{it.body}</p>
              <span className="product-status">{it.development ? c.inDevelopment.status : ""}</span><SiteLink className="product-link" href={PRODUCT_SITES[it.key]}>{c.ui.exploreProduct}</SiteLink>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Work({ copy, language, trialProduct, onTrialProductChange }) {
  const w = copy.work;
  const t = copy.trial;
  return (
    <section className="section" id="work">
      <div className="wrap">
        <SectionHead eyebrow={w.eyebrow} title={lines(w.title1, w.title2)} body={w.body} />

        <article className="wf-showcase" id="workforce-portfolio">
          <div className="wf-intro">
            <div>
              <span className="eyebrow">{w.wfEyebrow}</span>
              <h3>ZANVROX Workforce</h3>
              <p>{w.wfBody}</p>
            </div>
            <div className="wf-actions">
              <a className="btn" href="#trial" onClick={() => onTrialProductChange('Workforce')}>
                {DEMO_ACCESS_LIVE ? w.requestAccess : guidedDemo(language)}
              </a>
              <SiteLink href={PRODUCT_SITES.workforce} className="wf-site">
                {w.productWebsite}
              </SiteLink>
            </div>
          </div>
          <WorkforceGallery
            shots={WORKFORCE_SHOTS}
            labels={w.wfShots}
            brand="ZANVROX Workforce"
            dialogCopy={w.dialog}
            railLabel={w.moreShots}
          />
          <p className="wf-note">{w.wfNote}</p>
        </article>

        <div className="wf-other">
          <article className="wf-showcase erp-showcase" id="erp-portfolio">
            <div className="wf-intro">
              <div>
                <span className="eyebrow">{w.erpEyebrow}</span>
                <h3>ZANVROX ERP</h3>
                <p>{w.erpBody}</p>
                <p>{w.erpBody2}</p>
              </div>
              <div className="wf-actions">
                <a className="btn" href="#trial" onClick={() => onTrialProductChange('ERP')}>
                  {DEMO_ACCESS_LIVE ? w.erpCta : guidedDemo(language)}
                </a>
                <SiteLink href={PRODUCT_SITES.erp} className="wf-site">
                  {w.erpSite}
                </SiteLink>
              </div>
            </div>
            <ErpGallery shots={ERP_SHOTS} labels={w.erpShots} brand="ZANVROX ERP" dialogCopy={w.dialog} />
            <p className="wf-note">{w.erpNote}</p>
          </article>
        </div>

        <div className="wf-request" id="trial">
          <div>
            <span className="eyebrow">{DEMO_ACCESS_LIVE ? t.eyebrow : 'ZANVROX'}</span>
            <h3>{DEMO_ACCESS_LIVE ? t.title : guidedDemo(language)}</h3>
            {DEMO_ACCESS_LIVE && <p>{t.body}</p>}
            {trialProduct === 'Workforce' ? <StoreButtons language={language} showTitle tone="light" /> : null}
          </div>
          <TrialForm copy={copy} language={language} product={trialProduct} onProductChange={onTrialProductChange} />
        </div>
      </div>
    </section>
  );
}

export function Process({ copy }) {
  const p = copy.process;
  return (
    <section className="section dark" id="process">
      <div className="wrap">
        <SectionHead eyebrow={p.eyebrow} title={p.title} body={p.body} />
        <div className="process">
          {p.steps.map((s) => (
            <article className="step" key={s.label}>
              <strong>{s.label}</strong>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Managed({ copy, loc }) {
  const m = copy.managed;
  return (
    <section className="section" id="managed">
      <div className="wrap">
        <SectionHead eyebrow={m.eyebrow} title={lines(m.title1, m.title2)} body={m.body} />
        <div className="split">
          <div>
            <span className="eyebrow">{m.coveredEyebrow}</span>
            <div className="check">
              {m.covered.map((text, i) => (
                <div key={i}>
                  <span>{pad(i + 1)}</span>
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="support-panel">
            <span className="eyebrow">{m.panelEyebrow}</span>
            <h3>{`${copy.pricing.from}${loc.money(MANAGED_FROM_MONTHLY)}${copy.pricing.perMonth}`}</h3>
            <p>{m.panelBody1}</p>
            <p>{m.panelBody2}</p>
            <a className="btn light" href="#pricing">
              {m.panelCta}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Ownership({ copy }) {
  const o = copy.ownership;
  return (
    <section className="section dark" id="ownership">
      <div className="wrap">
        <SectionHead eyebrow={o.eyebrow} title={lines(o.title1, o.title2)} body={o.body} />
        <div className="choice-grid">
          <article className="choice">
            <span className="eyebrow">{o.c1Eyebrow}</span>
            <h3>{o.c1Title}</h3>
            <p>{o.c1Body}</p>
          </article>
          <article className="choice">
            <span className="eyebrow">{o.c2Eyebrow}</span>
            <h3>{o.c2Title}</h3>
            <p>{o.c2Body}</p>
          </article>
        </div>
        <p className="ownership-note">{o.note}</p>
      </div>
    </section>
  );
}

export function Launch({ copy }) {
  const l = copy.launch;
  const cards = [
    { num: '01 / WEB', title: l.webTitle, body: l.webBody },
    { num: '02 / ANDROID', title: 'Google Play', body: l.playBody },
    { num: '03 / iOS', title: 'App Store', body: l.appStoreBody },
  ];
  return (
    <section className="section soft" id="launch">
      <div className="wrap">
        <SectionHead eyebrow={l.eyebrow} title={l.title} body={l.body} />
        <div className="grid">
          {cards.map((c) => (
            <article className="service" key={c.num}>
              <span className="num">{c.num}</span>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </article>
          ))}
        </div>
        <p className="note price-note">{l.note}</p>
      </div>
    </section>
  );
}

const MILESTONE_SHARES = ['30%', '30%', '30%', '10%'];

export function Terms({ copy }) {
  const t = copy.terms;
  return (
    <section className="section" id="terms">
      <div className="wrap split">
        <div>
          <span className="eyebrow">{t.eyebrow}</span>
          <h2>{t.title}</h2>
          <p>{t.body}</p>
        </div>
        <div className="check">
          {t.milestones.map((text, i) => (
            <div key={i}>
              <span>{MILESTONE_SHARES[i]}</span>
              <span>{text}</span>
            </div>
          ))}
          <p className="note">{t.note}</p>
        </div>
      </div>
    </section>
  );
}

export function About({ copy }) {
  const a = copy.about;
  return (
    <section className="section soft" id="about">
      <div className="wrap split">
        <div>
          <span className="eyebrow">{a.eyebrow}</span>
          <h2>{lines(a.title1, a.title2)}</h2>
        </div>
        <div>
          <p>{a.p1}</p>
          <p>{a.p2}</p>
          <p className="note">{a.note}</p>
        </div>
      </div>
    </section>
  );
}

export function Faq({ copy }) {
  const f = copy.faq;
  return (
    <section className="section soft" id="faq">
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} title={f.title} />
        <div className="faq-list">
          {f.items.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Quote({ copy, loc, language, projectType, onProjectTypeChange }) {
  const q = copy.quote;
  return (
    <section className="section quote" id="quote">
      <div className="wrap split">
        <div>
          <span className="eyebrow">{q.eyebrow}</span>
          <h2>{lines(q.title1, q.title2, q.title3)}</h2>
          <p>{q.body}</p>
          <div className="check" style={{ marginTop: 32 }}>
            {q.checks.map((text) => (
              <div key={text}>
                <span>✓</span>
                <span>{text}</span>
              </div>
            ))}
          </div>
          <p style={{ marginTop: 22 }}>{q.closing}</p>
        </div>
        <QuoteForm copy={copy} money={loc.money} language={language} currency={loc.currency} country={loc.country} projectType={projectType} onProjectTypeChange={onProjectTypeChange} />
      </div>
    </section>
  );
}
