// Complete the two missing languages (de, pt) on preserved Workforce subpages
// without changing form contracts. The translations load only when one of
// those languages is chosen, so they stay out of the main bundle.
export const SECONDARY_COPY_LANGUAGES = Object.freeze(['de', 'pt']);

let translations = null;
let pending = null;

export const secondaryProductCopyReady = () => translations !== null;

export function loadSecondaryProductCopy() {
  if (translations) return Promise.resolve(translations);
  pending ||= import('../commercial/data/secondary-locales.json')
    .then((module) => {
      translations = module.default;
      return translations;
    })
    .catch(() => {
      pending = null;
      return null;
    });
  return pending;
}

export function applySecondaryProductCopy(content, language) {
  if (!SECONDARY_COPY_LANGUAGES.includes(language) || !translations) return content;
  const walk = (value, key = '') =>
    typeof value === 'string'
      ? ['path', 'slug', 'value', 'id', 'code', 'type', 'status'].includes(key)
        ? value
        : translations[value]?.[language] || value
      : Array.isArray(value)
        ? value.map((item) => walk(item))
        : value && typeof value === 'object'
          ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item, key)]))
          : value;
  return {
    ...content,
    pages: {
      ...content.pages,
      workforceRestaurants: walk(content.pages.workforceRestaurants),
      workforceBeta: walk(content.pages.workforceBeta),
    },
    seo: {
      ...content.seo,
      workforceRestaurants: {
        ...walk(content.seo.workforceRestaurants),
        title: walk(content.pages.workforceRestaurants).heroTitle,
        description: walk(content.pages.workforceRestaurants).heroSubtitle,
      },
      workforceBeta: {
        ...walk(content.seo.workforceBeta),
        title: walk(content.pages.workforceBeta).heroTitle,
        description: walk(content.pages.workforceBeta).heroSubtitle,
      },
    },
  };
}
