import {it,expect} from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import type {Envelope,Content} from '@nuxt-layers/cryptographic'
import {createHash} from 'node:crypto'
import {request,modes,profiles,bytes,stream,key} from '../fixtures/requests.js'
import {binding,localAccess} from '../fixtures/local.js'
import {fileStaging} from '../fixtures/file-staging.js'
import {value,failure} from '../support/assertions.js'
async function digest(input:Content){const h=createHash('sha256');let count=0;if(input.kind==='bytes'){h.update(input.bytes);count=input.bytes.length}else for await(const b of input.chunks){h.update(b);count+=b.length}return {count,hex:h.digest('hex')}}
for(const mode of modes)for(const size of [0,1,1048576]){
 it('C11.a stream '+mode.profile+' '+size,async()=>{
  const provider=await binding(mode.profile),req={...request(mode.profile),provider},stage=await fileStaging()
  try{
   const encrypted=value(await api.encrypt({...req,content:stream(size,257),protection:mode.protection,staging:stage.port}))
   if(encrypted.kind!=='stream-result')throw Error('Expected complete staged envelope')
   const recovered=value(await api.decrypt({...req,envelope:stage.completed(encrypted.reference),recovery:mode.recovery,staging:stage.port}))
   if(recovered instanceof Uint8Array)throw Error('Expected complete staged plaintext')
   expect(await digest(stage.completed(recovered.reference))).toEqual(await digest(stream(size)))
  }finally{await stage.clear()}
 })
}
it.each([1,32])('C06 exact %s recipient recovery paths',async n=>{
 const profile=profiles[2],access=localAccess(),provider=await binding(profile,access),req={...request(profile),provider}
 const recipients=Array.from({length:n},(_,i)=>key('r'+(i+1),'recipient-public')).reverse()
 const envelope=value(await api.encrypt({...req,content:bytes(),protection:{mode:'recipient',recipients}})) as Envelope
 expect(envelope.recovery.mode).toBe('recipient');if(envelope.recovery.mode!=='recipient')throw Error('wrong mode')
 expect(envelope.recovery.keys).toHaveLength(n)
 const recovery=await binding(profile,access)
 for(const ref of recipients)expect(value(await api.decrypt({...request(profile),provider:recovery,envelope,recovery:{mode:'recipient',recipient:key(ref.id,'recipient-private')}}))).toEqual(new TextEncoder().encode('abc'))
})
it('C06.b duplicate recipient denied',async()=>{
 const profile=profiles[2],provider=await binding(profile)
 failure(await api.encrypt({...request(profile),provider,content:bytes(),protection:{mode:'recipient',recipients:[key('r1','recipient-public'),key('r1','recipient-public')]}}),'INVALID_INPUT')
})
it.each([
 {length:3,actual:2,label:'short'},
 {length:2,actual:3,label:'extra'},
 {length:1,actual:1048577,label:'oversized chunk'}
])('C12 digest exact length $label',async({length,actual})=>{
 const result=await api.generateDigest({...request(),content:{kind:'stream',length,chunks:(async function*(){yield new Uint8Array(actual)})()}})
 failure(result)
})
it('C12 thrown source failure is qualified',async()=>{
 failure(await api.generateDigest({...request(),content:{kind:'stream',length:3,chunks:(async function*(){yield Uint8Array.of(1);throw Error('fixture source')})()}}),'STAGING_FAILED')
})
it('C10.b tampered migration leaves source unchanged',async()=>{
 const mode=modes[0],provider=await binding(mode.profile),req={...request(mode.profile),provider}
 const original=value(await api.encrypt({...req,content:bytes(),protection:mode.protection})) as Envelope
 const wire=original.wire.slice();wire[wire.length-1]^=1
 const changed={...original,wire},snapshot=wire.slice()
 failure(await api.migrate({source:{...req,envelope:changed,recovery:mode.recovery},destination:{...req,protection:mode.protection}}))
 expect(changed.wire).toEqual(snapshot)
})

