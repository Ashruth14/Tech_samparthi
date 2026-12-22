import { defineConfig } from 'vite';
import { localPortalPlugin } from './local-portal-plugin.js';

export default defineConfig({
  plugins: [localPortalPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
