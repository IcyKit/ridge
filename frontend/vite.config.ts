import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

const proxy = {
  '/api': process.env.RIDGE_DEV_API ?? 'http://127.0.0.1:8081',
  '/healthz': process.env.RIDGE_DEV_API ?? 'http://127.0.0.1:8081',
  '/readyz': process.env.RIDGE_DEV_API ?? 'http://127.0.0.1:8081',
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'ridge-192.png', 'ridge-512.png', 'ridge-apple.png'],
      manifest: {
        name: 'RIDGE — Личный тренировочный дневник',
        short_name: 'RIDGE',
        description: 'Силовые тренировки, скалолазание, кардио и восстановление',
        lang: 'ru',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#647D6D',
        background_color: '#F2F1EC',
        icons: [
          { src: '/ridge-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/ridge-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webmanifest}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/(?:healthz|readyz)$/],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy,
  },
  preview: {
    proxy,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/e2e/**'],
  },
});
