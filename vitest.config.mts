import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    // Lets tests use the same "@/..." imports as the app.
    tsconfigPaths: true,
  },
  test: {
    // Store logic only for now, so no browser environment is needed.
    environment: 'node',
  },
})
