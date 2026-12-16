import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const base = '/WatchTogether/'

export default defineConfig({
  base,
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['iconos/favicon.png', 'iconos/apple-touch-icon.png'],
      manifest: {
        name: 'WatchTogether', short_name: 'WatchTogether', lang: 'es',
        description: 'Dos butacas, un mando y cero discusiones.',
        id: base, start_url: base, scope: base,
        display: 'standalone', orientation: 'portrait',
        theme_color: '#0c0909', background_color: '#0c0909',
        icons: [
          { src: 'iconos/icono-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'iconos/icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'iconos/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'iconos/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png}'],
        navigateFallback: base + 'index.html',
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/image\.tmdb\.org\//,
            handler: 'CacheFirst',
            options: { cacheName: 'posters', expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 60 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: /^https:\/\/lh3\.googleusercontent\.com\//,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'avatares', expiration: { maxEntries: 20 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
})
