import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { LanguageProvider } from '../contexts/LanguageContext';
import DemoStartPage from './DemoStartPage';

const TOKEN = 'A'.repeat(43);
const renderAt = (hash) => {
  window.history.replaceState(null, '', `/demo/start${hash}`);
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={['/demo/start']}>
        <DemoStartPage />
      </MemoryRouter>
    </LanguageProvider>
  );
};

describe('/demo/start', () => {
  beforeEach(() => {
    window.localStorage.setItem('zanvrox-web-language', 'en');
    vi.spyOn(globalThis, 'fetch');
  });
  afterEach(() => vi.restoreAllMocks());

  test('opening the link does nothing until Start is pressed, and the token leaves the address bar', async () => {
    renderAt(`#t=${TOKEN}`);
    expect(await screen.findByRole('button', { name: /Start my 60-minute demo/ })).toBeInTheDocument();
    expect(window.location.hash).toBe('');
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  test('Start activates once and shows the access links and end time', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        product: 'both',
        expiresAt: '2026-12-05T15:00:00Z',
        access: [
          { app: 'erp', role: 'owner', url: 'https://app.zanvrox.com/a' },
          { app: 'workforce', role: 'manager', url: 'https://app.zanvrox.com/m' },
          { app: 'workforce', role: 'employee', url: 'https://app.zanvrox.com/e' },
        ],
      }),
    });
    renderAt(`#t=${TOKEN}`);
    await userEvent.click(await screen.findByRole('button', { name: /Start my 60-minute demo/ }));
    expect(await screen.findByRole('link', { name: 'Open ZANVROX ERP' })).toHaveAttribute('href', 'https://app.zanvrox.com/a');
    expect(screen.getByRole('link', { name: 'Open Workforce as manager' })).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('link', { name: 'Open Workforce as employee' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Your demo is ready');
    const body = JSON.parse(globalThis.fetch.mock.calls[0][1].body);
    expect(body).toEqual({ action: 'activate', token: TOKEN });
  });

  test.each([
    ['EXPIRED', 410, 'This link has expired'],
    ['ALREADY_USED', 410, 'already been used'],
    ['REVOKED', 410, 'revoked'],
    ['DEMO_SERVICE_NOT_CONFIGURED', 503, 'temporarily unavailable'],
  ])('%s is explained to the visitor', async (code, status, text) => {
    globalThis.fetch.mockResolvedValue({ ok: false, status, json: async () => ({ ok: false, code }) });
    renderAt(`#t=${TOKEN}`);
    await userEvent.click(await screen.findByRole('button', { name: /Start/ }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(text));
  });

  test('without a token there is nothing to start', async () => {
    renderAt('');
    expect(await screen.findByRole('alert')).toHaveTextContent('needs the private link');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
