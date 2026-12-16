// Run only against an actual packed package. Never install an unreviewed remote artefact.
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const archive=process.env.CRYPTO_PACKAGE_TARBALL
if(!archive)throw Error('CRYPTO_PACKAGE_TARBALL is required: supply the accepted local package tarball')
const dir=mkdtempSync(join(tmpdir(),'cryptographic-consumer-'))
try{
 writeFileSync(join(dir,'package.json'),JSON.stringify({private:true,type:'module',dependencies:{'@nuxt-layers/cryptographic':'file:'+resolve(archive)}}))
 execFileSync('pnpm',['install','--offline','--ignore-scripts'],{cwd:dir,stdio:'inherit',shell:process.platform==='win32'})
 writeFileSync(join(dir,'check.mjs'),`import assert from 'node:assert/strict';import * as api from '@nuxt-layers/cryptographic';assert.equal(api.CONTRACT_VERSION,1);const profile='sha256-v1';const result=await api.generateDigest({profile,ownership:'installation',context:{installation:'i',source:'s',purpose:'p',scope:'platform',resource:'r'},policy:{revision:'1',profiles:{[profile]:'create-and-read'},directKeyAllowed:false,recipientRequired:false,historicalReadAllowed:false,nonExportableRequired:false,hybridRequired:false},authority:{check:async()=>true},content:{kind:'bytes',bytes:new TextEncoder().encode('abc')}});assert.equal(result.status,'success');assert.equal(Buffer.from(result.value.bytes).toString('hex'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');`)
 execFileSync(process.execPath,['check.mjs'],{cwd:dir,stdio:'inherit'})
}finally{rmSync(dir,{recursive:true,force:true})}

