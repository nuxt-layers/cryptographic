import {it,expect} from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import type {KeyProvider,KeyRef,Request,Envelope,TemporaryHandle,ProviderCapabilities,PortResult,ResolvedKey} from '@nuxt-layers/cryptographic'
import {request,modes,profiles,key,bytes,abc} from '../fixtures/requests.js'
import {binding,localAccess} from '../fixtures/local.js'
import {failure,value,invalid} from '../support/assertions.js'
import {instrument} from '../support/fault-injection.js'
function providerFixture(real:KeyProvider,changes:Partial<KeyProvider>):KeyProvider{
 const facade=instrument(real).port
 const methods=Object.fromEntries(Object.keys(facade).map(k=>[k,Reflect.get(facade,k)]))
 return {...methods,...changes} as KeyProvider
}
const direct=modes[2]
const attempt=(provider:KeyProvider,req=request(direct.profile),dataKey=key('d','data'))=>api.encrypt({...req,provider,protection:{mode:'direct',dataKey},content:bytes()})
for(const field of ['version','namespace','role','purpose','scope'] as const)it('S02 independently supplied incompatible key '+field,async()=>{
 const observed=instrument(await binding(direct.profile)),valid=key('d','data')
 const bad:KeyRef={...valid,...(field==='version'?{version:'2'}:field==='namespace'?{namespace:'other'}:field==='role'?{role:'wrapping' as const}:field==='purpose'?{purpose:'other'}:{scope:{...valid.scope,installation:'other'}})}
 failure(await attempt(observed.port,request(direct.profile),bad))
 expect(observed.trace.some(c=>c.method==='encrypt')).toBe(false)
})
for(const field of ['role','scope','version','purpose','namespace','id'] as const)it('S02 provider returns contradictory resolved reference '+field,async()=>{
 const real=await binding(direct.profile)
 const provider=providerFixture(real,{async resolve(call,ref){
  const result=await real.resolve(call,ref);if(result.status==='failure')return result
  const wrong:KeyRef={...result.value.reference,...(field==='role'?{role:'wrapping' as const}:field==='scope'?{scope:{...ref.scope,installation:'other'}}:{[field]:'other'})}
  return {status:'success',value:{...result.value,reference:wrong}}
 }})
 const observed=instrument(provider)
 failure(await attempt(observed.port));expect(observed.trace.some(c=>c.method==='encrypt')).toBe(false)
})
it.each(['refused','missing-key','unavailable'] as const)('S02 independently supplied key eligibility %s',async reason=>{
 const observed=instrument(await binding(direct.profile),{fault:{method:'resolve',kind:reason}})
 failure(await attempt(observed.port),reason==='refused'?'PROTECTION_REFUSED':reason==='missing-key'?'KEY_UNAVAILABLE':'PROVIDER_UNAVAILABLE')
 expect(observed.trace.some(c=>c.method==='encrypt')).toBe(false)
})
it('C02 C14 changed capability revision removes permission before next use',async()=>{
 const real=await binding(direct.profile);let allowed=true
 const provider=providerFixture(real,{async capabilities(call){
  const r=await real.capabilities(call);if(r.status==='failure')return r
  return {status:'success',value:{...r.value,revision:allowed?'1':'2',profiles:allowed?r.value.profiles:r.value.profiles.filter(p=>p.id!==direct.profile)}}
 }})
 const observed=instrument(provider)
 value(await attempt(observed.port));const count=observed.trace.filter(c=>c.method==='encrypt').length
 allowed=false
 failure(await attempt(observed.port),'UNSUPPORTED_PROFILE')
 expect(observed.trace.filter(c=>c.method==='encrypt')).toHaveLength(count)
})
for(const field of ['directKeyAllowed','recipientRequired','hybridRequired'] as const)it('S03 explicit incompatible protection policy '+field,async()=>{
 const observed=instrument(await binding(direct.profile)),req=request(direct.profile)
 failure(await attempt(observed.port,{...req,policy:{...req.policy,[field]:field!=='directKeyAllowed'}}))
 expect(observed.trace.some(c=>c.method==='encrypt')).toBe(false)
})
it('S03 missing effective profile decision denies use',async()=>{
 const req=request(direct.profile),profiles={...req.policy.profiles};delete profiles[direct.profile]
 const observed=instrument(await binding(direct.profile))
 failure(await attempt(observed.port,{...req,policy:{...req.policy,profiles}}),'PROTECTION_REFUSED')
 expect(observed.trace.some(c=>c.method==='encrypt')).toBe(false)
})
for(const mode of modes)it('K14 '+mode.profile+' historical read without historical creation',async()=>{
 const provider=await binding(mode.profile),req=request(mode.profile)
 const env=value(await api.encrypt({...req,provider,content:bytes(),protection:mode.protection})) as Envelope
 const policy={...req.policy,profiles:{...req.policy.profiles,[mode.profile]:'historical-read-only' as const}}
 const historical={...req,policy,provider}
 expect(value(await api.decrypt({...historical,envelope:env,recovery:mode.recovery}))).toEqual(abc())
 failure(await api.encrypt({...historical,content:bytes(),protection:mode.protection}),'PROTECTION_REFUSED')
 failure(await api.decrypt({...historical,policy:{...policy,historicalReadAllowed:false},envelope:env,recovery:mode.recovery}),'PROTECTION_REFUSED')
 failure(await api.decrypt({...historical,policy:{...policy,profiles:{...policy.profiles,[mode.profile]:'disabled'}},envelope:env,recovery:mode.recovery}),'PROTECTION_REFUSED')
})
it('C09 K14 historical signature verification and denied creation',async()=>{
 const profile=profiles[6],provider=await binding(profile),req={...request(profile),provider},content={kind:'message',bytes:abc()} as const
 const signature=value(await api.sign({...req,content,key:key('s','signing-private')}))
 const policy={...req.policy,profiles:{...req.policy.profiles,[profile]:'historical-read-only' as const}}
 expect(value(await api.verify({...req,policy,content,signature,key:key('s','verification-public')}))).toBe('valid')
 failure(await api.sign({...req,policy,content,key:key('s','signing-private')}),'PROTECTION_REFUSED')
 const refused=await api.verify({...req,policy:{...policy,historicalReadAllowed:false},content,signature,key:key('s','verification-public')})
 expect(failure(refused,'PROTECTION_REFUSED')).toHaveProperty('verification','indeterminate')
 const digest=value(await api.generateDigest({...request(),content:bytes()}))
 failure(await api.sign({...req,content:{kind:'digest',digest},key:key('s','signing-private')}))
})
it('S05 C08.d forged, foreign, released and wrong-purpose handles',async()=>{
 const profile=profiles[5],provider=await binding(profile),other=await binding(profile),req={...request(profile),provider},wrapping={kind:'durable',key:key('w','wrapping')} as const
 const handle=value(await api.generateTemporaryDataKey({...req,dataPurpose:'p'}))
 try{
  failure(await api.wrap({...req,key:{} as TemporaryHandle,wrapping,dataPurpose:'p'}))
  // An opaque capability may reject serialization entirely; otherwise its JSON
  // representation must not restore the authority of the original object.
  let serialised:string|undefined
  try{serialised=JSON.stringify(handle)}catch{/* non-serializable handle is permitted */}
  if(serialised!==undefined)failure(await api.wrap({...req,key:JSON.parse(serialised) as TemporaryHandle,wrapping,dataPurpose:'p'}))
  failure(await api.wrap({...req,provider:other,key:handle,wrapping,dataPurpose:'p'}))
  failure(await api.wrap({...req,key:handle,wrapping,dataPurpose:'other'}))
  value(await api.releaseTemporaryHandle({...req,authority:{check:async()=>false},handle}))
  failure(await api.wrap({...req,key:handle,wrapping,dataPurpose:'p'}))
 }finally{await api.releaseTemporaryHandle({...req,handle})}
})
it('S05 failed release invalidates local handle before remote disposal',async()=>{
 const profile=profiles[5],observed=instrument(await binding(profile)),req={...request(profile),provider:observed.port},wrapping={kind:'durable',key:key('w','wrapping')} as const
 const handle=value(await api.generateTemporaryDataKey({...req,dataPurpose:'p'}))
 observed.arm({method:'release',kind:'cleanup'})
 try{
  failure(await api.releaseTemporaryHandle({...req,handle}),'CLEANUP_UNCONFIRMED')
  expect(observed.injected).toBe(1)
  const before=observed.trace.filter(c=>c.method==='wrapCose').length
  failure(await api.wrap({...req,key:handle,wrapping,dataPurpose:'p'}))
  expect(observed.trace.filter(c=>c.method==='wrapCose')).toHaveLength(before)
 }finally{await api.releaseTemporaryHandle({...req,handle})}
})
it('C14 authority becomes unavailable at a required boundary',async()=>{
 const observed=instrument(await binding(direct.profile));let calls=0
 const authority={check:async()=>{if(++calls===1)return true;throw Error('PRIVATE AUTHORITY DETAIL')}}
 const result=failure(await attempt(observed.port,request(direct.profile,{authority})))
 expect(calls).toBeGreaterThan(1);expect(JSON.stringify(result)).not.toContain('PRIVATE AUTHORITY DETAIL')
})

