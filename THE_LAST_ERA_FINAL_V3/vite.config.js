import { defineConfig } from 'vite';

// Desktop play runs on localhost. Headsets reach the same server through
// `adb reverse` (Quest) or a secure tunnel; see VR_SETUP.md.
export default defineConfig({
  base: './',   // relative paths: the build runs from any folder or static server
  server: { host: 'localhost', port: 5173, strictPort: false },
  preview: { host: 'localhost', port: 4173, strictPort: false },
  build: { chunkSizeWarningLimit: 2000 },
});
