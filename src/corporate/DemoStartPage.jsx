import { useMemo, useState } from 'react';
import SeoManager from '../components/seo/SeoManager';
import { useLanguage } from '../contexts/LanguageContext';
import {SiteLink} from './components/CorporateChrome';
import {corporateHome} from '../commercial/copy';
import { activateDemoAccess } from './demoClient';
import { CORPORATE_LANGUAGES, getLanguageMeta, useCorporateCopy } from './i18n';
import './corporate.css';

const CODES = CORPORATE_LANGUAGES.map((l) => l.code);
const ERRORS = { INVALID_LINK: 'invalid', EXPIRED: 'expired', ALREADY_USED: 'used', ALREADY_CONSUMED: 'consumed', REVOKED: 'revoked', NETWORK: 'network' };
const LABELS = { 'erp:owner': 'openErp', 'workforce:manager': 'openManager', 'workforce:employee': 'openEmployee' };

// The token travels in the URL fragment (#t=…), which browsers never send to
// servers. It is removed from the address bar at once, and nothing happens
// until the visitor presses Start: mail scanners that open links do not
// consume the demo or start the 60 minutes.
const readToken = () => {
  const match = /(?:^#|&)t=([A-Za-z0-9_-]{43})(?:&|$)/.exec(window.location.hash || '');
  if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return match ? match[1] : '';
};

export default function DemoStartPage() {
  const { language: stored } = useLanguage();
  const language = CODES.includes(stored) ? stored : 'en';
  const meta = getLanguageMeta(language);
  const copy = useCorporateCopy(language);
  const d = copy.demoStart;
  const [token] = useState(readToken);
  const [state, setState] = useState({ kind: token ? 'ready' : 'error', error: token ? '' : 'noToken' });



  const seo = useMemo(() => ({ title: d.title, description: d.intro, path: '/demo/start', noIndex: true }), [d]);

  const start = async () => {
    setState({ kind: 'busy' });
    try {
      const result = await activateDemoAccess(token);
      setState({ kind: 'active', result });
    } catch (error) {
      setState({ kind: 'error', error: ERRORS[error.code] || 'unavailable' });
    }
  };

  const endsAt = state.result
    ? new Intl.DateTimeFormat(meta.htmlLang, { hour: '2-digit', minute: '2-digit' }).format(new Date(state.result.expiresAt))
    : '';

  return (
    <div className="zx-corp" lang={meta.htmlLang} dir={meta.rtl ? 'rtl' : 'ltr'}>
      <SeoManager meta={seo} />
      <main className="section demo-start">
        <div className="wrap">
          <a className="demo-back" href="/">
            ← {d.back}
          </a>
          <div className="form demo-card">
            <h1>{d.title}</h1>
            <SiteLink className="demo-back" href={corporateHome()}>{copy.brand.home}</SiteLink>
            {state.kind === 'ready' || state.kind === 'busy' ? (
              <>
                <p>{d.intro}</p>
                <p className="note">{d.note}</p>
                <button className="btn blue" disabled={state.kind === 'busy'} onClick={start} type="button">
                  {state.kind === 'busy' ? d.starting : d.start}
                </button>
              </>
            ) : null}
            {state.kind === 'active' ? (
              <>
                {state.result.localTest ? <span className="preview-flag">{d.localTest}</span> : null}
                <p role="status">{d.ready.replace('{time}', endsAt)}</p>
                <div className="demo-links">
                  {state.result.access.map((a) => (
                    <a key={`${a.app}:${a.role}`} className="btn blue" href={a.url} rel="noopener noreferrer" target="_blank">
                      {d[LABELS[`${a.app}:${a.role}`]] || a.app}
                    </a>
                  ))}
                </div>
                <p className="note">{d.note}</p>
              </>
            ) : null}
            {state.kind === 'error' ? (
              <output className="show error" role="alert">
                {d[state.error]}
              </output>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
