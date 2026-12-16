// Independently authored compile-time contract examples. Never executed.
import type {Request,Context,KeyRef,KeyLocator,TemporaryHandle,KeyAccess,StagingSession,Controls,Verification,Result,KeyProvider,StagingPort,Envelope,PublicValue} from '@nuxt-layers/cryptographic'
import * as api from '@nuxt-layers/cryptographic'
declare const request:Request,provider:KeyProvider,staging:StagingPort,key:KeyRef,handle:TemporaryHandle,envelope:Envelope,value:PublicValue
const bytes={kind:'bytes',bytes:new Uint8Array()} as const
const direct={mode:'direct',dataKey:key} as const
const keyed={...request,provider}
const r:Result<readonly api.ProfileDescription[]>=api.discoverProfiles()
const e:Result<Envelope>=api.validateEnvelope({...request,envelope})
const encoded:Result<Uint8Array>=api.encodeValue({value,format:'cms-der',version:1})
const decoded:Result<PublicValue>=api.decodeValue({bytes:new Uint8Array(),profile:'sha256-v1',format:'sha256-hex',kind:'digest',version:1})
const encrypted:Promise<Result<api.EnvelopeOutput>>=api.encrypt({...keyed,content:bytes,protection:direct,staging})
const decrypted:Promise<Result<api.PlaintextOutput>>=api.decrypt({...keyed,envelope,recovery:direct})
const generated:Promise<Result<TemporaryHandle>>=api.generateTemporaryDataKey({...keyed,dataPurpose:'p'})
const release:Promise<Result<true>>=api.releaseTemporaryHandle({...keyed,handle})
// @ts-expect-error required independent ownership
const invalidRequest:Request={context:request.context,profile:request.profile,policy:request.policy,authority:request.authority}
// @ts-expect-error opaque handles cannot be fabricated
const badHandle:TemporaryHandle={}
// @ts-expect-error portable locators cannot grant key access
const badAccess:KeyAccess={} as KeyLocator
// @ts-expect-error staging capability not structurally fabricable
const badStage:StagingSession={}
// @ts-expect-error caller cannot increase or adjust fixed concurrency
const badLimits:Controls={limits:{concurrency:1}}
// @ts-expect-error digest input is not text
api.generateDigest({...request,content:{kind:'bytes',bytes:'abc'}})
// @ts-expect-error direct-key protection needs a trusted KeyRef
api.encrypt({...keyed,content:bytes,protection:{mode:'direct',dataKey:{} as KeyLocator}})
function verification(result:Verification){if(result.status==='success'){const valid:'valid'=result.value;return valid}if(result.status==='failure'){const uncertain:'indeterminate'=result.verification;return uncertain}return result.error.inputCode}
void [r,e,encoded,decoded,encrypted,decrypted,generated,release,invalidRequest,badHandle,badAccess,badStage,badLimits,verification]

