import { createRoot } from 'react-dom/client';
import './index.css';
import { loadSettings, app } from './lib/store';
import { setLang } from './lib/i18n';
import { applyAppearance } from './lib/theme';
import { App } from './App';

loadSettings();
setLang(app.settings.lang);
applyAppearance();

createRoot(document.getElementById('root')!).render(<App />);
