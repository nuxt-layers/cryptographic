import {it,expect} from 'vitest'
import {Ajv2020} from 'ajv/dist/2020.js'
import type {AnySchemaObject} from 'ajv'
import * as api from '@nuxt-layers/cryptographic'
import type {SchemaName,PublicValue} from '@nuxt-layers/cryptographic'
import {referenceValue} from '../fixtures/reference.js'
import {request,bytes,profiles} from '../fixtures/requests.js'
import {value,failure,hex} from '../support/assertions.js'
const base='https://github.com/nuxt-layers/cryptographic/schema/1/'
function projection(input:unknown):unknown{
 if(input instanceof Uint8Array)return Buffer.from(input).toString('base64url')
 if(Array.isArray(input))return input.map(projection)
 if(input&&typeof input==='object'){
  const object=input as Record<string,unknown>,result=Object.fromEntries(Object.entries(object).map(([k,v])=>[k,projection(v)]))
  if(object.kind==='digest'&&object.bytes instanceof Uint8Array)result.bytes=hex(object.bytes)
  return result
 }
 return input
}
function validator(){
 const ajv=new Ajv2020({strict:false,validateFormats:false,allErrors:true})
 for(const schema of Object.values(api.PUBLIC_SCHEMAS.definitions))ajv.addSchema(schema as AnySchemaObject)
 return ajv
}
function assertFrozen(obj:unknown,seen=new Set<object>()){
 if(!obj||typeof obj!=='object'||seen.has(obj))return
 seen.add(obj);expect(Object.isFrozen(obj)).toBe(true);for(const v of Object.values(obj))assertFrozen(v,seen)
}
it('A02.schema A05 offline schema compilation and deep immutability',()=>{
 assertFrozen(api.PUBLIC_SCHEMAS);assertFrozen(api.ERROR_CATALOGUE)
 const ajv=validator()
 for(const name of Object.keys(api.PUBLIC_SCHEMAS.definitions))expect(typeof ajv.getSchema(base+name)).toBe('function')
})
const contexts=[
 {installation:'i',source:'s',purpose:'p',resource:'r',scope:'platform'},
 {installation:'i',source:'s',purpose:'p',resource:'r',scope:'tenant',tenant:'t'},
 {installation:'i',source:'s',purpose:'p',resource:'r',scope:'personal',tenant:'t',group:'g'}
]
it('A02.schema context and role-neutral locator projections',()=>{
 const ajv=validator(),validate=ajv.getSchema(base+'context')!,locator=ajv.getSchema(base+'keyLocator')!
 for(const context of contexts){expect(validate(context),JSON.stringify(validate.errors)).toBe(true);expect(locator({namespace:'n',id:'k',version:'1',purpose:'p',scope:context,family:'data'}),JSON.stringify(locator.errors)).toBe(true)}
 expect(validate({...contexts[0],installation:''})).toBe(false);expect(validate({...contexts[0],unknown:'x'})).toBe(false)
 expect(locator({namespace:'n',id:'k',version:'1',purpose:'p',scope:contexts[0],family:'data',role:'data'})).toBe(false)
})
const fixtures=[
 [profiles[1],profiles[1],'envelope','cms-der','envelope'],
 [profiles[2],profiles[2],'envelope','cms-der','envelope'],
 [profiles[3],profiles[3],'envelope','cose-encrypt0','envelope'],
 [profiles[4],profiles[4],'encapsulation','jcs','encapsulation'],
 [profiles[5],profiles[5],'wrapped-key','cose-encrypt0','wrappedKey'],
 ['derived-wrap',profiles[5],'wrapped-key','cose-encrypt0','wrappedKey'],
 [profiles[6],profiles[6],'signature','cms-der','signature']
] as const
it.each(fixtures)('A02.schema independently decoded %s logical projection',(name,profile,kind,format,schema)=>{
 const validate=validator().getSchema(base+schema)!
 const v=projection(referenceValue(name,profile,kind,format)) as Record<string,unknown>
 expect(validate(v),JSON.stringify(validate.errors)).toBe(true)
 expect(validate({...v,unknown:'x'})).toBe(false)
 const bad={...v};delete bad.kind;expect(validate(bad)).toBe(false)
 const field=kind==='envelope'?'wire':'bytes';expect(validate({...v,[field]:null})).toBe(false)
})
it('A02.schema digest and closed verification/failure/stream result variants',async()=>{
 const ajv=validator(),req=request(),digest=value(await api.generateDigest({...req,content:bytes()})),valid=await api.verifyDigest({...req,content:bytes(),expected:digest})
 const bad=await api.verifyDigest({...req,content:bytes(),expected:{...digest,bytes:new Uint8Array(31)}})
 const failed=failure(bad,'INVALID_INPUT')
 const mismatch=await api.verifyDigest({...req,content:bytes(Uint8Array.of(0)),expected:digest})
 const values:Array<[SchemaName,unknown]>=[
  ['digest',projection(digest)],['verification',valid],['verification',bad],['verification',mismatch],
  ['failure',(({verification,...rest})=>rest)(failed as typeof failed&{verification?:string})],
  ['errorFact',failed.error],['errorDefinition',api.ERROR_CATALOGUE.definitions[0]],['errorCatalogue',api.ERROR_CATALOGUE],
  ['effect',{facility:'provider',operation:'reserve',state:'unknown',reference:'r'}],
  ['streamResult',{kind:'stream-result',outputKind:'plaintext',length:0,reference:'r'}]
 ]
 for(const [name,input] of values){
  const validate=ajv.getSchema(base+name)!
  expect(validate(input),name+': '+JSON.stringify(validate.errors)).toBe(true)
  expect(validate({...input as object,unknown:'x'})).toBe(false)
 }
 expect(ajv.getSchema(base+'digest')!({...projection(digest) as object,bytes:'ABC'})).toBe(false)
})
it('S09 independent Error Normalisation public catalogue constraints',()=>{
 // Derived from its published CONTRACT.md, not its runtime or private schemas.
 const token=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/
 const catalogue=api.ERROR_CATALOGUE
 expect(catalogue.schemaVersion).toBe(1)
 expect(token.test(catalogue.source)&&token.test(catalogue.revision)).toBe(true)
 expect(catalogue.definitions.length).toBeLessThanOrEqual(256)
 const codes=new Set<string>()
 for(const d of catalogue.definitions){
  for(const t of [d.inputCode,d.code,d.messageKey])expect(token.test(t)).toBe(true)
  expect(codes.has(d.inputCode)).toBe(false);codes.add(d.inputCode)
  expect(['invalid','forbidden','unavailable','throttled','conflict','internal']).toContain(d.category)
  expect(['no','conditional','unknown']).toContain(d.retry)
 }
})

