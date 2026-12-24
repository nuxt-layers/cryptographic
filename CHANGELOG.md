# Changelog

## Unreleased

### 2026-12-24

- Contract: added the `ed25519-transport-v1` signature profile for short-lived transport authentication, as the conceptual design now permits. Compatible addition under contract version 1; the seven initial profiles are unchanged. The acceptance test specification does not yet cover it.

### 2026-12-23

- Contract: defined profile descriptions, policy evaluation, key-reference compatibility, authority invocation, binding capacity, release and effect reporting; added consumer obligations, relationships, substitute requirements, a keyed example and versioning rules.
- Documentation: aligned the root documents with the documentation rules, moved external links into the resources register and added the Claude instruction entry point.
- Contract: `directKeyAllowed` governs new direct-mode protection only, so existing content stays readable as its profile permits.
- Documentation: links to project repositories follow their default branches instead of pinned revisions, and `toolchain.json` names the latest catalogue without one.
- Authority: stated that the conceptual design and the contract are the canonical records for building the package.
- Declarations: recorded the browser verification tool in `toolchain.json`, updated its source revision and clarified facility requirements.

### Earlier

- Establish the target public contract for the stateless Cryptographic library, including its typed operations, custody and staging ports, limits, error catalogue and initial profile requirements.
- Record capability metadata, conditional facilities, development toolchain and shared repository resources.
- No package implementation, release, verified interoperability or operational acceptance exists yet.

- Specify proposed initial CMS, COSE, ML-KEM, ML-DSA and canonical metadata profiles, refine provider/staging boundaries, and document the acceptance test matrix. Independent full-wire vectors and security review are outstanding.

- Reconcile normative CMS/COSE encodings and opaque-handle semantics, bind standalone encapsulation and wrapping to exact purpose and encapsulation bytes, and add reproducible synthetic reference fixtures for all seven profiles with separate positive-control inspection evidence. External security review and artefact acceptance remain outstanding.

- Clarify acceptance-test ownership boundaries: cryptographic context binding, supplied authority/constraints and provider contract enforcement are library obligations; IAM, policy evaluation, durable custody/staging and consumer-owned workflows remain external. Preserve all 44 case identifiers and security requirements.

- Expand the 44 acceptance cases into a traceable three-phase test specification, add seven architectural verification groups, explicit assertions and failure/limit parameterisation, Vitest harness strategy, coverage methodology and outstanding authoritative decisions. Documentation only; no executable tests or verification runs.

- Record concrete proposed resolutions for all eleven test specification closure matters, including precise public-contract amendments, tooling candidate and independent acceptance evidence gates; no accepted contract or shared baseline changed.

- Incorporate owner-approved Q01–Q11 public contract and test specification decisions, including schema surface, complete limits, ownership classification, admission, derived handles, failure cleanup/precedence and browser target. Preserve accepted toolchain snapshot until ADR-0013 compatibility and catalogue acceptance; no executable work performed.

- Add first executable public-contract test suite and isolated harness; record unexecuted and outstanding acceptance coverage explicitly. No production implementation or toolchain acceptance claim.

- Extend PR #4 with independent bidirectional synthetic wire checks, browser public-key verification, protected-format mutation and port/race tests, clean package consumer journeys, file-backed streaming and workload/evidence harness. Record traceability and outstanding assurance; no production changes or test execution.

- Extend test-first closure with historical recovery, key eligibility, exact context and limit controls, conditional port and timeout assertions, complete source-owned failure checks and independent fresh-process recovery across all envelope modes. No verification execution or public contract change.
