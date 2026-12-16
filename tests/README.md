# Test-first Cryptographic suite

This is a test-first contribution against contract 1, not passing evidence. Imports intentionally use the actual root package. No production package, compiled exports or lockfile exists at this revision; configure the real self-reference/export map during implementation. Candidate Vitest tooling follows the approved decision record; the accepted toolchain.json remains unchanged pending ADR-0013 compatibility and synchronisation. No installation, lockfile generation, tests, build, benchmark, fixture reproduction or CI run was performed.

## Run only after explicit authorisation

Use the accepted toolchain and actual package. The independent browser primitive @noble/post-quantum 0.7.1 is a **development-only candidate** for public ML-DSA verification; review exact published package provenance, compatibility and licence before installing. Ajv 8.20.0 is a development-only candidate for offline Draft 2020-12 schema validation. Neither is a runtime dependency choice or accepted shared baseline. The browser test exercises the documented KeyProvider with real primitive verification; separately establish the selected actual browser binding and packaged browser compatibility. Never ship test fixtures or private material in a browser bundle.

Prepare isolated synthetic reference fixtures in an empty directory (requires the reference environment documented in docs/reference-vectors/README.md):
```powershell
python tests/fixtures/prepare-reference.py <empty-output-directory>
$env:CRYPTO_REFERENCE_FIXTURES = '<absolute-output-directory>'
$env:CRYPTO_REFERENCE_PYTHON = 'python'
pnpm run test:known-answer
pnpm run test:security
pnpm run test:browser
```
The preparer reproduces and checks original wire commitments, creates matching synthetic ML-KEM and ML-DSA keys and emits public-only browser JSON. The independent reader processes actual package-generated wires, not expected ciphertext manufactured by the subject. For randomised data keys, independently compare recovered synthetic key material from durable and derived wraps. Do not use fixture keys, seeds or parsers in production. No whole-CMS parser workaround weakens the RFC representation.

For the independent consumer supply CRYPTO_PACKAGE_TARBALL, a real local archive with dependencies available offline. The consumer creates a clean temp install, compiles independent examples with pinned TypeScript, executes all 19 root operations and performs fresh-process recovery for every envelope mode and each of the two synthetic recipient paths. Private fixture keys generated for this independent consumer exist only inside its temporary directory and are deleted with it. It does not import package implementation or use workspace aliases.
```powershell
$env:CRYPTO_PACKAGE_TARBALL = '<absolute-local-tarball>'
pnpm run test:consumer
pnpm run test:consumer:browser
```

For performance supply CRYPTO_PERFORMANCE_OUTPUT (isolated results directory) and CRYPTO_SUBJECT_REVISION (actual tested commit); run dedicated performance project with no coverage or unrelated parallel workloads. File-backed staging is isolated test-owned storage, not production custody evidence. Latency uses 30 batches of four measured calls after warm-up; stream throughput uses three batches of four. Full-stream migration matrix, encrypt/decrypt and verification workloads use 64 MiB payloads and complete finalisation. Preserve individual observations and record environment.
```powershell
$env:CRYPTO_PERFORMANCE_OUTPUT = '<absolute-results-directory>'
$env:CRYPTO_SUBJECT_REVISION = '<commit>'
pnpm run test:performance
```
Memory evidence cannot be obtained from whole-process RSS or mock buffers. During implementation select a justified per-invocation allocation-accounting or instrumentation method, including library-owned concurrent buffers and excluding only caller-owned input/output/staging. Record twelve peak observations per workload, exact subject revision, runtime, instrumentation and trace references, review evidence under S12. The executable memory-evidence gate validates report shape and numeric bounds only; it is not an allocator measurement or proof of review.
```powershell
$env:CRYPTO_MEMORY_EVIDENCE = '<actual-reviewed-json>'
pnpm run test:memory
```
See tests/traceability.md for remaining acceptance evidence and uncovered details. Do not mark required absent fixtures as passed, use a substitute production package, or lower requirements. No G2/G3/G4 acceptance is claimed.
