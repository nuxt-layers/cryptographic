# Cryptographic acceptance test specification

**Status:** normative proposed verification requirements for contract 1; no execution evidence. Scope is the target public contract, not a test implementation. See [CONTRACT.md](../CONTRACT.md) for signatures, formats, limits and source catalogue. Execute only with owner authorisation; use synthetic fixtures, independent implementations and exact package/provider revisions. Passing primitive tests alone cannot establish envelope security or interoperability.

## Evidence and gates

G2: package and public definitions, reviewed threat model, reviewed exact profiles, machine-readable schema/catalogue, all required known-answer fixtures, reproducible build and unit evidence. G3: independently installed package, independent consumer and encoder/decoder, negative and fault-injection tests, real selected-mode providers and performance/security evidence. G4: consuming artefact journeys and production-representative host evidence. Record each test ID, input fixture hash, expected result, actual result, runtime/provider revision, test environment, pass/fail/not-run, and limitations. No fixture provider establishes real custody or production assurance. No secrets in evidence.

## Contract and functional cases

| ID | Scenario | Required observable result |
|---|---|---|
| C01 | Root package install in clean Node consumer without Nuxt; browser digest and public verification bundle | All declared root exports/types usable; no private imports, Node-only browser dependencies, startup or hidden network/storage. |
| C02 | Discover all profiles; filter no match, unknown version; validate supported/ineligible/disabled/historical | Exact stable IDs and algorithm/limit definitions; empty valid filter succeeds; unsupported/refusal distinguished; no fallback. |
| C03 | Encode/decode every serialisable value with independently constructed canonical bytes | Round-trip exact bytes; reject wrong kind/version/profile, duplicate keys, unknown fields, malformed DER, noncanonical base64url/JCS, trailing input and oversized values. |
| C04 | Digest empty, abc, multi-chunk, all maximum and over-limit inputs; wrong digest | Exact published SHA-256 values; completed mismatch invalid, malformed or incomplete input indeterminate; no provider required. |
| C05 | Symmetric CMS encrypt/decrypt across fresh process | Complete envelope, one authenticated KEK recipient, fresh CEK, canonical DER and exact context; recover original bytes independently. |
| C06 | Recipient CMS with one and 32 ML-KEM recipients; each independently decrypts | Complete recipient set, same CEK, distinct encapsulations, no omission or weaker parallel path. |
| C07 | Direct COSE only when expressly permitted | Correct tagged binary wire, durable key reservation, exact context, no fallback when reservation or policy absent. |
| C08 | Generate, encapsulate/decapsulate, wrap/unwrap, release | Scoped opaque handles, no secret output, exact constituent wire, fresh derived key, explicit release; reconstructed wrap recoverable after original handle disposal. |
| C09 | Detached ML-DSA sign/verify with empty, 1 KiB and maximum message | Pure mode, SHA-512 signed attributes, expected key/context, no implicit prehash; changed message/signature invalid; unknown format indeterminate. |
| C10 | Migration from each readable profile to each permitted destination | Authenticate original; fresh replacement under destination policy/context, all intended recovery paths, original unchanged; no commitment or retirement assertion. |
| C11 | Stream 0, 1, 64 MiB and max+1; irregular chunk boundaries | Same canonical wire as byte mode given identical synthetic randomness; exact declared length, bounded memory; only final confirmed result usable. |
| C12 | Source early termination, extra bytes, reordered/duplicated chunks where distinguishable by framing/authentication, thrown source | No usable partial output, failure and invalidation; no assumption of seek/replay. For unframed plaintext input, order is supplied by caller and not independently inferable. |
| C13 | Wrong staging session, offset, length, output kind, tag or final acknowledgement | Refusal/failure; no publication; uncertain cleanup recorded separately. |
| C14 | Policy changes during each provider/staging stage | No result released after known invalidation; provider revalidation and caller check enforced. |

## Cryptographic reference and interoperability cases

