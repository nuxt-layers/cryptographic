import { expect } from 'vitest'
import type { Result, Verification, ErrorCode } from '@nuxt-layers/cryptographic'
export function value<T>(result: Result<T>): T
export function value(result: Verification): 'valid'
export function value(result: Result<unknown> | Verification): unknown {
  expect(result.contractVersion).toBe(1)
  expect(result.status, JSON.stringify(result)).toBe('success')
  expect(result).not.toHaveProperty('error')
  if (result.status !== 'success') throw new Error('Expected success')
  return result.value
}
const expectedDefinitions = {
 INVALID_INPUT:['invalid','no'],UNSUPPORTED_PROFILE:['invalid','no'],PROTECTION_REFUSED:['forbidden','no'],KEY_UNAVAILABLE:['unavailable','conditional'],VERIFICATION_FAILED:['invalid','no'],RESOURCE_LIMIT:['throttled','conditional'],PROVIDER_UNAVAILABLE:['unavailable','conditional'],STAGING_FAILED:['unavailable','conditional'],CLEANUP_UNCONFIRMED:['unavailable','unknown'],CANCELLED:['conflict','conditional'],TIMEOUT:['unavailable','conditional'],PROVIDER_OUTCOME_UNKNOWN:['unavailable','unknown'],INTERNAL_FAILURE:['internal','unknown']
} as const
function checkFact(fact:import('@nuxt-layers/cryptographic').ErrorFact){
 expect(fact).toMatchObject({schemaVersion:1,source:'cryptographic',revision:'1'})
 const expected=expectedDefinitions[fact.inputCode];expect(expected).toBeDefined();expect([fact.category,fact.retry]).toEqual(expected)
 expect(fact.code).toBe('cryptographic.'+fact.inputCode.toLowerCase());expect(fact.messageKey).toBe(fact.code)
 expect(['rejected','failed','cancelled','timed_out','uncertain','unknown']).toContain(fact.outcome)
 const allowed=['schemaVersion','source','revision','inputCode','code','category','messageKey','retry','outcome','correlation','cause'];expect(Object.keys(fact).every(k=>allowed.includes(k))).toBe(true)
 for(const token of [fact.correlation,fact.cause])if(token!==undefined)expect(token).toMatch(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/)
}
export function failure(result: Result<unknown> | Verification, code?: ErrorCode) {
  expect(result.contractVersion).toBe(1)
  expect(result.status).toBe('failure')
  expect(result).not.toHaveProperty('value')
  if (result.status !== 'failure') throw new Error('Expected failure')
  expect(result.error.source).toBe('cryptographic')
  expect(result.error.revision).toBe('1')
  expect(result.error.schemaVersion).toBe(1)
  if (code) expect(result.error.inputCode).toBe(code)
  expect(result.error.code).toBe('cryptographic.' + result.error.inputCode.toLowerCase())
  expect(result.error.messageKey).toBe(result.error.code)
  checkFact(result.error)
  for(const fact of result.secondary)checkFact(fact)
  for(const effect of result.effects){expect(['provider','staging']).toContain(effect.facility);expect(['confirmed','absent','unknown','not-applicable']).toContain(effect.state);expect(Object.keys(effect).every(k=>['facility','operation','state','reference'].includes(k))).toBe(true)}
  expect(result.secondary.length).toBeLessThanOrEqual(128)
  expect(result.effects.length).toBeLessThanOrEqual(256)
  return result
}
export function invalid(result: Verification) {
  expect(result).toMatchObject({ contractVersion:1, status:'invalid', error:{inputCode:'VERIFICATION_FAILED',outcome:'failed'} })
  expect(result).not.toHaveProperty('value')
  if(result.status!=='invalid')throw Error('Expected invalid verification')
  checkFact(result.error)
}
export function hex(bytes: Uint8Array) { return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('') }
export function unhex(s: string) { if (!/^(?:[0-9a-f]{2})*$/.test(s)) throw Error('Invalid fixture hex'); return Uint8Array.from(s.match(/../g) ?? [], x=>parseInt(x,16)) }
export function flip(bytes: Uint8Array, at = bytes.length-1) { const copy=bytes.slice(); copy[at] ^= 1; return copy }

