# Resources

The external documents this repository relies on. Other documents name these entries instead of linking outside the repository (ADR-0010). *Normative* entries bind the implementation; *Informative* entries do not.

## Governing architecture

Normative. Reviewed at `nuxt-layers/architecture` commit `c557688acce978b5c5b74dfb3c8e9817e4cc8a79`. The design refinement proposed alongside this preparation is not included until it is accepted.

| Entry | Governs | Verified reference |
|---|---|---|
| Architecture instructions | Machine-assisted development entry point | [AGENTS.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/AGENTS.md) |
| Development protocol | Development method and acceptance gates | [CONTRIBUTING.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/CONTRIBUTING.md) |
| Conceptual design | Cryptographic ownership, operations and information model | [stateless-library-record.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/libraries/cryptographic/stateless-library-record.md) |
| Declaration schemas | Manifest, infrastructure and toolchain shapes | [README.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/schemas/README.md) |
| ADR-0008 | Independent delivery and consumption of accepted revisions | [ADR-0008-independent-layer-delivery.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/decisions/ADR-0008-independent-layer-delivery.md) |
| ADR-0010 | Documentation rules | [ADR-0010-documentation-style.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/decisions/ADR-0010-documentation-style.md) |
| ADR-0012 | Composition, contract and dependencies | [ADR-0012-trivial-composition.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/decisions/ADR-0012-trivial-composition.md) |
| ADR-0013 | Toolchain | [ADR-0013-development-toolchain-baseline.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/decisions/ADR-0013-development-toolchain-baseline.md) |
| ADR-0019 | Framework-independent architecture | [ADR-0019-framework-independent-software-architecture.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/decisions/ADR-0019-framework-independent-software-architecture.md) |
| ADR-0020 | Cryptographic agility and long-term security | [ADR-0020-cryptographic-agility-and-long-term-security.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/decisions/ADR-0020-cryptographic-agility-and-long-term-security.md) |
| ADR-0021 | Outcome-directed machine-assisted development | [ADR-0021-outcome-directed-machine-assisted-development.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/decisions/ADR-0021-outcome-directed-machine-assisted-development.md) |
| ADR-0022 | Cohesive domains and shared information | [ADR-0022-cohesive-domain-architecture-and-shared-information.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/decisions/ADR-0022-cohesive-domain-architecture-and-shared-information.md) |
| Engineering Standard | Engineering quality | [engineering-standard.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/standards/engineering-standard.md) |
| Security Standard | Security assurance | [security-standard.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/standards/security-standard.md) |
| Privacy Standard | Personal information | [privacy-standard.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/standards/privacy-standard.md) |
| TypeScript Package Standard | Package shape and exports | [typescript-package-standard.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/standards/typescript-package-standard.md) |
| Capability Standard | Capability declarations | [capability-standard.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/standards/capability-standard.md) |

## Related designs and contracts

Normative where this contract depends on them.

