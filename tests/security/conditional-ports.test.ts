import {it,expect} from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import type {Envelope,ErrorCode,KeyProvider,StagingPort,PortFailureKind,Effect} from '@nuxt-layers/cryptographic'
import {request,modes,profiles,bytes,stream,key} from '../fixtures/requests.js'
import {binding,localAccess} from '../fixtures/local.js'
import {stagingFixture} from '../fixtures/staging.js'
import {failure,value} from '../support/assertions.js'
import {instrument,mapping} from '../support/fault-injection.js'
const facts=['invalid','refused','capacity','unavailable','io','cancelled','timeout','uncertain','fault'] as const
for(const mode of modes)for(const reason of facts)it('S08 selected stream staging read '+mode.profile+' '+reason,async()=>{
 const provider=await binding(mode.profile),req={...request(mode.profile),provider},source=stagingFixture()
 const original=value(await api.encrypt({...req,content:stream(9,3),protection:mode.protection,staging:source.port}))
 if(original.kind!=='stream-result')throw Error('Expected completed stream')
 const wire=source.completed.get(original.reference)!;const newInput=()=>({kind:'stream' as const,length:wire.length,chunks:(async function*(){for(let at=0;at<wire.length;at+=3)yield wire.slice(at,at+3)})()})
 const control=stagingFixture(),controlTrace=instrument(control.port)
 try{
  value(await api.decrypt({...req,envelope:newInput(),recovery:mode.recovery,staging:controlTrace.port}))
  // Reading a staged input is conditional on the selected implementation's
  // bounded whole-message strategy, not a mandatory sequence of port calls.
  if(!controlTrace.counts.get('read')){
   expect(control.completed.size).toBeGreaterThan(0)
   return // This is positive alternative-path evidence, not read-fault coverage.
  }
  const stage=stagingFixture(),observed=instrument(stage.port,{fault:{method:'read',kind:reason}})
  try{
   const result=await api.decrypt({...req,envelope:newInput(),recovery:mode.recovery,staging:observed.port})
   expect(observed.injected).toBe(1)
   failure(result,reason==='unavailable'||reason==='io'?'STAGING_FAILED':mapping[reason])
   expect(stage.completed.size).toBe(0)
  }finally{stage.clear()}
 }finally{source.clear();control.clear()}
})
for(const mode of modes.filter(m=>m.protection.mode!=='direct'))for(const reason of ['cleanup','uncertain','unavailable','fault'] as const)it('S06 required constituent disposal '+mode.profile+' '+reason,async()=>{
 const observed=instrument(await binding(mode.profile),{fault:{method:'release',kind:reason}})
 const result=await api.encrypt({...request(mode.profile),provider:observed.port,content:bytes(),protection:mode.protection})
 expect(observed.injected).toBe(1)
 const failed=failure(result)
 expect(['CLEANUP_UNCONFIRMED','PROVIDER_UNAVAILABLE','INTERNAL_FAILURE']).toContain(failed.error.inputCode)
 // Every generated or derived handle must be disposed or qualified as unresolved,
 // but the particular cleanup order is not part of the contract.
 expect(observed.trace.some(c=>c.method==='release')).toBe(true)
})
it.each(['confirmed','absent','unknown'] as const)('S06 uncertain reservation and conditional reconciliation %s',async state=>{
 const mode=modes[2],real=await binding(mode.profile),observed=instrument(real)
 const port={...observed.port,async reserve(){return {status:'failure' as const,reason:'uncertain' as const,effect:{facility:'provider' as const,operation:'reserve',state:'unknown' as const,reference:'synthetic-reserve'}}},async reconcile(){return {status:'success' as const,value:state}}}
 const result=failure(await api.encrypt({...request(mode.profile),provider:port,content:bytes(),protection:mode.protection}),'PROVIDER_OUTCOME_UNKNOWN')
 expect(observed.trace.some(x=>x.method==='encrypt')).toBe(false)
 // Reconciliation is caller-owned; neither confirmation nor absence authorises replay.
 // A library that leaves the reference for the caller is conformant.
 expect(result.effects.some(e=>e.facility==='provider'&&e.operation==='reserve'&&e.reference==='synthetic-reserve')).toBe(true)
})
it('S04 uncertain reservation is not automatically repeated',async()=>{
 const mode=modes[2],observed=instrument(await binding(mode.profile),{fault:{method:'reserve',kind:'uncertain'}})
 const req={...request(mode.profile),provider:observed.port}
 failure(await api.encrypt({...req,content:bytes(),protection:mode.protection}),'PROVIDER_OUTCOME_UNKNOWN')
 expect(observed.counts.get('reserve')).toBe(1);expect(observed.counts.get('encrypt')??0).toBe(0)
})

