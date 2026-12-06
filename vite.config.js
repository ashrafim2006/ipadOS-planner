import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
          if (/node_modules\/(recharts|d3-[^/]+|victory-vendor|es-toolkit|decimal\.js-light|immer|react-redux|redux|@reduxjs)\//.test(id)) return 'charts'
        },
      },
    },
  },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['raval-192.png', 'raval-512.png'],
      workbox: { globPatterns: ['**/*.{html,js,css,woff2,png}'] },
      manifest: {
        id: './',
        name: 'روال | برنامه‌ریز شخصی',
        short_name: 'روال',
        description: 'برنامه‌ریز شخصی، ردیاب عادت و برنامه درسی',
        lang: 'fa',
        dir: 'rtl',
        theme_color: '#f6f7f4',
        background_color: '#f6f7f4',
        display: 'standalone',
        icons: [
          { src: 'raval-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'raval-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
