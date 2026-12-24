# Cryptographic

> **Summary:** application-level authenticated encryption, key protection, digital signatures and content digests as a stateless, framework-independent TypeScript library. This repository contains the contract and declarations only, without implementation or release, so it cannot yet be installed or used to protect data.

## Capabilities

- Versioned protection profiles for symmetric, direct-key and ML-KEM recipient encryption, ML-DSA signatures, short-lived Ed25519 transport signatures and SHA-256 digests.
- Complete envelope operations (encrypt, decrypt, migrate) and their constituent key operations.
- Portable, standard formats bound to the consumer's context.
- Closed results that report refusal, failure and uncertainty without exposing protected material.

The library owns no durable data or keys and provides no identity, authorisation, network, storage or user-interface function.

## Requirements

| Need | When |
|---|---|
| The Node release recorded in `toolchain.json`, or a supported browser for digests and public-key verification | Always |
| Trusted context, policy and authority from your application | Every protection operation |
| Key access: in-process `LocalKeyAccess` or your own `KeyProvider` | Keyed operations |
| A `StagingPort` implementation | Streaming |

It depends on no other Nuxt Layers package.

## Basic integration

Import named functions and types from the root of `@nuxt-layers/cryptographic`; no Nuxt registration, plugin or global configuration exists. [CONTRACT.md](CONTRACT.md) gives a digest example and a keyed example, the rules your application must follow and what a test substitute must reproduce. You can write and test a consumer against those declarations now.

## Documents

| Document | Content |
|---|---|
| [CONTRACT.md](CONTRACT.md) | Exports, types, behaviour, errors, limits, obligations and verification |
| [capability.json](capability.json) | Capability declaration |
| [infrastructure-requirements.json](infrastructure-requirements.json) | Facilities a host supplies |
| [toolchain.json](toolchain.json) | Toolchain baseline |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute |
| [AGENTS.md](AGENTS.md) | Machine-assisted development instructions |
| [RESOURCES.md](RESOURCES.md) | External documents relied on |
| [CHANGELOG.md](CHANGELOG.md) | Changes |
| [Acceptance test specification](docs/acceptance-tests.md) | Verification required before adoption |
