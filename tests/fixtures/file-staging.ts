import {mkdtemp,open,rm,type FileHandle} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {StagingPort,StagingSession,PortResult,Content} from '@nuxt-layers/cryptographic'
const ok=<T>(value:T):PortResult<T>=>({status:'success',value})
type Entry={file:FileHandle;path:string;max:number;length:number;kind:string;complete:boolean;reference?:string}
export async function fileStaging(){
 const root=await mkdtemp(join(tmpdir(),'crypto-staging-')),sessions=new Map<StagingSession,Entry>(),finished=new Map<string,Entry>();let serial=0
 async function dispose(e:Entry){if(e.reference)finished.delete(e.reference);await e.file.close();await rm(e.path,{force:true})}
 const port:StagingPort={contractVersion:1,
  async begin(_call,kind,max){const session={} as StagingSession,path=join(root,String(++serial));try{const file=await open(path,'wx+',0o600);sessions.set(session,{file,path,max,length:0,kind,complete:false});return ok(session)}catch{return {status:'failure',reason:'io'}}},
  async read(_call,session,offset,length){const e=sessions.get(session);if(!e||offset<0||length<0||offset+length>e.length||length>1048576)return {status:'failure',reason:'io'};try{const b=new Uint8Array(length);let at=0;while(at<length){const {bytesRead}=await e.file.read(b,at,length-at,offset+at);if(!bytesRead)return {status:'failure',reason:'io'};at+=bytesRead}return ok(b)}catch{return {status:'failure',reason:'io'}}},
  async write(_call,session,offset,bytes){const e=sessions.get(session);if(!e||e.complete||offset!==e.length||bytes.length>1048576||offset+bytes.length>e.max)return {status:'failure',reason:'io'};try{let at=0;while(at<bytes.length){const {bytesWritten}=await e.file.write(bytes,at,bytes.length-at,offset+at);if(!bytesWritten)return {status:'failure',reason:'io'};at+=bytesWritten}e.length+=bytes.length;return ok({offset,length:bytes.length})}catch{return {status:'failure',reason:'io'}}},
  async finalise(_call,session,kind,length){const e=sessions.get(session);if(!e||e.complete||kind!==e.kind||length!==e.length)return {status:'failure',reason:'io'};try{await e.file.sync();e.complete=true;const reference='stage-'+(++serial);e.reference=reference;finished.set(reference,e);return ok({session,result:{kind:'stream-result' as const,outputKind:kind,length,reference}})}catch{return {status:'failure',reason:'io'}}},
  async invalidate(_call,session){const e=sessions.get(session);if(!e)return ok('absent' as const);try{await dispose(e);sessions.delete(session);return ok('confirmed' as const)}catch{return {status:'failure',reason:'cleanup'}}},
  async reconcile(){return ok('unknown' as const)}
 }
 function completed(reference:string):Content{
  const e=finished.get(reference);if(!e?.complete)throw Error('No completed staged output')
  let consumed=false
  return {kind:'stream',length:e.length,chunks:{async *[Symbol.asyncIterator](){if(consumed)throw Error('Replay');consumed=true;for await(const chunk of createReadStream(e.path,{highWaterMark:65536}))yield new Uint8Array(chunk)}}}
 }
 async function clear(){const errors:unknown[]=[];for(const e of sessions.values())try{await e.file.close()}catch(err){errors.push(err)}sessions.clear();finished.clear();await rm(root,{recursive:true,force:true});if(errors.length)throw new AggregateError(errors,'Staging fixture cleanup')}
 return {port,completed,clear}
}

