import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import App from "./App";
import { primeSystemAccent } from "./lib/accent";
import { installRipple } from "./lib/ripple";
import { registerThemeProps } from "./lib/theme";
import { BuilderProvider } from "./state/builder";
import { SettingsProvider } from "./state/settings";
import { ToastProvider } from "./state/toast";

registerThemeProps();
installRipple();

// The window is still hidden here, so reading the device accent first means the very first
// frame already has the right colors (no flash from the default purple).
void primeSystemAccent().finally(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <SettingsProvider>
        <ToastProvider>
          <BuilderProvider>
            <App />
          </BuilderProvider>
        </ToastProvider>
      </SettingsProvider>
    </StrictMode>,
  );
});
