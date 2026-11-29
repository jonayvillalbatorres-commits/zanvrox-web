import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './index.css';
import App from './App.jsx';
import MetaPixel from './components/analytics/MetaPixel';
import { LanguageProvider } from './contexts/LanguageContext';
import { installErrorReporting } from './utils/errorReporting';

installErrorReporting();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <MetaPixel />
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>
);
