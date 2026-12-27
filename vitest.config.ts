import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Seulement les tests unitaires : tests/e2e est lancé par Playwright
    include: ['tests/unit/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['utils/promotions.ts'],
      thresholds: {
        lines: 90,
        branches: 90,
      },
    },
  },
})
