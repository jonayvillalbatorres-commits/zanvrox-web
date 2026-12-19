import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { useLanguage } from '../../contexts/LanguageContext';
import { AD_CONSENT_EVENT, AD_CONSENT_OPEN_EVENT, getAdConsent, openAdConsent, setAdConsent } from '../../utils/adConsent';
import { trackMetaPageView } from '../../utils/metaPixel';

const META_PIXEL_ID = '4054508864854243';

// Banner copy (EN is the fallback). Accept and Reject have equal weight. One choice covers Google Analytics
// (Consent Mode, utils/tagManager.js) and the Meta Pixel: before "Accept" no measurement cookie is set and
// the Meta Pixel is not loaded. EN/ES written; the other languages are machine-prepared (native review).
const COPY = {
  en: ['May we measure visits and our advertising with Google Analytics and the Meta Pixel? They set cookies and tell Google and Meta which pages you visit. Until you accept, no measurement cookies are set and the Meta Pixel is not loaded.', 'Accept', 'Reject', 'Privacy Policy', 'Analytics and advertising cookies'],
  es: ['¿Podemos medir las visitas y nuestra publicidad con Google Analytics y el píxel de Meta? Instalan cookies e indican a Google y a Meta qué páginas visitas. Mientras no aceptes, no se instala ninguna cookie de medición y el píxel de Meta no se carga.', 'Aceptar', 'Rechazar', 'Política de privacidad', 'Cookies de analítica y publicidad'],
  fr: ['Pouvons-nous mesurer les visites et notre publicité avec Google Analytics et le pixel Meta? Ils déposent des témoins et indiquent à Google et à Meta les pages que vous visitez. Tant que vous n’acceptez pas, aucun témoin de mesure n’est déposé et le pixel Meta n’est pas chargé.', 'Accepter', 'Refuser', 'Politique de confidentialité', 'Témoins d’analyse et de publicité'],
  de: ['Dürfen wir Besuche und unsere Werbung mit Google Analytics und dem Meta-Pixel messen? Sie setzen Cookies und teilen Google und Meta mit, welche Seiten Sie besuchen. Solange Sie nicht zustimmen, werden keine Mess-Cookies gesetzt und das Meta-Pixel wird nicht geladen.', 'Akzeptieren', 'Ablehnen', 'Datenschutzerklärung', 'Analyse- und Werbe-Cookies'],
  pt: ['Podemos medir as visitas e a nossa publicidade com o Google Analytics e o pixel da Meta? Eles gravam cookies e informam a Google e a Meta das páginas que visita. Enquanto não aceitar, nenhum cookie de medição é gravado e o pixel da Meta não é carregado.', 'Aceitar', 'Recusar', 'Política de privacidade', 'Cookies de análise e publicidade'],
  zh: ['我们可以使用 Google Analytics 和 Meta Pixel 衡量访问量和广告效果吗？它们会设置 Cookie，并告知 Google 和 Meta 您访问了哪些页面。在您同意之前，不会设置任何衡量 Cookie，也不会加载 Meta Pixel。', '接受', '拒绝', '隐私政策', '分析和广告 Cookie'],
  ar: ['هل تسمح لنا بقياس الزيارات وإعلاناتنا باستخدام Google Analytics وبكسل Meta؟ يضعان ملفات تعريف الارتباط ويُعلمان Google وMeta بالصفحات التي تزورها. ما لم توافق، لا تُوضع أي ملفات تعريف ارتباط للقياس ولا يُحمَّل بكسل Meta.', 'موافقة', 'رفض', 'سياسة الخصوصية', 'ملفات تعريف الارتباط التحليلية والإعلانية'],
  pa: ['ਕੀ ਅਸੀਂ Google Analytics ਅਤੇ Meta Pixel ਨਾਲ ਵਿਜ਼ਿਟਾਂ ਅਤੇ ਆਪਣੇ ਇਸ਼ਤਿਹਾਰਾਂ ਨੂੰ ਮਾਪ ਸਕਦੇ ਹਾਂ? ਇਹ ਕੂਕੀਜ਼ ਲਗਾਉਂਦੇ ਹਨ ਅਤੇ Google ਅਤੇ Meta ਨੂੰ ਦੱਸਦੇ ਹਨ ਕਿ ਤੁਸੀਂ ਕਿਹੜੇ ਪੰਨੇ ਵੇਖਦੇ ਹੋ। ਜਦੋਂ ਤੱਕ ਤੁਸੀਂ ਮਨਜ਼ੂਰੀ ਨਹੀਂ ਦਿੰਦੇ, ਕੋਈ ਮਾਪ ਕੂਕੀ ਨਹੀਂ ਲੱਗਦੀ ਅਤੇ Meta Pixel ਲੋਡ ਨਹੀਂ ਹੁੰਦਾ।', 'ਮਨਜ਼ੂਰ', 'ਨਾਮਨਜ਼ੂਰ', 'ਪਰਦੇਦਾਰੀ ਨੀਤੀ', 'ਵਿਸ਼ਲੇਸ਼ਣ ਅਤੇ ਇਸ਼ਤਿਹਾਰੀ ਕੂਕੀਜ਼'],
  tl: ['Maaari ba naming sukatin ang mga pagbisita at ang aming pag-aanunsyo gamit ang Google Analytics at ang Meta Pixel? Naglalagay ang mga ito ng cookies at sinasabi sa Google at sa Meta kung aling mga pahina ang binibisita mo. Hangga’t hindi ka pumapayag, walang inilalagay na measurement cookies at hindi ilo-load ang Meta Pixel.', 'Tanggapin', 'Tanggihan', 'Patakaran sa Privacy', 'Analytics at advertising cookies'],
};
const copyFor = (language) => COPY[String(language || 'en').slice(0, 2)] || COPY.en;

