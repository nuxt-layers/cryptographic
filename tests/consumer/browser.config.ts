import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {defineConfig} from 'vitest/config'
import {playwright} from '@vitest/browser-playwright'
const dir=process.env.CRYPTO_REFERENCE_FIXTURES
if(!dir)throw Error('Reference fixture directory required')
const raw=JSON.parse(readFileSync(join(dir,'browser-public.json'),'utf8'))
export default defineConfig({
 define:{__CRYPTO_BROWSER_FIXTURE__:JSON.stringify({wire:raw.wire,publicKey:raw.publicKey,wrongPublicKey:raw.wrongPublicKey})},
 test:{include:['tests/browser/**/*.test.ts'],browser:{enabled:true,provider:playwright(),instances:[{browser:'chromium'},{browser:'firefox'},{browser:'webkit'}]}}
})

