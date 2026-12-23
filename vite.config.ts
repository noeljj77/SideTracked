/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Only the lazily loaded trail map uses this, so without it the dev server finds it late and reloads the page.
  optimizeDeps: { include: ['d3-force'] },
  // The Firebase SDK is its own chunk, fetched only when accounts are configured, so its size is expected.
  build: { chunkSizeWarningLimit: 600 },
  test: {
    environment: 'jsdom',
    // One fake browser per worker instead of one per file (three times faster); files stay isolated from each other.
    pool: 'vmThreads',
    server: { deps: { inline: [/react-router/] } }, // its package mixes module types, which that pool cannot load as is
    globals: true,
    testTimeout: 15_000, // room for the 5 s waits set in src/test/setup.ts
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    exclude: ['e2e/**', 'node_modules/**'],
  },
})
