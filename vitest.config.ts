import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'
const fixtureDir=process.env.CRYPTO_REFERENCE_FIXTURES
const rawFixture=fixtureDir ? JSON.parse(readFileSync(join(fixtureDir,'browser-public.json'),'utf8')) : null
const publicFixture=rawFixture ? {wire:rawFixture.wire,publicKey:rawFixture.publicKey,wrongPublicKey:rawFixture.wrongPublicKey} : null
// Only public fixture bytes enter the browser bundle.
export default defineConfig({
  define: { __CRYPTO_BROWSER_FIXTURE__: JSON.stringify(publicFixture) },
  test: {
    coverage: { provider: 'v8', include: ['shared/**/*.ts', 'server/**/*.ts'], exclude: ['**/*.d.ts'], thresholds: { statements: 95, lines: 95, functions: 95, branches: 90 }, reporter: ['text', 'json', 'html'] },
    projects: [
      ...['contract', 'functional', 'known-answer', 'security', 'provider', 'performance'].map(name => ({
        test: { name, environment: 'node' as const, include: ['tests/' + name + '/**/*.test.ts'], testTimeout: name === 'performance' ? 7200000 : 120000, fileParallelism: name !== 'performance' },
      })),
      { test: { name: 'browser', include: ['tests/browser/**/*.test.ts'], browser: { enabled: true, provider: playwright(), instances: [{browser:'chromium'}, {browser:'firefox'}, {browser:'webkit'}] } } },
    ],
  },
})

