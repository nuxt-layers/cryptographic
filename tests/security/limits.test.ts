import {it,expect} from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import type {Controls,Context,Envelope,Limits,Request} from '@nuxt-layers/cryptographic'
import {request,bytes,stream,modes,profiles,key} from '../fixtures/requests.js'
import {binding} from '../fixtures/local.js'
import {failure,value} from '../support/assertions.js'
import {instrument} from '../support/fault-injection.js'
const maximum=1048576
const direct=modes[2]
const allFixed=['concurrency','handles','handleLifetimeMs','digestBufferBytes','protectedBufferBytes','gcmFreshInvocations','gcmReusedInvocations','gcmReusedPlaintextBytes','cleanupDeadlineMs','secondaryFacts','effectFacts'] as const
for(const name of allFixed)it('S13.controls non-adjustable '+name,async()=>{
 const controls={limits:{[name]:1}} as Controls
 failure(await api.generateDigest({...request(),content:bytes(),controls}),'INVALID_INPUT')
})
it.each(['bytes','streamBytes','metadataBytes','recipients','frames','contextBytes','keyReferenceBytes','recipientEntryBytes','chunkBytes','signatureBytes','messageBytes','wireOverheadBytes','deadlineMs','providerDeadlineMs'] as const)('S13.controls cannot relax %s',async name=>{
 const controls={limits:{[name]:api.LIMITS[name]+1}} as Controls
 failure(await api.generateDigest({...request(),content:bytes(),controls}),'INVALID_INPUT')
})
it.each([0,1,127,128,129])('S01 identifier length %s',async n=>{
 const req=request(),context={...req.context,resource:'a'.repeat(n)}
 const result=await api.generateDigest({...req,context,content:bytes()})
 if(n===0||n>128)failure(result,'INVALID_INPUT');else value(result)
})
it.each(['_a',' a','/a','é','a b','a/b'])('S01 invalid identifier %s',async resource=>{
 const req=request();failure(await api.generateDigest({...req,context:{...req.context,resource},content:bytes()}),'INVALID_INPUT')
})
it('S01 additional context absent and present-empty remain distinct on keyed values',async()=>{
 const provider=await binding(direct.profile),req=request(direct.profile),dataKey=key('d','data')
 const original=value(await api.encrypt({...req,provider,content:bytes(),protection:{mode:'direct',dataKey}})) as Envelope
 failure(await api.decrypt({...req,context:{...req.context,additionalContext:new Uint8Array()},provider,envelope:original,recovery:{mode:'direct',dataKey}}),'PROTECTION_REFUSED')
})
for(const [name,bound] of [['bytes',3],['streamBytes',3],['chunkBytes',3]] as const)it('S13 tight '+name+' valid maximum and one excess',async()=>{
 const req=request(),controls={limits:{[name]:bound}}
 const input=(n:number)=>name==='bytes'?bytes(new Uint8Array(n)):stream(n,n||1)
 value(await api.generateDigest({...req,controls,content:input(bound)}))
 failure(await api.generateDigest({...req,controls,content:input(bound+1)}))
})
it('S13 exact canonical context length boundary, not raw additional byte length',async()=>{
 // Context uses ASCII-only identifiers and base64url additionalContext. Compute
 // fixture length from the independent canonical JSON definition.
 const req=request(),base={installation:'i',purpose:'p',resource:'r',scope:'platform',source:'s'}
 const encode=(n:number)=>Buffer.byteLength(JSON.stringify({additionalContext:Buffer.alloc(n).toString('base64url'),...base}),'utf8')
 let n=0;while(encode(n+1)<=16384)n++
 const provider=await binding(direct.profile),observed=instrument(provider)
 const create=(count:number)=>api.encrypt({...request(direct.profile,{context:{...req.context,additionalContext:new Uint8Array(count)}}),provider:observed.port,protection:direct.protection,content:bytes()})
 value(await create(n));const before=observed.trace.filter(x=>x.method==='encrypt').length
 failure(await create(n+1),'INVALID_INPUT');expect(observed.trace.filter(x=>x.method==='encrypt')).toHaveLength(before)
})
it('S13 exact signature message maximum and excess',async()=>{
 const profile=profiles[6],provider=instrument(await binding(profile)),req={...request(profile),provider:provider.port},signingKey=key('s','signing-private')
 value(await api.sign({...req,key:signingKey,content:{kind:'message',bytes:new Uint8Array(maximum)}}))
 const before=provider.trace.filter(c=>c.method==='sign').length
 failure(await api.sign({...req,key:signingKey,content:{kind:'message',bytes:new Uint8Array(maximum+1)}}),'INVALID_INPUT')
 expect(provider.trace.filter(c=>c.method==='sign')).toHaveLength(before)
})
it('S13 lower recipient count refuses incomplete recovery set',async()=>{
 const profile=profiles[2],provider=instrument(await binding(profile))
 failure(await api.encrypt({...request(profile),provider:provider.port,controls:{limits:{recipients:1}},content:bytes(),protection:{mode:'recipient',recipients:[key('r1','recipient-public'),key('r2','recipient-public')]}}))
 expect(provider.trace.some(c=>c.method==='encrypt')).toBe(false)
})
it('S13 published profile ceilings are complete and never exceed global limits',()=>{
 const profiles=value(api.discoverProfiles())
 for(const profile of profiles){
  expect(Object.keys(profile.limits).sort()).toEqual(Object.keys(api.LIMITS).sort())
  for(const k of Object.keys(api.LIMITS) as (keyof Limits)[]){
   expect(Number.isSafeInteger(profile.limits[k])).toBe(true);expect(profile.limits[k]).toBeGreaterThanOrEqual(0);expect(profile.limits[k]).toBeLessThanOrEqual(api.LIMITS[k])
  }
 }
})

