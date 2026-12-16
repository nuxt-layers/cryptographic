import {it,expect,vi} from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import type {KeyProvider,StagingPort,Envelope,PortResult,Reservation,ProviderCapabilities,StagingSession} from '@nuxt-layers/cryptographic'
import {request,key,modes,profiles,bytes,stream} from '../fixtures/requests.js'
import {binding,localAccess} from '../fixtures/local.js'
import {stagingFixture} from '../fixtures/staging.js'
import {failure,value} from '../support/assertions.js'
import {deferred,instrument} from '../support/fault-injection.js'
it.each(['identity','bytes','nonce'] as const)('S04.a unsafe reservation %s cannot dispatch encryption',async field=>{
 const mode=modes[2],access=localAccess(),original=access.reserve!
 const changed={...access,async reserve(...args:Parameters<typeof original>){
  const result=await original(...args)
  if(result.status==='failure')return result
  const v=result.value
  const reservation:Reservation={...v,...(field==='identity'?{actualKeyIdentity:'other'}:field==='bytes'?{bytes:v.bytes+1}:{nonce:new Uint8Array(11)})}
  return {status:'success' as const,value:reservation}
 }}
 const provider=instrument(await binding(mode.profile,changed))
 const result=await api.encrypt({...request(mode.profile),provider:provider.port,protection:mode.protection,content:bytes()})
 failure(result);expect(provider.trace.some(x=>x.method==='encrypt')).toBe(false)
})
it.each(['capacity','uncertain'] as const)('S04.b exhausted or uncertain reservation %s',async reason=>{
 const mode=modes[2],provider=instrument(await binding(mode.profile),{fault:{method:'reserve',kind:reason}})
 const result=failure(await api.encrypt({...request(mode.profile),provider:provider.port,protection:mode.protection,content:bytes()}),reason==='capacity'?'RESOURCE_LIMIT':'PROVIDER_OUTCOME_UNKNOWN')
 expect(provider.trace.filter(x=>x.method==='reserve')).toHaveLength(1)
 expect(provider.trace.some(x=>x.method==='encrypt')).toBe(false)
 if(reason==='uncertain')expect(result.effects.some(e=>e.state==='unknown')).toBe(true)
})
it('S03 provider cannot meet non-exportable requirement',async()=>{
 const mode=modes[2],real=await binding(mode.profile),capabilities=real.capabilities.bind(real)
 const provider=new Proxy(Object.create(null) as KeyProvider,{get(_target,p){
  if(p==='capabilities')return async (...args:Parameters<typeof capabilities>)=>{const r=await capabilities(...args);return r.status==='success'?{status:'success',value:{...r.value,nonExportable:false}}:r}
  const v=Reflect.get(real,p,real);return typeof v==='function'?v.bind(real):v
 }})
 const req=request(mode.profile)
 failure(await api.encrypt({...req,provider,policy:{...req.policy,nonExportableRequired:true},content:bytes(),protection:mode.protection}),'PROTECTION_REFUSED')
})
it.each(['session','kind','length','offset','count'] as const)('C13 wrong staging acknowledgement %s',async field=>{
 const mode=modes[2],provider=await binding(mode.profile),stage=stagingFixture()
 const changed:StagingPort={...stage.port,
  async write(...args){const result=await stage.port.write(...args);if(result.status==='failure')return result;return {status:'success',value:{...result.value,...(field==='offset'?{offset:result.value.offset+1}:field==='count'?{length:result.value.length+1}:{})}}},
  async finalise(...args){const result=await stage.port.finalise(...args);if(result.status==='failure')return result;const v=result.value
   return {status:'success',value:{session:field==='session'?{} as StagingSession:v.session,result:{...v.result,...(field==='kind'?{outputKind:v.result.outputKind==='envelope'?'plaintext' as const:'envelope' as const}:field==='length'?{length:v.result.length+1}:{})}}}
  }}
 try{failure(await api.encrypt({...request(mode.profile),provider,content:stream(9,3),protection:mode.protection,staging:changed}),'INTERNAL_FAILURE');expect(stage.completed.size).toBe(0)}
 finally{stage.clear()}
})
it.each(['cleanup','uncertain','unavailable'] as const)('S08 invalidation %s retains primary stage failure',async kind=>{
 const mode=modes[2],provider=await binding(mode.profile),stage=stagingFixture()
 const write=instrument(stage.port,{fault:{method:'write',kind:'io'}}),invalidate=instrument(write.port,{fault:{method:'invalidate',kind}})
 try{
  const result=failure(await api.encrypt({...request(mode.profile),provider,content:stream(9,3),protection:mode.protection,staging:invalidate.port}),'STAGING_FAILED')
  expect(write.injected).toBe(1);expect(invalidate.injected).toBe(1)
  expect(result.secondary.some(x=>x.inputCode==='CLEANUP_UNCONFIRMED')).toBe(true)
  expect(stage.completed.size).toBe(0)
 }finally{stage.clear()}
})
it('S07 finalisation acknowledgement delayed beyond cancellation is not success',async()=>{
 const mode=modes[2],provider=await binding(mode.profile),stage=stagingFixture(),controller=new AbortController(),entered=deferred<void>(),release=deferred<void>()
 const observed=instrument(stage.port,{hold:{method:'finalise',entered,release}})
 vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']})
 const pending=api.encrypt({...request(mode.profile),provider,controls:{signal:controller.signal},content:stream(9,3),protection:mode.protection,staging:observed.port})
 try{
  await entered.promise;controller.abort();await vi.advanceTimersByTimeAsync(2000)
  const result=failure(await pending,'CANCELLED'),snapshot=JSON.stringify(result)
  release.resolve();await vi.advanceTimersByTimeAsync(0);expect(JSON.stringify(result)).toBe(snapshot)
 }finally{release.resolve();await vi.advanceTimersByTimeAsync(32000);await Promise.allSettled([pending]);vi.useRealTimers();stage.clear()}
})
it('S06.precedence malformed control wins over unknown profile and denial',async()=>{
 const req=request('unknown',{authority:{check:async()=>false}})
 failure(await api.generateDigest({...req,controls:{limits:{bytes:-1}},content:bytes()}),'INVALID_INPUT')
})
it.each([
 {scope:'tenant',tenant:'t'},
 {scope:'public',tenant:'t'},
 {scope:'group',tenant:'t',group:'g'},
 {scope:'personal',tenant:'t',group:'g'},
 {scope:'group',group:'g'}
] as const)('S01 ownership and context binding %#',async input=>{
 const mode=modes[2],context={...request().context,...input},ownership='tenant' in input?'tenant' as const:'installation' as const
 const req=request(mode.profile,{context,ownership}),provider=await binding(mode.profile,localAccess(),req),dataKey=key('d','data',context)
 const original=value(await api.encrypt({...req,provider,content:bytes(),protection:{mode:'direct',dataKey}})) as Envelope
 expect(value(await api.decrypt({...req,provider,envelope:original,recovery:{mode:'direct',dataKey}}))).toEqual(new TextEncoder().encode('abc'))
 const changed={...context,resource:'different'}
 failure(await api.decrypt({...req,context:changed,provider,envelope:original,recovery:{mode:'direct',dataKey}}),'PROTECTION_REFUSED')
})

