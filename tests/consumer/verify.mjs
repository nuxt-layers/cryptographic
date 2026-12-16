// Independent consumer installs the real package tarball, never a workspace alias.
import {mkdtempSync,writeFileSync,rmSync,copyFileSync,readFileSync,readdirSync,realpathSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,relative,isAbsolute} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const archive=process.env.CRYPTO_PACKAGE_TARBALL
if(!archive)throw Error('CRYPTO_PACKAGE_TARBALL is required: supply the accepted local package tarball')
const browser=process.argv.includes('--browser')
const dir=mkdtempSync(join(tmpdir(),'cryptographic-consumer-'))
const run=(program,args)=>execFileSync(program,args,{cwd:dir,stdio:'inherit',shell:process.platform==='win32'&&program==='pnpm'})
try{
 writeFileSync(join(dir,'package.json'),JSON.stringify({private:true,type:'module',packageManager:'pnpm@12.25.1',dependencies:{'@nuxt-layers/cryptographic':'file:'+resolve(archive)},devDependencies:{typescript:'6.0.3','@types/node':'26.6.11',...(browser?{vitest:'5.1.2','@vitest/browser-playwright':'5.1.2',playwright:'1.66.0','@noble/post-quantum':'0.7.1'}:{})}}))
 run('pnpm',['install','--offline','--ignore-scripts'])
 const packageRoot=realpathSync(join(dir,'node_modules','@nuxt-layers','cryptographic'))
 const location=relative(realpathSync(dir),packageRoot)
 assert(!location.startsWith('..')&&!isAbsolute(location),'Package must resolve within independent consumer')
 const manifest=JSON.parse(readFileSync(join(packageRoot,'package.json'),'utf8'))
 assert.equal(manifest.name,'@nuxt-layers/cryptographic')
 const exported=manifest.exports
 assert(exported&&(typeof exported==='string'||Object.keys(exported).every(k=>k==='.'||!k.startsWith('.'))),'Unexpected public subpath exports')
 const installed=readdirSync(join(dir,'node_modules','.pnpm'))
 assert(!installed.some(n=>/^(nuxt|vue|vue-router|nitropack|@nuxt\+|@vue\+)/.test(n)),'Unexpected framework dependency')
 copyFileSync(new URL('./journey.ts',import.meta.url),join(dir,'journey.ts'))
 copyFileSync(new URL('./type-contract.ts',import.meta.url),join(dir,'type-contract.ts'))
 writeFileSync(join(dir,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,skipLibCheck:false,types:['node'],outDir:'out'},include:['journey.ts','type-contract.ts']}))
 run('pnpm',['exec','tsc','-p','tsconfig.json'])
 run(process.execPath,['out/journey.js'])
 if(browser){
  for(const sub of ['browser','fixtures','support'])mkdirSync(join(dir,'tests',sub),{recursive:true})
  for(const file of ['browser/public.test.ts','browser/signature.test.ts','fixtures/requests.ts','support/assertions.ts'])copyFileSync(new URL('../'+file,import.meta.url),join(dir,'tests',file))
  copyFileSync(new URL('./browser.config.ts',import.meta.url),join(dir,'vitest.config.ts'))
  run('pnpm',['exec','vitest','run','--config','vitest.config.ts'])
 }
}finally{rmSync(dir,{recursive:true,force:true})}