| Entry | Provides | Verified reference |
|---|---|---|
| Error Normalisation design | Catalogue information model | [stateless-library-record.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/libraries/error-normalisation/stateless-library-record.md) |
| Error Normalisation contract | Consumption of `ERROR_CATALOGUE` | [CONTRACT.md](https://github.com/nuxt-layers/error-normalisation/blob/0f9b3c3eb33f63113232e470ea3c896a07037191/CONTRACT.md) |
| Infrastructure contract | Connection facilities a host may supply | [CONTRACT.md](https://github.com/nuxt-layers/infrastructure/blob/b1930758332ebd8cdfda102c0ce9ac4182496ffb/CONTRACT.md) |
| Infrastructure technology record | Cryptographic technology inventory | [infrastructure-record.md](https://github.com/nuxt-layers/architecture/blob/c557688acce978b5c5b74dfb3c8e9817e4cc8a79/docs/infrastructure/infrastructure/infrastructure-record.md) |

## Shared repository resources

| Entry | Provides | Verified reference |
|---|---|---|
| Shared repository resources | Common instructions, Git, editor and Node configuration and provisioning guide, revision `7c6d160bf069d82a63b19903e1a210ab32dafced49ee3bd29082014108c8cd69` | [docs/README.md](https://github.com/nuxt-layers-test/development-tools/blob/7c6d160bf069d82a63b19903e1a210ab32dafced49ee3bd29082014108c8cd69/docs/README.md) |
| Development Tools catalogue | Toolchain versions recorded in `toolchain.json` | [toolchain-catalogue.json](https://github.com/nuxt-layers-test/development-tools/blob/7c6d160bf069d82a63b19903e1a210ab32dafced49ee3bd29082014108c8cd69/toolchain-catalogue.json) |

## Standards

Normative where the contract names the mechanism or format.

| Entry | Used for | Reference |
|---|---|---|
| NIST SP 800-38D | AES-GCM | [SP 800-38D](https://csrc.nist.gov/pubs/sp/800/38/d/final) |
| FIPS 180-4 | SHA-256 | [FIPS 180-4](https://csrc.nist.gov/pubs/fips/180-4/upd1/final) |
| FIPS 203 | ML-KEM | [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) |
| SP 800-227 | Use of key-encapsulation mechanisms | [SP 800-227](https://csrc.nist.gov/pubs/sp/800/227/final) |
| FIPS 204 | ML-DSA | [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) |
| RFC 3394 | AES key wrap | [RFC 3394](https://www.rfc-editor.org/rfc/rfc3394.html) |
| RFC 4648 | Canonical base64url | [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648.html) |
| RFC 5083 | CMS authenticated-enveloped data | [RFC 5083](https://www.rfc-editor.org/rfc/rfc5083.html) |
| RFC 5084 | AES-GCM in CMS | [RFC 5084](https://www.rfc-editor.org/rfc/rfc5084.html) |
| RFC 5652 | CMS | [RFC 5652](https://www.rfc-editor.org/rfc/rfc5652.html) |
| RFC 5869 | HKDF | [RFC 5869](https://www.rfc-editor.org/rfc/rfc5869.html) |
| RFC 8619 | HKDF identifiers | [RFC 8619](https://www.rfc-editor.org/rfc/rfc8619.html) |
| RFC 8785 | Canonical JSON | [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785.html) |
| RFC 8949 | Deterministic CBOR | [RFC 8949](https://www.rfc-editor.org/rfc/rfc8949.html) |
| RFC 9052 | COSE structures | [RFC 9052](https://www.rfc-editor.org/rfc/rfc9052.html) |
| RFC 9053 | COSE algorithms | [RFC 9053](https://www.rfc-editor.org/rfc/rfc9053.html) |
| RFC 9629 | KEM recipients in CMS | [RFC 9629](https://www.rfc-editor.org/rfc/rfc9629.html) |
| RFC 9882 | ML-DSA in CMS | [RFC 9882](https://www.rfc-editor.org/rfc/rfc9882.html) |
| RFC 9936 | ML-KEM in CMS | [RFC 9936](https://www.rfc-editor.org/rfc/rfc9936.html) |
| JSON Schema | Public schemas, draft 2020-12 | [JSON Schema 2020-12](https://json-schema.org/draft/2020-12) |
| UK GDPR | Articles 25 and 32 | [UK GDPR](https://www.legislation.gov.uk/eur/2016/679/contents) |
| ICO encryption guidance | Encryption of personal information | [ICO guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/security/encryption/encryption-and-data-protection/) |
| OWASP ASVS | Version 5.0 Level 2 and relevant Level 3 controls, as the Security Standard requires | [ASVS](https://owasp.org/www-project-application-security-verification-standard/) |

References to standards do not establish certification, interoperability or operational assurance. Exact profile definitions and independent vectors require review before acceptance.

## Informative

| Entry | Used for | Reference |
|---|---|---|
| Node cryptography | Candidate runtime facility | [Node.js crypto](https://nodejs.org/api/crypto.html) |
| Web Cryptography API | Candidate runtime facility | [WebCrypto](https://www.w3.org/TR/WebCryptoAPI/) |
| NIST ACVP sample vectors | Independently sourced primitive fixtures | [json-files](https://github.com/usnistgov/ACVP-Server/tree/master/gen-val/json-files) |
