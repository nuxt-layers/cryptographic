# Machine-assisted development instructions

Retrieve and apply the current accepted architecture instructions, development protocol and applicable accepted decisions and standards (entries *Architecture instructions*, *Development protocol* and the decision rows in [RESOURCES.md](RESOURCES.md)). Use the approved conceptual design and this repository's [CONTRACT.md](CONTRACT.md) to establish ownership, scope and interfaces. Consume other artefacts only through their published public contracts.

Work within the authorised scope; preserve unrelated work and report evidence, limitations and material decisions in the owning pull request. Do not execute tests or builds, merge protected branches, or change accepted architecture without explicit authorisation. Do not invent missing contracts or claim unverified functionality. Keep repository-specific instructions limited to genuine local requirements.

## Repository-specific requirements

Implement the stateless, framework-independent Cryptographic library only. Preserve caller ownership of policy, authority, data and durable key custody. Use reviewed standard protocols and primitives; never invent cryptographic combiners, downgrade protection, export secret keys, or report provisional plaintext as a completed result. Apply ADR-0020 and the security standard. Implement the entire high-level envelope sequence, bounded stream staging and constituent operations through the public contract. Keep browser-safe digest and verification paths independent of Node-only code. Maintain a threat model, reviewed versioned interoperable profiles and independent known-answer evidence before G2 acceptance. Do not treat target documentation as an implemented package.
