import assert from 'node:assert/strict'
import {createSecretKey,generateKeyPairSync,randomBytes,createPrivateKey,createPublicKey,type KeyObject} from 'node:crypto'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import * as api from '@nuxt-layers/cryptographic'
import type {Result,Verification,Request,KeyRef,KeyRole,LocalKeyAccess,Envelope,TemporaryHandle,KeyProvider,Protection,Recovery} from '@nuxt-layers/cryptographic'
const P=['sha256-v1','cms-a256gcm-kek-v1','cms-a256gcm-mlkem768-v1','cose-a256gcm-direct-v1','mlkem768-kek-v1','cose-a256gcm-wrap-v1','cms-mldsa65-v1'] as const
const context={installation:'i',source:'s',purpose:'p',scope:'platform',resource:'r'} as const
const request=(profile:string):Request=>({ownership:'installation',profile,context,policy:{revision:'1',profiles:Object.fromEntries(P.map(p=>[p,'create-and-read'])),directKeyAllowed:true,recipientRequired:false,historicalReadAllowed:true,nonExportableRequired:false,hybridRequired:false},authority:{check:async()=>true}})
const key=(id:string,role:KeyRole):KeyRef=>({namespace:'n',id,version:'1',purpose:'p',role,scope:context})
const message=new TextEncoder().encode('abc')
const content={kind:'bytes',bytes:message} as const
const sigInput={kind:'message',bytes:message} as const
const dataKey=key('d','data'),wrappingKey=key('w','wrapping')
const durable={kind:'durable',key:wrappingKey} as const
function success<T>(r:Result<T>):T
function success(r:Verification):'valid'
function success(r:Result<unknown>|Verification):unknown{assert.equal(r.contractVersion,1);assert.equal(r.status,'success');if(r.status!=='success')throw Error(JSON.stringify(r));return r.value}
function envelope(v:unknown):Envelope{assert.equal((v as Envelope).kind,'envelope');return v as Envelope}
const keys=new Map<string,KeyObject>([['d',createSecretKey(Uint8Array.from({length:32},(_,i)=>i+64))],['w',createSecretKey(Uint8Array.from({length:32},(_,i)=>i+128))]])
const pairs=new Map<string,{publicKey:KeyObject,privateKey:KeyObject}>()
const prefix=randomBytes(8);let serial=0
const access:LocalKeyAccess={namespace:'n',
 async resolve(_call,ref){
  if(ref.namespace!=='n'||ref.version!=='1')return {status:'failure',reason:'missing-key'}
  let material:KeyObject|undefined
  if(ref.id==='d'&&ref.role==='data'||ref.id==='w'&&ref.role==='wrapping')material=keys.get(ref.id)
  else if(['r','r1','r2'].includes(ref.id)&&['recipient-public','recipient-private'].includes(ref.role)||ref.id==='s'&&['signing-private','verification-public'].includes(ref.role)){
   if(!pairs.has(ref.id)){
    const file='synthetic-'+ref.id+'.pem'
    if(existsSync(file)){const privateKey=createPrivateKey(readFileSync(file));pairs.set(ref.id,{privateKey,publicKey:createPublicKey(privateKey)})}
    else{const pair=ref.id==='s'?generateKeyPairSync('ml-dsa-65'):generateKeyPairSync('ml-kem-768');writeFileSync(file,pair.privateKey.export({format:'pem',type:'pkcs8'}),{mode:0o600,flag:'wx'});pairs.set(ref.id,pair)}
   }
   const pair=pairs.get(ref.id)!;material=ref.role.endsWith('public')?pair.publicKey:pair.privateKey
  }
  return material?{status:'success',value:{actualKeyIdentity:ref.id,wireIdentifier:new TextEncoder().encode(ref.id),key:material}}:{status:'failure',reason:'missing-key'}
 },
 async reserve(_call,id,bytes){const nonce=new Uint8Array(12);nonce.set(prefix);new DataView(nonce.buffer).setUint32(8,++serial);return {status:'success',value:{reference:'r'+serial,actualKeyIdentity:id,bytes,nonce}}},
 async reconcile(){return {status:'success',value:'confirmed'}}
}
const bind=async(profile:string)=>success(await api.createInProcessBinding({access,request:request(profile)}))
const recoveryModes:Array<{profile:string;format:string;protection:Protection;recoveries:Recovery[]}>= [
 {profile:P[1],format:'cms-der',protection:{mode:'symmetric',wrappingKey},recoveries:[{mode:'symmetric',wrappingKey}]},
 {profile:P[2],format:'cms-der',protection:{mode:'recipient',recipients:[key('r1','recipient-public'),key('r2','recipient-public')]},recoveries:[{mode:'recipient',recipient:key('r1','recipient-private')},{mode:'recipient',recipient:key('r2','recipient-private')}]},
 {profile:P[3],format:'cose-encrypt0',protection:{mode:'direct',dataKey},recoveries:[{mode:'direct',dataKey}]}
]
async function recover(path:string,profile:string,index:number){
 const mode=recoveryModes.find(m=>m.profile===profile);assert(mode)
 const recovery=mode.recoveries[index];assert(recovery)
 const provider=await bind(profile)
 const decoded=success(api.decodeValue({bytes:new Uint8Array(readFileSync(path)),profile,format:mode.format,version:1,kind:'envelope'}))
 assert.equal(decoded.kind,'envelope')
 assert.deepEqual(success(await api.decrypt({...request(profile),provider,envelope:decoded as Envelope,recovery})),message)
}
async function main(){
 assert.equal(api.CONTRACT_VERSION,1);assert.equal(success(api.discoverProfiles()).length,7)
 assert.equal(success(await api.validateProfile({...request(P[0]),operation:'generateDigest'})).id,P[0])
 const digest=success(await api.generateDigest({...request(P[0]),content}))
 assert.equal(Buffer.from(digest.bytes).toString('hex'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
 assert.equal(success(await api.verifyDigest({...request(P[0]),content,expected:digest})),'valid')
 assert.equal((await api.verifyDigest({...request(P[0]),content:{kind:'bytes',bytes:Uint8Array.of(0)},expected:digest})).status,'invalid')
 const provider=await bind(P[3]),direct={...request(P[3]),provider}
 const encrypted=envelope(success(await api.encrypt({...direct,content,protection:{mode:'direct',dataKey}})))
 assert.equal(success(api.validateEnvelope({...direct,envelope:encrypted})).kind,'envelope')
 const wire=success(api.encodeValue({value:encrypted,format:'cose-encrypt0',version:1}))
 const decoded=envelope(success(api.decodeValue({bytes:wire,profile:P[3],format:'cose-encrypt0',kind:'envelope',version:1})))
 assert.deepEqual(success(await api.decrypt({...direct,envelope:decoded,recovery:{mode:'direct',dataKey}})),message)
 for(const mode of recoveryModes){
  const provider=await bind(mode.profile),req={...request(mode.profile),provider}
  const protectedValue=envelope(success(await api.encrypt({...req,content,protection:mode.protection})))
  const bytes=success(api.encodeValue({value:protectedValue,format:mode.format,version:1}))
  const path='synthetic-'+mode.profile+'.bin';writeFileSync(path,bytes)
  for(let i=0;i<mode.recoveries.length;i++)execFileSync(process.execPath,[fileURLToPath(import.meta.url),'--recover',path,mode.profile,String(i)],{stdio:'inherit',timeout:60000})
 }
 const symmetric=await bind(P[1]),migrated=success(await api.migrate({source:{...direct,envelope:decoded,recovery:{mode:'direct',dataKey}},destination:{...request(P[1]),provider:symmetric,protection:{mode:'symmetric',wrappingKey}}}))
 assert.equal(migrated.method,'reencrypt');assert.deepEqual(success(await api.decrypt({...request(P[1]),provider:symmetric,envelope:envelope(migrated.replacement),recovery:{mode:'symmetric',wrappingKey}})),message)
 const kProvider=await bind(P[4]),kem={...request(P[4]),provider:kProvider},wrap={...request(P[5]),provider:kProvider}
 const handles:Array<{handle:TemporaryHandle;profile:string;provider:KeyProvider}>=[]
 function track(handle:TemporaryHandle,profile:string){handles.push({handle,profile,provider:kProvider});return handle}
 try{
  const data=track(success(await api.generateTemporaryDataKey({...wrap,dataPurpose:'p'})),P[5])
  const encapsulated=success(await api.encapsulate({...kem,recipient:key('r','recipient-public'),dataPurpose:'p'}));track(encapsulated.handle,P[4])
  const wrapped=success(await api.wrap({...wrap,key:data,wrapping:{kind:'temporary',handle:encapsulated.handle},dataPurpose:'p'}))
  assert.equal(success(await api.releaseTemporaryHandle({...wrap,handle:data})),true)
  const derived=track(success(await api.decapsulate({...kem,recipient:key('r','recipient-private'),encapsulation:encapsulated.encapsulation,dataPurpose:'p'})),P[4])
  const recovered=track(success(await api.unwrap({...wrap,wrapped,wrapping:{kind:'temporary',handle:derived},dataPurpose:'p'})),P[5])
  const again=success(await api.wrap({...wrap,key:recovered,wrapping:durable,dataPurpose:'p'}));assert.equal(again.kind,'wrapped-key')
 }finally{for(const h of handles)await api.releaseTemporaryHandle({...request(h.profile),provider:h.provider,handle:h.handle})}
 const signing=await bind(P[6]),sigReq={...request(P[6]),provider:signing}
 const signature=success(await api.sign({...sigReq,content:sigInput,key:key('s','signing-private')}))
 assert.equal(success(await api.verify({...sigReq,content:sigInput,signature,key:key('s','verification-public')})),'valid')
 assert.equal((await api.verify({...sigReq,content:{kind:'message',bytes:Uint8Array.of(0)},signature,key:key('s','verification-public')})).status,'invalid')
 const refused=await api.encrypt({...direct,authority:{check:async()=>false},content,protection:{mode:'direct',dataKey}})
 assert.equal(refused.status,'failure');if(refused.status==='failure')assert.equal(refused.error.inputCode,'PROTECTION_REFUSED')
 console.log('Independent consumer exercised all 19 root operations and fresh-process recovery for every envelope profile and recipient path.')
}
if(process.argv[2]==='--recover')await recover(process.argv[3],process.argv[4],Number(process.argv[5]));else await main()

