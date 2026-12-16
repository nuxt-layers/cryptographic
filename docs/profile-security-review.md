# Cryptographic profile technical and security review

**Scope:** proposed contract 1 initial profiles, not a certification, external audit, implementation acceptance or operational risk approval. Governing design: accepted architecture revision 97a702be1950ede898bf01137b4f0e46bfb2934e. The contract defines selected application profiles within established responsibility and security floors.

## Standards reconciliation

| Surface | Governing specification | Disposition |
|---|---|---|
| CMS authenticated envelope | RFC 5083 §§2.1–2.2, RFC 5084 | DER implicit [1] authAttrs, universal SET OF AAD, version 0, 12-octet GCM nonce, full 16-octet tag; complete recipient set bound using an application attribute. |
| KEM recipient | RFC 9629 §§3,5; RFC 9936 §§2.1–2.2,3 | ML-KEM-768, id-ori-kem, SHA-256 HKDF identifier and omitted parameters, 32-octet KEK, AES-256-KW, empty salt and DER CMSORIforKEMOtherInfo. |
| Detached signature | RFC 5652 §§5.3–5.6; RFC 9882 §3 | Pure ML-DSA-65 with empty ML-DSA context, SHA-512 digest, complete DER signed attributes, absent algorithm parameters. |
| Direct and standalone wrap | RFC 9052 §§3,5.2–5.3; RFC 9053; RFC 8949 §4.2.1 | Tagged COSE_Encrypt0, A256GCM, protected critical application metadata and deterministic CBOR. |
| Standalone encapsulation | FIPS 203, RFC 5869, RFC 8785 | Domain-separated HKDF context, independent recipient identity and purpose, exact encapsulation hash bound into subsequent authenticated wrap. No raw secret or validity oracle. |
| Digest | FIPS 180-4 | Exact supplied bytes, fixed SHA-256 digest representation. |

The custom metadata is an application-specific use of standard extensibility, not a new primitive or proof of cryptographic protocol security. A generic CMS or COSE consumer must understand and enforce this profile to be contract-conformant.

## Threat treatment

| Threat | Required protection and residual boundary |
|---|---|
| Recipient substitution, deletion or weaker parallel recovery | Authenticated exact recipient SET and bijective locator/identifier mapping; every path must satisfy policy. A CEK holder can construct valid replacement ciphertext, so this does not establish origin authentication against recipients. |
| Cross-scope or cross-protocol key use | Independent Context, KeyRef resolution and role-neutral wire locators; purpose/profile-bound HKDF; exact standalone encapsulation digest; refuse mismatch. No library-owned IAM authority. |
| Nonce reuse and aliasing | One encryption per fresh data key, durable atomic reservations for reused actual keys, limits across aliases and restart. Never reuse spent/uncertain allocations. Provider enforcement remains operational evidence. |
| KEM rejection oracle | Do not distinguish implicit rejection; require authenticated wrapping/content check; approved external error projections collapse sensitive distinctions. Timing and side-channel evidence remains necessary. |
| Untrusted embedded identifiers and signatures | Resolve independently trusted keys, verify exact signed attributes and message digest. No identity, trust or signing-time assertion. |
| Confidential metadata exposure | JCS context and recovery material are authenticated, not secret; opaque identifiers only; source owner controls classification/disclosure. |
| Incomplete stream/late success | Isolated bounded staging, provider receives provisional sink only, library confirms exact finalisation, checks authority, cancels and invalidates on terminal failure. No partial plaintext publication. |
| Revocation and custody failure | Recheck authority and provider status, refuse incompatible non-exportable custody, release or expire handles; report uncertain effects. Consumer owns future key recovery, retention and replay controls. |
| Downgrade and hybrid policy | Exact immutable identifiers; no fallback; initial non-hybrid profiles refuse mandatory hybrid policy. Additional profiles require review. |
| Parser/resource abuse | Exact canonical bounded DER/CBOR/JCS; reject duplicates, unknown fields, lengths and over-budget input; no unbounded work. Independent parser/fuzz evidence still needed. |

## Evidence and limitations

[Reference vector documentation](reference-vectors/README.md) records successful generation and separate positive-control reading for every initial profile and both recipient recovery paths. It also records the whole-CMS OpenSSL parser limitation. Full reference fixture reproduction, independently selected provider/library compatibility, negative mutation corpus, security assessment of profile-specific bindings and side channels, dependency provenance, real custody and protected-staging behaviour, and consumer integration remain acceptance obligations. No external cryptographer or independent security assessor has reviewed these choices. Owner acceptance of the proposed technical specification is not a waiver of those requirements.

No new architectural dependency, ownership transfer, cryptographic algorithm or production implementation is introduced. Mandatory hybrid operation fails closed until a reviewed compatible profile exists. No change to governing architecture is necessary for the selected initial modes; do not treat this technical review as approval to release.

## Acceptance ownership clarification

The library verifies supplied cryptographic context, effective constraints and key/provider facts; it does not determine membership, identity, entitlement, applicable business policy, durable key lifecycle or data publication. Provider/host evidence proves selected custody and staging guarantees. Consumer-owned G4 scenarios are not library acceptance cases. See the [acceptance test ownership boundaries](acceptance-tests.md#test-ownership-and-boundaries).
