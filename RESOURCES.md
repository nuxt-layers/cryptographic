# Resources

## Normative architecture

| Resource | Authority |
|---|---|
| Architecture instructions | [AGENTS.md](https://github.com/nuxt-layers/architecture/blob/97a702be1950ede898bf01137b4f0e46bfb2934e/AGENTS.md) |
| Development protocol | [CONTRIBUTING.md](https://github.com/nuxt-layers/architecture/blob/97a702be1950ede898bf01137b4f0e46bfb2934e/CONTRIBUTING.md) |
| Approved conceptual design | [Cryptographic](https://github.com/nuxt-layers/architecture/blob/97a702be1950ede898bf01137b4f0e46bfb2934e/docs/libraries/cryptographic/stateless-library-record.md) |
| ADR-0012 | [Public contracts and dependencies](https://github.com/nuxt-layers/architecture/blob/97a702be1950ede898bf01137b4f0e46bfb2934e/docs/decisions/ADR-0012-trivial-composition.md) |
| ADR-0013 | [Toolchain](https://github.com/nuxt-layers/architecture/blob/97a702be1950ede898bf01137b4f0e46bfb2934e/docs/decisions/ADR-0013-development-toolchain-baseline.md) |
| ADR-0019 | [Framework-independent architecture](https://github.com/nuxt-layers/architecture/blob/97a702be1950ede898bf01137b4f0e46bfb2934e/docs/decisions/ADR-0019-framework-independent-software-architecture.md) |
| ADR-0020 | [Cryptographic agility](https://github.com/nuxt-layers/architecture/blob/97a702be1950ede898bf01137b4f0e46bfb2934e/docs/decisions/ADR-0020-cryptographic-agility-and-long-term-security.md) |
| ADR-0021 | [Machine-assisted development](https://github.com/nuxt-layers/architecture/blob/97a702be1950ede898bf01137b4f0e46bfb2934e/docs/decisions/ADR-0021-outcome-directed-machine-assisted-development.md) |
| Standards | [Engineering, security, privacy, TypeScript and capability standards](https://github.com/nuxt-layers/architecture/tree/97a702be1950ede898bf01137b4f0e46bfb2934e/docs/standards) |
| Schemas | [Architecture schemas](https://github.com/nuxt-layers/architecture/tree/97a702be1950ede898bf01137b4f0e46bfb2934e/schemas) |
| Infrastructure | [Public connection contract](https://github.com/nuxt-layers/infrastructure/blob/master/CONTRACT.md) |
| Error Normalisation | [Public contract](https://github.com/nuxt-layers/error-normalisation/blob/master/CONTRACT.md) |
| Shared repository resources | [Provisioning guide](https://github.com/nuxt-layers-test/development-tools/blob/90c71d8da43e1cd5e8f5d0aa381c2086d54eecdc215d4d3944e6955e387ded31/docs/README.md), revision `90c71d8da43e1cd5e8f5d0aa381c2086d54eecdc215d4d3944e6955e387ded31` |
| Toolchain source | [Catalogue](https://github.com/nuxt-layers-test/development-tools/blob/90c71d8da43e1cd5e8f5d0aa381c2086d54eecdc215d4d3944e6955e387ded31/toolchain-catalogue.json) |

## Normative cryptographic specifications for selected mechanisms

- [NIST SP 800-38D](https://csrc.nist.gov/pubs/sp/800/38/d/final): AES-GCM.
- [FIPS 180-4](https://csrc.nist.gov/pubs/fips/180-4/upd1/final): SHA-256.
- [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final), [SP 800-227](https://csrc.nist.gov/pubs/sp/800/227/final): ML-KEM.
- [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final): ML-DSA.
- [RFC 5083](https://www.rfc-editor.org/rfc/rfc5083.html), [RFC 5084](https://www.rfc-editor.org/rfc/rfc5084.html): CMS authenticated envelopes and GCM.
- [RFC 3394](https://www.rfc-editor.org/rfc/rfc3394.html), [RFC 9629](https://www.rfc-editor.org/rfc/rfc9629.html), [RFC 9936](https://www.rfc-editor.org/rfc/rfc9936.html): key wrapping and CMS KEM processing.
- [RFC 5652](https://www.rfc-editor.org/rfc/rfc5652.html), [RFC 9882](https://www.rfc-editor.org/rfc/rfc9882.html): CMS and ML-DSA signatures.

## Informative assurance and implementation references

- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/): apply version 5.0 Level 2 and relevant Level 3 controls under the Security Standard.
- [ICO encryption guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/security/encryption/encryption-and-data-protection/).
- [Node cryptography](https://nodejs.org/api/crypto.html), [Web Cryptography API](https://www.w3.org/TR/WebCryptoAPI/): candidate runtime facilities, not evidence of support for every profile.

References to standards do not establish certification, interoperability or operational assurance. Exact selected profile definitions and independent vectors require review before G2.

- [RFC 9052](https://www.rfc-editor.org/rfc/rfc9052.html), [RFC 9053](https://www.rfc-editor.org/rfc/rfc9053.html), [RFC 8949](https://www.rfc-editor.org/rfc/rfc8949.html): COSE and deterministic CBOR.
- [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785.html): canonical JSON; [RFC 5869](https://www.rfc-editor.org/rfc/rfc5869.html): HKDF.
- [NIST ACVP sample vectors](https://github.com/usnistgov/ACVP-Server/tree/master/gen-val/json-files): independently sourced primitive reference fixtures.

- [RFC 8619](https://www.rfc-editor.org/rfc/rfc8619.html): HKDF identifiers used by CMS; [RFC 4648](https://www.rfc-editor.org/rfc/rfc4648.html): canonical base64url.
