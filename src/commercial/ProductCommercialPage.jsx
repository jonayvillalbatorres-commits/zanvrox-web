import { useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { useLanguage } from '../contexts/LanguageContext';
import { useLocalization } from '../corporate/useLocalization';
import { CORPORATE_PREVIEW } from '../corporate/config';
import { useCorporateCopy } from '../corporate/i18n';
import { TrialForm } from '../corporate/components/Forms';
import { SiteLink } from '../corporate/components/CorporateChrome';
import SeoManager from '../components/seo/SeoManager';
import { CONTACT_PROMOS, createContactDemoLink } from '../utils/contactDemo';
import { billingCopy, guidedDemo, subscriptionsPaused } from './billingCopy';
import StoreButtons from './StoreButtons';
import { organizationSchema, softwareSchema, workforceSoftwareSchema } from '../content/schema';
import { Screenshot, ImageViewer } from './Components';
import { useProductCopy, corporateHome, productHome, ERP_ORDER, WORKFORCE_ORDER, interpolate } from './copy';
import { COMMERCIAL_PRICES } from './prices';
// Structured data for the product pages (stable references: SeoManager re-runs when they change).
const PRODUCT_SCHEMA = {
  erp: [organizationSchema, softwareSchema],
  workforce: [organizationSchema, workforceSoftwareSchema],
};

export function CurrencyNotice() {
  const { language } = useLanguage();
  const loc = useLocalization();
  const c = useProductCopy(language);
  const corporate = useCorporateCopy(language);
  return (
    <p className="currency-notice" role="status">
      {loc.loading
        ? corporate.pricing.fxLoading
        : loc.failed
          ? c.currency.unavailable
          : loc.currency === 'CAD'
            ? c.currency.base
            : interpolate(c.currency.converted, {
                currency: loc.currency,
                date: new Intl.DateTimeFormat(
                  { en: 'en-CA', fr: 'fr-CA', zh: 'zh-CN', tl: 'fil' }[language] || language,
                  { timeZone: 'UTC' }
                ).format(new Date(`${loc.date}T12:00:00Z`)),
              })}
    </p>
  );
}
function contactPlanUrl(plan, annual) {
  const { pathname, search, hash } = createContactDemoLink({
    plan, hash: 'selected-plan', billing: annual ? 'annual' : 'monthly',
    promo: annual && plan !== 'enterprise' ? CONTACT_PROMOS.erpAnnual : '',
  });
  return `${corporateHome()}${pathname.slice(1)}${search}${hash}`;
}

export function Plans({ product }) {
  const { language } = useLanguage();
  const loc = useLocalization();
  const { plans: p, ui } = useProductCopy(language);
  const [annual, setAnnual] = useState(false);
  const [monthlyLabel, annualLabel, year, savings, stores] = billingCopy(language);
  const unit = annual ? year : p.month;
  const descriptions = {
    finance: p.finance,
    business: product === 'erp' ? p.erpBusiness : p.workforceBusiness,
    operations: p.operations,
    enterprise: p.enterprise,
    starter: p.starter,
    team: p.team,
    'multi-location': p.workforceCustom,
  };
  return (
    <section id="plans" className="commercial-section plans-section">
      <div className="commercial-wrap">
        <h2>{p.heading}</h2>
        {product === 'workforce' && <p>{stores}</p>}
        <div className="billing-options">
          <div role="group" aria-label={ui.plans}>
            <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>{monthlyLabel}</button>
            <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>{annualLabel}</button>
          </div>
          <strong>{savings}</strong>
        </div>
        <CurrencyNotice />
        <div className="commercial-plans" aria-live="polite">
          {COMMERCIAL_PRICES[product].map((plan) => {
            const amount = annual ? plan.annualCad : plan.monthlyCad;
            const renewal = annual ? plan.afterAnnualCad : plan.afterCad;
            return (
            <article key={plan.slug} data-plan={plan.slug}>
              <h3>{plan.name}</h3>
              {plan.monthlyCad !== null ? (
                <>
                  <p className="plan-price">
                    <bdi data-price={amount}>{loc.money(amount)}</bdi>
                    <small> / {unit}</small>
                  </p>
                  {product === 'erp' && (
                    <>
                      <p>{p.firstYear}</p>
                      <p data-after={renewal}>
                        {interpolate(p.then, { price: `${loc.money(renewal)} / ${unit}` })}
                      </p>
                    </>
                  )}
                  {product === 'workforce' && (
                    <p>{interpolate(p.upTo, { n: plan.employeeLimit })}</p>
                  )}
                </>
              ) : (
                <>
                  <p className="plan-price">{p.consult}</p>
                  {product === 'workforce' && <p>{p.aboveLimit}</p>}
                </>
              )}
              <p>{descriptions[plan.slug]}</p>
              {product === 'erp' && plan.monthlyCad !== null && (
                <button type="button" className="purchase-paused" disabled>{subscriptionsPaused(language)}</button>
              )}
              {product === 'erp' && (
                <SiteLink className="commercial-button" href={contactPlanUrl(plan.slug, annual)}>
                  {p.contact}
                </SiteLink>
              )}
              {product === 'erp' && plan.monthlyCad !== null && (
                <SiteLink className="plan-trial-link" href={`${productHome(product)}#trial`}>
                  {guidedDemo(language)}
                </SiteLink>
              )}
            </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
// storeLinks=false where the page already shows the App Store badge (Apple: one badge per page).
export function ProductTrial({ product, storeLinks = true }) {
  const { language } = useLanguage();
  const copy = useCorporateCopy(language);
  return (
    <section id="trial" className="commercial-section">
      {product==='erp'&&<span id="demo-environment" aria-hidden="true"/>}
      <div className="commercial-wrap trial-panel zx-corp">
        <h2>
          {guidedDemo(language)} · ZANVROX {product === 'erp' ? 'ERP' : 'Workforce'}
        </h2>
        <TrialForm
          key={product}
          copy={copy}
          product={product === 'erp' ? 'ERP' : 'Workforce'}
          language={language}
          fixedProduct
          tourHref={`${productHome(product)}?lang=${language}#tour`}
        />
        {product === 'workforce' && storeLinks ? <StoreButtons language={language} showTitle tone="light" /> : null}
      </div>
    </section>
  );
}
export function ProductPricingPage({ product }) {
  const { language } = useLanguage();
  const c = useProductCopy(language);
  const location = useLocation();
  return (
    <div className={`commercial-page ${product}`}>
      <SeoManager
        meta={{
          title: `${c.ui.plans} - ZANVROX ${product === 'erp' ? 'ERP' : 'Workforce'}`,
          description: `ZANVROX ${product === 'erp' ? 'ERP' : 'Workforce'}: ${c.plans.heading} ${billingCopy(language)[3]} ${c.plans.baseDisclaimer}`,
          path: location.pathname,
          noIndex: CORPORATE_PREVIEW,
          languages: ['en', 'es', 'fr', 'de', 'pt', 'zh', 'ar', 'pa', 'tl'],
        }}
        schema={product === 'erp' ? PRODUCT_SCHEMA.erp : PRODUCT_SCHEMA.workforce}
      />
      <div className="commercial-wrap" style={{ paddingTop: 36 }}>
        <h1>
          {c.ui.plans} · ZANVROX {product === 'erp' ? 'ERP' : 'Workforce'}
        </h1>
      </div>
      <Plans product={product} />
      {product === 'erp' ? <ProductTrial product={product} /> : (
        <section id="trial" className="commercial-wrap commercial-section">
          <StoreButtons language={language} showTitle tone="light" />
        </section>
      )}
    </div>
  );
}
export default function ProductCommercialPage({ product = 'erp', detail = false }) {
  const { language } = useLanguage();
  const c = useProductCopy(language);
  const p = c[product];
  const location = useLocation();
  const loc = useLocalization();
  const order = product === 'erp' ? ERP_ORDER : WORKFORCE_ORDER;
  const [hero, setHero] = useState(product === 'erp' ? '03' : '06');
  const [index, setIndex] = useState(0);
  const [viewer, setViewer] = useState(null);
  const [gallery, setGallery] = useState(detail);
  const screens = useMemo(() => order.map((key) => p.screens[key]), [order, p]);
  const heroIds = product === 'erp' ? ['03', '02', '13'] : ['06', '01'];
  const step = (delta) => setIndex((i) => (i + delta + screens.length) % screens.length);
  const payrollText = (text) =>
    interpolate(text, {
      payrollBase: loc.money(COMMERCIAL_PRICES.payroll.base),
      payrollEmployee: loc.money(COMMERCIAL_PRICES.payroll.employee),
    });
  return (
    <div className={`commercial-page ${product}`}>
      <SeoManager
        meta={{
          title: `ZANVROX ${product === 'erp' ? 'ERP' : 'Workforce'} · ${p.hero.heading} ${p.hero.accent}`,
          description: p.hero.lead,
          path: location.pathname,
          noIndex: CORPORATE_PREVIEW,
          languages: ['en', 'es', 'fr', 'de', 'pt', 'zh', 'ar', 'pa', 'tl'],
        }}
        schema={product === 'erp' ? PRODUCT_SCHEMA.erp : PRODUCT_SCHEMA.workforce}
      />
      <section className="commercial-hero">
        <div className="commercial-wrap commercial-hero-grid">
          <div>
            <p className="commercial-eyebrow">ZANVROX {product === 'erp' ? 'ERP' : 'Workforce'}</p>
            <h1>
              {p.hero.heading} <span>{p.hero.accent}</span>
            </h1>
            <p className="commercial-hero-lead">{p.hero.lead}</p>
            <div className="commercial-actions">
              <a className="commercial-button" href="#tour">
                {c.ui.seeTour}
              </a>
              <a className="commercial-button outline" href="#plans">
                {c.ui.seePlans}
              </a>
            </div>
            {product === 'workforce' ? <div id="trial"><StoreButtons language={language} tone="dark" /></div> : null}
            <p className="screenshot-note">{c.ui.screenshotTag}</p>
          </div>
          <div className={`commercial-hero-visual ${product}`}>
            <div className="commercial-hero-tabs" role="group" aria-label={c.ui.tour}>
              {heroIds.map((id, i) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={hero === id}
                  onClick={() => setHero(id)}
                >
                  {product === 'workforce'
                    ? i === 0
                      ? c.ui.manager
                      : c.ui.employee
                    : id === '13'
                      ? 'Workforce'
                      : p.screens[id].caption}
                </button>
              ))}
            </div>
            <Screenshot
              screen={p.screens[hero]}
              ui={c.ui}
              priority
              onOpen={() => setViewer({ screen: p.screens[hero] })}
            />
          </div>
        </div>
      </section>
      <section id="features" className="commercial-section">
        {product==='workforce'&&<span id="industries" aria-hidden="true"/>}
        <div className="commercial-wrap">
          <h2>{p.hero.tourTitle}</h2>
          <p>{p.hero.tourLead}</p>
          <div className="topic-grid">
            {p.topics.map((topic, i) => (
              <article key={topic.question}>
                <h3>
                  <a
                    href="#tour"
                    onClick={() =>
                      setIndex((product === 'erp' ? [2, 6, 7, 9, 11, 12] : [1, 5, 8, 7])[i])
                    }
                  >
                    {topic.question} ↗
                  </a>
                </h3>
                <p>{topic.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section id="tour" className="commercial-section tour-section">
        <div className="commercial-wrap">
          <h2>{c.ui.tour}</h2>
          <p>{c.ui.screenshotTag}</p>
          <label className="tour-select">
            {c.ui.tour}
            <select value={index} onChange={(e) => setIndex(+e.target.value)}>
              {screens.map((screen, i) => (
                <option value={i} key={screen.asset}>
                  {i + 1} · {screen.caption}
                </option>
              ))}
            </select>
          </label>
          <Screenshot screen={screens[index]} ui={c.ui} onOpen={() => setViewer({ index })} />
          <div className="tour-controls">
            <button type="button" onClick={() => step(-1)}>
              {c.ui.previous}
            </button>
            <span aria-live="polite">
              {index + 1} / {screens.length}
            </span>
            <button type="button" onClick={() => step(1)}>
              {c.ui.next}
            </button>
            <a href="#features">{c.ui.back}</a>
          </div>
          <button
            type="button"
            className="gallery-toggle"
            aria-expanded={gallery}
            onClick={() => setGallery(!gallery)}
          >
            {c.ui.allScreens}
          </button>
          {gallery && (
            <div className="screen-gallery">
              {screens.map((screen, i) => (
                <Screenshot
                  key={screen.asset}
                  screen={screen}
                  ui={c.ui}
                  onOpen={() => setViewer({ index: i })}
                />
              ))}
            </div>
          )}
        </div>
      </section>
      {product === 'workforce' && (
        <section className="commercial-section">
          <div className="commercial-wrap">
            <h2>{c.ui.promotional}</h2>
            <div className="promo-grid">
              {['05_Tasks.png', '06_Leave.png', '07_Checklists.png', '08_Approvals.png'].map(
                (asset, i) => {
                  const screen = {
                    asset: `promocion-workforce/${asset}`,
                    caption: p.promotionalLabels[i],
                    purpose: '',
                    kind: 'promotional',
                  };
                  return (
                    <Screenshot
                      key={asset}
                      screen={screen}
                      ui={c.ui}
                      onOpen={() => setViewer({ screen })}
                    />
                  );
                }
              )}
            </div>
          </div>
        </section>
      )}
      <Plans product={product} />
      <section id="faq" className="commercial-section">
        <div className="commercial-wrap">
          <h2>{c.plans.faq}</h2>
          {p.faq.map((item) => (
            <details className="commercial-faq" key={item.question}>
              <summary>{item.question}</summary>
              <p>{payrollText(item.answer)}</p>
            </details>
          ))}
          <SiteLink
            className="related-product"
            href={productHome(product === 'erp' ? 'workforce' : 'erp')}
          >
            {p.hero.relatedProduct} ↗
          </SiteLink>
        </div>
      </section>
      {product === 'erp' && <ProductTrial product={product} />}
      {viewer && (
        <ImageViewer
          key={viewer.screen?.asset || 'tour'}
          screen={viewer.screen || screens[viewer.index]}
          ui={c.ui}
          onClose={() => setViewer(null)}
          onStep={
            viewer.screen
              ? null
              : (delta) =>
                  setViewer((v) => ({ index: (v.index + delta + screens.length) % screens.length }))
          }
        />
      )}
    </div>
  );
}
