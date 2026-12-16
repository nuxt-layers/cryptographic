import {it,expect,vi} from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import type {TemporaryHandle,Envelope,KeyProvider} from '@nuxt-layers/cryptographic'
import {request,modes,profiles,bytes,key,stream} from '../fixtures/requests.js'
import {binding} from '../fixtures/local.js'
import {stagingFixture} from '../fixtures/staging.js'
import {failure,value} from '../support/assertions.js'
import {deferred,instrument} from '../support/fault-injection.js'
async function clock<T>(work:()=>Promise<T>):Promise<T>{
 vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']})
 try{return await work()}finally{vi.useRealTimers()}
}
it('S05 expiry is monotonic and cannot be renewed',async()=>clock(async()=>{
 const profile=profiles[5],provider=await binding(profile),req={...request(profile),provider},wrapping={kind:'durable',key:key('w','wrapping')} as const
 const handle=value(await api.generateTemporaryDataKey({...req,dataPurpose:'p'}))
 try{
  await vi.advanceTimersByTimeAsync(59000)
  value(await api.wrap({...req,key:handle,wrapping,dataPurpose:'p'}))
  await vi.advanceTimersByTimeAsync(1000)
  failure(await api.wrap({...req,key:handle,wrapping,dataPurpose:'p'}),'PROTECTION_REFUSED')
 }finally{await api.releaseTemporaryHandle({...req,handle})}
}))
for(const method of ['capabilities','resolve','reserve','encrypt'] as const)for(const trigger of ['cancel','timeout'] as const){
 it('S07 direct '+method+' '+trigger+' late completion',async()=>clock(async()=>{
  const mode=modes[2],provider=await binding(mode.profile),abort=new AbortController(),entered=deferred<void>(),release=deferred<void>()
  const observed=instrument(provider,{hold:{method,entered,release}})
  const pending=api.encrypt({...request(mode.profile),provider:observed.port,controls:{signal:abort.signal},protection:mode.protection,content:bytes()})
  try{
   await entered.promise
   if(trigger==='cancel')abort.abort();else await vi.advanceTimersByTimeAsync(10000)
   // Allow bounded cleanup to elapse without accepting the late protected result.
   await vi.advanceTimersByTimeAsync(2000)
   const result=failure(await pending,trigger==='cancel'?'CANCELLED':'TIMEOUT')
   const before=JSON.stringify(result),traceLength=observed.trace.length
   release.resolve();await vi.advanceTimersByTimeAsync(0)
   expect(JSON.stringify(result)).toBe(before)
   const subsequent=observed.trace.slice(traceLength)
   expect(subsequent.every(call=>['release','reconcile'].includes(call.method))).toBe(true)
  }finally{release.resolve();await vi.advanceTimersByTimeAsync(32000);await Promise.allSettled([pending])}
 }))
}
it('S07 whole-operation deadline covers a pending stream source',async()=>clock(async()=>{
 const entered=deferred<void>(),release=deferred<void>()
 const pending=api.generateDigest({...request(),content:{kind:'stream',length:1,chunks:(async function*(){entered.resolve();await release.promise;yield Uint8Array.of(1)})()}})
 try{await entered.promise;await vi.advanceTimersByTimeAsync(32000);failure(await pending,'TIMEOUT')}
 finally{release.resolve();await vi.advanceTimersByTimeAsync(0);await Promise.allSettled([pending])}
}))
it('S07.cleanup failed operation cannot wait indefinitely for invalidation',async()=>clock(async()=>{
 const mode=modes[2],provider=await binding(mode.profile),stage=stagingFixture(),entered=deferred<void>(),release=deferred<void>()
 const write=instrument(stage.port,{fault:{method:'write',kind:'io'}})
 const observed=instrument(write.port,{hold:{method:'invalidate',entered,release}})
 const pending=api.encrypt({...request(mode.profile),provider,protection:mode.protection,content:stream(9,3),staging:observed.port})
 try{
  await entered.promise
  await vi.advanceTimersByTimeAsync(2000)
  const result=failure(await pending,'STAGING_FAILED')
  expect(result.secondary.some(f=>f.inputCode==='CLEANUP_UNCONFIRMED')).toBe(true)
  expect(result.effects.some(e=>e.state==='unknown')).toBe(true)
  expect(stage.completed.size).toBe(0)
 }finally{release.resolve();await vi.advanceTimersByTimeAsync(0);await Promise.allSettled([pending]);stage.clear()}
}))
it('S07 cancellation after confirmed success does not alter result',async()=>{
 const controller=new AbortController(),result=await api.generateDigest({...request(),content:bytes(),controls:{signal:controller.signal}})
 value(result);const before=JSON.stringify(result);controller.abort();expect(JSON.stringify(result)).toBe(before)
})
it('C13 no success on mismatched staging finalisation acknowledgement',async()=>{
 const mode=modes[2],provider=await binding(mode.profile),stage=stagingFixture()
 const original=stage.port.finalise.bind(stage.port)
 const stagePort={...stage.port,async finalise(...args:Parameters<typeof original>){const result=await original(...args);if(result.status==='failure')return result;return {status:'success' as const,value:{...result.value,result:{...result.value.result,length:result.value.result.length+1}}}}}
 try{failure(await api.encrypt({...request(mode.profile),provider,content:stream(3),protection:mode.protection,staging:stagePort}),'INTERNAL_FAILURE')}
 finally{stage.clear()}
})


it('S07 exact tightened operation deadline before and at boundary',async()=>clock(async()=>{
 const entered=deferred<void>(),release=deferred<void>()
 let settled=false
 const pending=api.generateDigest({...request(),controls:{limits:{deadlineMs:100}},content:{kind:'stream',length:1,chunks:(async function*(){entered.resolve();await release.promise;yield Uint8Array.of(1)})()}})
 void pending.then(()=>{settled=true},()=>{settled=true})
 try{
  await entered.promise;await vi.advanceTimersByTimeAsync(99);expect(settled).toBe(false)
  await vi.advanceTimersByTimeAsync(1);await vi.advanceTimersByTimeAsync(2000)
  const result=failure(await pending,'TIMEOUT');expect(result.error.outcome).toBe('timed_out')
 }finally{release.resolve();await vi.advanceTimersByTimeAsync(0);await Promise.allSettled([pending])}
}))
it('S07 accepted cancellation remains primary over later deadline',async()=>clock(async()=>{
 const entered=deferred<void>(),release=deferred<void>(),controller=new AbortController()
 const pending=api.generateDigest({...request(),controls:{limits:{deadlineMs:100},signal:controller.signal},content:{kind:'stream',length:1,chunks:(async function*(){entered.resolve();await release.promise;yield Uint8Array.of(1)})()}})
 try{await entered.promise;await vi.advanceTimersByTimeAsync(99);controller.abort();await vi.advanceTimersByTimeAsync(2001);failure(await pending,'CANCELLED')}
 finally{release.resolve();await vi.advanceTimersByTimeAsync(0);await Promise.allSettled([pending])}
}))
