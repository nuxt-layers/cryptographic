import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash, createPrivateKey, createPublicKey } from 'node:crypto'
import { decodeValue } from '@nuxt-layers/cryptographic'
import type { LocalKeyAccess, PublicValue, ValueKind } from '@nuxt-layers/cryptographic'
import { localAccess } from './local.js'
import { unhex, value } from '../support/assertions.js'
export function fixtureDirectory(): string {
  const dir=process.env.CRYPTO_REFERENCE_FIXTURES
  if(!dir)throw Error('CRYPTO_REFERENCE_FIXTURES is required; prepare independent fixtures first')
  return dir
}
export function readFixture(name:string, field='wire') {
  return unhex(readFileSync(join(fixtureDirectory(),name+'.'+field+'.hex'),'utf8').trim())
}
export function referenceValue(name:string,profile:string,kind:ValueKind,format:string):PublicValue {
  const wire=readFixture(name)
  const expected=JSON.parse(readFileSync(new URL('../../docs/reference-vectors/expected-wire.json',import.meta.url),'utf8'))[name]
  if(!expected || expected.bytes!==wire.length || expected.sha256!==createHash('sha256').update(wire).digest('hex'))throw Error('Untrusted reference fixture '+name)
  return value(decodeValue({bytes:wire,profile,kind,format,version:1}))
}
export function referenceAccess():LocalKeyAccess {
  const access=localAccess()
  return {...access,async resolve(call,ref) {
    if(ref.namespace==='n'&&ref.version==='1'&&['r1','r2','s'].includes(ref.id)){
      const valid=ref.id==='s'?['signing-private','verification-public']:['recipient-public','recipient-private']
      if(!valid.includes(ref.role))return {status:'failure',reason:'refused'}
      const isPublic=ref.role.endsWith('public')
      const pem=readFileSync(join(fixtureDirectory(),ref.id+(isPublic?'.public.pem':'.private.pem')))
      return {status:'success',value:{actualKeyIdentity:ref.id,wireIdentifier:new TextEncoder().encode(ref.id),key:isPublic?createPublicKey(pem):createPrivateKey(pem)}}
    }
    return access.resolve(call,ref)
  }}
}

