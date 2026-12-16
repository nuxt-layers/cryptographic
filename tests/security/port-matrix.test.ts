import {it,expect} from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import type {KeyProvider,StagingPort,Envelope,Result,Verification,TemporaryHandle,WrappedKey,Signature} from '@nuxt-layers/cryptographic'
import {request,modes,profiles,key,abc,bytes,stream} from '../fixtures/requests.js'
import {binding,localAccess} from '../fixtures/local.js'
import {stagingFixture} from '../fixtures/staging.js'
import {failure,value} from '../support/assertions.js'
import {instrument,mapping,type ProviderMethod,type StageMethod,type FaultKind} from '../support/fault-injection.js'
type Outcome=Result<unknown>|Verification
type Scenario={name:string;provider:KeyProvider;observed:ReturnType<typeof instrument<KeyProvider>>;run:(p:KeyProvider,s?:StagingPort)=>Promise<Outcome>;cleanup:()=>Promise<void>|void;stage?:ReturnType<typeof stagingFixture>}
type Method=ProviderMethod|StageMethod
type Spec={name:string;methods:Method[];prepare:()=>Promise<Scenario>}
const specs:Spec[]=[]
for(const mode of modes){
 for(const direction of ['encrypt','decrypt','migrate'] as const){
  const constituent=mode.protection.mode==='symmetric'?(direction==='encrypt'?['generate','wrapCms']:['unwrapCms']):mode.protection.mode==='recipient'?(direction==='encrypt'?['generate','encapsulate','wrapCms']:['decapsulate','unwrapCms']):[]
  const methods:Method[]=['capabilities','resolve',...constituent as Method[],...(direction==='encrypt'&&mode.protection.mode==='direct'?['reserve' as const]:[]),direction==='encrypt'?'encrypt':'decrypt']
  specs.push({name:direction+'-'+mode.profile,methods,prepare:async()=>{
   const access=localAccess(),observed=instrument(await binding(mode.profile,access)),provider=observed.port,req=request(mode.profile)
   const original=direction==='encrypt'?undefined:value(await api.encrypt({...req,provider,content:bytes(),protection:mode.protection})) as Envelope
   const snapshot=original?.wire.slice()
   return {name:direction,provider,observed,run:p=>direction==='encrypt'?api.encrypt({...req,provider:p,content:bytes(),protection:mode.protection}):direction==='decrypt'?api.decrypt({...req,provider:p,envelope:original!,recovery:mode.recovery}):api.migrate({source:{...req,provider:p,envelope:original!,recovery:mode.recovery},destination:{...req,provider:p,protection:mode.protection}}),cleanup(){if(original)expect(original.wire).toEqual(snapshot)}}
  }})
 }
}
for(const name of ['generateTemporaryDataKey','encapsulate','decapsulate','wrap','unwrap','releaseTemporaryHandle','sign','verify','validateProfile'] as const){
 const methodMap:Record<typeof name,ProviderMethod[]>={generateTemporaryDataKey:['capabilities','generate'],encapsulate:['capabilities','resolve','encapsulate'],decapsulate:['capabilities','resolve','decapsulate'],wrap:['capabilities','resolve','reserve','wrapCose'],unwrap:['capabilities','resolve','unwrapCose'],releaseTemporaryHandle:['release'],sign:['capabilities','resolve','sign'],verify:['capabilities','resolve','verify'],validateProfile:['capabilities']}
 specs.push({name,methods:methodMap[name],prepare:async()=>{
  const profile=name==='encapsulate'||name==='decapsulate'?profiles[4]:name==='sign'||name==='verify'?profiles[6]:profiles[5]
  const observed=instrument(await binding(profile)),provider=observed.port,req=request(profile),handles:TemporaryHandle[]=[]
  const track=(h:TemporaryHandle)=>{handles.push(h);return h}
  const wrapping={kind:'durable',key:key('w','wrapping')} as const,content={kind:'message',bytes:abc()} as const
  let data:TemporaryHandle|undefined,wrapped:WrappedKey|undefined,encapsulation:Awaited<ReturnType<typeof api.encapsulate>>|undefined,signature:Signature|undefined
  if(['wrap','unwrap','releaseTemporaryHandle'].includes(name))data=track(value(await api.generateTemporaryDataKey({...req,provider,dataPurpose:'p'})))
  if(name==='unwrap')wrapped=value(await api.wrap({...req,provider,key:data!,wrapping,dataPurpose:'p'}))
  if(name==='decapsulate'){encapsulation=await api.encapsulate({...req,provider,recipient:key('r1','recipient-public'),dataPurpose:'p'});track(value(encapsulation).handle)}
  if(name==='verify')signature=value(await api.sign({...req,provider,content,key:key('s','signing-private')}))
  const run=(p:KeyProvider):Promise<Outcome>=>{
   const input={...req,provider:p}
   switch(name){
    case 'generateTemporaryDataKey':return api.generateTemporaryDataKey({...input,dataPurpose:'p'})
    case 'encapsulate':return api.encapsulate({...input,recipient:key('r1','recipient-public'),dataPurpose:'p'})
    case 'decapsulate':return api.decapsulate({...input,recipient:key('r1','recipient-private'),dataPurpose:'p',encapsulation:value(encapsulation!).encapsulation})
    case 'wrap':return api.wrap({...input,key:data!,wrapping,dataPurpose:'p'})
    case 'unwrap':return api.unwrap({...input,wrapped:wrapped!,wrapping,dataPurpose:'p'})
    case 'releaseTemporaryHandle':return api.releaseTemporaryHandle({...input,handle:data!})
    case 'sign':return api.sign({...input,content,key:key('s','signing-private')})
    case 'verify':return api.verify({...input,content,signature:signature!,key:key('s','verification-public')})
    case 'validateProfile':return api.validateProfile({...input,operation:'wrap'})
   }
  }
  return {name,provider,observed,run,async cleanup(){for(const handle of handles)await api.releaseTemporaryHandle({...req,provider,handle})}}
 }})
}
// These are contract-permitted facts, not a Cartesian product of impossible negative-auth/cleanup facts.
function applicable(method:Method):FaultKind[]{
 if(method==='release'||method==='invalidate')return ['cleanup','unavailable','uncertain','throws','rejects','contradiction']
 if(method==='reconcile')return ['unavailable','uncertain','fault','throws','rejects','contradiction']
 const common:FaultKind[]=['invalid','unsupported','refused','capacity','unavailable','cancelled','timeout','uncertain','fault','throws','rejects','contradiction']
 if(method==='resolve')common.push('missing-key')
 if(['decrypt','unwrapCms','unwrapCose','verify'].includes(method))common.push('negative-authentication')
 if(['begin','read','write','finalise'].includes(method))common.push('io')
 return common
}
for(const spec of specs)for(const method of spec.methods)for(const kind of applicable(method)){
 it('S06 '+spec.name+'.'+method+'.'+kind,async()=>{
  const s=await spec.prepare()
  const observed=s.observed;observed.arm({method,kind})
  try{
   const result=await s.run(observed.port)
   expect(observed.injected).toBe(1)
   if(spec.name==='verify'&&kind==='negative-authentication')expect(result.status).toBe('invalid')
   else{
    const code=kind==='throws'||kind==='rejects'||kind==='contradiction'?'INTERNAL_FAILURE':mapping[kind]
    // Required disposal failures are cleanup failures even when provider is unavailable.
    const actual=failure(result,method==='release'&&kind==='uncertain'?'CLEANUP_UNCONFIRMED':code)
    expect(JSON.stringify(actual)).not.toContain('SYNTHETIC-PRIVATE-DIAGNOSTIC')
   }
  }finally{await s.cleanup()}
 })
}
for(const mode of modes)for(const method of ['begin','write','finalise'] as const)for(const kind of applicable(method)){
 it('S08 '+mode.profile+'.'+method+'.'+kind,async()=>{
  const provider=await binding(mode.profile),stage=stagingFixture(),observed=instrument(stage.port,{fault:{method,kind}})
  try{
   const result=await api.encrypt({...request(mode.profile),provider,content:stream(3,1),protection:mode.protection,staging:observed.port})
   expect(observed.injected).toBe(1)
   const code=kind==='throws'||kind==='rejects'||kind==='contradiction'?'INTERNAL_FAILURE':kind==='unavailable'?'STAGING_FAILED':mapping[kind]
   failure(result,code)
   expect(stage.completed.size).toBe(0)
  }finally{stage.clear()}
 })
}
it('S08 primary source failure plus uncertain invalidation',async()=>{
 const mode=modes[2],provider=await binding(mode.profile),stage=stagingFixture(),observed=instrument(stage.port,{fault:{method:'invalidate',kind:'uncertain'}})
 try{
  const result=failure(await api.encrypt({...request(mode.profile),provider,protection:mode.protection,content:{kind:'stream',length:3,chunks:(async function*(){yield Uint8Array.of(1);throw Error('source')})()},staging:observed.port}),'STAGING_FAILED')
  expect(observed.injected).toBeGreaterThan(0)
  expect(result.secondary.some(f=>f.inputCode==='CLEANUP_UNCONFIRMED')).toBe(true)
  expect(result.effects.some(e=>e.state==='unknown')).toBe(true)
  expect(stage.completed.size).toBe(0)
 }finally{stage.clear()}
})

