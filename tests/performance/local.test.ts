import {it,expect} from 'vitest'
import {performance} from 'node:perf_hooks'
import {generateDigest,verifyDigest,encrypt,decrypt,sign,verify,generateTemporaryDataKey,releaseTemporaryHandle} from '@nuxt-layers/cryptographic'
import {request,bytes,stream,modes,profiles,key} from '../fixtures/requests.js'
import {binding} from '../fixtures/local.js'
import {value} from '../support/assertions.js'
async function latency(work:()=>Promise<unknown>){for(let i=0;i<3;i++)await Promise.all(Array.from({length:4},work));const times:number[]=[];for(let i=0;i<30;i++)await Promise.all(Array.from({length:4},async()=>{const started=performance.now();await work();times.push(performance.now()-started)}));times.sort((a,b)=>a-b);expect(times[Math.ceil(times.length*.95)-1]).toBeLessThanOrEqual(250)}
it('S11 digest 1MiB p95',async()=>{const content=bytes(new Uint8Array(1048576));await latency(async()=>value(await generateDigest({...request(),content})))})
it('S12 64MiB digest throughput four concurrent',async()=>{for(let batch=0;batch<3;batch++)await Promise.all(Array.from({length:4},async()=>{const start=performance.now();value(await generateDigest({...request(),content:stream(67108864)}));const seconds=(performance.now()-start)/1000;expect(seconds).toBeLessThanOrEqual(30);expect(64/seconds).toBeGreaterThanOrEqual(4)}))})
for(const mode of modes)it('S11 encrypt '+mode.profile,async()=>{const provider=await binding(mode.profile);const content=bytes(new Uint8Array(1048576));await latency(async()=>value(await encrypt({...request(mode.profile),provider,content,protection:mode.protection})))})

