/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  detectBrowserLanguage,
  getAllLanguages,
  getCachedContent,
  loadContent,
  normalizeLanguageCode,
} from '../content';

import { LocalizationProvider, useLocalization } from '../corporate/useLocalization';
import { getLanguageMeta } from '../corporate/i18n/languages';
import { TRACKED_EVENTS, trackEvent } from '../utils/tagManager';

const STORAGE_KEY = 'zanvrox-web-language';

const LanguageContext = createContext(null);
function AutomaticCountryLanguage({onDetect}) {
 const loc=useLocalization();
 useEffect(()=>{
  const query=new URLSearchParams(window.location.search).get('lang');
  const supported=/^(en|es|fr|de|pt|zh|ar|pa|tl|fil)([-_]|$)/i;
  let stored='';try{stored=window.localStorage.getItem(STORAGE_KEY)||'';}catch{/* unavailable */}
  const browsers=[...(navigator.languages||[]),navigator.language].filter(Boolean);
  if((supported.test(query||'') && new URLSearchParams(window.location.search).get('langMode')!=='auto')||supported.test(stored)||browsers.some(tag=>supported.test(tag)))return;
  if(loc.loading)return;
  onDetect(({ES:'es',MX:'es',CO:'es',AR:'es',PE:'es',FR:'fr',DE:'de',AT:'de',BR:'pt',PT:'pt',CN:'zh',SA:'ar',AE:'ar',IN:'pa',PH:'tl'})[loc.country]||'en');
 },[loc.country,loc.loading,onDetect]);
 return null;
}

const getInitialLanguage = () => {
  if (typeof window === 'undefined') return 'en';
  const requested = new URLSearchParams(window.location.search).get('lang');
  if (requested && /^(en|es|fr|de|pt|zh|ar|pa|tl|fil)([-_].*)?$/i.test(requested)) { if(new URLSearchParams(window.location.search).get('langMode')==='auto')try{window.localStorage.removeItem(STORAGE_KEY);}catch{/* unavailable */} return normalizeLanguageCode(requested); }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && /^(en|es|fr|de|pt|zh|ar|pa|tl|fil)([-_].*)?$/i.test(stored)) return normalizeLanguageCode(stored);
  } catch { /* private browsing */ }
  return detectBrowserLanguage();
};

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);
  const [automaticLanguage,setAutomaticLanguage]=useState(()=>{const query=new URLSearchParams(window.location.search);if(query.get('langMode')==='auto')return true;try{return !query.get('lang') && !window.localStorage.getItem(STORAGE_KEY);}catch{return !query.get('lang');}});
  const [content, setContent] = useState(() => getCachedContent(getInitialLanguage()));
  const languageRef = useRef(language);
  useEffect(() => { languageRef.current = language; }, [language]);

  // Layout effect so a page with its own full translation set (the corporate
  // home) can override lang in a passive effect afterwards. Languages without
  // ERP / Workforce page copy render English there, so lang says "en".
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    document.documentElement.lang = getLanguageMeta(language).htmlLang;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    let active = true;

    loadContent(language)
      .then((nextContent) => {
        if (active) {
          setContent(nextContent);
        }
      })
      .catch((error) => {
        console.error('[zanvrox-web] failed to load localized content', error);
        if (active) {
          setContent(getCachedContent('en'));
        }
      });

    return () => {
      active = false;
    };
  }, [language]);

  // Stable identity: effects that depend on it (?lang= handling) must not
  // re-run on every language change.
  // source 'url' = applied from a ?lang= link, not chosen by the visitor (not measured).
  const setLanguage = useCallback((nextLanguage, {automatic=false, source='selector'}={}) => {
    const normalized = normalizeLanguageCode(nextLanguage);
    if (source !== 'url' && normalized !== languageRef.current) {
      trackEvent(TRACKED_EVENTS.languageChange, { language: normalized, previous_language: languageRef.current, method: automatic ? 'automatic' : 'selector' });
    }
    try { if(automatic)window.localStorage.removeItem(STORAGE_KEY);else window.localStorage.setItem(STORAGE_KEY, normalized); } catch { /* visit-only preference */ }
    const url = new URL(window.location.href);url.searchParams.set('lang', normalized);if(automatic)url.searchParams.set('langMode','auto');else url.searchParams.delete('langMode');window.history.replaceState(window.history.state,'',url);
    setAutomaticLanguage(automatic);
    setLanguageState(normalized);
  }, []);

  const value = useMemo(
    () => ({
      language,
      automaticLanguage,
      setLanguage,
      languages: getAllLanguages(),
      content,
    }),
    [content, language, automaticLanguage, setLanguage]
  );

  return <LanguageContext.Provider value={value}><LocalizationProvider language={language}><AutomaticCountryLanguage onDetect={setLanguageState}/>{children}</LocalizationProvider></LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
}
