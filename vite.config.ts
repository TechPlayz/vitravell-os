import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const productionPolicy = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self'",
  "font-src 'self'", "connect-src 'none'", "object-src 'none'", "frame-src 'none'",
  "base-uri 'none'", "form-action 'none'",
].join('; ')

// Let React DOM use its fixed bandwidth fallback and skip browser-specific development hints.
const browserPrivacyDefines = {
  'navigator.connection': 'undefined',
  'navigator.userAgent': '""',
  'performance.getEntriesByType': 'undefined',
}

export default defineConfig(({ command }) => ({
  base: './',
  plugins: [
    react(),
    {
      name: 'vitravell-production-policy',
      apply: 'build',
      transformIndexHtml: () => [{
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: productionPolicy },
        injectTo: 'head-prepend',
      }],
    },
  ],
  define: command === 'build' ? browserPrivacyDefines : undefined,
  optimizeDeps: { esbuildOptions: { define: browserPrivacyDefines } },
  build: { assetsInlineLimit: 0, modulePreload: { polyfill: false } },
  server: { fs: { allow: ['.'] } },
}))
