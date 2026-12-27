import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Seulement les tests unitaires : tests/e2e est lancé par Playwright
    include: ['tests/unit/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['utils/**/*.ts'],
      thresholds: {
        'utils/promotions.ts': {
          lines: 90,
          branches: 90,
          functions: 90,
        },
      },
    },
  },
})
