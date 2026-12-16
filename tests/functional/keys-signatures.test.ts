import {it,expect} from 'vitest'
import {generateTemporaryDataKey,encapsulate,decapsulate,wrap,unwrap,releaseTemporaryHandle,sign,verify} from '@nuxt-layers/cryptographic'
import {request,key,abc,profiles} from '../fixtures/requests.js'
import {binding,localAccess} from '../fixtures/local.js'
import {value,failure,invalid,flip} from '../support/assertions.js'
it('C08 durable wrapping survives original handle release',async()=>{
 const profile=profiles[5],provider=await binding(profile),req={...request(profile),provider},wrapping={kind:'durable',key:key('w','wrapping')} as const
 const handle=value(await generateTemporaryDataKey({...req,dataPurpose:'p'}))
 const wrapped=value(await wrap({...req,key:handle,wrapping,dataPurpose:'p'}))
 expect(value(await releaseTemporaryHandle({...req,handle}))).toBe(true)
 const recovered=value(await unwrap({...req,wrapped,wrapping,dataPurpose:'p'}));expect(recovered).not.toBe(handle)
 try{failure(await wrap({...req,key:handle,wrapping,dataPurpose:'p'}),'PROTECTION_REFUSED')}finally{value(await releaseTemporaryHandle({...req,handle:recovered}))}
})
it('C08 K11 standalone derivation and matched wrap',async()=>{
 const access=localAccess(),provider=await binding(profiles[4],access),kem={...request(profiles[4]),provider},wrapping={...request(profiles[5]),provider}
 const a=value(await encapsulate({...kem,recipient:key('r1','recipient-public'),dataPurpose:'p'})),b=value(await encapsulate({...kem,recipient:key('r1','recipient-public'),dataPurpose:'p'}))
 const data=value(await generateTemporaryDataKey({...wrapping,dataPurpose:'p'}))
 const wrapped=value(await wrap({...wrapping,key:data,wrapping:{kind:'temporary',handle:a.handle},dataPurpose:'p'}))
 const recovery=value(await decapsulate({...kem,recipient:key('r1','recipient-private'),encapsulation:a.encapsulation,dataPurpose:'p'}))
 const wrong=value(await decapsulate({...kem,recipient:key('r1','recipient-private'),encapsulation:b.encapsulation,dataPurpose:'p'}))
 try{
  failure(await unwrap({...wrapping,wrapped,wrapping:{kind:'temporary',handle:wrong},dataPurpose:'p'}),'PROTECTION_REFUSED')
  value(await releaseTemporaryHandle({...wrapping,handle:data}))
  const recovered=value(await unwrap({...wrapping,wrapped,wrapping:{kind:'temporary',handle:recovery},dataPurpose:'p'}))
  value(await releaseTemporaryHandle({...wrapping,handle:recovered}))
 }finally{await Promise.allSettled([releaseTemporaryHandle({...kem,handle:a.handle}),releaseTemporaryHandle({...kem,handle:b.handle}),releaseTemporaryHandle({...kem,handle:recovery}),releaseTemporaryHandle({...kem,handle:wrong}),releaseTemporaryHandle({...wrapping,handle:data})])}
})
it.each([0,1024,1048576])('C09 signature exact message %s',async size=>{
 const access=localAccess(),profile=profiles[6],provider=await binding(profile,access),req={...request(profile),provider},content={kind:'message',bytes:new Uint8Array(size)} as const
 const signature=value(await sign({...req,content,key:key('s','signing-private')}))
 expect(value(await verify({...req,content,signature,key:key('s','verification-public')}))).toBe('valid')
 invalid(await verify({...req,content:{kind:'message',bytes:size?flip(content.bytes):abc()},signature,key:key('s','verification-public')}))
})

