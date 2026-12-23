# Machine-assisted development instructions

Retrieve and apply the current accepted architecture instructions, development protocol and applicable accepted decisions and standards (entries *Architecture instructions*, *Development protocol* and the decision rows in [RESOURCES.md](RESOURCES.md)). Use the approved conceptual design and this repository's [CONTRACT.md](CONTRACT.md) to establish ownership, scope and interfaces. Consume other artefacts only through their published public contracts.

Work within the authorised scope; preserve unrelated work and report evidence, limitations and material decisions in the owning pull request. Do not execute tests or builds, merge protected branches, or change accepted architecture without explicit authorisation. Do not invent missing contracts or claim unverified functionality. Keep repository-specific instructions limited to genuine local requirements.

## Repository-specific requirements

### Purpose and boundary

Cryptographic is a stateless, framework-independent library for authenticated encryption, key protection, signatures and digests. Callers keep ownership of policy, authority, data and durable key custody. The package is built from two canonical records: entry *Conceptual design* in [RESOURCES.md](RESOURCES.md), for ownership and scope, and [CONTRACT.md](CONTRACT.md), for interfaces and behaviour. Existing code, tests, reference fixtures and `docs/` are evidence, not authority; correct them where they differ. Do not take behaviour from them that the two records do not state. Raise a conflict or gap in the records before building.

### Implementation responsibilities

- Implement [CONTRACT.md](CONTRACT.md) in full: the high-level envelope sequence, constituent operations, bounded stream staging, ports, profiles, schemas, error catalogue and limits. Change the contract first, with approval, when behaviour must differ.
- Use reviewed standard protocols and primitives. Never invent cryptographic combiners, downgrade protection, export secret keys or report provisional plaintext as a completed result. Apply ADR-0020 and the Security Standard.
- Keep the root export framework-independent, and the digest and public-key verification paths free of Node-only code.
- Do not add exports, adapters, storage, network calls or dependencies on other artefacts that the contract does not define.
- Keep `capability.json`, `infrastructure-requirements.json`, `toolchain.json` and package exports consistent with the contract.

### Conventions

- Concise British English, summary first. Identifiers, profile IDs, schema names and error codes are part of the contract.
- Fail closed: no default authority, policy, key provider or in-memory fallback. No plaintext, keys, context or provider detail in errors or logs.

### Verification

Acceptance follows the verification sections of [CONTRACT.md](CONTRACT.md) and the [acceptance test specification](docs/acceptance-tests.md): independent known-answer vectors, a maintained threat model, negative, isolation, concurrency and recovery evidence, and an independent consumer. A substitute or synthetic fixture is not acceptance evidence. Run tests or builds only when authorised.
