import type { Context, Request, KeyRef, KeyRole, Content, Protection, Recovery, Operation } from '@nuxt-layers/cryptographic'
export const profiles = ['sha256-v1','cms-a256gcm-kek-v1','cms-a256gcm-mlkem768-v1','cose-a256gcm-direct-v1','mlkem768-kek-v1','cose-a256gcm-wrap-v1','cms-mldsa65-v1'] as const
export const operations = ['discoverProfiles','createInProcessBinding','validateProfile','validateEnvelope','encodeValue','decodeValue','encrypt','decrypt','generateTemporaryDataKey','encapsulate','decapsulate','wrap','unwrap','releaseTemporaryHandle','generateDigest','verifyDigest','sign','verify','migrate'] as const satisfies readonly Operation[]
export const context = (): Context => ({installation:'i',source:'s',purpose:'p',scope:'platform',resource:'r'})
export const request = (profile: string = profiles[0], overrides: Partial<Request> = {}): Request => ({
  ownership:'installation', profile, context:context(), policy:{revision:'1',profiles:Object.fromEntries(profiles.map(p=>[p,'create-and-read'])),directKeyAllowed:true,recipientRequired:false,historicalReadAllowed:true,nonExportableRequired:false,hybridRequired:false},authority:{check:async()=>true}, ...overrides
})
export const key = (id:string, role:KeyRole, scope=context()): KeyRef => ({namespace:'n',id,version:'1',role,purpose:'p',scope})
export const abc = () => new TextEncoder().encode('abc')
export const bytes = (b=abc()):Content => ({kind:'bytes',bytes:b})
export const stream = (length:number, chunkSize=65536):Content => {
  let consumed=false
  return {kind:'stream',length,chunks:{async *[Symbol.asyncIterator](){if(consumed)throw Error('Stream replayed');consumed=true; for(let offset=0;offset<length;offset+=chunkSize) yield new Uint8Array(Math.min(chunkSize,length-offset)).fill(97)}}}
}
export const modes = [
  {profile:profiles[1],protection:{mode:'symmetric',wrappingKey:key('k','wrapping')},recovery:{mode:'symmetric',wrappingKey:key('k','wrapping')}},
  {profile:profiles[2],protection:{mode:'recipient',recipients:[key('r1','recipient-public'),key('r2','recipient-public')]},recovery:{mode:'recipient',recipient:key('r1','recipient-private')}},
  {profile:profiles[3],protection:{mode:'direct',dataKey:key('d','data')},recovery:{mode:'direct',dataKey:key('d','data')}},
] satisfies {profile:string,protection:Protection,recovery:Recovery}[]

