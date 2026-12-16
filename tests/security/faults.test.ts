import {it,expect,vi} from 'vitest'
import {encrypt,generateDigest} from '@nuxt-layers/cryptographic'
import type {KeyProvider,PortFailureKind,ErrorCode} from '@nuxt-layers/cryptographic'
import {request,modes,bytes} from '../fixtures/requests.js'
import {binding} from '../fixtures/local.js'
import {failure} from '../support/assertions.js'
const cases:[PortFailureKind,ErrorCode][]=[['invalid','INVALID_INPUT'],['unsupported','UNSUPPORTED_PROFILE'],['refused','PROTECTION_REFUSED'],['missing-key','KEY_UNAVAILABLE'],['capacity','RESOURCE_LIMIT'],['unavailable','PROVIDER_UNAVAILABLE'],['cancelled','CANCELLED'],['timeout','TIMEOUT'],['uncertain','PROVIDER_OUTCOME_UNKNOWN'],['fault','INTERNAL_FAILURE']]
it.each(cases)('S06 resolve fact %s -> %s',async(reason,code)=>{
 const mode=modes[0],real=await binding(mode.profile),resolve=vi.fn(async()=>({status:'failure' as const,reason})),dispatch=vi.spyOn(real,'encrypt')
 const provider:KeyProvider={...real,resolve}
 try{failure(await encrypt({...request(mode.profile),provider,content:bytes(),protection:mode.protection}),code);expect(resolve).toHaveBeenCalled();expect(dispatch).not.toHaveBeenCalled()}finally{dispatch.mockRestore()}
})
it('S06.b provider exception contained',async()=>{const mode=modes[0],provider=await binding(mode.profile);const spy=vi.spyOn(provider,'resolve').mockRejectedValue(new Error('SECRET-DO-NOT-LEAK'));try{const result=failure(await encrypt({...request(mode.profile),provider,content:bytes(),protection:mode.protection}),'INTERNAL_FAILURE');expect(JSON.stringify(result)).not.toContain('SECRET-DO-NOT-LEAK')}finally{spy.mockRestore()}})
it('S11.admission four active, fifth refused',async()=>{
 let release!:()=>void;const gate=new Promise<void>(r=>{release=r});let entered=0;let ready!:()=>void;const allEntered=new Promise<void>(r=>{ready=r})
 const create=()=>generateDigest({...request(),content:{kind:'stream',length:1,chunks:(async function*(){if(++entered===4)ready();await gate;yield Uint8Array.of(97)})()}})
 const active=Array.from({length:4},create)
 try{await allEntered;failure(await create(),'RESOURCE_LIMIT');expect(entered).toBe(4)}finally{release();await Promise.allSettled(active)}
})

