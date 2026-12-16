import { it, expect } from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import type { Envelope, Encapsulation, WrappedKey, Signature, TemporaryHandle } from '@nuxt-layers/cryptographic'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { fixtureDirectory, referenceValue, referenceAccess } from '../fixtures/reference.js'
import { binding } from '../fixtures/local.js'
import { profiles, modes, request, bytes, abc, key } from '../fixtures/requests.js'
import { value, hex } from '../support/assertions.js'
function independent(profile:string,wire:Uint8Array,encapsulation?:Uint8Array):string {
 const result=spawnSync(process.env.CRYPTO_REFERENCE_PYTHON??'python',[fileURLToPath(new URL('./independent-reader.py',import.meta.url)),profile,fixtureDirectory()],{input:JSON.stringify({wire:hex(wire),message:hex(abc()),...(encapsulation?{encapsulation:hex(encapsulation)}:{})}),encoding:'utf8',timeout:30000,maxBuffer:1024*1024})
 if(result.error||result.status!==0)throw Error('Independent reader failed: '+(result.error??result.stderr))
 return JSON.parse(result.stdout).result
}
for(const mode of modes)it('K08–K10 bidirectional '+mode.profile,async()=>{
 const access=referenceAccess(),provider=await binding(mode.profile,access),req={...request(mode.profile),provider}
 const format=mode.profile.startsWith('cms')?'cms-der':'cose-encrypt0'
 const external=referenceValue(mode.profile,mode.profile,'envelope',format) as Envelope
 expect(value(await api.decrypt({...req,envelope:external,recovery:mode.recovery}))).toEqual(abc())
 if(mode.protection.mode==='recipient')expect(value(await api.decrypt({...req,envelope:external,recovery:{mode:'recipient',recipient:key('r2','recipient-private')}}))).toEqual(abc())
 const created=value(await api.encrypt({...req,content:bytes(),protection:mode.protection})) as Envelope
 expect(independent(mode.profile,created.wire)).toBe(hex(abc()))
})
it('K12 both detached signature directions',async()=>{
 const profile=profiles[6],provider=await binding(profile,referenceAccess()),req={...request(profile),provider},content={kind:'message',bytes:abc()} as const
 const signature=referenceValue(profile,profile,'signature','cms-der') as Signature
 expect(value(await api.verify({...req,content,signature,key:key('s','verification-public')}))).toBe('valid')
 const generated=value(await api.sign({...req,content,key:key('s','signing-private')}))
 expect(independent(profile,generated.bytes)).toBe(hex(abc()))
})
it('K10 K11 durable and derived wrapped-key cross-consumption',async()=>{
 const access=referenceAccess(),provider=await binding(profiles[5],access),kem={...request(profiles[4]),provider},wrapReq={...request(profiles[5]),provider},durable={kind:'durable',key:key('w','wrapping')} as const
 const handles:Array<{handle:TemporaryHandle,profile:string}>=[]
 const track=(handle:TemporaryHandle,profile:string)=>{handles.push({handle,profile});return handle}
 try{
  const external=referenceValue(profiles[5],profiles[5],'wrapped-key','cose-encrypt0') as WrappedKey
  const recovered=track(value(await api.unwrap({...wrapReq,wrapped:external,wrapping:durable,dataPurpose:'p'})),profiles[5])
  const rewrapped=value(await api.wrap({...wrapReq,key:recovered,wrapping:durable,dataPurpose:'p'}))
  expect(independent(profiles[5],rewrapped.bytes)).toBe(hex(Uint8Array.from({length:32},(_,i)=>i)))
  const externalKem=referenceValue(profiles[4],profiles[4],'encapsulation','jcs') as Encapsulation
  const externalWrap=referenceValue('derived-wrap',profiles[5],'wrapped-key','cose-encrypt0') as WrappedKey
  const derived=track(value(await api.decapsulate({...kem,recipient:key('r1','recipient-private'),encapsulation:externalKem,dataPurpose:'p'})),profiles[4])
  const data=track(value(await api.unwrap({...wrapReq,wrapped:externalWrap,wrapping:{kind:'temporary',handle:derived},dataPurpose:'p'})),profiles[5])
  expect(independent(profiles[5],value(await api.wrap({...wrapReq,key:data,wrapping:durable,dataPurpose:'p'})).bytes)).toBe(hex(Uint8Array.from({length:32},(_,i)=>i)))
  const encapsulated=value(await api.encapsulate({...kem,recipient:key('r1','recipient-public'),dataPurpose:'p'}));track(encapsulated.handle,profiles[4])
  const fresh=track(value(await api.generateTemporaryDataKey({...wrapReq,dataPurpose:'p'})),profiles[5])
  const wrapped=value(await api.wrap({...wrapReq,key:fresh,wrapping:{kind:'temporary',handle:encapsulated.handle},dataPurpose:'p'}))
  const durableCopy=value(await api.wrap({...wrapReq,key:fresh,wrapping:durable,dataPurpose:'p'}))
  expect(independent(profiles[5],wrapped.bytes,encapsulated.encapsulation.bytes)).toBe(independent(profiles[5],durableCopy.bytes))
 }finally{for(const h of handles)await api.releaseTemporaryHandle({...request(h.profile),provider,handle:h.handle})}
})

