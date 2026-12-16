import { describe,it,expect } from 'vitest'
import * as api from '@nuxt-layers/cryptographic'
import {operations,profiles,request} from '../fixtures/requests.js'
import {value,failure} from '../support/assertions.js'
const limits={bytes:1048576,streamBytes:67108864,metadataBytes:1048576,recipients:32,frames:65536,concurrency:4,handles:64,deadlineMs:30000,providerDeadlineMs:10000,handleLifetimeMs:60000,contextBytes:16384,keyReferenceBytes:16384,recipientEntryBytes:16384,chunkBytes:1048576,signatureBytes:65536,messageBytes:1048576,wireOverheadBytes:1048576,digestBufferBytes:1048576,protectedBufferBytes:16777216,gcmFreshInvocations:1,gcmReusedInvocations:1048576,gcmReusedPlaintextBytes:68719476736,cleanupDeadlineMs:2000,secondaryFacts:128,effectFacts:256}
const schemaNames=['context','keyLocator','digest','envelope','signature','encapsulation','wrappedKey','errorDefinition','errorCatalogue','errorFact','effect','failure','verification','streamResult']
describe('A02 A05 C02 S13 public definitions',()=>{
 it.each(operations)('A02 root operation %s',op=>expect(typeof api[op]).toBe('function'))
 it('S13 exact limits',()=>{expect(api.LIMITS).toEqual(limits);expect(Object.isFrozen(api.LIMITS)).toBe(true)})
 it('A02.schema schema publication',()=>{expect(api.PUBLIC_SCHEMAS.schemaVersion).toBe(1);expect(api.PUBLIC_SCHEMAS.contractVersion).toBe(1);expect(Object.keys(api.PUBLIC_SCHEMAS.definitions).sort()).toEqual(schemaNames.sort());for(const [name,schema] of Object.entries(api.PUBLIC_SCHEMAS.definitions)){expect(schema.$schema).toBe('https://json-schema.org/draft/2020-12/schema');expect(schema.$id).toBe('https://github.com/nuxt-layers/cryptographic/schema/1/'+name);expect(Object.isFrozen(schema)).toBe(true)}})
 it('C02.a exact profile set and filters',()=>{expect(api.CONTRACT_VERSION).toBe(1);const all=value(api.discoverProfiles());expect(all.map(p=>p.id).sort()).toEqual([...profiles].sort());for(const op of operations)expect(value(api.discoverProfiles({operation:op})).map(p=>p.id)).toEqual(all.filter(p=>p.operations.includes(op)).map(p=>p.id));failure(api.discoverProfiles({version:99}),'UNSUPPORTED_PROFILE')})
 it.each(['disabled','historical-read-only'] as const)('C02.c rejects creation under %s',async disposition=>{const req=request();failure(await api.validateProfile({...req,operation:'generateDigest',policy:{...req.policy,profiles:{...req.policy.profiles,[req.profile]:disposition}}}),'PROTECTION_REFUSED')})
})

