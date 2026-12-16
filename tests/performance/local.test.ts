import {it} from 'vitest'
import {generateDigest} from '@nuxt-layers/cryptographic'
import {request,stream,bytes} from '../fixtures/requests.js'
import {failure,value} from '../support/assertions.js'
it('S13 reject oversized stream declaration before iterator entry',async()=>{
 const length=67108865
 const result=await generateDigest({...request(),content:{kind:'stream',length,chunks:{async *[Symbol.asyncIterator](){throw Error('Oversized input must not be consumed')}}}})
 failure(result,'INVALID_INPUT')
})
it('S13 tight direct limit and boundary',async()=>{
 const controls={limits:{bytes:2}}
 value(await generateDigest({...request(),content:bytes(Uint8Array.of(1,2)),controls}))
 failure(await generateDigest({...request(),content:bytes(Uint8Array.of(1,2,3)),controls}),'INVALID_INPUT')
})

