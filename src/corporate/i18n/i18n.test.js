import en from './en';
import { CORPORATE_LANGUAGES, loadCorporateCopy } from './index';

const shape = (value, path = '') => {
  if (Array.isArray(value)) return value.flatMap((v, i) => shape(v, `${path}[${i}]`));
  if (value && typeof value === 'object')
    return Object.keys(value).flatMap((k) => shape(value[k], path ? `${path}.${k}` : k));
  return [path];
};

const raw = {
  es: () => import('./es'),
  fr: () => import('./fr'),
  de: () => import('./de'),
  pt: () => import('./pt'),
  zh: () => import('./zh'),
  ar: () => import('./ar'),
  pa: () => import('./pa'),
  tl: () => import('./tl'),
};

describe('corporate i18n', () => {
  test('offers exactly the nine approved languages', () => {
    expect(CORPORATE_LANGUAGES.map((l) => l.code)).toEqual(['en', 'es', 'fr', 'de', 'pt', 'zh', 'ar', 'pa', 'tl']);
  });

  test.each(Object.keys(raw))('%s translates every English key (no silent English fallback)', async (code) => {
    const { default: dict } = await raw[code]();
    expect(shape(dict).sort()).toEqual(shape(en).sort());
  });

  test.each(Object.keys(raw))('%s keeps the {date} placeholder and the "60 minutes" demo term', async (code) => {
    const copy = await loadCorporateCopy(code);
    expect(copy.pricing.fxConverted).toContain('{date}');
    expect(copy.trial.body).toMatch(/60/);
  });

  test('no locale mentions products that are not public yet', async () => {
    for (const code of ['en', ...Object.keys(raw)]) {
      const text = JSON.stringify(await loadCorporateCopy(code));
      expect(text).not.toMatch(/flovya|migym/i);
    }
  });
});
