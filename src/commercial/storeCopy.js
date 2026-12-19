// Store button labels [group title, App Store, Google Play] in the nine site languages. EN/ES written;
// the others are machine-prepared and follow the official badge wording where it exists (native review).
const COPY = {
  en: ['Get the ZANVROX Workforce app', 'Download on the App Store', 'Get it on Google Play'],
  es: ['Descarga la app de ZANVROX Workforce', 'Descargar en App Store', 'Disponible en Google Play'],
  fr: ['Téléchargez l’application ZANVROX Workforce', 'Télécharger dans l’App Store', 'Disponible sur Google Play'],
  de: ['Holen Sie sich die App ZANVROX Workforce', 'Laden im App Store', 'Jetzt bei Google Play'],
  pt: ['Descarregue a aplicação ZANVROX Workforce', 'Descarregar na App Store', 'Disponível no Google Play'],
  zh: ['获取 ZANVROX Workforce 应用', '在 App Store 下载', '在 Google Play 上获取'],
  ar: ['نزّل تطبيق ZANVROX Workforce', 'حمّله من App Store', 'احصل عليه من Google Play'],
  pa: ['ZANVROX Workforce ਐਪ ਡਾਊਨਲੋਡ ਕਰੋ', 'App Store ਤੋਂ ਡਾਊਨਲੋਡ ਕਰੋ', 'Google Play ’ਤੇ ਉਪਲਬਧ'],
  tl: ['Kunin ang ZANVROX Workforce app', 'I-download sa App Store', 'Makukuha sa Google Play'],
};
export const storeCopy = (language) => COPY[String(language || 'en').slice(0, 2)] || COPY.en;
