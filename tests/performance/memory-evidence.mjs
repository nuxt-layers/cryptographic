// Check the completeness and numeric bounds of actual, separately reviewed
// allocation evidence. This script does not measure or manufacture memory usage.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const input=process.env.CRYPTO_MEMORY_EVIDENCE
const revision=process.env.CRYPTO_SUBJECT_REVISION
if(!input||!revision)throw Error('Actual allocation evidence and subject revision required')
const evidence=JSON.parse(readFileSync(input,'utf8'))
assert.equal(evidence.subjectRevision,revision)
assert.equal(evidence.concurrency,4)
assert.equal(evidence.payloadBytes,67108864)
assert(typeof evidence.instrumentation==='string'&&evidence.instrumentation.length>0)
assert(typeof evidence.reviewReference==='string'&&evidence.reviewReference.length>0)
assert(typeof evidence.runtime==='string'&&evidence.runtime.length>0)
const modes=['cms-a256gcm-kek-v1','cms-a256gcm-mlkem768-v1','cose-a256gcm-direct-v1']
const workloads=['generateDigest-stream','verifyDigest-stream',...modes.flatMap(m=>['encrypt-stream-'+m,'decrypt-stream-'+m]),...modes.flatMap(s=>modes.map(d=>'migrate-stream-'+s+'-'+d))]
assert(Array.isArray(evidence.workloads));assert.equal(evidence.workloads.length,workloads.length)
for(const name of workloads){
 const rows=evidence.workloads.filter(w=>w.name===name);assert.equal(rows.length,1,name)
 const w=rows[0],limit=name.includes('Digest')?1048576:16777216
 assert(Array.isArray(w.peakLibraryOwnedBytes));assert.equal(w.peakLibraryOwnedBytes.length,12)
 assert(Array.isArray(w.sampleReferences));assert.equal(w.sampleReferences.length,12)
 for(const n of w.peakLibraryOwnedBytes){assert(Number.isSafeInteger(n)&&n>=0&&n<=limit,name+' peak allocation exceeds bound or is invalid')}
 assert(w.sampleReferences.every(x=>typeof x==='string'&&x.length>0),name+' missing allocation trace references')
}
console.log('Allocation report shape and numeric bounds accepted; independent review of instrumentation and traces remains mandatory.')

