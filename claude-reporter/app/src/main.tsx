import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

// `npm run dev:mock`: paints a simulated Windows wallpaper behind the window so Mica can be previewed in a browser.
if (import.meta.env.MODE === "mock") document.documentElement.dataset.mock = "1";

// Release builds should feel like a native app: no browser context menu, no reload / print shortcuts.
if (!import.meta.env.DEV && import.meta.env.MODE !== "mock") {
  document.addEventListener("contextmenu", (e) => {
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) e.preventDefault();
  });
  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (e.key === "F5" || e.key === "F7" || (e.ctrlKey && ["p", "u", "s", "g"].includes(k)) || (e.ctrlKey && e.shiftKey && k === "r")) e.preventDefault();
  });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
