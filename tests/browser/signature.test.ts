import {it,expect} from 'vitest'
import {ml_dsa65} from '@noble/post-quantum/ml-dsa.js'
import {decodeValue,verify} from '@nuxt-layers/cryptographic'
import type {KeyProvider,KeyAccess,PortResult,Signature} from '@nuxt-layers/cryptographic'
import {request,key,abc,profiles} from '../fixtures/requests.js'
import {value,failure,invalid,unhex,flip} from '../support/assertions.js'
declare const __CRYPTO_BROWSER_FIXTURE__: {wire:string,publicKey:string,wrongPublicKey:string}|null
// A real independent primitive; all package orchestration and CMS processing remain under test.
function publicProvider(publicKey:Uint8Array):KeyProvider{
 const access={} as KeyAccess
 const unsupported=async():Promise<PortResult<never>>=>({status:'failure',reason:'unsupported'})
 return {contractVersion:1,
  async capabilities(){return {status:'success',value:{contractVersion:1,namespace:'n',revision:'1',profiles:[{id:profiles[6],operations:['verify']}],nonExportable:true,durableReservations:false,maxConcurrency:4,maxCallMs:10000}}},
  async resolve(_call,reference){if(reference.role!=='verification-public'||reference.id!=='s'||reference.version!=='1'||reference.namespace!=='n')return {status:'failure',reason:'refused'};return {status:'success',value:{reference,actualKeyIdentity:'s',wireIdentifier:new TextEncoder().encode('s'),access}}},
  async verify(_call,operand,message,signature){if(operand!==access)return {status:'failure',reason:'refused'};return {status:'success',value:ml_dsa65.verify(signature,message,publicKey)?'valid':'invalid'}},
  generate:unsupported,reserve:unsupported,encapsulate:unsupported,decapsulate:unsupported,wrapCms:unsupported,unwrapCms:unsupported,wrapCose:unsupported,unwrapCose:unsupported,encrypt:unsupported,decrypt:unsupported,sign:unsupported,release:unsupported,reconcile:unsupported,
 }
}
it('C09 K12 C01.engines real public-only ML-DSA verification',async()=>{
 if(!__CRYPTO_BROWSER_FIXTURE__)throw Error('Prepare CRYPTO_REFERENCE_FIXTURES/browser-public.json')
 expect(globalThis.isSecureContext).toBe(true)
 const publicKey=unhex(__CRYPTO_BROWSER_FIXTURE__.publicKey),wire=unhex(__CRYPTO_BROWSER_FIXTURE__.wire)
 expect(publicKey.length).toBe(1952)
 const signature=value(decodeValue({bytes:wire,kind:'signature',profile:profiles[6],format:'cms-der',version:1})) as Signature
 const input={...request(profiles[6]),provider:publicProvider(publicKey),content:{kind:'message',bytes:abc()} as const,key:key('s','verification-public'),signature}
 expect(value(await verify(input))).toBe('valid')
 invalid(await verify({...input,content:{kind:'message',bytes:flip(abc())}}))
 invalid(await verify({...input,provider:publicProvider(unhex(__CRYPTO_BROWSER_FIXTURE__.wrongPublicKey))}))
 const malformed=await verify({...input,signature:{...signature,bytes:wire.slice(0,-1)}})
 expect(failure(malformed)).toHaveProperty('verification','indeterminate')
})

