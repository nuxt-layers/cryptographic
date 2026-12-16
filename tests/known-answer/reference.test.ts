import {it,expect} from 'vitest'
import {generateDigest,decodeValue,encodeValue} from '@nuxt-layers/cryptographic'
import type {ValueKind} from '@nuxt-layers/cryptographic'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {request,bytes} from '../fixtures/requests.js'
import {hex,value,unhex} from '../support/assertions.js'
it.each([['','e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],['abc','ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad']])('K01 published SHA256 %s',async(input,expected)=>expect(hex(value(await generateDigest({...request(),content:bytes(new TextEncoder().encode(input))})).bytes)).toBe(expected))
const cases:[string,string,ValueKind,string][]=[
 ['cms-a256gcm-kek-v1','cms-a256gcm-kek-v1','envelope','cms-der'],['cms-a256gcm-mlkem768-v1','cms-a256gcm-mlkem768-v1','envelope','cms-der'],['cose-a256gcm-direct-v1','cose-a256gcm-direct-v1','envelope','cose-encrypt0'],['cose-a256gcm-wrap-v1','cose-a256gcm-wrap-v1','wrapped-key','cose-encrypt0'],['mlkem768-kek-v1','mlkem768-kek-v1','encapsulation','jcs'],['derived-wrap','cose-a256gcm-wrap-v1','wrapped-key','cose-encrypt0'],['cms-mldsa65-v1','cms-mldsa65-v1','signature','cms-der']]
it.each(cases)('K08–K12 independent fixture %s', (name,profile,kind,format)=>{
 const directory=process.env.CRYPTO_REFERENCE_FIXTURES;if(!directory)throw Error('Reference fixtures required; see tests/README.md')
 const wire=unhex(readFileSync(join(directory,name+'.wire.hex'),'utf8').trim())
 const expected=JSON.parse(readFileSync(new URL('../../docs/reference-vectors/expected-wire.json',import.meta.url),'utf8'))[name]
 expect(wire.length).toBe(expected.bytes);expect(createHash('sha256').update(wire).digest('hex')).toBe(expected.sha256)
 const decoded=value(decodeValue({bytes:wire,profile,kind,format,version:1}))
 expect(value(encodeValue({value:decoded,format,version:1}))).toEqual(wire)
})

