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
  expect(result.secondary.length).toBeLessThanOrEqual(128)
  expect(result.effects.length).toBeLessThanOrEqual(256)
  return result
}
export function invalid(result: Verification) {
  expect(result).toMatchObject({ contractVersion:1, status:'invalid', error:{inputCode:'VERIFICATION_FAILED',outcome:'failed'} })
  expect(result).not.toHaveProperty('value')
}
export function hex(bytes: Uint8Array) { return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('') }
export function unhex(s: string) { if (!/^(?:[0-9a-f]{2})*$/.test(s)) throw Error('Invalid fixture hex'); return Uint8Array.from(s.match(/../g) ?? [], x=>parseInt(x,16)) }
export function flip(bytes: Uint8Array, at = bytes.length-1) { const copy=bytes.slice(); copy[at] ^= 1; return copy }

