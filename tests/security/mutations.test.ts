import {it,expect} from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import type {PublicValue,ValueKind,Envelope,WrappedKey,Encapsulation,Signature,Verification} from '@nuxt-layers/cryptographic'
import {readFixture,referenceAccess,referenceValue} from '../fixtures/reference.js'
import {binding} from '../fixtures/local.js'
import {profiles,modes,request,key,abc} from '../fixtures/requests.js'
import {failure,flip,hex,value} from '../support/assertions.js'
const text=(s:string)=>new TextEncoder().encode(s)
function concat(...chunks:Uint8Array[]){const result=new Uint8Array(chunks.reduce((n,b)=>n+b.length,0));let at=0;for(const b of chunks){result.set(b,at);at+=b.length}return result}
function replaceFirst(wire:Uint8Array,find:Uint8Array,replacement:Uint8Array){
 const offset=Buffer.from(wire).indexOf(find);if(offset<0)throw Error('Missing mutation target: '+hex(find))
 return concat(wire.slice(0,offset),replacement,wire.slice(offset+find.length))
}
const fixtures=[
 {name:profiles[1],profile:profiles[1],kind:'envelope',format:'cms-der'},
 {name:profiles[2],profile:profiles[2],kind:'envelope',format:'cms-der'},
 {name:profiles[3],profile:profiles[3],kind:'envelope',format:'cose-encrypt0'},
 {name:profiles[5],profile:profiles[5],kind:'wrapped-key',format:'cose-encrypt0'},
 {name:'derived-wrap',profile:profiles[5],kind:'wrapped-key',format:'cose-encrypt0'},
 {name:profiles[4],profile:profiles[4],kind:'encapsulation',format:'jcs'},
 {name:profiles[6],profile:profiles[6],kind:'signature',format:'cms-der'},
] as const
type Fixture=typeof fixtures[number]
async function reject(f:Fixture,wire:Uint8Array){
 const decoded=api.decodeValue({bytes:wire,profile:f.profile,kind:f.kind,format:f.format,version:1})
 if(decoded.status==='failure'){failure(decoded);return}
 const v=decoded.value,access=referenceAccess(),provider=await binding(f.profile,access),req={...request(f.profile),provider}
 if(v.kind==='envelope'){
  const mode=modes.find(m=>m.profile===f.profile)!
  failure(await api.decrypt({...req,envelope:v,recovery:mode.recovery}))
 }else if(v.kind==='signature'){
  const result=await api.verify({...req,signature:v,key:key('s','verification-public'),content:{kind:'message',bytes:abc()}})
  expect(result.status).not.toBe('success')
  if(result.status==='failure')expect(failure(result)).toHaveProperty('verification','indeterminate')
 }else if(v.kind==='wrapped-key'){
  if(f.name==='derived-wrap'){
   const kem={...request(profiles[4]),provider}
   const original=referenceValue(profiles[4],profiles[4],'encapsulation','jcs') as Encapsulation
   const handle=value(await api.decapsulate({...kem,recipient:key('r1','recipient-private'),encapsulation:original,dataPurpose:'p'}))
   try{failure(await api.unwrap({...req,wrapped:v,wrapping:{kind:'temporary',handle},dataPurpose:'p'}))}
   finally{await api.releaseTemporaryHandle({...kem,handle})}
  }else failure(await api.unwrap({...req,wrapped:v,wrapping:{kind:'durable',key:key('w','wrapping')},dataPurpose:'p'}))
 }else if(v.kind==='encapsulation'){
  // A well-formed altered KEM ciphertext can decapsulate under implicit rejection.
  // Authenticating the original independent wrap must then fail.
  const kem={...request(profiles[4]),provider}
  const result=await api.decapsulate({...kem,recipient:key('r1','recipient-private'),encapsulation:v,dataPurpose:'p'})
  if(result.status==='failure'){failure(result);return}
  try{failure(await api.unwrap({...request(profiles[5]),provider,wrapped:referenceValue('derived-wrap',profiles[5],'wrapped-key','cose-encrypt0') as WrappedKey,wrapping:{kind:'temporary',handle:result.value},dataPurpose:'p'}))}
  finally{await api.releaseTemporaryHandle({...kem,handle:result.value})}
 }else throw Error('Unexpected decoded fixture')
}
const edits=[
 ['installation','i','j'],['source','s','x'],['purpose','p','q'],['resource','r','x'],['scope','platform','personal'],['namespace','n','m'],['version','1','2'],['id','s','x'],['family','signature','recipient'],['dataPurpose','p','q'],['representation','message','digest'],['mode','direct','symmetric']
] as const
for(const f of fixtures){
 it('K13 '+f.name+' structural boundaries',async()=>{
  const wire=readFixture(f.name)
  expect(api.decodeValue({bytes:wire,profile:f.profile,kind:f.kind,format:f.format,version:1}).status).toBe('success')
  for(const candidate of [wire.slice(0,-1),wire.slice(0,1),concat(wire,Uint8Array.of(0)),concat(Uint8Array.of(0),wire),flip(wire,0)])await reject(f,candidate)
 })
 it('K13 '+f.name+' individually mutated authenticated fields',async()=>{
  const wire=readFixture(f.name)
  for(const [field,from,to] of edits){
   const a=text(JSON.stringify(field)+':'+JSON.stringify(from)),b=text(JSON.stringify(field)+':'+JSON.stringify(to))
   if(Buffer.from(wire).indexOf(a)>=0)await reject(f,replaceFirst(wire,a,b))
  }
  const profileField=text('"profile":"'+f.profile+'"')
  await reject(f,replaceFirst(wire,profileField,text('"profile":"'+f.profile.slice(0,-1)+'9"')))
  const contextField=text('"installation":"i"')
  await reject(f,replaceFirst(wire,contextField,text('"installation":"i","installation":"i"')))
  await reject(f,replaceFirst(wire,contextField,text('"installation":"i","unknown":"x"')))
 })
 if(f.kind!=='encapsulation')it('K13 '+f.name+' negative protected payload',async()=>await reject(f,flip(readFixture(f.name))))
 if(f.format==='cms-der')it('K13 '+f.name+' noncanonical DER length/algorithm',async()=>{
  const wire=readFixture(f.name);const indefinite=wire.slice();indefinite[1]=0x80
  await reject(f,indefinite)
  // ASN.1 OID encodings are normative constants, not inferred from the subject.
  const oid=f.kind==='signature'?Uint8Array.of(6,9,96,134,72,1,101,3,4,3,18):Uint8Array.of(6,9,96,134,72,1,101,3,4,1,46)
  await reject(f,replaceFirst(wire,oid,flip(oid)))
 })
 if(f.format==='cose-encrypt0')it('K13 '+f.name+' noncanonical tag and protected headers',async()=>{
  const wire=readFixture(f.name);expect(wire[0]).toBe(0xd0)
  await reject(f,wire.slice(1));await reject(f,concat(Uint8Array.of(0xd8,16),wire.slice(1)))
  const protectedBytes=readFixture(f.name,'protected')
  const algorithm=Uint8Array.of(1,3)
  await reject(f,replaceFirst(wire,protectedBytes,replaceFirst(protectedBytes,algorithm,Uint8Array.of(1,2))))
  const nonceMarker=Uint8Array.of(5,0x4c)
  const nonceAt=Buffer.from(protectedBytes).indexOf(nonceMarker)
  expect(nonceAt).toBeGreaterThanOrEqual(0)
  await reject(f,replaceFirst(wire,protectedBytes,flip(protectedBytes,nonceAt+2)))
 })
}
it('K13 exact CMS recovery material, KEM ciphertext and UKM mutations',async()=>{
 for(const f of fixtures.filter(f=>f.format==='cms-der'&&f.kind==='envelope')){
  const wire=readFixture(f.name),set=readFixture(f.name,'recipient_set')
  await reject(f,replaceFirst(wire,set,flip(set)))
  if(f.name===profiles[2])for(const id of ['r1','r2'])for(const field of ['kem_ciphertext','ukm','wrapped']){
   const part=readFixture(id,field)
   await reject(f,replaceFirst(wire,part,flip(part)))
  }
 }
})
it('K13 standalone JCS duplicate keys, noncanonical spelling and implicit rejection',async()=>{
 const f=fixtures.find(f=>f.kind==='encapsulation')!,wire=readFixture(f.name),j=JSON.parse(new TextDecoder().decode(wire))
 const ct=j.ciphertext as string
 await reject(f,replaceFirst(wire,text(ct),text((ct[0]==='A'?'B':'A')+ct.slice(1))))
 await reject(f,replaceFirst(wire,text(ct),text(ct+'=')))
 await reject(f,text(JSON.stringify(j,null,1)))
 await reject(f,concat(Uint8Array.of(0xef,0xbb,0xbf),wire))
})

