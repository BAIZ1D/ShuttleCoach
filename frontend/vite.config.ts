import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

function normalizeBasePath(raw?: string): string {
  const trimmed = (raw ?? '/').trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
}

const basePath = normalizeBasePath(process.env.VITE_BASE_PATH);

const apiProxy = {
  '/api': {
    target: process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:6251',
    changeOrigin: true,
  },
};

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.svg', 'ort/*', 'models/*'],
      manifest: {
        name: 'ShuttleCoach SEA',
        short_name: 'ShuttleCoach',
        description: 'Offline-first AI Badminton Tactical Coaching PWA',
        display: 'standalone',
        start_url: basePath,
        scope: basePath,
        theme_color: '#0D6E5B',
        background_color: '#020617',
        icons: [
          {
            src: `${basePath}icons/icon-192.svg`,
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: `${basePath}icons/icon-512.svg`,
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any',
          },
          {
            src: `${basePath}icons/icon-512.svg`,
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,mjs,onnx,json}'],
        globIgnores: ['**/ort-wasm-simd-threaded.jsep-*.wasm'],
        navigateFallback: `${basePath}index.html`,
        navigateFallbackDenylist: [/^\/api\//, /\/api\//],
        runtimeCaching: [
          {
            urlPattern: /^\/api\/.*$/i,
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
  ],
  server: {
    fs: {
      allow: ['..'],
    },
    proxy: apiProxy,
  },
  preview: {
    proxy: apiProxy,
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
  },
});
