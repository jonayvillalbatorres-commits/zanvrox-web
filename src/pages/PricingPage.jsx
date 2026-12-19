import {SiteLink} from '../corporate/components/CorporateChrome';
import {useLocalization} from '../corporate/useLocalization';
import {COMMERCIAL_PRICES} from '../commercial/prices';
import {CurrencyNotice} from '../commercial/ProductCommercialPage';
import {useProductCopy,interpolate} from '../commercial/copy';
import SeoManager from '../components/seo/SeoManager';
import PageHero from '../components/sections/PageHero';
import Card from '../components/ui/Card';
import SectionHeading from '../components/ui/SectionHeading';
import {
  organizationSchema,
  softwareSchema,
  websiteSchema,
  workforceSoftwareSchema,
} from '../content/schema';
import { useLanguage } from '../contexts/LanguageContext';

function ProductCard({ product }) {
  if (!product) return null;

  return (
    <Card className="flex h-full flex-col">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zx-accent">
        {product.eyebrow}
      </p>
      <h2 className="mt-3 font-heading text-2xl font-semibold text-zx-text">{product.title}</h2>
      <p className="mt-2 text-sm text-zx-text-muted">{product.body}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {(product.bullets || []).map((bullet) => (
          <span key={bullet} className="zx-badge">
            {bullet}
          </span>
        ))}
      </div>
      {product.cta ? (
        <div className="mt-6 pt-2">
          <SiteLink href={product.cta.path} className="zx-button zx-button-primary w-full justify-center">
            {product.cta.label}
          </SiteLink>
        </div>
      ) : null}
    </Card>
  );
}

export default function PricingPage() {
  const { content,language } = useLanguage();
  const c=useProductCopy(language);const loc=useLocalization();
  const previous=content?.pages?.pricingHub || {};
  const hub={...previous,heroTitle:['de','pt'].includes(language)?`${c.ui.products} · ${c.ui.plans}`:previous.heroTitle,heroSubtitle:['de','pt'].includes(language)?'ZANVROX ERP & Workforce':previous.heroSubtitle,
    erpCard:{eyebrow:'ZANVROX ERP',title:c.erp.hero.heading,body:c.erp.hero.lead,bullets:COMMERCIAL_PRICES.erp.map(p=>p.name),cta:{path:'/erp/pricing',label:c.ui.seePlans}},
    workforceCard:{eyebrow:'ZANVROX Workforce',title:c.workforce.hero.heading,body:c.workforce.hero.lead,bullets:COMMERCIAL_PRICES.workforce.map(p=>p.name),cta:{path:'/workforce/pricing',label:c.ui.seePlans}},differenceNote:c.erp.faq[0].answer};
  const upgradePath={eyebrow:c.ui.plans,title:c.plans.heading,subtitle:'ZANVROX ERP & Workforce',steps:[{name:'Workforce',body:`${loc.money(COMMERCIAL_PRICES.workforce[0].monthlyCad)} – ${loc.money(COMMERCIAL_PRICES.workforce[2].monthlyCad)} / ${c.plans.month}`},...COMMERCIAL_PRICES.erp.map(plan=>({name:plan.name,body:plan.monthlyCad===null?c.plans.consult:`${loc.money(plan.monthlyCad)} / ${c.plans.month} · ${c.plans.firstYear}. ${interpolate(c.plans.then,{price:loc.money(plan.afterCad)})} / ${c.plans.month}`}))]};

  return (
    <>
      <SeoManager
        meta={{...content?.seo?.pricing,title:hub.heroTitle,description:hub.heroSubtitle,languages:["en","es","fr","de","pt","zh","ar","pa","tl"]}}
        schema={[organizationSchema, websiteSchema, softwareSchema, workforceSoftwareSchema]}
      />
      <PageHero title={hub.heroTitle} subtitle={hub.heroSubtitle} preview={null} />

      <section className="section-shell pb-16">
        <CurrencyNotice/><div className="grid gap-6 md:grid-cols-2">
          <ProductCard product={hub.erpCard} />
          <ProductCard product={hub.workforceCard} />
        </div>
        {hub.differenceNote ? (
          <p className="mt-6 text-sm text-zx-text-muted">{hub.differenceNote}</p>
        ) : null}
      </section>

      {upgradePath ? (
        <section className="section-shell pb-16">
          <div className="zx-card">
            <SectionHeading
              eyebrow={upgradePath.eyebrow}
              title={upgradePath.title}
              subtitle={upgradePath.subtitle}
            />
            <div className="mt-6 grid gap-3 md:grid-cols-5">
              {(upgradePath.steps || []).map((step) => (
                <div
                  key={step.name}
                  className="rounded-xl border border-zx-border bg-zx-surface-strong px-4 py-3"
                >
                  <p className="text-sm font-semibold text-zx-text">{step.name}</p>
                  <p className="mt-1 text-xs text-zx-text-muted">{step.body}</p>
                </div>
              ))}
            </div>
            {upgradePath.note ? (
              <p className="mt-5 text-sm text-zx-text-muted">{upgradePath.note}</p>
            ) : null}
          </div>
        </section>
      ) : null}
    </>
  );
}
