// The nine approved commercial-site languages. Labels are native names: no
// flags are used to choose a language. Kept free of copy so that shared code
// (language context, content loader) can import it without pulling any
// translations into the main bundle.
export const CORPORATE_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English', htmlLang: 'en-CA' },
  { code: 'es', label: 'Español', htmlLang: 'es' },
  { code: 'fr', label: 'Français', htmlLang: 'fr-CA' },
  { code: 'de', label: 'Deutsch', htmlLang: 'de' },
  { code: 'pt', label: 'Português', htmlLang: 'pt' },
  { code: 'zh', label: '中文', htmlLang: 'zh-CN' },
  { code: 'ar', label: 'العربية', htmlLang: 'ar', rtl: true },
  { code: 'pa', label: 'ਪੰਜਾਬੀ', htmlLang: 'pa' },
  { code: 'tl', label: 'Filipino', htmlLang: 'fil' },
]);

export const getLanguageMeta = (code) =>
  CORPORATE_LANGUAGES.find((l) => l.code === code) || CORPORATE_LANGUAGES[0];
