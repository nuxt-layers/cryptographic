# Cryptographic

Reusable application-level authenticated encryption, key protection, digital signatures and content digests for Nuxt Layers, independent of Nuxt.

This repository uses [AI-assisted development](https://github.com/nuxt-layers/architecture/blob/master/CONTRIBUTING.md) under the governing development protocol.

**Status: target contract only.** No installable production package is supplied yet. The intended package is `@nuxt-layers/cryptographic`; the root TypeScript contract is the integration and substitute-implementation specification. Do not install this repository expecting working cryptography.

The library owns protection profiles, portable formats and complete cryptographic operations. Callers supply trusted policy and resource context, scoped key access for keyed operations and protected staging for streams. Direct digests need no key provider. No durable key store, IAM service, network protocol, application persistence or Nuxt dependency is included.

See [CONTRACT.md](CONTRACT.md), [RESOURCES.md](RESOURCES.md), [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md). Implementation and independent acceptance must precede production adoption.

See the [acceptance test specification](docs/acceptance-tests.md) for required verification before adoption.
