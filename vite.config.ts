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
    // Most tests are plain logic. One that needs a page starts with the comment `// @vitest-environment jsdom`,
    // because building a fake browser is by far the slowest part of a run.
    environment: 'node',
    globals: true,
    testTimeout: 15_000, // room for the 5 s waits set in src/test/setup.ts
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    exclude: ['e2e/**', 'node_modules/**'],
  },
})
