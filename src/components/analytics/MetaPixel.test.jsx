// The Meta Pixel must not load (no script, no fbq, no cookies) until explicit consent.
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { LanguageProvider } from '../../contexts/LanguageContext';
import { AD_CONSENT_KEY } from '../../utils/adConsent';
import MetaPixel from './MetaPixel';

const pixelScript = () => document.querySelector('script[src*="connect.facebook.net"]');
const renderPixel = () =>
  render(
    <LanguageProvider>
      <MemoryRouter>
        <MetaPixel />
      </MemoryRouter>
    </LanguageProvider>
  );

describe('Meta Pixel consent gate', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('zanvrox-web-language', 'en');
    delete window.fbq;
    delete window._fbq;
    document.querySelectorAll('script[src*="facebook"]').forEach((s) => s.remove());
  });

  test('nothing loads before a choice; the banner offers Accept and Reject', () => {
    renderPixel();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accept' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument();
    expect(window.fbq).toBeUndefined();
    expect(pixelScript()).toBeNull();
  });

  test('reject: stored, banner closes, pixel never loads', async () => {
    renderPixel();
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    expect(window.localStorage.getItem(AD_CONSENT_KEY)).toBe('denied');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(window.fbq).toBeUndefined();
    expect(pixelScript()).toBeNull();
  });

  test('accept: the pixel loads only then', async () => {
    renderPixel();
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }));
    expect(window.localStorage.getItem(AD_CONSENT_KEY)).toBe('granted');
    expect(typeof window.fbq).toBe('function');
    expect(pixelScript()).not.toBeNull();
  });

  test('a stored refusal shows no banner and loads nothing; the choice can be reopened', async () => {
    window.localStorage.setItem(AD_CONSENT_KEY, 'denied');
    renderPixel();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(window.fbq).toBeUndefined();
    act(() => window.dispatchEvent(new Event('zx-ad-consent-open')));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
