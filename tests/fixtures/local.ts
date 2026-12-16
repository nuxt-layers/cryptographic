import { createSecretKey, generateKeyPairSync, randomBytes, type KeyObject } from 'node:crypto'
import { createInProcessBinding } from '@nuxt-layers/cryptographic'
import type { LocalKeyAccess, KeyRef, PortResult, KeyProvider, Request } from '@nuxt-layers/cryptographic'
import { request } from './requests.js'
import { value } from '../support/assertions.js'
const ok = <T>(value:T):PortResult<T>=>({status:'success',value})
export function localAccess():LocalKeyAccess {
  const symmetric = new Map<string,object>([['k',createSecretKey(Uint8Array.from({length:32},(_,i)=>i+32))],['d',createSecretKey(Uint8Array.from({length:32},(_,i)=>i+64))],['w',createSecretKey(Uint8Array.from({length:32},(_,i)=>i+128))]])
  const pairs = new Map<string,{publicKey:KeyObject,privateKey:KeyObject}>()
  let serial=0
  const noncePrefix=randomBytes(8)
  return {namespace:'n', async resolve(_call,ref:KeyRef) {
    if(ref.namespace!=='n'||ref.version!=='1') return {status:'failure',reason:'missing-key'}
    let key:object|undefined
    if(ref.role==='data'&&ref.id==='d'||ref.role==='wrapping'&&['k','w'].includes(ref.id)) key=symmetric.get(ref.id)
    else if((ref.role==='recipient-public'||ref.role==='recipient-private')&&/^r(?:[1-9]|[12][0-9]|3[0-2])$/.test(ref.id)||(ref.role==='signing-private'||ref.role==='verification-public')&&ref.id==='s') {
      const algorithm=ref.role.startsWith('recipient')?'ml-kem-768':'ml-dsa-65'
      if(!pairs.has(ref.id)) pairs.set(ref.id,generateKeyPairSync(algorithm))
      const pair=pairs.get(ref.id)!
      key=ref.role.endsWith('public')?pair.publicKey:pair.privateKey
    }
    if(!key)return {status:'failure',reason:'missing-key'}
    return ok({actualKeyIdentity:ref.id,wireIdentifier:new TextEncoder().encode(ref.id),key})
  }, async reserve(_call,identity,bytes) {
    const nonce=new Uint8Array(12);nonce.set(noncePrefix);new DataView(nonce.buffer).setUint32(8,++serial)
    return ok({reference:'reservation-'+serial,nonce,actualKeyIdentity:identity,bytes})
  },async reconcile(){return ok('confirmed' as const)}}
}
export async function binding(profile:string,access=localAccess(),req:Request=request(profile)):Promise<KeyProvider>{
  return value(await createInProcessBinding({access,request:req}))
}

