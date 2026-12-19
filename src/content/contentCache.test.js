import { beforeEach, describe, expect, test, vi } from 'vitest';

// Regression: the language provider reads getCachedContent() synchronously on
// start, before the chosen language file has loaded. That English fallback
// must not be cached under the chosen language, or loadContent() keeps
// returning English for the whole visit (seen on /pricing?lang=es).
describe('content cache before a language file has loaded', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  test.each(['es', 'fr'])('%s: an early synchronous read does not pin English', async (code) => {
    const { getCachedContent, loadContent } = await import('./index.js');
    const english = getCachedContent('en').pages.pricingHub.heroTitle;

    expect(getCachedContent(code).pages.pricingHub.heroTitle).toBe(english);

    const loaded = await loadContent(code);
    expect(loaded.pages.pricingHub.heroTitle).not.toBe(english);
    expect(getCachedContent(code).pages.pricingHub.heroTitle).toBe(loaded.pages.pricingHub.heroTitle);
  });

  test('de: Workforce subpage translations load on demand', async () => {
    const { getCachedContent, loadContent } = await import('./index.js');
    const englishTitle = getCachedContent('en').pages.workforceBeta.heroTitle;

    const loaded = await loadContent('de');
    expect(loaded.pages.workforceBeta.heroTitle).not.toBe(englishTitle);
  });
});
