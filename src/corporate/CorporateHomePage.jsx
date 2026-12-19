import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import SeoManager from '../components/seo/SeoManager';
import { normalizeLanguageCode } from '../content';
import { organizationSchema, softwareSchema, websiteSchema, workforceSoftwareSchema } from '../content/schema';
import { useLanguage } from '../contexts/LanguageContext';
import { CORPORATE_PREVIEW } from './config';
import { CORPORATE_LANGUAGES, getLanguageMeta, useCorporateCopy } from './i18n';
import { useLocalization } from './useLocalization';
import { CorporateFooter, CorporateHeader } from './components/CorporateChrome';
import {
  About,
  Faq,
  Hero,
  Launch,
  Managed,
  Ownership,
  Pricing,
  Process,
  Products,
  Quote,
  Studio,
  Terms,
  Work,
} from './components/Sections';
import './corporate.css';

const CORPORATE_CODES = CORPORATE_LANGUAGES.map((l) => l.code);
// Only verifiable facts: name, site, logo and the public support address.
// Shared nodes (src/content/schema.js): one Organization / WebSite for the whole site, plus both products.
const CORPORATE_SCHEMA = [organizationSchema, websiteSchema, softwareSchema, workforceSoftwareSchema];

// ZANVROX Technologies corporate home (approved commercial design V7).
export default function CorporateHomePage() {
  const location = useLocation();
  const { language: storedLanguage, setLanguage } = useLanguage();
  const language = CORPORATE_CODES.includes(storedLanguage) ? storedLanguage : 'en';
  const meta = getLanguageMeta(language);
  const copy = useCorporateCopy(language);
  const loc = useLocalization(language);
  const [projectType, setProjectType] = useState('Not sure yet');
  const [trialProduct, setTrialProduct] = useState('Workforce');

  // ?lang=xx deep links, as on the rest of the site. Applied when the URL
  // changes only, so the language selector still works on a ?lang= URL.
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get('lang');
    if (requested && /^(en|es|fr|de|pt|zh|ar|pa|tl|fil)([-_].*)?$/i.test(requested)) setLanguage(normalizeLanguageCode(requested),{automatic:new URLSearchParams(location.search).get('langMode')==='auto',source:'url'});
  }, [location.search, setLanguage]);

  // Deep links such as /#quote: scroll once the lazily loaded page exists.
  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const frame = window.requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash]);

  const seo = useMemo(
    () => ({ title: copy.meta.title, description: copy.meta.description, path: '/', noIndex: CORPORATE_PREVIEW, languages: CORPORATE_CODES }),
    [copy]
  );

  return (
    <div className="zx-corp" lang={meta.htmlLang} dir={meta.rtl ? 'rtl' : 'ltr'}>
      <SeoManager meta={seo} schema={CORPORATE_SCHEMA} />
      {CORPORATE_PREVIEW ? <aside className="preview">{copy.banner}</aside> : null}
      <CorporateHeader copy={copy} language={language} onLanguageChange={setLanguage} />
      <main id="home">
        <Hero copy={copy} />
        <Studio copy={copy} />
        <Pricing copy={copy} loc={loc} onChooseProject={setProjectType} />
        <Products copy={copy} />
        <Work copy={copy} language={language} trialProduct={trialProduct} onTrialProductChange={setTrialProduct} />
        <Process copy={copy} />
        <Managed copy={copy} loc={loc} />
        <Ownership copy={copy} />
        <Launch copy={copy} />
        <Terms copy={copy} />
        <About copy={copy} />
        <Faq copy={copy} />
        <Quote copy={copy} loc={loc} language={language} projectType={projectType} onProjectTypeChange={setProjectType} />
      </main>
      <CorporateFooter copy={copy} language={language} region={loc.override} onRegionChange={loc.setOverride} />
    </div>
  );
}
