import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { loadContent } from '../content';
import { LanguageProvider, useLanguage } from './LanguageContext';

function LanguageProbe() {
  const { language, setLanguage, content } = useLanguage();
  return (
    <div>
      <div data-testid="language">{language}</div>
      <h1>{content?.pages?.home?.heroTitle}</h1>
      <button type="button" onClick={() => setLanguage('fr')}>
        switch
      </button>
    </div>
  );
}

describe('LanguageProvider', () => {
  test('switches language and updates document locale state', async () => {
    const user = userEvent.setup();
    // The real French copy (a synchronous read before loading is the English fallback).
    const frenchContent = await loadContent('fr');

    render(
      <LanguageProvider>
        <LanguageProbe />
      </LanguageProvider>
    );

    expect(screen.getByTestId('language')).toHaveTextContent('en');
    await user.click(screen.getByRole('button', { name: 'switch' }));

    await waitFor(() => {
      expect(screen.getByTestId('language')).toHaveTextContent('fr');
    });

    expect(
      await screen.findByRole('heading', { name: frenchContent.pages.home.heroTitle })
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('fr-CA');
    expect(document.documentElement.dir).toBe('ltr');
  });
});
