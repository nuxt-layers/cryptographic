import type {KeyProvider,StagingPort,PortFailureKind,PortResult,ErrorCode} from '@nuxt-layers/cryptographic'
export const mapping:Readonly<Record<PortFailureKind,ErrorCode>>={
 invalid:'INVALID_INPUT',unsupported:'UNSUPPORTED_PROFILE',refused:'PROTECTION_REFUSED','missing-key':'KEY_UNAVAILABLE','negative-authentication':'VERIFICATION_FAILED',capacity:'RESOURCE_LIMIT',unavailable:'PROVIDER_UNAVAILABLE',io:'STAGING_FAILED',cleanup:'CLEANUP_UNCONFIRMED',cancelled:'CANCELLED',timeout:'TIMEOUT',uncertain:'PROVIDER_OUTCOME_UNKNOWN',fault:'INTERNAL_FAILURE'
}
export type ProviderMethod=Exclude<keyof KeyProvider,'contractVersion'>
export type StageMethod=Exclude<keyof StagingPort,'contractVersion'>
export type FaultKind=PortFailureKind|'throws'|'rejects'|'contradiction'
export type Fault={method:ProviderMethod|StageMethod,kind:FaultKind,occurrence?:number}
export interface Invocation{method:string;args:unknown[]}
export function deferred<T>(){let resolve!:(v:T|PromiseLike<T>)=>void,reject!:(e:unknown)=>void;const promise=new Promise<T>((r,j)=>{resolve=r;reject=j});return {promise,resolve,reject}}
// Proxy preserves non-enumerable and prototype methods; no dependency implementation is duplicated.
export function instrument<T extends KeyProvider|StagingPort>(target:T,options:{fault?:Fault,hold?:{method:string;entered:ReturnType<typeof deferred<void>>;release:ReturnType<typeof deferred<void>>},trace?:Invocation[]}={}){
 const trace=options.trace??[], counts=new Map<string,number>();let injected=0
 const facade=Object.create(null) as T
 const port=new Proxy(facade,{get(_obj,property){
  const obj=target,original=Reflect.get(obj,property,obj)
  if(typeof original!=='function')return original
  const method=String(property)
  return (...args:unknown[])=>{
   trace.push({method,args});const count=(counts.get(method)??0)+1;counts.set(method,count)
   const f=options.fault
   if(f&&method===f.method&&count===(f.occurrence??1)){
    injected++
    if(f.kind==='throws')throw Error('SYNTHETIC-PRIVATE-DIAGNOSTIC')
    if(f.kind==='rejects')return Promise.reject(Error('SYNTHETIC-PRIVATE-DIAGNOSTIC'))
    if(f.kind==='contradiction')return Promise.resolve({status:'impossible',value:null})
    const result:PortResult<never>={status:'failure',reason:f.kind,...(f.kind==='uncertain'?{effect:{facility:'begin' in target?'staging':'provider',operation:method,state:'unknown',reference:'synthetic-'+method}}:{})}
    return Promise.resolve(result)
   }
   if(options.hold&&method===options.hold.method&&count===1){
    const completed=Promise.resolve(Reflect.apply(original,obj,args));return completed.then(result=>{options.hold!.entered.resolve();return options.hold!.release.promise.then(()=>result)},error=>{options.hold!.entered.resolve();return options.hold!.release.promise.then(()=>{throw error})})
   }
   return Reflect.apply(original,obj,args)
  }
 }})
 return {port,trace,counts,arm(fault:Fault){options.fault=fault;counts.clear();trace.length=0;injected=0},armHold(hold:NonNullable<typeof options.hold>){options.fault=undefined;options.hold=hold;counts.clear();trace.length=0;injected=0},get injected(){return injected}}
}