function loadPixel() {
  if (window.fbq) return;
  const fbq = function (...args) {
    if (fbq.callMethod) fbq.callMethod.apply(fbq, args);
    else fbq.queue.push(args);
  };
  window.fbq = fbq;
  if (!window._fbq) window._fbq = fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.queue = [];
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(script);
  window.fbq('init', META_PIXEL_ID);
}

// Loads the Meta Pixel ONLY after explicit consent; shows the choice banner until the visitor decides.
export default function MetaPixel() {
  const location = useLocation();
  const { language } = useLanguage();
  const [consent, setConsent] = useState(() => (typeof window === 'undefined' ? null : getAdConsent()));
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onChange = (event) => setConsent(event.detail);
    const onOpen = () => setOpen(true);
    window.addEventListener(AD_CONSENT_EVENT, onChange);
    window.addEventListener(AD_CONSENT_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener(AD_CONSENT_EVENT, onChange);
      window.removeEventListener(AD_CONSENT_OPEN_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (consent !== 'granted') return;
    loadPixel();
    trackMetaPageView();
  }, [consent, location.pathname, location.search]);

  if (consent !== null && !open) return null;
  const [text, accept, reject, policy] = copyFor(language);
  const choose = (value) => {
    setOpen(false);
    setAdConsent(value);
  };
  return (
    <aside className="zx-consent" role="dialog" aria-label={copyFor(language)[4]} aria-live="polite">
      <p>
        {text} <a href="/legal/privacy">{policy}</a>
      </p>
      <div className="zx-consent-actions">
        <button type="button" onClick={() => choose('denied')}>
          {reject}
        </button>
        <button type="button" onClick={() => choose('granted')}>
          {accept}
        </button>
      </div>
    </aside>
  );
}

export function AdConsentButton() {
  const { language } = useLanguage();
  return (
    <button type="button" className="zx-consent-link" onClick={openAdConsent}>
      {copyFor(language)[4]}
    </button>
  );
}
