import {it,expect} from 'vitest'
import {validateProfile,encrypt,decrypt} from '@nuxt-layers/cryptographic'
import type {Envelope,KeyProvider} from '@nuxt-layers/cryptographic'
import {binding} from '../fixtures/local.js'
import {request,modes,bytes,abc} from '../fixtures/requests.js'
import {value} from '../support/assertions.js'
for(const mode of modes)it('S16 actual local binding '+mode.profile,async()=>{
 const provider=await binding(mode.profile),req=request(mode.profile);expect(value(await validateProfile({...req,provider,operation:'encrypt'})).id).toBe(mode.profile)
 const env=value(await encrypt({...req,provider,content:bytes(),protection:mode.protection})) as Envelope
 expect(value(await decrypt({...req,provider,envelope:env,recovery:mode.recovery}))).toEqual(abc())
})

