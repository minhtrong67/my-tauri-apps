import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DEFAULT_ACCENT, DEFAULT_BACKDROP, applyTheme, isDarkMode } from './lib/theme';
import { useStore } from './lib/store';
import { applyBackdrop } from './lib/window';
import { appReady } from './lib/tauri';
import type { Backdrop, ThemeMode } from './lib/types';

// Apply the last used colors + window material before the first paint (no light/dark flash, no un-tinted window)
let backdropReady: Promise<unknown> = Promise.resolve();
try {
  const saved = JSON.parse(localStorage.getItem('app-theme') ?? 'null') as { accent?: string; mode?: ThemeMode; backdrop?: Backdrop } | null;
  const mode = saved?.mode ?? 'system';
  applyTheme(saved?.accent ?? DEFAULT_ACCENT, mode);
  backdropReady = applyBackdrop(saved?.backdrop ?? DEFAULT_BACKDROP, isDarkMode(mode), mode);
} catch {
  applyTheme(DEFAULT_ACCENT, 'system');
  backdropReady = applyBackdrop(DEFAULT_BACKDROP, isDarkMode('system'), 'system');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);

// The window is created hidden. Reveal it once the saved state is loaded, the first real frame is painted and the
// window material is applied: no white / transparent flash and no loading screen. A fatal error (or a very slow
// start) still reveals it so the problem is visible.
const stateReady = new Promise<void>((resolve) => {
  if (useStore.getState().ready) return resolve();
  const off = useStore.subscribe((s) => { if (s.ready) { off(); resolve(); } });
});
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const reveal = () => requestAnimationFrame(() => requestAnimationFrame(() => void appReady()));
void Promise.race([Promise.all([stateReady, Promise.race([backdropReady, wait(1500)])]), wait(4000)]).then(reveal, reveal);
window.addEventListener('error', () => void appReady());
