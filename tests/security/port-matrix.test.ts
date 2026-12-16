import {it,expect,vi} from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import type {KeyProvider,StagingPort,Envelope,Result,Verification,TemporaryHandle,WrappedKey,Signature,Controls} from '@nuxt-layers/cryptographic'
import {request,modes,profiles,key,abc,bytes,stream} from '../fixtures/requests.js'
import {binding,localAccess} from '../fixtures/local.js'
import {stagingFixture} from '../fixtures/staging.js'
import {failure,value} from '../support/assertions.js'
import {instrument,mapping,deferred,type ProviderMethod,type StageMethod,type FaultKind} from '../support/fault-injection.js'
type Outcome=Result<unknown>|Verification
type Scenario={name:string;provider:KeyProvider;observed:ReturnType<typeof instrument<KeyProvider>>;run:(p:KeyProvider,controls?:Controls)=>Promise<Outcome>;cleanup:()=>Promise<void>|void;stage?:ReturnType<typeof stagingFixture>}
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
   return {name:direction,provider,observed,run:(p,controls)=>direction==='encrypt'?api.encrypt({...req,controls,provider:p,content:bytes(),protection:mode.protection}):direction==='decrypt'?api.decrypt({...req,controls,provider:p,envelope:original!,recovery:mode.recovery}):api.migrate({source:{...req,provider:p,envelope:original!,recovery:mode.recovery},destination:{...req,provider:p,protection:mode.protection},controls}),cleanup(){if(original)expect(original.wire).toEqual(snapshot)}}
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
  const run=(p:KeyProvider,controls?:Controls):Promise<Outcome>=>{
   const input={...req,controls,provider:p}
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
// Separate destination provider so each injection addresses the destination phase rather than the source.
for(const source of modes)for(const destination of modes){
 const methods:Method[]=['capabilities','resolve',...(destination.protection.mode==='symmetric'?['generate','wrapCms'] as const:destination.protection.mode==='recipient'?['generate','encapsulate','wrapCms'] as const:['reserve'] as const),'encrypt']
 specs.push({name:'migrate-destination-'+source.profile+'-'+destination.profile,methods,prepare:async()=>{
  const access=localAccess(),src=await binding(source.profile,access),observed=instrument(await binding(destination.profile,access)),provider=observed.port
  const original=value(await api.encrypt({...request(source.profile),provider:src,content:bytes(),protection:source.protection})) as Envelope,snapshot=original.wire.slice()
  return {name:'migrate',provider,observed,run:(p,controls)=>api.migrate({source:{...request(source.profile),provider:src,envelope:original,recovery:source.recovery},destination:{...request(destination.profile),provider:p,protection:destination.protection},controls}),cleanup(){expect(original.wire).toEqual(snapshot)}}
 }})
}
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
    // Release uncertainty maps to required cleanup failure; a known unavailable provider remains unavailable.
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


for(const spec of specs.filter(s=>s.name!=='releaseTemporaryHandle'))for(const method of spec.methods)for(const trigger of ['cancel','deadline'] as const){
 it('S07 '+spec.name+'.'+method+'.'+trigger+' late response',async()=>{
  vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']})
  let scenario:Scenario
  try{scenario=await spec.prepare()}catch(error){vi.useRealTimers();throw error}
  const controller=new AbortController(),entered=deferred<void>(),release=deferred<void>()
  scenario.observed.armHold({method,entered,release})
  const pending=scenario.run(scenario.provider,{signal:controller.signal})
  try{
   await entered.promise
   if(trigger==='cancel')controller.abort();else await vi.advanceTimersByTimeAsync(10000)
   await vi.advanceTimersByTimeAsync(2000)
   const result=failure(await pending,trigger==='cancel'?'CANCELLED':'TIMEOUT'),snapshot=JSON.stringify(result),count=scenario.observed.trace.length
   release.resolve();await vi.advanceTimersByTimeAsync(0)
   expect(JSON.stringify(result)).toBe(snapshot)
   expect(scenario.observed.trace.slice(count).every(call=>['release','reconcile'].includes(call.method))).toBe(true)
  }finally{
   release.resolve();await vi.advanceTimersByTimeAsync(32000);await Promise.allSettled([pending]);vi.useRealTimers();await scenario.cleanup()
  }
 })
}
for(const mode of modes)for(const method of ['begin','write','finalise'] as const)for(const kind of applicable(method)){
 it('S08 decrypt '+mode.profile+'.'+method+'.'+kind,async()=>{
  const provider=await binding(mode.profile),req={...request(mode.profile),provider},original=stagingFixture(),stage=stagingFixture()
  const encrypted=value(await api.encrypt({...req,content:stream(9,3),protection:mode.protection,staging:original.port}))
  if(encrypted.kind!=='stream-result')throw Error('Expected staged envelope')
  const wire=original.completed.get(encrypted.reference)!
  const observed=instrument(stage.port,{fault:{method,kind}})
  try{
   const result=await api.decrypt({...req,envelope:{kind:'stream',length:wire.length,chunks:(async function*(){yield wire})()},recovery:mode.recovery,staging:observed.port})
   expect(observed.injected).toBe(1)
   const code=kind==='throws'||kind==='rejects'||kind==='contradiction'?'INTERNAL_FAILURE':kind==='unavailable'?'STAGING_FAILED':mapping[kind]
   failure(result,code);expect(stage.completed.size).toBe(0)
  }finally{stage.clear();original.clear()}
 })
}
