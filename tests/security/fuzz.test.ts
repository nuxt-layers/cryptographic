import {it,expect} from 'vitest'
import {decodeValue,generateDigest} from '@nuxt-layers/cryptographic'
import {request,bytes,profiles} from '../fixtures/requests.js'
import {failure} from '../support/assertions.js'
// Small reproducible malformed corpus; independent semantic mutations are in mutations.test.ts.
function seeded(seed:number){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24}}
it('S10 bounded seeded malformed encodings',()=>{
 const next=seeded(0x43525950)
 for(let i=0;i<256;i++){
  const length=1+next(),raw=Uint8Array.from({length},next);raw[0]=0xff
  for(const [profile,kind,format] of [[profiles[1],'envelope','cms-der'],[profiles[3],'envelope','cose-encrypt0'],[profiles[4],'encapsulation','jcs'],[profiles[6],'signature','cms-der'],[profiles[0],'digest','sha256-hex']] as const)
   failure(decodeValue({bytes:raw,kind,profile,format,version:1}))
 }
})
it('S10 hostile getter does not escape result boundary',async()=>{
 const input=Object.defineProperty({...request(),content:bytes()},'content',{get(){throw Error('UNTRUSTED-PRIVATE-DATA')}})
 const result=failure(await generateDigest(input))
 expect(JSON.stringify(result)).not.toContain('UNTRUSTED-PRIVATE-DATA')
})

