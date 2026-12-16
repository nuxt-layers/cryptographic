import {it,expect} from 'vitest'
import {encrypt,decrypt,encodeValue,decodeValue,validateEnvelope,migrate} from '@nuxt-layers/cryptographic'
import type {Envelope} from '@nuxt-layers/cryptographic'
import {request,modes,bytes,key,stream,context} from '../fixtures/requests.js'
import {binding,localAccess} from '../fixtures/local.js'
import {stagingFixture} from '../fixtures/staging.js'
import {value,failure,flip} from '../support/assertions.js'
const asEnvelope=(v:unknown):Envelope=>{expect(v).toHaveProperty('kind','envelope');return v as Envelope}
for(const mode of modes){
 const id=mode.protection.mode==='symmetric'?'C05':mode.protection.mode==='recipient'?'C06':'C07'
 it.each([0,3,1048576])(id+' complete envelope '+mode.profile+' bytes %s',async size=>{
  const access=localAccess(), provider=await binding(mode.profile,access), req=request(mode.profile), input=new Uint8Array(size).fill(42)
  const env=asEnvelope(value(await encrypt({...req,provider,content:bytes(input),protection:mode.protection})))
  const format=mode.profile.startsWith('cms')?'cms-der':'cose-encrypt0'
  const encoded=value(encodeValue({value:env,format,version:1}))
  const decoded=asEnvelope(value(decodeValue({bytes:encoded,kind:'envelope',profile:mode.profile,format,version:1})))
  expect(value(validateEnvelope({...req,envelope:decoded}))).toEqual(decoded)
  const recoveryProvider=await binding(mode.profile,access)
  expect(value(await decrypt({...req,provider:recoveryProvider,envelope:decoded,recovery:mode.recovery}))).toEqual(input)
  if(mode.protection.mode==='recipient')expect(value(await decrypt({...req,provider:recoveryProvider,envelope:decoded,recovery:{mode:'recipient',recipient:key('r2','recipient-private')}}))).toEqual(input)
  expect(input).toEqual(new Uint8Array(size).fill(42))
  failure(await decrypt({...req,provider:recoveryProvider,envelope:{...decoded,wire:flip(decoded.wire)},recovery:mode.recovery}))
 })
 it('C11 '+mode.profile+' staged stream and exact recovery',async()=>{
  const provider=await binding(mode.profile),req=request(mode.profile),stage=stagingFixture()
  try{
   const encrypted=value(await encrypt({...req,provider,protection:mode.protection,content:stream(8193,257),staging:stage.port}))
   expect(encrypted.kind).toBe('stream-result');if(encrypted.kind!=='stream-result')throw Error('Expected stream')
   const wire=stage.completed.get(encrypted.reference)!;expect(wire.length).toBe(encrypted.length)
   const decrypted=value(await decrypt({...req,provider,recovery:mode.recovery,envelope:{kind:'stream',length:wire.length,chunks:(async function*(){yield wire})()},staging:stage.port}))
   expect(decrypted).toHaveProperty('outputKind','plaintext')
   if(decrypted instanceof Uint8Array)throw Error('Expected staged plaintext')
   expect(stage.completed.get(decrypted.reference)).toEqual(new Uint8Array(8193).fill(97))
  }finally{stage.clear()}
 })
 it('C11.b '+mode.profile+' no required staging',async()=>{const provider=await binding(mode.profile);failure(await encrypt({...request(mode.profile),provider,content:stream(3),protection:mode.protection}),'STAGING_FAILED')})
 for(const destination of modes)it('C10 migrate '+mode.profile+' -> '+destination.profile,async()=>{
  const access=localAccess(),provider=await binding(mode.profile,access),dst=await binding(destination.profile,access)
  const req=request(mode.profile),env=asEnvelope(value(await encrypt({...req,provider,content:bytes(),protection:mode.protection}))),original=env.wire.slice()
  const migrated=value(await migrate({source:{...req,provider,envelope:env,recovery:mode.recovery},destination:{...request(destination.profile),provider:dst,protection:destination.protection}}))
  expect(migrated.method).toBe('reencrypt');expect(migrated.sourceProfile).toBe(mode.profile);expect(migrated.destinationProfile).toBe(destination.profile)
  expect(value(await decrypt({...request(destination.profile),provider:dst,envelope:asEnvelope(migrated.replacement),recovery:destination.recovery}))).toEqual(new TextEncoder().encode('abc'));expect(env.wire).toEqual(original)
 })
}
it.each([0,33])('C06.b recipient count %s',async n=>{const profile=modes[1].profile,provider=await binding(profile);failure(await encrypt({...request(profile),provider,content:bytes(),protection:{mode:'recipient',recipients:Array.from({length:n},(_,i)=>key('r'+i,'recipient-public'))}}),'INVALID_INPUT')})

