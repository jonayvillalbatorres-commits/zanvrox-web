import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import App from './App';
import {productCopy} from './commercial/copy';
import { getCachedContent } from './content';
import { LanguageProvider } from './contexts/LanguageContext';

const renderApp = (initialEntry) =>
  render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <App />
      </MemoryRouter>
    </LanguageProvider>
  );

describe('public app routes', () => {
  test('renders the ZANVROX Technologies corporate home at /', async () => {
    renderApp('/');
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: /Technology built around\s+your business\./ },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
  });

  test('keeps the former ERP home reachable at /erp/overview', async () => {

    renderApp('/erp/overview');
    expect(
      await screen.findByRole('heading', { name: `${productCopy('en').erp.hero.heading} ${productCopy('en').erp.hero.accent}` }, { timeout: 5000 })
    ).toBeInTheDocument();
  });

  test('renders the pricing hub route (product picker, not the mixed pricing page)', async () => {
    const content = getCachedContent('en');
    renderApp('/pricing');
    expect(
      await screen.findByRole(
        'heading',
        { name: content.pages.pricingHub.heroTitle },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
  });

  test('renders the /erp/pricing route with only ERP tiers', async () => {
    const content = getCachedContent('en');
    renderApp('/erp/pricing');
    expect(
      await screen.findByRole(
        'heading',
        { name: productCopy('en').plans.heading },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByText(content.pages.pricing.workforce.tiers[0].name)
    ).not.toBeInTheDocument();
  });

  test('renders the /workforce/pricing route with only Workforce tiers', async () => {
    const content = getCachedContent('en');
    renderApp('/workforce/pricing');
    expect(
      await screen.findByRole(
        'heading',
        { name: productCopy('en').plans.heading },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(content.pages.pricing.erp.tiers[0].name)).not.toBeInTheDocument();
  });

  test('renders the ERP detail page on /erp, distinct from the /erp/overview cover', async () => {
    const detail = getCachedContent('en').pages.product;
    renderApp('/erp');
    expect(
      await screen.findByRole('heading', { level: 1, name: detail.heroTitle }, { timeout: 5000 })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: detail.pillars.title })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', {
        name: `${productCopy('en').erp.hero.heading} ${productCopy('en').erp.hero.accent}`,
      })
    ).not.toBeInTheDocument();
    // Real screenshots replace the illustrated mockups.
    expect(screen.getByAltText(productCopy('en').erp.screens['12'].caption)).toHaveAttribute(
      'src',
      '/products/capturas/erp/12-taxes.webp'
    );
  });

  test('redirects the legacy /product route to the ERP detail page', async () => {
    renderApp('/product');
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: getCachedContent('en').pages.product.heroTitle },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
  });

  test('renders the /workforce route', async () => {

    renderApp('/workforce');
    expect(
      await screen.findByRole(
        'heading',
        { name: `${productCopy('en').workforce.hero.heading} ${productCopy('en').workforce.hero.accent}` },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
  });

  test('renders the /workforce/restaurants route', async () => {
    const content = getCachedContent('en');
    renderApp('/workforce/restaurants');
    expect(
      await screen.findByRole(
        'heading',
        { name: content.pages.workforceRestaurants.heroTitle },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
  });

  test('renders the Canada-wide Workforce beta application', async () => {
    const content = getCachedContent('en');
    renderApp('/workforce/beta');
    expect(
      await screen.findByRole(
        'heading',
        { name: content.pages.workforceBeta.heroTitle },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: content.pages.workforceBeta.form.title })
    ).toBeInTheDocument();
    expect(document.querySelector('main')?.textContent).not.toMatch(/Ontario/i);
  });
});

describe('navigation', () => {
  test('desktop nav exposes ERP and Workforce as distinct links', async () => {

    // The ERP / Workforce header lives on the commercial pages; "/" is the
    // corporate home with its own header.
    renderApp('/erp/overview');
    await screen.findByRole('heading', { name: `${productCopy('en').erp.hero.heading} ${productCopy('en').erp.hero.accent}` }, { timeout: 5000 });

    const erpLinks = screen.getAllByRole('link', { name: 'ERP' });
    const workforceLinks = screen.getAllByRole('link', { name: 'Workforce' });
    expect(erpLinks.length).toBeGreaterThan(0);
    expect(workforceLinks.length).toBeGreaterThan(0);
    expect(erpLinks[0]).toHaveAttribute('href', '/erp/overview?lang=en&langMode=auto');
    expect(workforceLinks[0]).toHaveAttribute('href', '/workforce?lang=en&langMode=auto');
  });

  test('mobile menu toggle reveals the Workforce link', async () => {

    // The ERP / Workforce header lives on the commercial pages; "/" is the
    // corporate home with its own header.
    renderApp('/erp/overview');
    await screen.findByRole('heading', { name: `${productCopy('en').erp.hero.heading} ${productCopy('en').erp.hero.accent}` }, { timeout: 5000 });

    const toggle = screen.getByRole('button', { name: /menu/i });
    await userEvent.click(toggle);

    expect(screen.getAllByRole('link', { name: 'Workforce' }).length).toBeGreaterThan(0);
  });
});

describe('account deletion contact address', () => {
  test('renders localized content-driven copy instead of hardcoded English', async () => {
    const content = getCachedContent('en');
    renderApp('/account-deletion');
    expect(
      await screen.findByRole(
        'heading',
        { name: content.pages.legal.accountDeletion.title },
        { timeout: 5000 }
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(content.pages.legal.accountDeletion.selfServiceBody)
    ).toBeInTheDocument();
  });

  test('uses support@zanvrox.com instead of an unconfirmed privacy@ alias', async () => {
    renderApp('/account-deletion');
    const mailLinks = await screen.findAllByRole('link', { name: /support@zanvrox\.com/i });
    expect(mailLinks.length).toBeGreaterThan(0);
    mailLinks.forEach((link) => expect(link).toHaveAttribute('href', 'mailto:support@zanvrox.com'));
    expect(screen.queryByText(/privacy@zanvrox\.com/i)).not.toBeInTheDocument();
  });
});
