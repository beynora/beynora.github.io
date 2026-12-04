import { defineConfig } from 'vite';

export default defineConfig({
  root: 'web',
  define: {
    __BEYNORA_QUINE_BUILD__: 'true'
  },
  server: {
    port: 5174,
    strictPort: true,
    open: false
  },
  build: {
    outDir: '../dist_webapp',
    emptyOutDir: true,
    modulePreload: false,
    assetsInlineLimit: 0
  }
});
