import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/byte-icon.svg'],
      manifest: {
        name: 'Skytales',
        short_name: 'Skytales',
        description: 'Visual-first cozy weather stories with Byte.',
        theme_color: '#1B2736',
        background_color: '#1B2736',
        display: 'standalone',
        icons: [
          {
            src: 'icons/byte-icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^\/api\/(backdrops|activities)/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'skytales-scenes-cache',
              expiration: { maxEntries: 20, maxAgeSeconds: 86400 }
            }
          }
        ]
      }
    })
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true
      }
    }
  }
});
