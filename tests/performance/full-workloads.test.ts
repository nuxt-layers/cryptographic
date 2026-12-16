import {it,expect} from 'vitest'
import {performance} from 'node:perf_hooks'
import {cpus,totalmem,platform,release} from 'node:os'
import {appendFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import * as api from '@nuxt-layers/cryptographic'
import type {Envelope,StreamResult,TemporaryHandle,KeyProvider,Content,Result} from '@nuxt-layers/cryptographic'
import {request,bytes,stream,modes,profiles,key} from '../fixtures/requests.js'
import {binding,localAccess} from '../fixtures/local.js'
import {fileStaging} from '../fixtures/file-staging.js'
import {value} from '../support/assertions.js'
const ONE=1048576, LARGE=64*ONE
type Work={run:()=>Promise<unknown>;after?:()=>Promise<unknown>}
function record(name:string,kind:string,observations:number[]){
 const dir=process.env.CRYPTO_PERFORMANCE_OUTPUT
 if(!dir)throw Error('CRYPTO_PERFORMANCE_OUTPUT is required for acceptance measurements')
 mkdirSync(dir,{recursive:true})
 appendFileSync(join(dir,'observations.jsonl'),JSON.stringify({name,kind,observations,node:process.version,os:platform()+' '+release(),cpu:cpus()[0]?.model,memory:totalmem(),revision:process.env.CRYPTO_SUBJECT_REVISION??(()=>{throw Error('CRYPTO_SUBJECT_REVISION required')})(),provider:'in-process',concurrency:4})+'\n')
}
async function latency(name:string,factory:()=>Promise<Work>){
 const samples:number[]=[]
 for(let batch=0;batch<33;batch++){
  const works:Work[]=[]
  try{
   for(let i=0;i<4;i++)works.push(await factory())
   await Promise.all(works.map(async w=>{const start=performance.now();await w.run();if(batch>=3)samples.push(performance.now()-start)}))
  }finally{for(const w of works)await w.after?.()}
 }
 expect(samples).toHaveLength(120)
 record(name,'latency-ms',samples)
 const sorted=[...samples].sort((a,b)=>a-b)
 expect(sorted[Math.ceil(sorted.length*.95)-1]).toBeLessThanOrEqual(250)
}
const asEnvelope=(x:unknown):Envelope=>{expect(x).toHaveProperty('kind','envelope');return x as Envelope}
const asStream=(x:unknown):StreamResult=>{expect(x).toHaveProperty('kind','stream-result');return x as StreamResult}
const payload=bytes(new Uint8Array(ONE).fill(97))
it('S11 generateDigest 1 MiB',async()=>{const req=request();await latency('generateDigest',async()=>({run:async()=>value(await api.generateDigest({...req,content:payload}))}))})
for(const mode of modes)it('S11 encrypt '+mode.profile,async()=>{const provider=await binding(mode.profile),req={...request(mode.profile),provider};await latency('encrypt-'+mode.profile,async()=>({run:async()=>value(await api.encrypt({...req,content:payload,protection:mode.protection}))}))})
it('S11 verifyDigest 1 MiB',async()=>{const req=request(),expected=value(await api.generateDigest({...req,content:payload}));await latency('verifyDigest',async()=>({run:async()=>value(await api.verifyDigest({...req,content:payload,expected}))}))})
for(const mode of modes)it('S11 decrypt '+mode.profile,async()=>{
 const provider=await binding(mode.profile),req={...request(mode.profile),provider}
 const envelope=asEnvelope(value(await api.encrypt({...req,content:payload,protection:mode.protection})))
 await latency('decrypt-'+mode.profile,async()=>({run:async()=>{const result=value(await api.decrypt({...req,envelope,recovery:mode.recovery}));expect(result).toBeInstanceOf(Uint8Array)}}))
})
it('S11 signature sign and verify 1 KiB',async()=>{
 const profile=profiles[6],provider=await binding(profile),req={...request(profile),provider},content={kind:'message',bytes:new Uint8Array(1024)} as const
 const signature=value(await api.sign({...req,content,key:key('s','signing-private')}))
 await latency('sign',async()=>({run:async()=>value(await api.sign({...req,content,key:key('s','signing-private')}))}))
 await latency('verify',async()=>({run:async()=>value(await api.verify({...req,content,signature,key:key('s','verification-public')}))}))
})
it('S11 temporary key, KEM and wrap constituent latency',async()=>{
 const provider=await binding(profiles[5]),wrapReq={...request(profiles[5]),provider},kem={...request(profiles[4]),provider},durable={kind:'durable',key:key('w','wrapping')} as const
 const releaseHandle=async(handle:TemporaryHandle|undefined,profile:string)=>{if(handle)await api.releaseTemporaryHandle({...request(profile),provider,handle})}
 await latency('generateTemporaryDataKey',async()=>{let handle:TemporaryHandle|undefined;return {run:async()=>{handle=value(await api.generateTemporaryDataKey({...wrapReq,dataPurpose:'p'}))},after:()=>releaseHandle(handle,profiles[5])}})
 await latency('encapsulate',async()=>{let handle:TemporaryHandle|undefined;return {run:async()=>{handle=value(await api.encapsulate({...kem,recipient:key('r1','recipient-public'),dataPurpose:'p'})).handle},after:()=>releaseHandle(handle,profiles[4])}})
 await latency('decapsulate',async()=>{const input=value(await api.encapsulate({...kem,recipient:key('r1','recipient-public'),dataPurpose:'p'}));let handle:TemporaryHandle|undefined;return {run:async()=>{handle=value(await api.decapsulate({...kem,recipient:key('r1','recipient-private'),encapsulation:input.encapsulation,dataPurpose:'p'}))},after:async()=>{await releaseHandle(handle,profiles[4]);await releaseHandle(input.handle,profiles[4])}}})
 await latency('wrap',async()=>{const handle=value(await api.generateTemporaryDataKey({...wrapReq,dataPurpose:'p'}));return {run:async()=>value(await api.wrap({...wrapReq,key:handle,wrapping:durable,dataPurpose:'p'})),after:()=>releaseHandle(handle,profiles[5])}})
 await latency('unwrap',async()=>{const handle=value(await api.generateTemporaryDataKey({...wrapReq,dataPurpose:'p'})),wrapped=value(await api.wrap({...wrapReq,key:handle,wrapping:durable,dataPurpose:'p'}));let recovered:TemporaryHandle|undefined;return {run:async()=>{recovered=value(await api.unwrap({...wrapReq,wrapped,wrapping:durable,dataPurpose:'p'}))},after:async()=>{await releaseHandle(recovered,profiles[5]);await releaseHandle(handle,profiles[5])}}})
})
async function throughput(name:string,factory:()=>Promise<Work>){
 const samples:number[]=[]
 for(let batch=0;batch<3;batch++){
  const works:Work[]=[]
  try{for(let i=0;i<4;i++)works.push(await factory())
   await Promise.all(works.map(async w=>{const started=performance.now();await w.run();samples.push((performance.now()-started)/1000)}))
  }finally{for(const w of works)await w.after?.()}
 }
 expect(samples).toHaveLength(12);record(name,'seconds',samples)
 for(const seconds of samples){expect(seconds).toBeLessThanOrEqual(30);expect(64/seconds).toBeGreaterThanOrEqual(4)}
}
async function digestOf(c:Content){const h=createHash('sha256');let count=0;if(c.kind==='bytes'){h.update(c.bytes);count=c.bytes.length}else for await(const chunk of c.chunks){h.update(chunk);count+=chunk.length}return {bytes:count,hex:h.digest('hex')}}
async function expectedLarge(){return digestOf(stream(LARGE))}
it('S12 generateDigest 64 MiB',async()=>{const req=request();await throughput('generateDigest-stream',async()=>({run:async()=>value(await api.generateDigest({...req,content:stream(LARGE)}))}))})
it('S12 verifyDigest 64 MiB',async()=>{const req=request(),expected=value(await api.generateDigest({...req,content:stream(LARGE)}));await throughput('verifyDigest-stream',async()=>({run:async()=>value(await api.verifyDigest({...req,content:stream(LARGE),expected}))}))})
for(const mode of modes){
 it('S12 64 MiB '+mode.profile+' encrypt and decrypt',async()=>{
  const provider=await binding(mode.profile),req={...request(mode.profile),provider},expected=await expectedLarge()
  await throughput('encrypt-stream-'+mode.profile,async()=>{
   const stage=await fileStaging();let output:StreamResult|undefined
   return {run:async()=>{output=asStream(value(await api.encrypt({...req,content:stream(LARGE),protection:mode.protection,staging:stage.port})));expect(output.outputKind).toBe('envelope')},after:async()=>{try{if(output){const recovered=asStream(value(await api.decrypt({...req,envelope:stage.completed(output.reference),recovery:mode.recovery,staging:stage.port})));expect(await digestOf(stage.completed(recovered.reference))).toEqual(expected)}}finally{await stage.clear()}}}
  })
  await throughput('decrypt-stream-'+mode.profile,async()=>{
   const stage=await fileStaging();let result:StreamResult|undefined
   try{const original=asStream(value(await api.encrypt({...req,content:stream(LARGE),protection:mode.protection,staging:stage.port})))
    return {run:async()=>{result=asStream(value(await api.decrypt({...req,envelope:stage.completed(original.reference),recovery:mode.recovery,staging:stage.port})));expect(result.outputKind).toBe('plaintext')},after:async()=>{try{if(result)expect(await digestOf(stage.completed(result.reference))).toEqual(expected)}finally{await stage.clear()}}}
   }catch(err){await stage.clear();throw err}
  })
 })
}
for(const source of modes)for(const destination of modes)it('S12 migration stream '+source.profile+' -> '+destination.profile,async()=>{
 const access=localAccess(),provider=await binding(source.profile,access),dst=await binding(destination.profile,access),srcReq={...request(source.profile),provider},dstReq={...request(destination.profile),provider:dst},expected=await expectedLarge()
 await throughput('migrate-stream-'+source.profile+'-'+destination.profile,async()=>{
  const stage=await fileStaging();let result:StreamResult|undefined
  try{const initial=asStream(value(await api.encrypt({...srcReq,content:stream(LARGE),protection:source.protection,staging:stage.port})))
   return {run:async()=>{const migrated=value(await api.migrate({source:{...srcReq,envelope:stage.completed(initial.reference),recovery:source.recovery},destination:{...dstReq,protection:destination.protection},staging:stage.port}));expect(migrated.method).toBe('reencrypt');result=asStream(migrated.replacement)},after:async()=>{try{if(result){const recovered=asStream(value(await api.decrypt({...dstReq,envelope:stage.completed(result.reference),recovery:destination.recovery,staging:stage.port})));expect(await digestOf(stage.completed(recovered.reference))).toEqual(expected)}}finally{await stage.clear()}}}
  }catch(err){await stage.clear();throw err}
 })
})

