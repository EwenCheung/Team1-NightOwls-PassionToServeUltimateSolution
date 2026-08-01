import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Required for any test that imports a .vue file: without it vitest hands
  // the SFC straight to the JS parser and dies on the template. Added when
  // AnnouncementCard.render.test.js arrived — those seven tests had never
  // actually run, they errored at import.
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
  },
})
