import type {Request,KeyRef,TemporaryHandle,Verification,Controls,KeyProvider,StagingPort} from '@nuxt-layers/cryptographic'
import * as api from '@nuxt-layers/cryptographic'
import {request,operations} from '../fixtures/requests.js'
const valid:Request=request()
const funcs=operations.map(op=>api[op])
void funcs;void valid
// @ts-expect-error ownership is required
const absent:Request={profile:valid.profile,context:valid.context,policy:valid.policy,authority:valid.authority}
// @ts-expect-error opaque handles cannot be fabricated structurally
const handle:TemporaryHandle={}
// @ts-expect-error concurrency is not caller configurable
const controls:Controls={limits:{concurrency:1}}
// @ts-expect-error invalid key role
const key:KeyRef={namespace:'n',id:'i',version:'1',purpose:'p',scope:valid.context,role:'admin'}
function check(result:Verification){if(result.status==='success'){const x:'valid'=result.value;void x}else if(result.status==='failure'){const x:'indeterminate'=result.verification;void x}}
void [absent,handle,controls,key,check]

