import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  const isMx = mode !== 'intl';
  return {
    root: 'web',
    define: {
      __BEYNORA_QUINE_BUILD__: 'true',
      __BEYNORA_MX_TAX__: isMx ? 'true' : 'false'
    },
    server: {
      port: 5174,
      strictPort: true,
      open: false
    },
    build: {
      outDir: isMx ? '../dist_webapp_mx' : '../dist_webapp_intl',
      emptyOutDir: true,
      modulePreload: false,
      assetsInlineLimit: 0
    }
  };
});
