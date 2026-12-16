import {it,expect} from 'vitest'
import {generateDigest,verifyDigest} from '@nuxt-layers/cryptographic'
import {request,bytes,stream} from '../fixtures/requests.js'
import {value,hex,invalid} from '../support/assertions.js'
it('C01.engines K01 browser actual digest',async()=>{
 const digest=value(await generateDigest({...request(),content:bytes()}));expect(hex(digest.bytes)).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
 expect(value(await verifyDigest({...request(),content:bytes(),expected:digest}))).toBe('valid')
 invalid(await verifyDigest({...request(),content:bytes(Uint8Array.of(1)),expected:digest}))
})
it('C04 browser stream digest',async()=>{const a=value(await generateDigest({...request(),content:stream(17,3)}));const b=value(await generateDigest({...request(),content:bytes(new Uint8Array(17).fill(97))}));expect(a.bytes).toEqual(b.bytes)})

