import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// BASE_PATH is set by the GitHub Pages workflow (e.g. /endless-zone-leveling/).
const base = process.env.BASE_PATH ?? '/';

// Short build id shown on the title screen so we can tell which version a phone is running.
const buildId = (process.env.GITHUB_SHA ?? 'local').slice(0, 7);

export default defineConfig({
  base,
  define: { __BUILD_ID__: JSON.stringify(buildId) },
  build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      // We register the worker ourselves (src/main.ts) so an update never reloads the page mid-tap.
      injectRegister: null,
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon.png'],
      manifest: {
        name: 'Endless Zone Leveling',
        short_name: 'Endless Zone',
        description: 'An endless side-scrolling grind with stacking upgrades.',
        theme_color: '#14142b',
        background_color: '#14142b',
        display: 'fullscreen',
        orientation: 'landscape',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The page itself is NOT precached: it always comes from the network when online,
        // so a phone can never get stuck on an old cached version. Offline falls back to the
        // last copy we saw.
        globPatterns: ['**/*.{js,css,png,svg,webmanifest}'],
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: { cacheName: 'ezl-pages', networkTimeoutSeconds: 4 },
          },
        ],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
});
