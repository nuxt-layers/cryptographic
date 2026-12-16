import type { StagingPort, StagingSession, StreamResult, PortResult } from '@nuxt-layers/cryptographic'
const ok=<T>(value:T):PortResult<T>=>({status:'success',value})
export function stagingFixture(){
  type Entry={max:number, data:Uint8Array, length:number, kind:string, complete:boolean, reference?:string}
  const sessions=new Map<StagingSession,Entry>(), completed=new Map<string,Uint8Array>()
  let id=0
  const port:StagingPort={
    contractVersion:1,
    async begin(_call,kind,max){const session={} as StagingSession;sessions.set(session,{max,data:new Uint8Array(0),length:0,kind,complete:false});return ok(session)},
    async read(_call,session,offset,length){const e=sessions.get(session);if(!e||offset<0||offset+length>e.length)return {status:'failure',reason:'io'};return ok(e.data.slice(offset,offset+length))},
    async write(_call,session,offset,bytes){const e=sessions.get(session);if(!e||e.complete||offset!==e.length||offset+bytes.length>e.max)return {status:'failure',reason:'io'};const next=new Uint8Array(offset+bytes.length);next.set(e.data);next.set(bytes,offset);e.data=next;e.length=next.length;return ok({offset,length:bytes.length})},
    async finalise(_call,session,kind,length){const e=sessions.get(session);if(!e||e.complete||e.length!==length||e.kind!==kind)return {status:'failure',reason:'io'};e.complete=true;const reference='stage-'+(++id);e.reference=reference;completed.set(reference,e.data.slice());const result:StreamResult={kind:'stream-result',outputKind:kind,length,reference};return ok({session,result})},
    async invalidate(_call,session){const e=sessions.get(session);if(e?.reference)completed.delete(e.reference);sessions.delete(session);return ok('confirmed' as const)},
    async reconcile(){return ok('unknown' as const)}
  }
  return {port,completed,clear(){sessions.clear();completed.clear()}}
}

