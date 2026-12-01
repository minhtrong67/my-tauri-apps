import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: { port: 1420, strictPort: true, watch: { ignored: ['**/src-tauri/**'] } },
  // WebView2 is evergreen Chromium, so modern output (smaller, faster to parse) is safe
  build: { target: 'chrome110', cssTarget: 'chrome110', reportCompressedSize: false },
});
