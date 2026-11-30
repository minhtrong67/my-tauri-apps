import React from 'react';
import ReactDOM from 'react-dom/client';
import './fonts.css';
import './index.css';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { applyBackdropAttr, applyFont, applyTheme, DEFAULT_SEED, setNativeAccent } from './lib/theme';
import { BACKDROPS } from './lib/types';
import { appReady } from './lib/tauri';

// Apply the last used theme + font before the first paint (no light/dark or font flash)
try {
  const saved = JSON.parse(localStorage.getItem('app-theme') ?? 'null') as { seed?: string; mode?: 'system' | 'light' | 'dark'; font?: string; backdrop?: string; accent?: string } | null;
  setNativeAccent(saved?.accent ?? null); // the last Windows accent, so the first frame already has the right colour
  applyTheme(saved?.seed ?? DEFAULT_SEED, saved?.mode ?? 'system');
  applyFont(saved?.font ?? 'system');
  // assume the saved material is applied (the backend does it before the window is shown); App corrects this if the OS refuses
  applyBackdropAttr(BACKDROPS.find((b) => b === saved?.backdrop) ?? 'mica', 'os');
} catch {
  applyTheme(DEFAULT_SEED, 'system');
  applyBackdropAttr('mica', 'os');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);

// The window is created hidden; reveal it once the first frame has been painted (no white screen).
// A fatal error before that point still reveals it so the error is visible.
requestAnimationFrame(() => requestAnimationFrame(() => void appReady()));
window.addEventListener('error', () => void appReady());
window.addEventListener('unhandledrejection', () => void appReady());
