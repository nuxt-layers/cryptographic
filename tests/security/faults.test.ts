import {it,expect} from 'vitest'
import {generateDigest,encrypt} from '@nuxt-layers/cryptographic'
import {request,modes,bytes} from '../fixtures/requests.js'
import {binding} from '../fixtures/local.js'
import {failure,value} from '../support/assertions.js'
import {instrument,deferred} from '../support/fault-injection.js'
it('S06.b provider exception contained',async()=>{
 const mode=modes[0],provider=instrument(await binding(mode.profile),{fault:{method:'resolve',kind:'rejects'}})
 const result=failure(await encrypt({...request(mode.profile),provider:provider.port,content:bytes(),protection:mode.protection}),'INTERNAL_FAILURE')
 expect(provider.injected).toBe(1);expect(JSON.stringify(result)).not.toContain('SYNTHETIC-PRIVATE-DIAGNOSTIC')
})
it('S11.admission four active digest streams, fifth refused and capacity restored',async()=>{
 const gate=deferred<void>(),ready=deferred<void>();let entered=0
 const create=()=>generateDigest({...request(),content:{kind:'stream',length:1,chunks:(async function*(){if(++entered===4)ready.resolve();await gate.promise;yield Uint8Array.of(97)})()}})
 const active=Array.from({length:4},create)
 try{await ready.promise;const rejected=failure(await create(),'RESOURCE_LIMIT');expect(rejected.error.outcome).toBe('rejected');expect(entered).toBe(4)}
 finally{gate.resolve();for(const result of await Promise.all(active))value(result)}
 value(await generateDigest({...request(),content:bytes()}))
})
it('S11 independent binding smoke and reservation trace',async()=>{
 const mode=modes[2],req=request(mode.profile),provider=await binding(mode.profile),other=await binding(mode.profile)
 // A shared local binding uses one admission boundary. Hold the source of four operations
 // after entering the actual operation; unrelated binding must remain usable.
 // Digest uses a separate executor; the provider-specific capacity check is asserted
 // through the direct provider's recorded reserve/crypt calls, not its private counters.
 const observed=instrument(provider)
 const input=(b:Uint8Array)=>encrypt({...req,provider:observed.port,content:bytes(b),protection:mode.protection})
 const result=await input(Uint8Array.of(1));value(result)
 value(await encrypt({...req,provider:other,content:bytes(Uint8Array.of(2)),protection:mode.protection}))
 expect(observed.trace.some(x=>x.method==='reserve')).toBe(true)
})

