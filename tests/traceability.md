# Test suite traceability and evidence ledger

This ledger maps the approved acceptance specification to executable tests or required independent evidence. Status of all entries is **not run**. A file or planned acceptance gate is not passing evidence. Review every scenario parameter and applicable port fact against the accepted matrix during implementation; the ledger is not a waiver of unmet clauses.

| Group | Executable test locations | Separate or remaining acceptance evidence |
|---|---|---|
| A01, C01 | consumer/verify.mjs, journey.ts, type-contract.ts, contract/exports.test.ts | Actual packed package, resolved lockfile, real package export/dependency inspection |
| A02, A05 | contract/exports.test.ts, schemas.test.ts, catalogue.test.ts, types.ts, consumer/type-contract.ts | Execution of offline schema and catalogue checks; designated Error Normalisation schema evidence if published |
| A03 | browser/public.test.ts, signature.test.ts, consumer/verify.mjs --browser, functional/digest.test.ts | Actual selected browser public-only binding, browser bundle closure, supported minimum runtime evidence |
| A04 | provider/selected.test.ts, known-answer/primitive-controls.test.ts | Reviewed dependency integrity/licence/provenance, threat model, side-channel assessment, production build secret scan |
| A06 | consumer/journey.ts, type-contract.ts, fixtures and port-matrix.test.ts | Independent consumer type and operation evidence; no mock production package |
| A07 | provider/selected.test.ts, security/port-matrix.test.ts | Real selected custody/staging, actual durable reservation/expiry/recovery guarantees; selected remote mode evidence only |
| C02 | contract/exports.test.ts, provider/selected.test.ts, security/port-matrix.test.ts | eligibility.test.ts covers revision changes; actual selected runtime mechanism availability |
| C03 | contract/exports.test.ts, functional/envelopes.test.ts, known-answer/reference.test.ts, security/mutations.test.ts | Complete independent schema/wire projection coverage |
| C04 | functional/digest.test.ts, stream-boundaries.test.ts, known-answer/reference.test.ts, browser/public.test.ts, performance/full-workloads.test.ts | Actual browser/Node verification, peak buffer evidence |
| C05, C06, C07 | functional/envelopes.test.ts, stream-boundaries.test.ts, known-answer/bidirectional.test.ts, security/port-matrix.test.ts, mutations.test.ts, boundaries.test.ts | consumer/journey.ts covers all modes and recipient paths in fresh processes; selected real custody and actual execution |
| C08 | functional/keys-signatures.test.ts, known-answer/bidirectional.test.ts, security/boundaries.test.ts, port-matrix.test.ts, races.test.ts | Real provider handle expiry and non-exportability, eligibility.test.ts exercises role, purpose, foreign and forged handles; actual provider lifetime |
| C09 | functional/keys-signatures.test.ts, known-answer/bidirectional.test.ts, browser/signature.test.ts, security/mutations.test.ts | Actual browser binding and independent primitive evidence |
| C10 | functional/envelopes.test.ts, stream-boundaries.test.ts, security/port-matrix.test.ts, performance/full-workloads.test.ts, consumer/journey.ts | Full real-provider rotation/transfer, historical compatibility, source/destination stage coverage |
| C11, C12, C13 | functional/envelopes.test.ts, stream-boundaries.test.ts, security/port-matrix.test.ts, races.test.ts, performance/full-workloads.test.ts | Actual staging isolation/quarantine; optional read/reconcile paths where selected, every acknowledgement mismatch |
| C14 | security/boundaries.test.ts, races.test.ts, consumer/journey.ts | eligibility.test.ts and port-matrix.test.ts cover changed capabilities and supplied authority; actual selected-provider eligibility |
| K01 | functional/digest.test.ts, known-answer/reference.test.ts, browser/public.test.ts | Published vector evidence |
| K02, K03 | known-answer/primitive-controls.test.ts, bidirectional.test.ts | Pinned complete applicable CAVP vectors and independent primitive evidence for selected runtime |
| K04, K05 | known-answer/primitive-controls.test.ts, bidirectional.test.ts, browser/signature.test.ts | Pinned NIST ACVP dataset revisions and complete applicable selected-provider evidence |
| K06 | known-answer/independent-reader.py, docs/reference-vectors tools | RFC 9936/9882 protocol controls and review of selected format layer; whole-CMS parser limitation remains |
| K07 | known-answer/reference.test.ts, bidirectional.test.ts, security/mutations.test.ts | Full published canonicalisation controls, offline schema validation |
| K08–K12 | fixtures/prepare-reference.py, reference.ts, known-answer/bidirectional.test.ts, independent-reader.py, reference.test.ts, primitive-controls.test.ts | Reproduction of original commitments, independent bidirectional selected-provider checks, diversity and security review; no production fixture entropy |
| K13 | security/mutations.test.ts, boundaries.test.ts | Further generated semantic corpus, all malformed/duplicate canonical structures and safe rejection where applicable |
| K14 | functional/digest.test.ts, consumer/journey.ts | eligibility.test.ts covers historical envelope and signature policy; immutable fixture reproduction and future real upgrades |
| S01, S02, S03 | security/boundaries.test.ts, mutations.test.ts, port-matrix.test.ts | eligibility.test.ts and limits.test.ts cover supplied scope/key/provider facts; no IAM evaluation |
| S04 | security/port-matrix.test.ts, port-boundaries.test.ts, faults.test.ts, races.test.ts | Actual durable nonce and usage accounting, alias/restart/cap evidence from selected provider |
| S05 | security/boundaries.test.ts, races.test.ts, functional/keys-signatures.test.ts | Actual provider abandonment, expiry and disposal; controlled time must measure actual runtime clock |
| S06, S08 | security/port-matrix.test.ts, port-boundaries.test.ts, faults.test.ts, races.test.ts | conditional-ports.test.ts exercises reached staging-read and disposal faults; optional reconciliation stays caller-owned. Actual staging isolation and unresolved effects; required path not reached is not pass. |
| S07 | security/races.test.ts, port-matrix.test.ts | races.test.ts includes exact tightened deadline and ordered cancellation; runtime clock control and defensive overflow reachability review |
| S09 | contract/catalogue.test.ts, security/port-matrix.test.ts | Designated Error Normalisation schema validation and all observable occurrence/effect variants |
| S10 | security/mutations.test.ts, boundaries.test.ts, fuzz.test.ts | Extended parser fuzz corpus and specialist abuse resistance evidence |
| S11 | performance/full-workloads.test.ts, security/faults.test.ts | Recorded representative local latency, actual binding-admission limits |
| S12 | performance/full-workloads.test.ts, fixtures/file-staging.ts, performance/memory-evidence.mjs | Actual reviewed per-invocation allocation instrumentation and evidence, never RSS-only |
| S13 | contract/exports.test.ts, security/boundaries.test.ts, functional/stream-boundaries.test.ts, performance/local.test.ts | limits.test.ts adds exact context, identifier, message and tighter-control boundaries; actual encoded-size and per-binding measurements |
| S14 | known-answer/primitive-controls.test.ts, security/port-matrix.test.ts | Reviewed entropy, dependency assurance, timing/side-channel and error-oracle evidence |
| S15 | security/boundaries.test.ts, browser/public.test.ts, consumer/verify.mjs | Import/bundle and unsolicited persistence/network review, diagnostics absence |
| S16 | provider/selected.test.ts, known-answer/bidirectional.test.ts, file-staging.ts | Actual selected local/remote custody and staging operational guarantees; fixture reservations are not durable |
| G4 | none in library suite | Owning consumer/host acceptance only |

