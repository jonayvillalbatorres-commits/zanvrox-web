import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './index.css';
import App from './App.jsx';
import MetaPixel from './components/analytics/MetaPixel';
import { LanguageProvider } from './contexts/LanguageContext';
import { installErrorReporting } from './utils/errorReporting';
import { installStaleChunkRecovery } from './utils/staleChunkRecovery';
import { installTagManager } from './utils/tagManager';

installStaleChunkRecovery();
installErrorReporting();
// Consent defaults (all denied) are pushed before gtm.js loads; no-op without VITE_GTM_ID.
installTagManager();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <MetaPixel />
        <App />
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>
);