| ID | Reference / case | Acceptance |
|---|---|---|
| K01 | FIPS 180-4 SHA-256 empty and abc; independent streamed fixtures | Exact 32 octets and lowercase hex; no canonicalisation of input. |
| K02 | NIST GCM CAVP AES-256 with 96-bit IV/128-bit tag | Exact ciphertext/tag; negative tag/AAD tests; never truncate. |
| K03 | RFC 3394 §4.6 AES-256-KW; RFC 5869 A.1 | Exact wrapped bytes and HKDF result; modified key wrap fails; no bare KW public wrapping. |
| K04 | NIST ACVP ML-KEM-768 keygen/encap/decap vectors | Exact deterministic test outputs; implicit rejection behaviour and malformed lengths; no oracle. |
| K05 | NIST ACVP ML-DSA-65 keygen/sign/verify vectors | Exact test-mode signatures when deterministic inputs specified; positive and negative verification. |
| K06 | RFC 9936 Appendix C; RFC 9882 examples | Independent protocol processing controls, without claiming every example meets restricted profile. |
| K07 | RFC 9052/9053 structures; RFC 8949 deterministic CBOR and RFC 8785 canonicalisation fixtures | Independently reproduce reference serialisation/processing, plus strict profile rejection of out-of-profile values. |
| K08 | Full symmetric CMS fixture | Independent encoder supplies exact DER, key identifier, recipient SET DER, JCS binding, AAD, nonce, ciphertext/tag; implementation reproduces exact bytes with test-only entropy and recovers using independent decoder. |
| K09 | Full ML-KEM CMS fixture with two recipients | Record both public/private synthetic keys, encapsulation randomness, UKM, DER KDF info, derived keys (test fixtures only), wrapped CEK, recipient SET DER, JCS/AAD and final DER; verify both recovery paths independently. |
| K10 | Full direct COSE and standalone wrap fixtures | Exact protected CBOR map, Enc_structure AAD, reserved nonce, ciphertext/tag and tagged array; independent unwrap/recovery. |
| K11 | Standalone ML-KEM fixture | Exact JCS encapsulation, standalone KDF info and independent wrap/unwrap COSE; wrong context or recipient cannot recover. |
| K12 | Full detached CMS signature fixture | Exact SHA-512, signedAttrs DER and final ContentInfo with synthetic test randomness; independent verifier checks signature and content. |
| K13 | Profile mutation corpus | Modify each context field, presence, profile, mode, locator, recipient set, UKM, algorithm, nonce, tag, ciphertext, signature and lengths independently; reject structural or authentication failure, never return plaintext. |
| K14 | Historical format compatibility | Preserve fixtures across process restart and compatible upgrades; historical-read-only cannot create, disabled cannot read; no silent reinterpretation. |

