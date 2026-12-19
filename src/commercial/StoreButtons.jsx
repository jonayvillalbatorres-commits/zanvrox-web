// Store links for ZANVROX Workforce.
// - App Store: Apple's official black "Download on the App Store" badge in the active language
//   (public/badges/app-store-xx.svg, from Apple Marketing Tools; English fallback), used as is.
// - Google Play: owner-supplied English artwork with a localized accessible name.
// Apple rules: one App Store badge per page, App Store first, height >= 40 px, clear space >= 1/4 height.
import { WORKFORCE_APP_LINKS } from './appLinks';
import { storeCopy } from './storeCopy';
import './storeButtons.css';

const APP_STORE_BADGE_LANGUAGES = new Set(['en', 'es', 'fr', 'de', 'pt', 'zh', 'ar', 'pa', 'tl']);
const appStoreBadgeFor = (language) => {
  const code = String(language || 'en').slice(0, 2);
  return `/badges/app-store-${APP_STORE_BADGE_LANGUAGES.has(code) ? code : 'en'}.svg`;
};

export default function StoreButtons({ language, compact = false, showTitle = false, tone = 'dark', className = '' }) {
  const [title, appStore, googlePlay] = storeCopy(language);
  if (compact) return (
    <div className="zx-store-buttons" role="group" aria-label={title}>
      <a href={WORKFORCE_APP_LINKS.appStore} target="_blank" rel="noopener noreferrer" data-store="app_store" aria-label={appStore}>App Store ↗</a>
      <a href={WORKFORCE_APP_LINKS.googlePlay} target="_blank" rel="noopener noreferrer" data-store="google_play" aria-label={googlePlay}>Google Play ↗</a>
    </div>
  );
  return (
    <div className={`zx-store ${tone} ${className}`.trim()}>
      {showTitle ? <p className="zx-store-title">{title}</p> : null}
      <div className="zx-store-buttons" role="group" aria-label={title}>
        <a className="zx-store-badge" href={WORKFORCE_APP_LINKS.appStore} target="_blank" rel="noopener noreferrer" data-store="app_store">
          <img src={appStoreBadgeFor(language)} alt={appStore} height="44" />
        </a>
        <a className="zx-store-badge" href={WORKFORCE_APP_LINKS.googlePlay} target="_blank" rel="noopener noreferrer" data-store="google_play">
          <img src="/badges/google-play-en.png" alt={googlePlay} height="44" />
        </a>
      </div>
    </div>
  );
}
