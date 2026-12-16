import {it,expect} from 'vitest'
import {createCipheriv,createDecipheriv,hkdfSync} from 'node:crypto'
import {ml_kem768} from '@noble/post-quantum/ml-kem.js'
import {ml_dsa65} from '@noble/post-quantum/ml-dsa.js'
import {readFixture} from '../fixtures/reference.js'
import {hex,unhex,flip} from '../support/assertions.js'
// Primitive controls are evidence for the selected reference mechanisms, not tests of a
// new public raw-cipher API. Package wire-level tests establish integration separately.
it('K02 AES-256-GCM known-answer, negative tag',()=>{
 const key=new Uint8Array(32),nonce=new Uint8Array(12),plain=new Uint8Array(16)
 const cipher=createCipheriv('aes-256-gcm',key,nonce);const ct=Buffer.concat([cipher.update(plain),cipher.final()]);const tag=cipher.getAuthTag()
 expect(hex(ct)).toBe('cea7403d4d606b6e074ec5d3baf39d18');expect(hex(tag)).toBe('d0d1c8a799996bf0265b98b5d48ab919')
 const decipher=createDecipheriv('aes-256-gcm',key,nonce);decipher.setAuthTag(flip(tag));decipher.update(ct);expect(()=>decipher.final()).toThrow()
})
it('K03 RFC 3394 section 4.6 and RFC 5869 A.1',()=>{
 const key=unhex('000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f')
 const material=unhex('00112233445566778899aabbccddeeff000102030405060708090a0b0c0d0e0f')
 const cipher=createCipheriv('id-aes256-wrap',key,unhex('a6a6a6a6a6a6a6a6'))
 const wrapped=Buffer.concat([cipher.update(material),cipher.final()])
 expect(hex(wrapped)).toBe('28c9f404c4b810f4cbccb35cfb87f8263f5786e2d80ed326cbc7f0e71a99f43bfb988b9b7a02dd21')
 const result=new Uint8Array(hkdfSync('sha256',new Uint8Array(22).fill(0x0b),unhex('000102030405060708090a0b0c'),unhex('f0f1f2f3f4f5f6f7f8f9'),42))
 expect(hex(result)).toBe('3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865')
})
it.each([1,2])('K04 independent ML-KEM primitive reference recipient %s',i=>{
 const pair=ml_kem768.keygen(new Uint8Array(64).fill(i))
 const ct=readFixture('r'+i,'kem_ciphertext'),expected=readFixture('r'+i,'shared_secret')
 expect(ml_kem768.decapsulate(ct,pair.secretKey)).toEqual(expected)
 expect(ml_kem768.decapsulate(flip(ct),pair.secretKey)).not.toEqual(expected)
})
it('K05 independent ML-DSA primitive verifies OpenSSL reference',()=>{
 const keys=ml_dsa65.keygen(new Uint8Array(32).fill(8)),profile='cms-mldsa65-v1'
 const attrs=readFixture(profile,'signed_attributes'),signature=readFixture(profile,'signature')
 expect(ml_dsa65.verify(signature,attrs,keys.publicKey)).toBe(true)
 expect(ml_dsa65.verify(signature,flip(attrs),keys.publicKey)).toBe(false)
})