## Boundary and evidence rules

The fixture code exercises the documented root API and supplied ports. Its cryptographic primitive implementations are independent test controls, not production dependencies or new public operations. The Python independent reader is restricted to the nominated synthetic profiles and test keys; it is not a full general-purpose parser. The browser provider uses real ML-DSA verification but is a test-owned public-only adapter, not a substitute for actual selected browser binding evidence. Source-specific unit tests are developed alongside implementation. Coverage instrumentation, actual compiled types and runtime behaviour remain unverified.

Fault-injection cases specify reached stages; cases where the contract allows a different safe path (e.g. optional reconciliation after external uncertainty or read from protected staging) require review of the actual selected mode rather than forcing private orchestration. A required stage not reached by its test is a test failure or gap, not successful coverage. Do not count automated results until the target package and compatible toolchain exist and execution is authorised.

Memory report must identify actual subject revision, runtime, instrumentation, twelve per-workload peak library-owned byte observations and corresponding allocation trace references, review reference and concurrency/payload conditions. Shape/numeric checks alone do not establish trustworthy measurement. Obtain independent review of instrumentation and raw traces.

No consumer-owned IAM, durable custody, storage, auditing or policy responsibilities are introduced. G2/G3/G4, coverage thresholds and production assurance remain unverified. The current submission extends all five requested work packages. Traceability is a source-linked test location index, not evidence of exhaustive execution. The governing assertion matrix in docs/acceptance-tests.md remains the single requirements register.

