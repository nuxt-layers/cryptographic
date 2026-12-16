# Cryptographic acceptance test specification

**Status:** proposed executable-test specification for accepted target contract 1. No executable tests or implementation acceptance evidence is supplied by this change. This document specifies verification, not new functional requirements. CONTRACT.md and governing architecture prevail; do not implement a contradictory assertion until the owner resolves the source requirement.

## 1. Authority and baseline

| Reference | Accepted source and scope |
|---|---|
| A | [Architecture](https://github.com/nuxt-layers/architecture/tree/97a702be1950ede898bf01137b4f0e46bfb2934e), including AGENTS.md, CONTRIBUTING.md, ADR-0012, 0013, 0019, 0020, 0022, Engineering, Capability, TypeScript Package, Security and Privacy standards. |
| D | [Cryptographic conceptual design](https://github.com/nuxt-layers/architecture/blob/97a702be1950ede898bf01137b4f0e46bfb2934e/docs/libraries/cryptographic/stateless-library-record.md), §§1–7; [artefact declaration](https://github.com/nuxt-layers/architecture/blob/97a702be1950ede898bf01137b4f0e46bfb2934e/docs/libraries/cryptographic/artefact.json). |
| P | [Public contract](../CONTRACT.md), accepted target revision 12a9486b50251e76a0a1a076c0203d27fbe9410162947acd050156c8a7987cb2; references below use heading names and numbered sections, not mutable line numbers. |
| M | [Capability declaration](../capability.json), [infrastructure requirements](../infrastructure-requirements.json), [toolchain](../toolchain.json), [AGENTS](../AGENTS.md), [resources](../RESOURCES.md). |
| I | [Infrastructure public contract](https://github.com/nuxt-layers/infrastructure/blob/a6836cea3c0758c5b3fa8cbea5988d2f83549fa1/CONTRACT.md); selected-mode facilities only, no dedicated cryptographic service assumed. |
| T | [Development Tools](https://github.com/nuxt-layers-test/development-tools/tree/90c71d8da43e1cd5e8f5d0aa381c2086d54eecdc215d4d3944e6955e387ded31); shared configuration, development protocol and toolchain catalogue. |
| V | [Reference vectors](reference-vectors/README.md), [expected wire commitments](reference-vectors/expected-wire.json), [profile security review](profile-security-review.md). Exact normative cryptographic references are in P and RESOURCES.md. |

Current state: PRs #1 and #2 merged; no package manifest, source implementation, executable artefact tests or lockfile exists. Python reference fixture tools are documentation evidence, not the implementation or Vitest suite. Retain the previous 44 C/K/S identifiers for traceability; extend them using parameter identifiers below, and add narrowly scoped A cases for architectural and type obligations. No required test is waived by the lack of production code.

## 2. Ownership and oracle rules

Cryptographic owns versioned profiles, canonical representation, context binding, cryptographic operations and orchestration, security-floor enforcement, bounded handles/work and source-owned result facts. Consumers supply effective policy, authority, context, selected keys, persistence, data classification, replay protection and publication. Custodians own durable keys, actual eligibility, nonce reservation persistence, recovery and disposal. Staging owners own isolated storage and quarantine. No IAM, Policy, Clock, Error Normalisation runtime, Storage, Audit or other artefact is needed to independently test the library. Use opaque synthetic identifiers, scripted authority decisions and documented ports. Test the library response to external facts, not the generation of business decisions. Real selected-mode provider evidence tests the integration guarantee at its owning boundary, not library ownership of the provider.

All automated assertions use independent expected values, never expected results calculated by the subject. Unless a case says otherwise, a valid fixture uses a supported profile, compatible capabilities, authorised synthetic decision, exact independently supplied context, valid key references, sufficient budget and appropriate facility. Change one dimension per negative scenario, preserving all other prerequisites, so that the result is attributable. For compound failures use explicitly ordered gates (S06–S08). The same fixture must have a positive control. Assert required port interactions through the public port only; do not assert private call graphs, implementation class names or algorithm implementation choices. Where the contract mandates ordering, assert the happens-before relationship rather than an arbitrary exact sequence of nonessential calls.

### Result oracle (applies to every row)

- Success: contractVersion 1, status success, operation-specific value, no error; validate shape, exact relevant bytes/fields, absence of secret/live provider objects from portable output, and independent returned byte copies. No invented commitment, publication, trust or identity.
- Invalid: only verify/verifyDigest, status invalid, VERIFICATION_FAILED with outcome failed; only a completed negative check. Failure on those two operations includes verification indeterminate; all other failures have status failure and no usable value. No promise rejection or arbitrary thrown exception escapes while execution remains possible.
- Failure facts: assert exact source cryptographic, catalogue schema/revision, inputCode, code/messageKey, category, retry and actual outcome per P §3; bounded secondary/effect facts, safe correlation only where allowed. Do not require optional fields when absent. No raw exceptions, secrets or input bytes in error facts. Primary terminal cause retained; no automatic retry. No success after terminal response.
- For structural invalid input require rejection before expensive/irreversible work; distinguish malformed/out-of-range declaration (I) from valid admitted work exhausting a budget (R). Assert no key access on structurally rejected inputs where no provider evidence is needed. For an authorised operation that reaches protected work, assert cleanup and no usable partial output on failure. Inputs unchanged throughout.
- Abbreviations in the matrix refer to P §3 complete error mapping: I INVALID_INPUT; U UNSUPPORTED_PROFILE; P PROTECTION_REFUSED (when used as an error, not source reference); K KEY_UNAVAILABLE; V VERIFICATION_FAILED; R RESOURCE_LIMIT; A PROVIDER_UNAVAILABLE; S STAGING_FAILED; L CLEANUP_UNCONFIRMED; C CANCELLED; T TIMEOUT; Q PROVIDER_OUTCOME_UNKNOWN; F INTERNAL_FAILURE. Apply the proposed precise precedence in Q10 after owner approval and contract reconciliation; until then CONTRACT.md prevails.

## 3. Phase 1 — requirements and assertion matrix

Every row is a parameterised group. IDs C05.a etc identify individual scenario groups; append fixture/profile/operation/port names to produce stable unique executable case names. Each row states minimum environment and source; the preconditions above are inherited. Positive and negative inputs explicitly listed are all required when applicable. Pass only when every expected assertion and prohibited effect holds. Environment codes: N isolated Node Vitest; B actual browser Vitest; Y independent TypeScript compile/package check; X independent reference/primitive provider evidence; R real selected provider/staging integration; FZ bounded fuzz/property; M measured local workload; E reviewed alternative evidence. Gates and project assignment in §§5–7.

### 3.1 Architecture, contracts and types

| ID / source / environment | Preconditions and action | Required observable result |
|---|---|---|
| A01 / A,D§1,P§1,5,M / Y,N | Inspect published manifest/export map, dependency closure and clean installed package; compare capability and infrastructure declarations with contract. Import only root package in fresh Node project without framework. | Root ESM and declarations resolve; no private exports, Nuxt/Vue/Nitro, named peer artefact or undeclared runtime dependencies; target metadata removed only on accepted implementation per governance; required selected ports agree. No init, service or installation side effects. |
| A02 / P typed root, §3 / Y,N | Compile valid and intentionally invalid consumer examples for all 19 operations, result variants, content kinds, key roles, handle/locator distinctions, provider/staging signatures, optional controls. Inspect exported runtime constants and canonical schemas. | Valid examples compile; invalid discriminants, missing required fields, wrong return type or fabricated typed handle without assertion fail compilation. Synchronous vs asynchronous contracts match. Runtime validation is independent of TypeScript casts. Every declared export, constant and schema is available in its documented form. Schema naming gap in §9. |
| A03 / P§1,4–6,M / N,B,E | Import and execute unkeyed digest in clean environment with no provider, network, database, env configuration, storage or Nuxt. Inspect browser bundle and public verification mode using only public-key access. | No hidden facility or secret credential required, no persistent side effects, no Node-only dependency in supported browser path. Unsupported browser operations refuse, not emulate private server access. No framework, HTTP, job or GUI supplied. |
| A04 / A security/privacy, P§4,5 / E,N | Inspect selected dependency versions, licence, provenance, threat model and build artefacts; run source boundary inspection and secret scan when authorised. | Reviewed maintained mechanisms; no bespoke primitive, exposed private data or test-only entropy/provider in production path; supply-chain and applicable security findings handled under governing rules. No assertion of certification. |
| A05 / P§3 results, M / Y,N | Compare declared catalogue, schema, closed results and profile definitions; mutate exported arrays/objects or returned bytes via runtime cast. | Immutable definitions remain unchanged; returned byte mutations cannot change library state, subsequent results or input; invalid typed shape rejected at runtime. No extra runtime package dependency for catalogue validation. |
| A06 / P§5,§7, contract substitute / Y,N,E | Independent synthetic consumer implements documented typed ports/substitute using contract only; compile and exercise each operation with success, denial, failure and verification variants. | Integration is possible without private imports or undocumented setup; substitute is test-only, cannot claim valid production encoding or custody. No requirement that consumer implements encryption orchestration. |
| A07 / P§5,M,I / R,E | Compare each selected mode with declared facilities and actual provider capabilities; exercise absent facilities independently. | Required capability and readiness facts supported for selected mode or fail closed. Unrelated digest/atomic mode remains usable; no mandatory deployment or KMS invented. Provider/host evidence attributed separately. |

### 3.2 Public operations and functional behaviour

| ID / source / environment | Preconditions and action | Required observable result |
|---|---|---|
| C01.a / P§1,5 / Y,N,B | Install package tarball in clean Node consumer and browser harness; import each public operation and constant; invoke with the documented synthetic fixture. | A01–A03; all 19 calls independently consumable with proper sync/async return, no startup or host framework. Browser executes digest and public verification, not just bundles. |
| C02.a / P profiles, §2–3 / N | discoverProfiles() and valid operation/version filters; unknown supported-filter combination; incompatible version; hostile filter. | Exactly seven initial profile IDs, version, formats, algorithms, roles, limits and operation sets specified by P; valid no-match returns []; U incompatible version; I malformed filter; no provider calls for pure discovery. |
| C02.b / P binding, §5 / N,R | createInProcessBinding with valid local public/private runtime key access as selected; unsupported runtime; missing access; incompatible capability/version; insufficient non-exportable or durable reservation guarantee; thrown/rejected capability call. | Valid binding reports compatible version/namespace/capabilities, no provisioning; U/P/K/A/F according to facts; no fallback; real local binding executes selected cryptographic paths. |
| C02.c / P profile validation, §2,5 / N | validateProfile per profile and supported/unsupported operation; create-and-read, historical-only with/without read permission, disabled, absent policy entry; capability revision changes or missing guarantee. | Exact supported description on eligibility; U unsupported, P denied/ineligible, A unavailable capability; no downgrade. Caller decision remains independent; apply denial/absence precedence and revalidate changed capabilities. |
| C03.a / P public encoding, §3 / N,X | validateEnvelope for each mode, canonical complete bounded bytes; altered expected context, omitted/extra/duplicate recipients, inconsistent logical/wire fields, wrong format/profile, truncation. | Structurally valid envelope only; P context mismatch, U unsupported, I malformed; no V/authenticity or authorised recovery assertion; no key operation. |
| C03.b / P canonical metadata, public value encoding / N,X,FZ | encodeValue/decodeValue each of Envelope (three profiles), Digest, Signature, Encapsulation and WrappedKey (durable/derived). Independently constructed valid bytes; wrong kind/profile/version/format, invalid UTF-8, BOM, duplicate/unknown keys, padding/uppercase hex, noncanonical DER/CBOR/JCS, trailing bytes, length claims and logical/wire mismatch. | Independent byte copy; exact canonical bytes and logical value; reject I/U as mapped, no silent coercion, extra data or authority inferred. Reject indefinite/overlong encodings and duplicate map keys. No secret or handle serialization. |
| C04.a / P digest, §2 / N,B,X | generateDigest/verifyDigest on empty, abc, zero/FF/nontext bytes, equivalent chunk partitions, 1 MiB direct and 64 MiB stream; identical supplied bytes with distinct valid context. | Exact independent SHA-256 bytes and lowercase hex; valid comparison; no context concatenation, text conversion, provider, staging or persistence. Result bytes independent. |
| C04.b / P digest, §3 mapping / N,B | Change one byte of content/digest; wrong digest size/algorithm/profile/encoding; incomplete or extra stream; disallowed profile, missing mechanism, cancel/timeout. | Completed mismatch invalid V; malformed expected digest I, U/P/A/S/C/T as applicable; verification indeterminate on failure, no partial digest. |
| C05.a / P CMS symmetric, §2 / N,R,X | encrypt bytes empty/abc/1 MiB with supplied KEK; independently decode; decrypt complete envelope with matching expected context and key in fresh process, original handles gone. | New CEK, one correct KEKRecipientInfo and authenticated recovery metadata, canonical DER, full tag, recovered identical plaintext; all internal handles disposed; no original process state. |
| C05.b / P CMS symmetric, §3 / N,R | Wrong KEK/version/role, missing key, altered wrap, missing/extra recipient, invalid tag/AAD, provider refusal. | I/P/K/V/A as observed; no plaintext, no alternate key resolution or weaker protection; cleanup. |
| C06.a / P CMS recipient, §2 / N,R,X | encrypt with 1, 2 and 32 small caller-selected recipients, reordered input list; recover independently with each matching private operation in fresh processes. | Same CEK per envelope, fresh distinct encapsulations, every supplied recipient bound bijectively to exact DER set, canonical order, complete recovery; no partial recipient success. |
| C06.b / P CMS recipient, §2,3 / N,R | 0 or 33 recipients, duplicates including actual-key alias, missing/invalid recipient, failure in middle of recipient processing, weaker alternate mode, changed recipient metadata/ciphertext. | I/P/K/A/V as observed, no envelope or plaintext, no omission/substitution/fallback; release all acquired temporary handles. |
| C07.a / P direct COSE, §2 / N,R,X | Explicit direct permission and matching durable reservation; encrypt empty/abc/1 MiB; decrypt with independently resolved same actual key. | Correct tagged COSE wire, exact nonce and AAD, matching reservation charged before encryption; original bytes recovered; no fallback from envelope mode. |
| C07.b / P direct COSE, §2,3 / N,R | Direct permission absent/false, recipient/hybrid required, wrong/missing/uncertain/exhausted reservation, incompatible provider. | P/Q/R/A as mapped, no unreserved cryptographic use or fallback, no nonce reuse. |
| C08.a / P key establishment, typed root / N,R | generateTemporaryDataKey under eligible profile/purpose; distinct successive generation, same and incompatible binding; release. | Fresh opaque handles, compatible use only, no raw key; release confirmation and local invalidation. |
| C08.b / P standalone ML-KEM / N,R,X | encapsulate and decapsulate using matching trusted public/private references, exact purpose/context, independent standalone wire; attempt different recipient, context, purpose, provider or role, malformed ciphertext length. | Correct wire and compatible scoped derived handles, no secret or implicit-rejection validity claim; I/P/K/U as applicable. Well-shaped changed KEM ciphertext is not required to fail at decapsulation; subsequent authenticated unwrap must not recover. |
| C08.c / P COSE wrap / N,R,X | wrap/unwrap generated data key with durable wrapping key and separately matching derived handles; release original data handle before recovery; independently prove recovered handle works with permitted operation. | Authenticated wrapped wire, correct dataPurpose, locator and derived encapsulation digest; no raw data key, recovered scoped handle usable only as permitted, independent of original handle. |
| C08.d / P wrap, §3 mapping / N,R | Attempt forged, expired, released, cross-provider/session, wrong purpose/profile/direction handles; wrong wrapping key, malformed/changed wire/tag or encapsulation digest; repeated derived wrapping; release twice including failed first release. | I/P/K/V/R/L/A as mapped; no second single-use encryption or secret output. Repeated authorised release succeeds only if confirmed evidence exists; otherwise appropriate refusal/failure; local invalidation precedes cleanup. |
| C09.a / P detached signatures, §2 / N,B,R,X | sign empty, 1 KiB and 1 MiB exact bytes, verify detached signature using independent trusted public key; browser verify same fixture. | Exact profile, pure ML-DSA-65, SHA-512 signed attributes, canonical DER and expected context, valid check; no identity/trust/time assertion or private key in browser. |
| C09.b / P signatures, §3 / N,B | Changed message/signature, incorrect expected key/context, mismatched embedded locator, malformed signature, unsupported digest representation, unavailable provider. | Completed negative check invalid V; malformed I, disallowed representation/key/context P, unsupported U, unavailable A/K; failures indeterminate, never trust embedded identifiers. |
| C10.a / P migration, §2 / N,R | Each of three source modes to each eligible destination mode (3×3), bytes and stream; source historical-read-only permitted; distinct recipient set/key/context, explicit cross-installation transfer using separate bindings. | Source authenticated, fresh destination encryption (initial profiles do not rewrap), correct source/destination profiles and actual key references, exact recovered payload with all destination paths, no old recovery path retained unless selected; original unchanged. |
| C10.b / P migration, §3 / N,R | Tamper source, source disabled, missing source access, destination historical/denied, failure at each source/destination stage including finalise, cancel or timeout; implicit cross-installation use. | V/P/K/S/C/T/Q etc per first actual cause; original unchanged; no usable replacement or key-retirement/commitment assertion. |
| C11.a / P streams, limits / N,R,X | For each envelope mode encrypt/decrypt/migrate stream of 0,1,1 MiB,64 MiB, varied chunk lengths 1..1 MiB; compare equal byte-mode inputs within direct size using controlled fixture entropy. | Same canonical format and exact length, recover equal payload, source consumed once, no seek, confirmed finalise for correct session/outputKind/length before result, no partial readable result. |
| C11.b / P streams, §3 / N,R | Missing/incompatible staging for keyed stream; atomic bytes and digest stream without staging; over-limit declared input or chunk. | Fail affected operation S/P/A as actual facility fact; unrelated operation succeeds; I malformed/oversized input, R exhausted valid budget; no unbounded allocation. |
| C12 / P streams, failure / N,FZ | Single-use iterable yields too few/too many bytes, throws synchronously/asynchronously, stalls, emits oversized chunk or wrong type; corrupt/reordered encoded protected bytes. | I/S/C/T/V as mapped; no complete result; close/stop own iteration where possible, request invalidation and release; do not require caller-owned source close or detect reorder of unframed plaintext independently. |
| C13 / P staging ports, results / N,R | Stage returns wrong session, offset/count, kind, final reference, final length, missing auth tag, contradictory/unknown acknowledgement; inspect result before resolution. | No success/finalisation before authentication and exact acknowledgement; failure F/S/Q as actual mapped fact, bounded cleanup and effect references. No consumer publication decision. |
| C14 / P authority, §4–5 / N | Script authority positive then false/rejected/pending, provider eligibility changed before key use or output release, policy revision changed; supply missing required decision. | Check documented boundaries within budget, P refusal or other mapped operational failure, no usable output after known invalidation; release/invalidate, no IAM/session/policy engine. |

### 3.3 Cryptographic correctness and independent reference evidence

The seven profiles use the exact definitions in P, not an implementation-generated oracle. Pin independent fixture inputs, dataset revision, case IDs, tool/provider versions and hashes. V supplies a deterministic writer and reader; verify repository copies reproduce expected-wire.json before relying on them. The reference writer is never imported into the package. Primitive evidence may come from independently reviewed provider vector runs rather than a duplicate primitive implementation. Deterministic seeds are allowed only in isolated fixture tooling; do not mandate a production entropy injection export.

| ID / source / environment | Action and preconditions | Required assertion |
|---|---|---|
| K01 / P SHA-256, FIPS 180-4 / N,B,X | Empty, abc and independently generated binary/multichunk vectors; compare generated digest and verification. | Exact 32 octets/64 hex; empty e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855; abc ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad. |
| K02 / P AES-GCM, NIST CAVP / X,N | AES-256 vectors with 96-bit nonce and 128-bit tag, empty and nonempty plaintext/AAD; flip tag or AAD. | Exact ciphertext/tag with vector key/nonce; failed authentication has no plaintext; reject truncated tags. Provider-level vector evidence accepted for primitive; library path still tested. |
| K03 / P CMS KDF/wrap, RFC 3394 §4.6, RFC 5869 A.1 / X,N | Published KEK wrap/unwrap and HKDF vector; altered wrapped bytes. | Exact expected output, negative unwrap fails; independent public wrap is authenticated COSE, never raw KW; no custom primitive. |
| K04 / P FIPS 203, NIST ACVP / X,N | Selected ML-KEM-768 provider keygen/encap/decap reference cases and invalid lengths; use resulting public/private synthetic fixtures in library operations. | Exact deterministic reference output where test vector specifies entropy, correct implicit rejection; no public durable keygen API or oracle. |
| K05 / P FIPS 204, NIST ACVP / X,N | Selected ML-DSA-65 provider keygen/sign/verify references; negative verification; use fixture key with contract signature. | Exact deterministic reference result where specified; positive/negative signature correctness, no durable keygen or deterministic production signature requirement. |
| K06 / P CMS, RFC 9629/9936/9882 / X,E | Independently process published examples and review exact selected identifiers/parameters, DER attributes and KDF info. | Standards controls pass or documented out-of-profile differences; no claim generic examples are compliant with this application profile. Whole-CMS parser limitation in V must be resolved for selected implementation. |
| K07 / P COSE/JCS, RFC 9052/9053,8949,8785 / X,N,FZ | Independent canonical CBOR/JCS fixtures including field order, absent/present-empty and critical metadata; reject noncanonical equivalent representations. | Exact canonical bytes and AAD; correct strict rejection; no silent normalisation of incoming protected bytes. |
| K08 / P symmetric CMS,V / X,N,R | Reproduce symmetric fixture and recorded hash; package consumes independent envelope, independent decoder consumes package output. | Exact deterministic wire when fixture entropy can be controlled; otherwise compare canonical structural fields and independently authenticate actual randomised output. Verify known-answer intermediate DER recipient SET/AAD and exact plaintext. |
| K09 / P recipient CMS,V / X,N,R | Reproduce two-recipient fixture; independently decode UKM, KDF info, wrapped keys, recipient set and authenticate both paths; package and independent reader cross-consume. | Exact deterministic reference wire hash, both recoveries, correct binding and all expected paths; no secret output in production. |
| K10 / P COSE direct/wrap,V / X,N,R | Reproduce direct and durable wrap fixtures and compare protected map, AAD, nonce, ciphertext/tag and hash; cross-consume actual outputs. | Exact reference bytes, independent recovery and unwrap; negative cases reject. |
| K11 / P standalone ML-KEM,V / X,N,R | Reproduce standalone JCS and derived wrap fixtures, exact KDF info and encapsulation digest; cross-consume; substitute purpose/encapsulation. | Exact reference hashes, correct independent recovery and authenticated derived binding; no recovery for altered context or encapsulation. |
| K12 / P detached signature,V / X,N,B | Reproduce signature fixture, compare signedAttrs DER and SHA-512, verify package-generated signature independently and reference signature through package. | Exact reference hash in deterministic fixture; valid independently verified production signature without forcing identical random signature bytes. |
| K13 / P canonical/profile binding / N,FZ,X | For each keyed profile mutate wire fields individually: context, presence, profile/mode, algorithm, key/recipient set, UKM, nonce/tag, length, ciphertext, signature, critical labels and attributes. Include remove/add/reorder duplicate cases; independently construct valid alternate representation as positive control where permitted. | Noncanonical/unsupported structural rejection or completed authentication failure; no usable output from affected negative operation. An authorised CEK holder can construct a new valid envelope: do not demand origin authentication from AEAD. |
| K14 / P compatibility, §5 / N,Y,X | Read pinned prior-format fixtures after process restart and compatible version upgrade; historical policy read allowed/denied, disabled, unsupported version; attempt creation under historical-only. | Exact historical bytes interpreted unchanged, eligible reads only, creation refused; no downgrade or archived-data ownership. First release uses immutable independent baseline fixtures; subsequent releases add accepted historical fixtures. |

### 3.4 Security, failure and resource guarantees

| ID / source / environment | Action and preconditions | Required assertion |
|---|---|---|
| S01 / P canonical context, §3–4 / N,FZ | Keep valid protected value and eligible key access fixed; independently substitute installation, source, purpose, scope, tenant, group, resource, version, additional bytes and optional presence; valid identifiers 1/128 ASCII, invalid 0/129/illegal first char or characters; missing tenant/group where required by supplied scope; invalid scope. | I malformed, P mismatch; keyed recovery/wrap/signature cannot succeed with incorrect context; compare exact canonical bytes including absent vs empty when valid. Unkeyed digest unchanged for same bytes. No identity lookup or entitlement evaluation. |
| S02 / P key access, §2–4 / N,R | Parameterise wrong role/version/namespace/purpose/scope, mismatched resolved actual identity, fabricated access, refused/missing/revoked/expired provider eligibility; valid historical public verification authorised independently. | I/P/K/A as actual fact; no unsafe key use, reactivation or oracle; historical verification reports cryptographic validity only. |
| S03 / P profile floors, §2 / N | Mandatory hybrid/non-exportable/recipient constraints with incompatible profile/provider; absent direct permission; eligible positive controls; attempt weaker parallel recovery. | P for denied/incompatible guarantees, U unsupported mandatory mechanism where applicable; no downgrade/raw export/partial recovery path, no invented policy. |
| S04.a / P nonce limits, §2 / N,R | Fresh CEK encryption, conflicting or malformed reservation, wrong actual key/byte count/nonce, exhausted/uncertain reservation; simulate cancel/failure after reservation; four concurrent calls. | One encryption per fresh data key, confirmed reservation before reused key work, no reclaim/reuse of spent/uncertain nonce; P/R/Q/A as mapped. Test actual-key reservation persistence across restart only in selected provider evidence. |
| S04.b / P usage caps / N,R,E | Provider boundary fixtures representing 2^20 invocations and 2^36 plaintext bytes; just below, exactly exhausted, stricter provider bound, aliases and restart, concurrent reservations at last available slot. | No use beyond either cap; provider charges full data length before use, counts failed/uncertain reserved work; library refuses exhausted/unsafe facts. Use preseeded accounting in provider test harness, never allocate 64 GiB or execute million operations merely to reach bound. |
| S05 / P temporary handles, §2 / N,R | 64 live handles, 65th; expiry just before/at/after 60 s, tighter lifetime, use does not renew; abandonment, release confirmed/failed, cross-binding/session, fabricated or serialised handle. | Bounded admission R; expired/invalid handle P, malformed I; local invalidation despite cleanup failure, no subsequent key use; provider expiry/disposal demonstrated separately. Handle has no portable raw key. |
| S06.a / P port interfaces and mapping / N | For each reachable public operation, inject every applicable port fact at each reached capability, resolve, reserve, generate, encap/decap, CMS/COSE wrap/unwrap, encrypt/decrypt, sign/verify, release, reconcile stage; use table below. | Exact mapped primary result, secondary/effect facts, no usable partial result, no retry. Only verify/verifyDigest completed negatives use invalid status; decrypt/unwrap negative auth is failure. |
| S06.b / P results / N | Port throws, rejects, returns malformed/contradictory result or wrong version, impossible success value, invalid effect reference; two simultaneous independent calls with one failing. | F for contradictory/unmapped faults; bounded error without raw details; unaffected call independent; cleanup of acquired resources. |
| S07 / P deadlines, §2–3 / N,R | Cancel before dispatch, while each blocking call/stream/finalisation pending and after success; controlled elapsed time at 10 s provider and 30 s whole limits, tighter controls; late provider success/failure; cancellation racing timeout. | First terminal C/T retained, no late success, no new protection work after terminal, safe bounded cleanup and qualified uncertain effects; confirmed success not retrospectively changed. No assumption remote work stopped. |
| S08 / P staging, §2–3 / N,R | Inject begin/read/write/finalise/invalidate/reconcile failure and uncertain effect; cancellation during cleanup, unknown remote effect; independently inspect provisional storage with selected real provider. | S/L/Q/F as mapped, primary cause retained, cleanup fact secondary where applicable, no usable partial result; only exact confirmed finalisation releases completed reference. Owner proves isolation/quarantine, not library storage implementation. |
| S09 / P source catalogue, complete mapping / N,Y,E | Validate catalogue against published Error Normalisation contract schema/token constraints; produce each 13 code via reachable inputs, compare code/messageKey/category/retry/outcome, secondary and effect fields. | Exact catalogue table, stable codes, no duplicate/unknown definitions, no invalid tokens or extra secret fields; compare against source contract only, no imported normalisation runtime or tests of external projection. |
| S10 / P bounded validation, A security / N,FZ | Hostile proxy/getter, malformed/oversized length claims, wrong JS type, noncanonical nesting, random binary and structured inputs; seed reproducible parser corpus. | Typed I/U/F as appropriate, no arbitrary exception or unbounded allocation, no provider call for pre-work rejection; fail on crash/hang, record reproducible seed/counterexample. |
| S11 / P latency, §2 / M,N | Four simultaneous 1 MiB digest/check, encryption/decryption per supported local mode; 1 KiB sign/verify; generation/encap/decap/wrap/unwrap. Hold four admitted calls pending, attempt fifth. | Each specified local workload p95 <=250 ms; four admitted operations, fifth refuses R before dispatch (proposed Q03). No security relaxation. |
| S12 / P stream workload, §2 / M | Four simultaneous 64 MiB streams per applicable digest/protection operation; include exact completion and finalise. | Each >=4 MiB/s payload and <=30 s completion; <=1 MiB additional digest buffer and <=16 MiB additional protected-stream working memory per stream, excluding caller storage as defined; measure actual peak not total process RSS alone. |
| S13 / P limits, §2 / N,FZ,M | Parameterised limit matrix below: min, valid max-1/max, max+1, tighter setting, attempted relaxation, malformed control; compare valid admission vs resource exhaustion. | I malformed/out-of-range, R exhausted valid budget; no truncation/unbounded queue/allocations; profile/provider tighter caps prevail; all exposed limits agree with published defaults. |
| S14 / P §4, A security / N,X,E | Simulate unavailable entropy/mechanism, provider outage and malformed auth; review entropy source, side channels, timing/error oracle and dependency integrity under threat model. | Fail closed A/P/U as applicable; no deterministic production entropy or unsafe fallback; externally observable secret-dependent distinctions assessed and treated. Timing review not blanket constant-time certification. |
| S15 / P §1,2,4,5 / N,B,E | Snapshot input arrays and objects before success/failure; inspect logs/diagnostics, import and operations with denied unsolicited network/storage access; inspect safe operation facts. | No input mutation, no library-owned persistence/cache/telemetry/diagnostic disclosure, no key/plaintext/ciphertext/signature/digest bytes or raw identifiers in diagnostics; supplied ports only where documented. |
| S16 / P §5,7,M,I / R,E | Exercise real in-process and each selected remote custody/protected staging mode using same public suite; provider restart, authorised new key version, old readable key, refusal on revoked/private key; recover old/new fixture and migrate. | Prove actual selected-mode guarantees and compatibility, independent recovery and non-exportability where required. Custodian owns rotation/recovery policy, staging owner owns storage; evidence attributed accordingly. Missing facility blocks selected mode only, not unrelated functionality. |

### 3.5 Exact failure and limit parameterisation

For S06/S09, use the following independent expected mapping from P §3. For every reachable operation/port pair enumerate successful dispatch and each applicable fact; mark genuinely impossible combinations N/A with reason, not skipped silently. For source/stream errors use S, not generic provider unavailability. Test failure before dispatch and during execution when both occur; outcome follows observed state, not guessed rollback.

| Fact / trigger | Code | Category | Retry | Outcome rule |
|---|---|---|---|---|
| Invalid shape, contradictory input, excessive declaration | INVALID_INPUT | invalid | no | rejected before work; failed during processing |
| Unsupported version/profile/mechanism | UNSUPPORTED_PROFILE | invalid | no | rejected/failed |
| Refused authority, unsafe reservation, invalidated access | PROTECTION_REFUSED | forbidden | no | rejected/failed |
| Missing required authorised key/version | KEY_UNAVAILABLE | unavailable | conditional | rejected/failed |
| Completed negative authentication/comparison | VERIFICATION_FAILED | invalid | no | failed |
| Valid work exceeds capacity/usage | RESOURCE_LIMIT | throttled | conditional | rejected/failed |
| Required provider/entropy unavailable | PROVIDER_UNAVAILABLE | unavailable | conditional | rejected/failed |
| Stream/staging source or I/O failure | STAGING_FAILED | unavailable | conditional | rejected/failed |
| Required cleanup failed or unconfirmed | CLEANUP_UNCONFIRMED | unavailable | unknown | failed/uncertain |
| Cancellation accepted before terminal success | CANCELLED | conflict | conditional | cancelled |
| Deadline exceeded before terminal success | TIMEOUT | unavailable | conditional | timed_out |
| Uncertain external effect | PROVIDER_OUTCOME_UNKNOWN | unavailable | unknown | uncertain |
| Contradictory/unmapped provider result or runtime fault | INTERNAL_FAILURE | internal | unknown | failed/unknown |

Code/messageKey = cryptographic.<lowercase inputCode preserving underscores>. Effect state confirmed/absent/unknown/not-applicable; never infer absent from timeout/cancel. Test primary cancellation/timeout plus uncertain effect, primary provider failure plus cleanup failure, successful protection with mandatory cleanup not established, and false/contradictory finalisation. No automatic replay. Port contract names and exact success values derive from P typed root/ports, including both CMS and COSE methods, not private implementation.

| Bound (P §2) | Test values and interpretation |
|---|---|
| Direct content 1 MiB; streamed 64 MiB | 0,1,max-1,max,max+1 bytes; separate wire overhead <=1 MiB beyond content. Stream declared length 0 with nonempty source fails. |
| Context <=16 KiB; combined encoded metadata <=1 MiB; key reference/recipient entry <=16 KiB | Construct exact canonical UTF-8/DER/CBOR size using independent fixture encoder; max and max+1; check actual combined overhead, not just field counts. Where profile encoding prevents a given exact size, use greatest valid size and first greater reachable size. |
| Recipient count <=32 | 1,2,31,32,33; 0 invalid for recipient mode; duplicate logical/actual IDs and aggregate bound independently. |
| Signature <=64 KiB representation; message <=1 MiB | Profile exact ML-DSA signature length 3309 octets and DER total representation cap; altered length; message 0,max,max+1. No arbitrary digest mode for initial profile. |
| Identifier 1–128 ASCII | 0,1,128,129; valid punctuation after first alnum, non-ASCII, invalid first char. |
| Chunk <=1 MiB | 1,max,max+1; empty stream zero bytes; do not invent requirement for zero-length individual chunk beyond exact bounded completion. |
| Frames <=65,536 | Only applicable to supported framed profiles; initial whole-message profiles have none. Verify no claim of framed support; activate boundary tests if accepted profile added. |
| Work <=4 per binding/direct digest executor; live handles <=64 | 1,4,5 simultaneous admitted; 63,64,65 live; independent binding/executor isolation; no unbounded wait. |
| Deadlines 30 s overall/10 s per call; handle lifetime <=60 s | Controlled elapsed before/at/after limits, tighter valid budgets; provider budget cannot exceed remaining overall budget; no renewal by use. |
| Fresh GCM one invocation; reused actual key <=2^20 invocations and <=2^36 plaintext bytes | S04.a/b; exact full byte reservation, no nonce reuse after error, cancel, unknown effect. |
| Additional memory <=1 MiB digest, <=16 MiB protected stream | S12; include concurrent library-owned buffers, exclude explicitly caller-owned input/output/staging only. |

## 4. Requirement coverage and exclusions

This is the requirements-to-test index; rows in §3 supply the detailed assertions and source references. During executable development maintain a machine-readable or reviewed traceability list keyed by these stable case identifiers; record all individual mandatory clauses and applicable port/operation combinations, evidence type and outcome. Require 100% applicable mandatory requirement, public-operation and guarantee coverage (executed tests or explicitly accepted alternative evidence). A missing applicable case is a failure of acceptance; a not-run, blocked or inconclusive result is not a pass.

| Source requirement group | Coverage |
|---|---|
| A/D§1 ownership, A engineering/TypeScript/ADR-0012/0019/0022, M root declarations | A01–A07,C01,S15 |
| P§2 profile floors, immutable IDs and policy intersection | C02,S03,K06–K14 |
| P§2 encryption/recovery, complete recovery set, no raw keys | C05–C08,K08–K11,K13,S01–S05 |
| P§2 streams, exact length, protected staging, failure | C11–C13,S06–S08,S12–S13 |
| P§2 temporary keys, expiry, nonce/usage | C08,S04–S05,S07,S13,S16 |
| P§2 digests and signatures | C04,C09,K01,K05,K12,S11–S12 |
| P§2 migration, historical compatibility and failure | C10,K14,S06–S08,S16 |
| P§3 public types, schemas, canonical formats and structural validation | A02,A05,C01–C03,K07–K13,S10 |
| P§3 context/key facts, supplied ports, closed results/catalogue | C14,S01–S10,A06 |
| P§4 privacy, security, safe evidence and no IAM ownership | A04,S01–S03,S09,S14–S15 |
| P§5 headless/browsers, conditional facilities, provider interoperability | A01–A03,A07,C01–C02,S16 |
| P§6 inapplicable GUI/help/i18n and locale-neutral message keys | A01,A03,S09 |
| P§7 G2 implementation and reviewed exact profile definitions | all applicable §3 tests plus A04,V and §9 resolution |
| P§7 G3 independent consumer, security, interoperability and performance | C01, K01–K14, S01–S16, A06–A07 |
| P§7 G4 consumer journeys | owner/host evidence only, §8 |
| P§2 exact approved limits and accepted toolchain | S04–S05,S07,S11–S13,A01,A04 |

### Operation coverage index (all 19)

| Operation | Primary and supplementary groups |
|---|---|
| discoverProfiles | C02.a,A02 |
| createInProcessBinding | C02.b,A02,S06,S16 |
| validateProfile | C02.c,S03,C14 |
| validateEnvelope | C03.a,S01,K13 |
| encodeValue | C03.b,K07,S10 |
| decodeValue | C03.b,K07,K13,S10 |
| encrypt | C05–C07,C11–C14,S01–S08,K08–K10 |
| decrypt | C05–C07,C11–C14,S01–S08,K08–K10 |
| generateTemporaryDataKey | C08.a,S05,S06,S11 |
| encapsulate | C08.b,K04,K11,S05–S06 |
| decapsulate | C08.b,K04,K11,S05–S06 |
| wrap | C08.c/d,K10–K11,S04–S06 |
| unwrap | C08.c/d,K10–K11,S02,S05–S06 |
| releaseTemporaryHandle | C08.a/d,S05–S07 |
| generateDigest | C04,K01,S07,S11–S13 |
| verifyDigest | C04,K01,S07,S09,S11–S13 |
| sign | C09,K05,K12,S01–S03,S06 |
| verify | C09,K05,K12,S01–S03,S06 |
| migrate | C10,C11–C14,K14,S06–S08,S16 |

Inapplicable: HTTP/API routes, events, database migrations/transactions, owned records, queries/export, account membership, authentication sessions, policy/procedure decision engines, IAM access checks beyond supplied facts, consumer idempotency/replay, application queues/jobs, logging/auditing/reporting, GUI/component/SSR/hydration/accessibility/localisation/help, Nuxt runtime, provider provisioning and deployment. Test absence of unapproved responsibilities (A01/A03/S15), not fictional interfaces. Native cryptographic byte representations and error keys are applicable, not data export or translated messages. No real platform artefact required for independent acceptance.

## 5. Phase 2 — classification, minimum environments and coverage strategy

| Project / evidence | Scope and classification | Minimum environment |
|---|---|---|
| contract | A02/A05, C02–C03, S09; contract/type/structural guarantees | Vitest Node plus separate TypeScript compile fixtures |
| functional | C04–C14, S01–S08, S13, S15; public acceptance and dependency failure orchestration | Vitest Node; real in-process primitives for correctness, controlled port doubles for isolation/faults |
| known-answer | K01–K12; independent oracle, profile interoperability | Vitest Node against pinned fixtures, selected provider primitive evidence X; independent reader/writer outside package |
| security | S01–S10,S13–S15,K13; negative/property/fuzz tests | Vitest Node; bounded seeded corpus; reviewed specialist evidence E |
| browser | A03,C01,C04,C09,K01,K12,S15; runtime/compatibility | Vitest browser project with actual supported browser through approved Playwright baseline, no Nuxt or DOM simulation |
| independent-consumer | A01,A06,C01,K14; compile, runtime, package compatibility | Clean temporary install of packed artefact, independent TypeScript consumer; no workspace aliases |
| provider | A07,S16 and real-provider subset C02/C05–C13/S02–S08/K08–K12 | Selected local/remote/staging integration, isolated fixture resources and documented capabilities, no production credentials |
| performance | S11–S13 | Dedicated recorded local Node/in-process runtime; separate serial benchmark invocation with controlled concurrency, no coverage instrumentation |
| implementation unit | Only internal pure helpers/invariants not effectively observable through public surface | Vitest Node or supported browser as applicable; derive when implementation exists; no private coupling in acceptance suite |
| review | A04, S14, provider evidence, normative profile/fixture review | Accepted traceable evidence; no fabricated automated result |

A case may run in multiple environments for a distinct guarantee, but define the assertion once where practical. Do not duplicate the Node suite in browser; select digest/public verification and relevant common guarantees. Separate test-only provider validation from actual selected provider acceptance. Never use mocked cryptographic output to demonstrate known-answer, independent interoperability or actual security. Provider primitive evidence may establish algorithm correctness, while package tests establish orchestration and wire formats.

**Proposed coverage gate (test engineering decision, not a change to architecture):** library-owned production TypeScript statements >=95%, lines >=95%, functions >=95%, branches >=90%, measured separately for instrumentable Node/browser source and merged using compatible coverage maps. Require all applicable security-critical branches (validation, profile denial, authentication, reservation, handles, failure and finalisation) exercised or explicitly reviewed with justified alternative evidence. Exclude generated declarations, tests, reference tools, external libraries and non-executable metadata from code coverage; do not exclude security paths merely to pass. Review per-file uncovered paths; do not use a global average to conceal untested modules. Coverage is supporting evidence, never a substitute for the 100% requirement/operation traceability gate. Thresholds are proposed for owner acceptance in this PR, not represented as existing architecture mandates.

Property/fuzz strategy: generate valid bounded context/locator/content structures and canonical values, then mutate one property; assert round-trip canonicality, exact digest equivalence for arbitrary chunk partitions, input immutability, stable failure classes and no successful authentication of altered protected bytes (subject to cryptographic assumptions and valid authorised re-encryption distinction). Use fixed seeds and bounded case counts/time; persist minimal counterexamples as regression fixtures. Prefer targeted mutation of security decisions (skip context compare, accept truncated tag, ignore reservation, bypass finalisation, return late success) and require corresponding tests fail when a deliberate test-only mutant is introduced later. No mutation engine dependency mandated; do not modify production code in this stage. General fuzzing cannot prove absence of side channels or mathematical security.

## 6. Phase 3 — test suite architecture and harness

Proposed layout, to be created during authorised executable development only:

```text
tests/
  contract/                 exports, types, schemas, catalogue, validation
  functional/               complete public operations, lifecycle, streaming
  known-answer/             immutable independent vector checks
  security/                 negative, fault, race, property and fuzz cases
  browser/                  digest and public-key verification
  consumer/                 clean packed-package consumer and compile fixtures
  provider/                 selected-mode integration
  performance/              dedicated local workload measurements
  unit/                     justified internal unit tests when source exists
  fixtures/                 typed synthetic factories, pinned vectors, port doubles
  support/                  controlled asynchronous harness, cleanup, evidence
```

Name files by public responsibility (e.g. digest.contract.test.ts, recipient-envelope.acceptance.test.ts). Use describe labels with stable IDs and parameter names (S06.encrypt.reserve.uncertain). Keep test inputs, expected values and fixture revisions visible; do not hide assertions behind broad generic helpers. A shared scenario may run in multiple projects; retain environment suffix in evidence. Type-only positive/negative compile fixtures run with tsc, using explicit expected compile errors for negative cases; do not rely on Vitest transpilation alone. TypeScript strict settings and root public import only for acceptance and consumer code.

### Toolchain and commands (proposed future scripts, not currently available)

M pins Node 26.14.0, Corepack 0.36.0, pnpm 12.25.1, TypeScript 6.0.3, @types/node 26.6.11. T lists Playwright 1.66.0; use that accepted compatible baseline for real-browser fixtures after declaration. Vitest and its coverage/browser adapters are not currently pinned by T or M. Q08 proposes the matching stable 5.1.2 set, subject to compatibility and shared-baseline approval under ADR-0013; record exact reviewed versions in the owning package and synchronised toolchain/lockfile at implementation. Do not infer an existing version, install tools now or modify shared resources. Use Vitest projects in one configuration, with matching coverage adapter; no Nuxt/test-utils, no artificial Nuxt host. Browser engine(s) and supported runtime compatibility must be documented by implementation. No paid service or hardware prerequisite.

Proposed script contract once package tooling exists (names are test-harness engineering choices, not public package operations):
```powershell
pnpm run test:types
pnpm run test:contract
pnpm run test:functional
pnpm run test:known-answer
pnpm run test:security
pnpm run test:browser
pnpm run test:consumer
pnpm run test:provider
pnpm run test:performance
pnpm run test:coverage
```
Each script invokes the corresponding named Vitest project in non-watch mode (types uses tsc, consumer may orchestrate packaging/compile). test:coverage includes instrumentable local projects, not performance or remote fixtures. Provider script selects explicitly configured isolated modes; missing required configuration yields blocked evidence, not pass or silent skip. Commands above are documentation of intended usage only; none executed and no package scripts created.

### Fixture contract and independent expected values

- Build a valid synthetic Request from literal opaque IDs and independently supplied effective constraints, authority callback, selected profile and explicit controls; create independent expected context and clone input arrays to detect mutation. No fixture derives expected context from protected bytes.
- Use small factory functions for each valid scope and mode, selected profile, KeyRef/KeyLocator, portable value, typed provider capabilities, staging result and failure/effect facts. Validate fixtures against P, not actual implementation. Keep invalid inputs as explicit unknown/cast at test boundary. Distinct keys per role/purpose; synthetic only, never personal data.
- Independent vectors from V and cited NIST/RFC sources; pin hashes/revisions, verify fixture provenance and exact expected wire fields. Use real reviewed cryptographic primitives/providers for positive end-to-end and independent decode; do not mock AES/KEM/DSA to prove correctness. Fixed test seeds only in isolated reference writer or provider test capability; verify no test entropy is reachable in production. If subject has no safe deterministic injection path, verify independently produced known-answer inputs and independently authenticate actual random output; do not prescribe new public injection API.
- Authority double is a scripted decision callback (allow/deny/unavailable/pending), not identity/policy engine. KeyProvider double implements public typed methods, records safe calls, returns scripted success/failure/opaque handles; handles issued by the fixture only at its own issuance boundary. It can wrap a real in-process provider to inject one documented failure. Stub results for orchestration tests only; never claim stub cryptographic output valid.
- StagingPort double models isolated sessions and acknowledgements, exposes provisional sink only, records writes/finalise/invalidate and scripted uncertain effects. Verify no premature usable result by observing the public completion and controlled port. Do not implement real storage lifecycle in library tests. Real selected staging evidence uses isolated bounded working material and verifies quarantine/cleanup at owner boundary.
- Public error catalogue oracle uses literal approved table in §3.5 and independent schema from published contract; no expected mapping from subject. Consumer/source error projection belongs outside library.

### Deterministic asynchronous and concurrency harness

Use controlled deferred promises/barriers rather than sleeps. For a race case, start the operation, wait for the named public port entry, trigger cancellation/controlled elapsed deadline, await terminal result, then release late provider promise; assert result unchanged and no further protection calls, inspect bounded cleanup/effects. Use abort signals and monotonic runtime controls supported by test harness; fake timers only where they control the actual clock used by the implementation. Do not prescribe injection of a Clock artefact or a new production API. If timer virtualisation cannot control runtime elapsed measurement, use a documented isolated runtime clock seam internal to the implementation or separately measured real deadlines; retain public behaviour. Restore timers, mocks and globals in finally/afterEach. Real benchmarks use real monotonic time.

For admission, hold four calls at a public blocking port barrier, observe admission, submit fifth, verify no fifth provider work and appropriate bounded result; release barriers and verify capacity returns. For direct digest concurrency without a blocking port, use controlled stream source barriers. Handle exhaustion uses independent issued handles; release all even after failed assertion. Isolate each fixture provider/binding unless concurrency/restart scenario explicitly shares actual-key identity.

For streaming, use single-consumption async iterator fixture with declared length, bounded generated chunks, explicit throw/stall/extra/short scripts. Generate 64 MiB incrementally; do not retain entire fixture in memory for measured tests. Instrument stage acknowledgement and compare complete recovered output using independent streamed digest plus exact count; for small inputs compare bytes. On teardown close fixture-owned streams, release handles, invalidate uncommitted sessions, reconcile authorised fixture references, terminate processes and remove isolated temporary directories. Assert cleanup where contract requires it; do not silently hide teardown failure. No shared mutable state across tests, no order dependencies, no global network access except explicitly selected provider project.

### Independent consumer and provider evidence

Package once in an authorised implementation run; install the exact tarball into a fresh temp project with pinned toolchain and dependency lock; no workspace symlinks or source aliases. Compile positive/negative examples and execute every operation from root public contract with independent fixture ports. In browser run real browser bundle from the installed package with public key verification and unkeyed digest; inspect dependency closure and lack of private server credentials. Remove temp consumer after evidence. Real provider integration uses documented selected mode only, synthetic test key namespace, scoped credentials supplied externally, isolated staging directory/resource and independent recovery across process restart. No infrastructure install or retirement is part of this test specification. Evidence for actual provider guarantees is separate from library response to scripted facts.

### Performance measurement protocol (proposed test methodology)

Record runtime/OS/CPU/memory, provider/profile, package and fixture revisions, instrumentation and workload. Run on representative local environment without coverage, debugger or parallel unrelated projects; warm-up separately. For S11 use at least 30 measured batches of four simultaneous operations per applicable workload/profile, record every completion latency, calculate nearest-rank p95 on all 120 observations (sort, select ceil(0.95*n)); report per workload, no selective dropping. For S12 use at least three measured batches of four 64 MiB streams per applicable workload; require each meets throughput/deadline and buffer bound. Measure throughput payload bytes / complete elapsed seconds including finalisation; record each stream. Measure peak additional library-owned buffering using justified allocation instrumentation or reviewed buffer accounting plus empirical scaling; process RSS alone cannot isolate caller/GC/provider memory. Document measurement uncertainty and fail/inconclusive if bound cannot be established; never relax security or workload to pass. Remote mode limits derive from declared compatible provider constraints, not local target. Sample counts are proposed reproducible methodology, not new production requirements.

## 7. Acceptance gates, evidence and test-first sequence

G2: implement agreed root interfaces and all initial profiles, canonical schemas/catalogue, threat assessment, independently reproduced fixture evidence; contract/functional/type/security tests run under authorisation; review implementation-specific unit coverage. G3: independent install and browser-safe execution, all public operation/port cases, selected-mode real provider/staging, cross-implementation vectors, negative cases, measured limits, dependency/security assessment; all applicable requirement traceability and accepted coverage gate. G4: owner/host integration evidence only (§8). Production release additionally needs production-representative and production-specific security/operational evidence under A/D; green unit tests never establish release approval.

For each case record ID and source clause, scenario parameters, expected/actual outcome, input fixture hash/revision (synthetic only), environment/project/runtime/provider/package revision, elapsed/coverage where applicable, evidence path, status pass/fail/not-run/blocked/inconclusive and reason. For alternative evidence identify owner, assessor, scope, actual observation, limitations and approval; no reference to a standard alone counts as a pass. Track coverage per mandatory clause and per operation including each applicable failure variant. Do not report 100% requirements coverage merely because every row has an ID. Fail gate on unresolved applicable requirements, unapproved coverage exceptions, required not-run or inconclusive evidence. No tests executed now.

Test-first sequence:
1. Approve the §9 closure decisions, incorporate the public contract amendments and confirm compatible tooling; agree coverage methodology. Build contract/type/schema/catalogue and independent consumer compile specifications first; failing tests express approved observable requirements.
2. Implement profile discovery/validation, canonical encoding/decoding and SHA-256 using C02–C04, K01/K07, result and limit assertions. Include browser digest from first applicable increment.
3. Implement typed provider binding, scoped temporary handles, constituent operations, nonce safety and failure orchestration with C08, S02–S07 and independent primitive/standalone vectors.
4. Implement complete symmetric/recipient/direct envelopes, detached signatures, stream staging and migration with C05–C14, K08–K14 and negative cases. Independent reference cross-consumption alongside each profile; browser verification alongside signature.
5. Add justified implementation unit tests during implementation, property/fuzz regressions, real selected provider and independent package acceptance; measure resource/performance only with complete functionality. Review every requirement and security gate. No executable work in current PR.

## 8. Consumer-owned integration evidence (G4)

Actual consuming owners demonstrate their own selected protection journey, independent expected context, effective decisions, key access, recovery, safe failure and domain-specific lifecycle, persistence, publication and audit requirements. Audit, Logging, Authentication, Authorisation, Identity, Message Queue, Workflow and Media scenarios in P §7 remain their own acceptance obligations, not 44 library tests or prerequisites for independent G2/G3. No copied cryptography, IAM domain logic or provider provisioning in library harness. Real facility evidence is required only for selected modes, with actual limitations and ownership stated.

## 9. Closure decisions and acceptance prerequisites

All eleven source questions now have concrete proposed solutions in [test specification closure decisions](test-specification-decisions.md). This is the sole decision record for this review; CONTRACT.md remains authoritative until the proposed amendments are approved and incorporated. No executable test may enforce a proposed change against the currently accepted contract before approval.

| ID | Selected solution | Affected groups |
|---|---|---|
| Q01 | Immutable root PUBLIC_SCHEMAS, offline JSON Schema 2020-12 logical projections | A02,A05,C03,S09 |
| Q02 | Complete published limits; explicitly limited per-call controls | C02,S13 |
| Q03 | Immediate RESOURCE_LIMIT at admission capacity, no queue | S11,S13 |
| Q04 | Existing opaque handles bound to exact encapsulation facts, no additional port | C08,K11,S05,S16 |
| Q05 | Trusted Request ownership classification; no portable wire change or IAM inference | S01,C14 |
| Q06 | Caller-derived diagnostic observations plus existing qualified result facts | S15,A02 |
| Q07 | Bounded 2 s failure cleanup, 128 secondary and 256 effect facts | S06–S08,S13 |
| Q08 | Matching Vitest 5.1.2 candidate and accepted Playwright baseline, approval/compatibility gate | all projects |
| Q09 | Independent representation and reviewed primitives; reproducible pinned vectors and provider evidence | K06,K08–K12,S14,S16 |
| Q10 | Explicit pre-work precedence and first terminal cause, exact fact mapping | C11,C13,S03,S06,S08,S09 |
| Q11 | Real Chromium, Firefox and WebKit secure-context target, exact tested revisions | A03,C01,C09,S16 |

No conceptual design, public contract, capability/infrastructure declaration, toolchain or production functionality modified. No executable tests, builds, benchmarks, reference tools or CI workflows executed. The proposed decisions complete the specification design, subject to approval and incorporation into the authoritative contract/toolchain. Provider compatibility, fixture reproduction and production assurance are acceptance evidence, not completed checks.
