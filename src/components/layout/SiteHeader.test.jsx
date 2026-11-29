import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, test, vi } from 'vitest';
import SiteHeader from './SiteHeader';
import { LanguageProvider } from '../../contexts/LanguageContext';

const renderHeader = () =>
  render(
    <LanguageProvider>
      <MemoryRouter>
        <SiteHeader />
      </MemoryRouter>
    </LanguageProvider>
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SiteHeader on the main zanvrox.com host', () => {
  test('shows the corporate nav and the CTA that opens the app', async () => {
    vi.stubGlobal('location', { hostname: 'zanvrox.com' });
    renderHeader();

    expect(await screen.findAllByRole('link', { name: 'ERP' })).not.toHaveLength(0);
    expect(screen.getAllByRole('link', { name: 'Workforce' }).length).toBeGreaterThan(0);
    // The redesign (#3) renamed the header CTA from "Open workspace" to
    // "Try ZANVROX"; it still opens the app's demo sign-in.
    const appLinks = screen.getAllByRole('link', { name: /try zanvrox/i });
    expect(appLinks.length).toBeGreaterThan(0);
    expect(appLinks[0].getAttribute('href')).toContain('/login');
    expect(screen.queryByRole('link', { name: /request beta/i })).not.toBeInTheDocument();
  });
});

describe('SiteHeader on the workforce.zanvrox.com host', () => {
  test('shows Workforce-specific nav with the Canada-wide beta', async () => {
    vi.stubGlobal('location', { hostname: 'workforce.zanvrox.com' });
    renderHeader();

    expect(await screen.findAllByRole('link', { name: 'Restaurants' })).not.toHaveLength(0);
    expect(screen.getByRole('link', { name: 'Beta' })).toHaveAttribute('href', '/workforce/beta');
    // ERP is not part of the primary Workforce nav pills anymore.
    expect(screen.queryByRole('link', { name: 'ERP' })).not.toBeInTheDocument();
  });

  test('offers Start with Workforce and Log in instead of a beta CTA', async () => {
    vi.stubGlobal('location', { hostname: 'workforce.zanvrox.com' });
    renderHeader();

    expect(await screen.findAllByRole('link', { name: /start with workforce/i })).not.toHaveLength(
      0
    );
    expect(screen.getAllByRole('link', { name: /log in/i }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /request beta/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /open workspace/i })).not.toBeInTheDocument();
  });

  test('still exposes a discreet link back to ZANVROX ERP', async () => {
    vi.stubGlobal('location', { hostname: 'workforce.zanvrox.com' });
    renderHeader();

    const erpLinks = await screen.findAllByRole('link', { name: 'ZANVROX ERP' });
    expect(erpLinks.length).toBeGreaterThan(0);
    expect(erpLinks[0]).toHaveAttribute('href', '/erp');
  });

  test('Log in goes to the Workforce-branded manager sign-in, never the generic ERP login, and carries no purchase intent', async () => {
    vi.stubGlobal('location', { hostname: 'workforce.zanvrox.com' });
    renderHeader();

    const loginLinks = await screen.findAllByRole('link', { name: /log in/i });
    expect(loginLinks.length).toBeGreaterThan(0);
    loginLinks.forEach((link) => {
      const url = new URL(link.getAttribute('href'));
      expect(url.pathname).toBe('/manager/login');
      // A plain header "Log in" click has no selected plan -- it must not
      // carry product=workforce, or an existing customer signing in just to
      // check their dashboard would be redirected to billing instead.
      expect(url.searchParams.get('product')).toBeNull();
    });
  });
});
