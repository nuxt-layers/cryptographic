import {it,expect,vi} from 'vitest'
import {generateDigest,verifyDigest,encrypt,decrypt,generateTemporaryDataKey,releaseTemporaryHandle,decodeValue} from '@nuxt-layers/cryptographic'
import type {Request,Envelope,TemporaryHandle} from '@nuxt-layers/cryptographic'
import {request,bytes,context,modes,profiles,stream} from '../fixtures/requests.js'
import {binding} from '../fixtures/local.js'
import {failure,value} from '../support/assertions.js'
it.each([{}, {bytes:-1},{bytes:1.5},{bytes:Infinity},{bytes:NaN},{bytes:1048577},{frames:1},{concurrency:1}])('S13.controls %j',async limits=>{if(!Object.keys(limits).length){value(await generateDigest({...request(),content:bytes()}));return}failure(await generateDigest({...request(),controls:{limits} as Request['controls'],content:bytes()}),'INVALID_INPUT')})
it.each(['installation','source','purpose','resource','resourceVersion','additionalContext'] as const)('S01 context substitution %s',async field=>{
 const mode=modes[0],provider=await binding(mode.profile),req=request(mode.profile),env=value(await encrypt({...req,provider,content:bytes(),protection:mode.protection})) as Envelope
 const changed={...req.context,[field]:field==='additionalContext'?Uint8Array.of(1):'changed'}
 failure(await decrypt({...req,context:changed,provider,envelope:env,recovery:mode.recovery}),'PROTECTION_REFUSED')
})
it.each([{ownership:'tenant',context:context()},{ownership:'installation',context:{...context(),tenant:'t'}},{ownership:'installation',context:{...context(),scope:'group'}},{ownership:'installation',context:{...context(),group:'g'}}])('S01.ownership rejects contradiction %#',async override=>failure(await generateDigest({...request(),...override as Partial<Request>,content:bytes()}),'INVALID_INPUT'))
it('C14 known authority invalidation',async()=>{const check=vi.fn().mockResolvedValueOnce(true).mockResolvedValue(false);const result=await generateDigest({...request(),authority:{check},content:bytes()});failure(result,'PROTECTION_REFUSED');expect(check.mock.calls.length).toBeGreaterThanOrEqual(2)})
it('S07 cancellation before work',async()=>{const abort=new AbortController();abort.abort();failure(await generateDigest({...request(),controls:{signal:abort.signal},content:bytes()}),'CANCELLED')})
it.each(['hybridRequired','recipientRequired','nonExportableRequired'] as const)('S03 direct refusal %s',async field=>{const mode=modes[2],provider=await binding(mode.profile),req=request(mode.profile);const result=await encrypt({...req,policy:{...req.policy,[field]:true},provider,protection:mode.protection,content:bytes()});failure(result)})
it('S05 bounded handles and release',async()=>{
 const profile=profiles[5],provider=await binding(profile),req={...request(profile),provider},handles:TemporaryHandle[]=[]
 try{for(let i=0;i<64;i++)handles.push(value(await generateTemporaryDataKey({...req,dataPurpose:'p'})));failure(await generateTemporaryDataKey({...req,dataPurpose:'p'}),'RESOURCE_LIMIT')}
 finally{for(const handle of handles)await releaseTemporaryHandle({...req,handle})}
})
it.each([0,1,2,3,31,63,65,128])('S10 malformed digest wire %s',size=>failure(decodeValue({bytes:new Uint8Array(size),kind:'digest',profile:'sha256-v1',format:'sha256-hex',version:1}),'INVALID_INPUT'))
it('S15 no input mutation or logs',async()=>{const log=vi.spyOn(console,'log'),error=vi.spyOn(console,'error'),warn=vi.spyOn(console,'warn');try{const input=Uint8Array.of(1,2,3);const before=input.slice();value(await generateDigest({...request(),content:bytes(input)}));expect(input).toEqual(before);expect(log).not.toHaveBeenCalled();expect(error).not.toHaveBeenCalled();expect(warn).not.toHaveBeenCalled()}finally{log.mockRestore();error.mockRestore();warn.mockRestore()}})

