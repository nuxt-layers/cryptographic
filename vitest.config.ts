import { defineConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'
export default defineConfig({
  test: {
    coverage: { provider: 'v8', include: ['shared/**/*.ts', 'server/**/*.ts'], exclude: ['**/*.d.ts'], thresholds: { statements: 95, lines: 95, functions: 95, branches: 90 }, reporter: ['text', 'json', 'html'] },
    projects: [
      ...['contract', 'functional', 'known-answer', 'security', 'provider', 'performance'].map(name => ({
        test: { name, environment: 'node' as const, include: ['tests/' + name + '/**/*.test.ts'], testTimeout: name === 'performance' ? 900000 : 70000, fileParallelism: name !== 'performance' },
      })),
      { test: { name: 'browser', include: ['tests/browser/**/*.test.ts'], browser: { enabled: true, provider: playwright(), instances: [{browser:'chromium'}, {browser:'firefox'}, {browser:'webkit'}] } } },
    ],
  },
})