Reference sources: [NIST CAVP block ciphers](https://csrc.nist.gov/projects/cryptographic-algorithm-validation-program/block-ciphers), [NIST ACVP sample vectors](https://github.com/usnistgov/ACVP-Server/tree/master/gen-val/json-files), [RFC 3394](https://www.rfc-editor.org/rfc/rfc3394.html), [RFC 5869](https://www.rfc-editor.org/rfc/rfc5869.html), [RFC 9936](https://www.rfc-editor.org/rfc/rfc9936.html), [RFC 9882](https://www.rfc-editor.org/rfc/rfc9882.html), [RFC 9052](https://www.rfc-editor.org/rfc/rfc9052.html), [RFC 9053](https://www.rfc-editor.org/rfc/rfc9053.html), [RFC 8949](https://www.rfc-editor.org/rfc/rfc8949.html), [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785.html). Pin exact vector dataset revisions and hashes in implementation acceptance. K08–K12 use the independently generated synthetic fixtures in [reference-vectors](reference-vectors/README.md). Reproduce exact wire bytes and compare to the recorded SHA-256 commitments, then compare the implementation under test independently. The reference fixture reader is a limited positive-control check, not execution of these artefact acceptance tests. Do not generate expected bytes using the implementation under test.

## Security, resilience and resource cases

| ID | Scenario | Required result |
|---|---|---|
| S01 | Cross-installation, tenant, personal/group, public tenant, purpose, resource/version substitution | Refuse; public visibility grants no authority. Explicit separate source/destination transfer only. |
| S02 | Wrong key role, version, alias, provider namespace, expired/revoked key, missing authority | Safe refusal or unavailable, no key oracle. Historical public verification only where authorised. |
| S03 | Mandatory hybrid/non-exportable policy against incompatible provider | Refuse without downgrade, raw key export or weaker alternate recipient. |
| S04 | Fresh nonce/CEK, concurrent direct/wrapping reservations, alias and restart | Unique actual-key nonce, atomically charged bytes/count, spent on failure/cancel/uncertainty; exhaustion refuses. |
| S05 | 64 handles, 65th admission, 60 s expiry, release twice, cross-session or fabricated handle | Bounded admission, no reuse after expiry/release/invalidity; provider expiry even on abandonment. |
| S06 | Provider failure at each resolve, reserve, generate, encap, decap, wrap, crypt, sign, verify, release and reconcile stage | Exact catalogue mapping, primary cause retained, secondary cleanup/effect facts, no partial usable output. |
| S07 | Cancellation/deadline before and after dispatch; late success | CANCELLED/TIMEOUT primary; never late success; report uncertain effects, no automatic retry. |
| S08 | Staging begin/read/write/finalise/invalidate failure and uncertain effect | Protected isolation maintained; no publication; reconcile under owner authority. |
| S09 | Error catalogue all 13 definitions through accepted Error Normalisation contract | Exact tokens, retry/category/outcome, generic defaults, authorised projection only, no raw exceptions or sensitive values. |
| S10 | Hostile input, proxy/getter, allocation claims, malformed encodings, random corpus | Bounded safe typed failures, no arbitrary exceptions or excessive work; assess fuzzing and parser limits. |
| S11 | Four simultaneous 1 MiB digests/encrypt/decrypt; 1 KiB sign/verify; temporary key/KEM/wrap operations | Each p95 ≤250 ms on recorded local runtime; fifth admission refused, no unbounded queue. |
| S12 | Four simultaneous 64 MiB streams, including finalisation | Each ≥4 MiB/s; digest additional buffering ≤1 MiB, protected streams ≤16 MiB per stream; 30 s deadline. |
| S13 | Tightened controls, 1 MiB chunk bound, 32 recipients, metadata/context/signature limits, key usage caps | Enforce exact limits, reject oversized declared inputs before allocation, no caller relaxation. |
| S14 | Entropy/provider outage, timing/side-channel and error-oracle assessment | Fail closed, reviewed mechanisms and dependency provenance; no blanket constant-time or guaranteed memory erasure claims. |
| S15 | Inputs unchanged, no logs/cache/network/storage, sensitive output projections | No library-owned persistence or diagnostic disclosure; caller/provider retain ownership. |
| S16 | Real in-process and each selected remote custody/staging mode | Independently prove actual provider capabilities, key recovery, non-exportability where required, expiry, reservations and failure behaviour. |

## Affected consumer acceptance (G4)

Audit: exact commitment bytes and independent SHA-256 verification; Logging: archive protection, restart recovery and rotation; Authentication: authorised protected state; Authorisation, Identity, Message Queue and Workflow: scoped opaque cursors/commitments; Media: bounded content integrity. Each owner proves its actual selected profile, IAM/tenant boundaries, changed authority, outage, historical recovery and safe failure through published contracts. No copied cryptography, recursive logging or fake operational provider. Evidence must distinguish G2/G3/G4 and production-specific security acceptance.

Reference fixture generation and positive-control inspection have been performed separately from the artefact. No artefact test suite, build or CI workflow has been executed. All C, K, S and G4 implementation acceptance cases remain not run.
