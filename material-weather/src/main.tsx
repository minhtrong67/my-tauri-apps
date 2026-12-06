import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { initRipple } from './components/ui/ripple';
import { useStore } from './lib/store';
import { resolveLang } from './lib/i18n';
import { startSeed } from './lib/accent';
import { applyTheme } from './lib/theme';

// Apply the saved theme, text size and language before the first paint (no flicker on start).
const s = useStore.getState().settings;
applyTheme(s.theme, startSeed(s.colorMode, s.seed), s.palette);
document.documentElement.dataset.fs = s.fontSize;
document.documentElement.lang = resolveLang(s.lang);

initRipple();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary><App /></ErrorBoundary>
  </StrictMode>,
);
