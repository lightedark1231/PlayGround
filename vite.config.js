import { defineConfig } from 'vite';

// Relative base keeps the bundle portable: it runs from a sub-path on OMGithub,
// from a plain static file server, and from the Android WebView asset host.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          return undefined;
        },
      },
    },
  },
  server: { host: '0.0.0.0', port: 3002 },
  preview: { host: '0.0.0.0', port: 3002 },
});
