import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// In the installed app, hide browser-only behavior (reload, find, print, zoom, page context menu).
if (import.meta.env.PROD) {
  addEventListener("contextmenu", (e) => {
    if (!(e.target as HTMLElement | null)?.closest("input, textarea")) e.preventDefault();
  });
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    const blocked = e.key === "F5" || e.key === "F7" || (e.ctrlKey && ["r", "p", "f", "g", "u", "s", "+", "-", "=", "0"].includes(k));
    if (blocked) e.preventDefault();
  });
  addEventListener("wheel", (e) => e.ctrlKey && e.preventDefault(), { passive: false });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
