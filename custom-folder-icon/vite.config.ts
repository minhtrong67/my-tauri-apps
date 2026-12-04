import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: {
    port: 1420,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  // WebView2 is evergreen Chromium, so modern output is safe and smaller.
  // Icon sets are dynamic imports (loaded on demand), hence the high chunk warning limit.
  build: { target: "chrome105", chunkSizeWarningLimit: 6000, reportCompressedSize: false },
});
