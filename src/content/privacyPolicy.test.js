// Phase 07: the public privacy policy covers the website itself (quotes,
// attachments, retention, currency, browser storage, providers) in every language.
import { loadContent } from './index';

const LANGUAGES = ['en', 'es', 'fr', 'zh', 'pa', 'ar', 'tl'];

describe('privacy policy (website sections)', () => {
  test.each(LANGUAGES)('%s lists retention, providers and storage facts', async (code) => {
    const privacy = (await loadContent(code)).pages.legal.privacy;
    const text = privacy.paragraphs.join(' ');
    expect(text).toContain('ZANVROX Technologies Inc.');
    expect(text).toContain('priv.gc.ca');
    expect(text).toContain('cai.gouv.qc.ca');
    expect(text).toContain('180');
    expect(text).toContain('90');
    expect(text).toMatch(/Supabase/);
    expect(text).toMatch(/Resend/);
    expect(text).toMatch(/Vercel/);
    expect(text).toContain('CAD');
    expect(text).toContain('zanvrox.com');
    expect(text).toContain('support@zanvrox.com'); // rights paragraph kept from production
    expect(text).toContain('GitHub Actions'); // where scans and encrypted backups run
    expect(text).toContain('30');
    expect(text).toContain('OpenAI'); // production sections preserved by the integration
    expect(text).toContain('Meta'); // consent-based pixel disclosed
    expect(text).toContain('Google Analytics'); // consent-mode measurement disclosed
    expect(text).toContain('Google Tag Manager');
    expect(privacy.updated).toMatch(/2026/);
  });
});
