# Cryptographic public contract

> **Summary:** the complete public contract of `@nuxt-layers/cryptographic`: a stateless, framework-independent library for authenticated encryption, key protection, digital signatures and content digests. Consumers supply trusted context, policy, authority and, where an operation needs them, key access and protected staging. The library returns closed results and owns no durable information.

**Contract version:** 1. **Package:** `@nuxt-layers/cryptographic`. **Status:** target contract; no implementation or accepted package exists, so nothing here can yet be installed or relied on in production. The signatures below are the target root export surface. The selected wire profiles define the target; security review and implementation acceptance remain required.

**Canonical records.** The package is built from two records: the approved conceptual design (entry *Conceptual design*), which governs ownership and scope, and this contract, which governs interfaces and behaviour. Existing code, tests, reference fixtures and supporting documents are evidence, not authority: where they differ from these records, correct them. Resolve a conflict or gap between the two records by changing the record, with approval, before building.

External specifications named in this document are entries in [RESOURCES.md](RESOURCES.md). Sections 1–5 define the surface and behaviour, [§8](#8-observable-behaviour) the observable detail that implementations and substitutes share, [§9](#9-consumers-providers-and-obligations) the relationships and consumer obligations, and [§10](#10-compatibility-versioning-and-deprecation) compatibility.

## 1. Identity and integration

Framework-independent stateless library; foundation classification; owns no durable information, keys, authority or provider lifecycle. Owns cryptographic profiles, validation, complete protection workflows and safe results. Consumers own purpose, policy, scope, access, persistence, replay protection, publication, logging and audit. Custodians own durable keys, rotation, revocation and recovery. No HTTP, GUI, jobs, events, database, Nuxt registration, configuration service or background execution. The only planned package entry point is the root compiled ESM export with TypeScript declarations. Install an accepted compatible package under ADR-0008 once implemented; there is no current installation command. Use direct imports without setup, except explicit construction of an in-process key binding where selected. No environment variables, implicit defaults for authority or provider discovery. Key custody and staging are conditional caller-owned facilities, not mandatory external services.

## Typed root surface

The following TypeScript declarations define the target names and shapes. Types are structural except opaque handles, provider access and staging sessions, which must be runtime-validated capabilities. All arrays and values are read-only to the callee; byte arrays are copied when returned. All public callable operations return the closed result type; pure discovery, structural validation and encoding/decoding are synchronous. No rejected promise or thrown provider exception may escape while the runtime can execute.

```ts
export type Operation = 'discoverProfiles' | 'createInProcessBinding' | 'validateProfile' |
  'validateEnvelope' | 'encodeValue' | 'decodeValue' | 'encrypt' | 'decrypt' |
  'generateTemporaryDataKey' | 'encapsulate' | 'decapsulate' | 'wrap' | 'unwrap' |
  'releaseTemporaryHandle' | 'generateDigest' | 'verifyDigest' | 'sign' | 'verify' | 'migrate'
export type ProfileId = string
export type Scope = 'platform' | 'tenant' | 'group' | 'personal' | 'public'
export interface Context {
  readonly installation: string
  readonly source: string
  readonly purpose: string
  readonly scope: Scope
  readonly tenant?: string
  readonly group?: string
  readonly resource: string
  readonly resourceVersion?: string
  readonly additionalContext?: Uint8Array
}
export type KeyRole = 'data' | 'wrapping' | 'recipient-public' | 'recipient-private' |
  'signing-private' | 'verification-public'
export interface KeyRef {
  readonly namespace: string
  readonly id: string
  readonly version: string
  readonly role: KeyRole
  readonly purpose: string
  readonly scope: Context
}
export interface KeyLocator {
  readonly namespace: string; readonly id: string; readonly version: string
  readonly family: 'data' | 'wrapping' | 'recipient' | 'signature'
  readonly purpose: string; readonly scope: Context
}
export interface Policy {
  readonly revision: string
  readonly profiles: Readonly<Record<ProfileId, 'create-and-read' | 'historical-read-only' | 'disabled'>>
  readonly directKeyAllowed: boolean
  readonly recipientRequired: boolean
  readonly historicalReadAllowed: boolean
  readonly nonExportableRequired: boolean
  readonly hybridRequired: boolean
}
export type Ownership = 'installation' | 'tenant'
export interface Limits {
  readonly contextBytes: number
  readonly keyReferenceBytes: number
  readonly recipientEntryBytes: number
  readonly chunkBytes: number
  readonly signatureBytes: number
  readonly messageBytes: number
  readonly wireOverheadBytes: number
  readonly digestBufferBytes: number
  readonly protectedBufferBytes: number
  readonly gcmFreshInvocations: number
  readonly gcmReusedInvocations: number
  readonly gcmReusedPlaintextBytes: number
  readonly cleanupDeadlineMs: number
  readonly secondaryFacts: number
  readonly effectFacts: number
  readonly bytes: number
  readonly streamBytes: number
  readonly metadataBytes: number
  readonly recipients: number
  readonly frames: number
  readonly concurrency: number
  readonly handles: number
  readonly deadlineMs: number
  readonly providerDeadlineMs: number
  readonly handleLifetimeMs: number
}
export interface Controls {
  readonly limits?: Partial<Pick<Limits, 'bytes' | 'streamBytes' | 'metadataBytes' |
    'recipients' | 'frames' | 'contextBytes' | 'keyReferenceBytes' | 'recipientEntryBytes' |
    'chunkBytes' | 'signatureBytes' | 'messageBytes' | 'wireOverheadBytes' |
    'deadlineMs' | 'providerDeadlineMs'>>
  readonly signal?: AbortSignal
}
export interface Authority {
  // Trusted caller-owned, not supplied by untrusted input. Revalidate before key use
  // and before returning usable output; false, unavailable or expired means refusal.
  check(input: { context: Context; ownership: Ownership; policyRevision: string; operation: Operation; signal: AbortSignal }): Promise<boolean>
}
export interface Request {
  readonly ownership: Ownership
  readonly profile: ProfileId
  readonly context: Context
  readonly policy: Policy
  readonly authority: Authority
  readonly controls?: Controls
}
export interface KeyRequest extends Request { readonly provider: KeyProvider }
export type Content = { readonly kind: 'bytes'; readonly bytes: Uint8Array } |
  { readonly kind: 'stream'; readonly length: number; readonly chunks: AsyncIterable<Uint8Array> }
export type SignatureInput = { readonly kind: 'message'; readonly bytes: Uint8Array } |
  { readonly kind: 'digest'; readonly digest: Digest }
export interface Digest {
  readonly kind: 'digest'; readonly version: 1; readonly profile: ProfileId
  readonly algorithm: string; readonly bytes: Uint8Array
}
export interface Signature {
  readonly kind: 'signature'; readonly version: 1; readonly profile: ProfileId
  readonly key: KeyLocator; readonly context: Context; readonly representation: 'message' | 'digest'
  readonly bytes: Uint8Array // complete canonical signature wire
}
export interface Encapsulation {
  readonly kind: 'encapsulation'; readonly version: 1; readonly profile: ProfileId
  readonly recipient: KeyLocator; readonly context: Context; readonly dataPurpose: string; readonly bytes: Uint8Array // complete canonical encapsulation wire
}
export interface WrappedKey {
  readonly kind: 'wrapped-key'; readonly version: 1; readonly profile: ProfileId
  readonly context: Context; readonly dataPurpose: string; readonly key: KeyLocator
  readonly recipient?: KeyLocator; readonly encapsulationDigest?: string
  readonly bytes: Uint8Array // complete canonical COSE
}
declare const handleBrand: unique symbol
export interface TemporaryHandle { readonly [handleBrand]: never }
export type WrappingAccess = { readonly kind: 'durable'; readonly key: KeyRef } |
  { readonly kind: 'temporary'; readonly handle: TemporaryHandle }
export type Protection = { readonly mode: 'symmetric'; readonly wrappingKey: KeyRef } |
  { readonly mode: 'recipient'; readonly recipients: readonly KeyRef[] } |
  { readonly mode: 'direct'; readonly dataKey: KeyRef }
export type Recovery = { readonly mode: 'symmetric'; readonly wrappingKey: KeyRef } |
  { readonly mode: 'recipient'; readonly recipient: KeyRef } |
  { readonly mode: 'direct'; readonly dataKey: KeyRef }
export type RecoveryMaterial =
  { readonly mode: 'symmetric'; readonly key: KeyLocator } |
  { readonly mode: 'recipient'; readonly keys: readonly KeyLocator[] } |
  { readonly mode: 'direct'; readonly key: KeyLocator }
export interface Envelope {
  readonly kind: 'envelope'; readonly version: 1; readonly profile: ProfileId
  readonly context: Context; readonly recovery: RecoveryMaterial
  readonly wire: Uint8Array
}
export type PublicValue = Envelope | Digest | Signature | Encapsulation | WrappedKey
export type ValueKind = PublicValue['kind']
export interface ProfileDescription {
  readonly id: ProfileId; readonly version: 1
  readonly operations: readonly Operation[]; readonly algorithms: readonly string[]
  readonly roles: readonly KeyRole[]; readonly format: string
  readonly limits: Limits; readonly nonExportableSupported: boolean
  readonly hybrid: boolean; readonly interoperability: string
}
export type ErrorCode = 'INVALID_INPUT' | 'UNSUPPORTED_PROFILE' | 'PROTECTION_REFUSED' |
  'KEY_UNAVAILABLE' | 'VERIFICATION_FAILED' | 'RESOURCE_LIMIT' | 'PROVIDER_UNAVAILABLE' |
  'STAGING_FAILED' | 'CLEANUP_UNCONFIRMED' | 'CANCELLED' | 'TIMEOUT' |
  'PROVIDER_OUTCOME_UNKNOWN' | 'INTERNAL_FAILURE'
export type Outcome = 'rejected' | 'failed' | 'cancelled' | 'timed_out' | 'uncertain' | 'unknown'
export type Category = 'invalid' | 'forbidden' | 'unavailable' | 'throttled' | 'conflict' | 'internal'
export type Retry = 'no' | 'conditional' | 'unknown'
export interface ErrorDefinition {
  readonly inputCode: ErrorCode; readonly code: string; readonly category: Category
  readonly messageKey: string; readonly retry: Retry
}
export interface ErrorFact extends ErrorDefinition {
  readonly schemaVersion: 1; readonly source: 'cryptographic'; readonly revision: '1'; readonly outcome: Outcome
  readonly correlation?: string; readonly cause?: string
}
export interface Effect {
  readonly facility: 'provider' | 'staging'; readonly operation: string
  readonly state: 'confirmed' | 'absent' | 'unknown' | 'not-applicable'
  readonly reference?: string
}
export interface Failure {
  readonly contractVersion: 1; readonly status: 'failure'
  readonly error: ErrorFact; readonly secondary: readonly ErrorFact[]
  readonly effects: readonly Effect[]
}
export type Result<T> = { readonly contractVersion: 1; readonly status: 'success'; readonly value: T } | Failure
export type Verification = { readonly contractVersion: 1; readonly status: 'success'; readonly value: 'valid' } |
  (Failure & { readonly verification: 'indeterminate' }) |
  { readonly contractVersion: 1; readonly status: 'invalid'; readonly error: ErrorFact }
export type JsonValue = null | boolean | number | string | readonly JsonValue[] |
  { readonly [key: string]: JsonValue }
export type SchemaName = 'context' | 'keyLocator' | 'digest' | 'envelope' | 'signature' |
  'encapsulation' | 'wrappedKey' | 'errorDefinition' | 'errorCatalogue' | 'errorFact' |
  'effect' | 'failure' | 'verification' | 'streamResult'
export const PUBLIC_SCHEMAS: Readonly<{
  schemaVersion: 1; contractVersion: 1
  definitions: Readonly<Record<SchemaName, Readonly<Record<string, JsonValue>>>>
}>
export const CONTRACT_VERSION: 1
export const LIMITS: Readonly<Limits>
export const ERROR_CATALOGUE: Readonly<{
  schemaVersion: 1; source: 'cryptographic'; revision: '1'; definitions: readonly ErrorDefinition[]
}>
export function discoverProfiles(filter?: { operation?: Operation; version?: number }): Result<readonly ProfileDescription[]>
export function validateProfile(input: Request & { operation: Operation; provider?: KeyProvider }): Promise<Result<ProfileDescription>>
export function validateEnvelope(input: Request & { envelope: Envelope }): Result<Envelope>
export function encodeValue(input: { value: PublicValue; format: string; version: 1 }): Result<Uint8Array>
export function decodeValue(input: { bytes: Uint8Array; kind: ValueKind; profile: ProfileId; format: string; version: 1 }): Result<PublicValue>
export interface StreamResult { readonly kind: 'stream-result'; readonly outputKind: 'envelope' | 'plaintext'; readonly length: number; readonly reference: string }
export type EnvelopeOutput = Envelope | StreamResult
export type PlaintextOutput = Uint8Array | StreamResult
export function encrypt(input: KeyRequest & { content: Content; protection: Protection; staging?: StagingPort }): Promise<Result<EnvelopeOutput>>
export function decrypt(input: KeyRequest & { envelope: Envelope | Content; recovery: Recovery; staging?: StagingPort }): Promise<Result<PlaintextOutput>>
export function generateTemporaryDataKey(input: KeyRequest & { dataPurpose: string }): Promise<Result<TemporaryHandle>>
export function encapsulate(input: KeyRequest & { recipient: KeyRef; dataPurpose: string }): Promise<Result<{ encapsulation: Encapsulation; handle: TemporaryHandle }>>
export function decapsulate(input: KeyRequest & { recipient: KeyRef; encapsulation: Encapsulation; dataPurpose: string }): Promise<Result<TemporaryHandle>>
export function wrap(input: KeyRequest & { key: TemporaryHandle; wrapping: WrappingAccess; dataPurpose: string }): Promise<Result<WrappedKey>>
export function unwrap(input: KeyRequest & { wrapped: WrappedKey; wrapping: WrappingAccess; dataPurpose: string }): Promise<Result<TemporaryHandle>>
export function releaseTemporaryHandle(input: KeyRequest & { handle: TemporaryHandle }): Promise<Result<true>>
export function generateDigest(input: Request & { content: Content }): Promise<Result<Digest>>
export function verifyDigest(input: Request & { content: Content; expected: Digest }): Promise<Verification>
export function sign(input: KeyRequest & { content: SignatureInput; key: KeyRef }): Promise<Result<Signature>>
export function verify(input: KeyRequest & { content: SignatureInput; signature: Signature; key: KeyRef }): Promise<Verification>
export interface MigrationResult {
  readonly replacement: EnvelopeOutput; readonly sourceProfile: ProfileId; readonly destinationProfile: ProfileId
  readonly sourceKeys: readonly KeyRef[]; readonly destinationKeys: readonly KeyRef[]
  readonly method: 'rewrap' | 'reencrypt'
}
export function migrate(input: {
  source: KeyRequest & { envelope: Envelope | Content; recovery: Recovery }
  destination: KeyRequest & { protection: Protection }
  staging?: StagingPort; controls?: Controls
}): Promise<Result<MigrationResult>>
```

### Supplied facility contracts

```ts
export type PortFailureKind = 'invalid' | 'unsupported' | 'refused' | 'missing-key' |
  'negative-authentication' | 'capacity' | 'unavailable' | 'io' |
  'cleanup' | 'cancelled' | 'timeout' | 'uncertain' | 'fault'
export type PortResult<T> = { readonly status: 'success'; readonly value: T } |
  { readonly status: 'failure'; readonly reason: PortFailureKind; readonly effect?: Effect }
export interface PortCall {
  readonly request: Request; readonly operation: Operation
  readonly session: string; readonly deadlineMs: number; readonly signal: AbortSignal
}
declare const accessBrand: unique symbol
export interface KeyAccess { readonly [accessBrand]: never }
export interface ProviderCapabilities {
  readonly contractVersion: 1; readonly namespace: string; readonly revision: string
  readonly profiles: readonly { readonly id: ProfileId; readonly operations: readonly Operation[] }[]
  readonly nonExportable: boolean; readonly durableReservations: boolean
  readonly maxConcurrency: number; readonly maxCallMs: number
}
export interface ResolvedKey { readonly reference: KeyRef; readonly actualKeyIdentity: string; readonly wireIdentifier: Uint8Array; readonly access: KeyAccess }
export interface Reservation { readonly reference: string; readonly nonce: Uint8Array; readonly actualKeyIdentity: string; readonly bytes: number }
export interface ProtectedContent { readonly nonce: Uint8Array; readonly ciphertext: Uint8Array; readonly tag: Uint8Array }
export interface ProvisionalOutput {
  readonly session: StagingSession; readonly length: number
  readonly nonce?: Uint8Array; readonly tag?: Uint8Array
}
export interface ProvisionalSink {
  readonly session: StagingSession
  write(offset: number, bytes: Uint8Array): Promise<PortResult<{ offset: number; length: number }>>
}
export interface KemOutput { readonly ciphertext: Uint8Array; readonly handle: TemporaryHandle }
export type Reconciliation = 'confirmed' | 'absent' | 'unknown'
export type KeyOperand = KeyAccess | TemporaryHandle
export interface KeyProvider {
  readonly contractVersion: 1
  capabilities(call: PortCall): Promise<PortResult<ProviderCapabilities>>
  resolve(call: PortCall, key: KeyRef): Promise<PortResult<ResolvedKey>>
  generate(call: PortCall, dataPurpose: string): Promise<PortResult<TemporaryHandle>>
  reserve(call: PortCall, key: ResolvedKey, bytes: number): Promise<PortResult<Reservation>>
  encapsulate(call: PortCall, recipient: KeyAccess, derivation: { readonly kind: 'cms'; readonly ukm: Uint8Array } | { readonly kind: 'standalone'; readonly info: Uint8Array }): Promise<PortResult<KemOutput>>
  decapsulate(call: PortCall, recipient: KeyAccess, ciphertext: Uint8Array, derivation: { readonly kind: 'cms'; readonly ukm: Uint8Array } | { readonly kind: 'standalone'; readonly info: Uint8Array }): Promise<PortResult<TemporaryHandle>>
  wrapCms(call: PortCall, key: TemporaryHandle, wrapping: KeyOperand): Promise<PortResult<Uint8Array>>
  unwrapCms(call: PortCall, wrapped: Uint8Array, wrapping: KeyOperand): Promise<PortResult<TemporaryHandle>>
  wrapCose(call: PortCall, key: TemporaryHandle, wrapping: KeyOperand, aad: Uint8Array, nonce: Uint8Array, reservation?: Reservation): Promise<PortResult<ProtectedContent>>
  unwrapCose(call: PortCall, wrapped: ProtectedContent, wrapping: KeyOperand, aad: Uint8Array): Promise<PortResult<TemporaryHandle>>
  encrypt(call: PortCall, key: KeyOperand, content: Content, authenticatedData: Uint8Array, nonce: Uint8Array, reservation?: Reservation, sink?: ProvisionalSink): Promise<PortResult<ProtectedContent | ProvisionalOutput>>
  decrypt(call: PortCall, key: KeyOperand, ciphertext: Content, nonce: Uint8Array, tag: Uint8Array, authenticatedData: Uint8Array, sink?: ProvisionalSink): Promise<PortResult<Uint8Array | ProvisionalOutput>>
  sign(call: PortCall, key: KeyAccess, derSignedAttributes: Uint8Array): Promise<PortResult<Uint8Array>>
  verify(call: PortCall, key: KeyAccess, derSignedAttributes: Uint8Array, signature: Uint8Array): Promise<PortResult<'valid' | 'invalid'>>
  release(call: PortCall, handle: TemporaryHandle): Promise<PortResult<true>>
  reconcile(call: PortCall, reference: string): Promise<PortResult<Reconciliation>>
}
export interface LocalKeyAccess {
  readonly namespace: string
  resolve(call: PortCall, key: KeyRef): Promise<PortResult<{ actualKeyIdentity: string; wireIdentifier: Uint8Array; key: object }>>
  reserve?(call: PortCall, actualKeyIdentity: string, bytes: number): Promise<PortResult<Reservation>>
  reconcile?(call: PortCall, reference: string): Promise<PortResult<Reconciliation>>
}
export function createInProcessBinding(input: { access: LocalKeyAccess; request: Request }): Promise<Result<KeyProvider>>
declare const sessionBrand: unique symbol
export interface StagingSession { readonly [sessionBrand]: never }
export interface StagingPort {
  readonly contractVersion: 1
  begin(call: PortCall, kind: 'envelope' | 'plaintext' | 'working', maxBytes: number): Promise<PortResult<StagingSession>>
  read(call: PortCall, session: StagingSession, offset: number, length: number): Promise<PortResult<Uint8Array>>
  write(call: PortCall, session: StagingSession, offset: number, bytes: Uint8Array): Promise<PortResult<{ offset: number; length: number }>>
  finalise(call: PortCall, session: StagingSession, kind: 'envelope' | 'plaintext', length: number): Promise<PortResult<{ session: StagingSession; result: StreamResult }>>
  invalidate(call: PortCall, session: StagingSession): Promise<PortResult<Reconciliation>>
  reconcile(call: PortCall, reference: string): Promise<PortResult<Reconciliation>>
}
```

Each port is scoped to the independently trusted request. The library's asynchronous authority check must complete within the operation budget before any protection work, and again before result release. A synchronous structural validation performs no authority check and establishes no eligibility or authentication. Authority unavailability or refusal prevents release. A binding must enforce actual provider eligibility independently on each key operation. A handle returned by generateTemporaryDataKey may be used only by a compatible wrapping profile with the same authorised context and purpose; a derived handle issued by mlkem768-kek-v1 may be used only by cose-a256gcm-wrap-v1 in the corresponding wrap or unwrap direction. Release remains permitted for a caller-owned handle after authority to protect is withdrawn, without allowing further use. Release locally invalidates it before contacting the provider. For staging finalise, result.outputKind must match the requested kind; a finalised session is not consumer publication. Provider resolution must reject role, purpose, scope, actual-key identity or version mismatch. Reservations are durable and atomic for reused keys, including aliases; never reclaim uncertain or spent reservations. The in-process binding accepts trusted runtime-native opaque key objects (not raw key bytes, SDK objects in portable values, or a durable key store); unsupported runtime mechanisms refuse. Provider access and staging sessions cannot be serialised or substituted. A provider may refuse unsupported methods; it must disclose capability and limits before selection. The library owns the orchestration, including authenticated-data assembly, the complete recovery set, staging finalisation and cleanup. A stream provider's provisional reference is not evidence of library finalisation; staging access remains isolated. All calls receive a bounded remaining elapsed-time budget and cancellation. A staging read cannot expose provisional plaintext to an external consumer. Only a successful finalisation acknowledgement for the exact session, kind and length permits a consumer to read completed output; no public publication is implied.

### Provider interoperability refinements

PortCall carries the exact profile and trusted authority. Provider capabilities must identify supported profile/operation pairs, not imply a Cartesian product; each resolved key must match algorithm, role, namespace, scope and current eligibility. A PortCall.session is a library-generated opaque identifier for one invocation or an explicitly bounded constituent session; reuse only when a handle's registered operation and scope allow it. deadlineMs is a remaining elapsed-time budget, not an epoch timestamp. Provider-issued handles are opaque object identities, with runtime registration and provenance checking; TypeScript branding is not security or an obstacle to independent provider implementations (providers may assert the brand only at their own issuance boundary). LocalKeyAccess may supply a runtime-native key object only through a recognised local binding; the binding validates runtime type and operations. For CMS internal wrapping, provider methods are private-to-the-library supplied-port operations, not exported public constituent calls. For standalone wrapping, use the specified COSE binding. A supplied provider must enforce selected nonce allocation, scope, expiry and actual key use. The library supplies fresh nonce from reviewed OS-backed entropy for single-use keys, or the exact confirmed reserved nonce for reused keys; the provider rejects conflicting values. The provider never receives the full StagingPort in encryption/decryption; it receives only a provisional sink capability. It must return the same session, length, nonce/tag as appropriate, with no finalisation or publication. The library checks all acknowledgements, constructs complete portable wire bytes, rechecks authority and finalises or invalidates. For CMS/COSE whole-message decryption the tag and nonce are known from parsed bounded input before provider call; for a single-use stream stage encoded input first when necessary. Provider writes are restricted to ordered bounded bytes. A provider may read its supplied source only once. Cleanup must invalidate provisional material even if the operation signal is cancelled, under a separate bounded cleanup budget, never authorising new protection work.

### Normative initial profile definitions

The following selects concrete standard formats under ADR-0020. No new primitive, KEM combiner, key exchange or cipher is defined. Application-specific metadata uses the standard extensibility of CMS attributes and COSE protected headers. These definitions are proposed contract choices, not evidence of external cryptographic review, interoperability or an implemented package. Mandatory hybrid protection is refused by these initial non-hybrid profiles; a hybrid profile may be added only after review of a standard interoperable mechanism. No other profiles or encoding aliases are supported.

| Profile ID | Operations and canonical format | Algorithms |
|---|---|---|
| sha256-v1 | generateDigest, verifyDigest; sha256-hex | SHA-256 |
| cms-a256gcm-kek-v1 | symmetric encrypt/decrypt/migrate; cms-der | AES-256-GCM, AES-256-KW |
| cms-a256gcm-mlkem768-v1 | recipient encrypt/decrypt/migrate; cms-der | ML-KEM-768, HKDF-SHA-256, AES-256-KW, AES-256-GCM |
| cose-a256gcm-direct-v1 | direct encrypt/decrypt/migrate; cose-encrypt0 | COSE A256GCM |
| mlkem768-kek-v1 | encapsulate/decapsulate; jcs | ML-KEM-768, HKDF-SHA-256 |
| cose-a256gcm-wrap-v1 | wrap/unwrap; cose-encrypt0 | COSE A256GCM |
| cms-mldsa65-v1 | sign/verify; cms-der | ML-DSA-65 pure, SHA-512 |
| ed25519-transport-v1 | sign/verify, short-lived transport authentication only; ed25519-raw | Ed25519 pure |

Generate temporary data keys under the selected envelope or wrapping profile; release under the issuing profile. Validate/discover/encode/decode apply to the corresponding supported value kinds. Migration validates both profiles separately; initial modes always re-encrypt rather than rewrap because recovery metadata is authenticated with the content. No alias, algorithm selection from untrusted metadata, or direct-mode fallback. recipientRequired denies symmetric and direct envelope creation and destination migration; any explicit required recipient policy must be satisfied by the entire recovery set. Hybrid-required policy refuses these non-hybrid profiles. Historical recovery uses the current authorised recovery policy. Public KeyRef is trusted access selection; portable KeyLocator is untrusted metadata. Profile discovery distinguishes support from eligibility. For every operation the supplied policy must permit the exact profile and its mandatory constituent mechanisms; an envelope profile authorises its fixed constituent sequence, not arbitrary independent constituent calls.

#### Canonical metadata (all keyed profiles)

Use UTF-8 RFC 8785 JCS for application metadata. Reject duplicate JSON keys, unknown fields, noncanonical bytes, BOM, trailing bytes, invalid UTF-8, invalid identifiers, invalid base64url or excessive input before expensive work. Binary fields use RFC 4648 base64url without padding; require exact round-trip spelling. Only the fields listed below are permitted; absent optional fields are omitted, never null. No numeric fields except literal version 1. No Unicode conversion. Context uses exactly the Context field names from the typed contract; additionalContext is a base64url string when present, empty distinct from omitted. Scope and ownership checks apply before encoding. Canonical context length (including field names and encoding) is at most 16 KiB. A durable key locator is the object {"namespace":string,"id":string,"version":string,"purpose":string,"scope":Context,"family":string}; family is exactly data, wrapping, recipient or signature. Map public/private recipient roles to recipient, and signing/verification roles to signature. Resolve the operation-specific role independently; never use a portable locator to grant authority. Locators must be unique by namespace/id/version/family and actual-key identity; the provider supplies trusted identity and enforces alias safety. KeyRef scope is encoded identically to Context. Canonical locator bytes must fit 16 KiB. Expected context and key locator are constructed independently by the trusted caller; byte-compare canonical representations.

For all keyed formats the binding object contains version:1, profile (exact selected ID), context (canonical context object), and kind (envelope, signature, encapsulation or wrapped-key). Additional fields are specified per format below. JCS object member ordering follows RFC 8785, not insertion order. Lists explicitly sorted below use unsigned lexicographic order of UTF-8 bytes. All protected context is visible metadata; it must contain no secrets or personal names. Aggregate actual encoded overhead, including repeated recipient material, must remain within 1 MiB. The recipient count is an upper bound subject to that aggregate limit; 32 ordinary small locators must be supported. Reject excessive combined representations before cryptographic work. Example context canonical UTF-8 text (no newline): `{"installation":"i","purpose":"p","resource":"r","scope":"platform","source":"s"}`. Hex: `7b22696e7374616c6c6174696f6e223a2269222c22707572706f7365223a2270222c227265736f75726365223a2272222c2273636f7065223a22706c6174666f726d222c22736f75726365223a2273227d`.

#### CMS authenticated envelopes

Use RFC 5652 ContentInfo wrapping RFC 5083 AuthEnvelopedData, RFC 5084 GCM. DER throughout, definite lengths, canonical SET OF sorting; reject BER variants, extra fields and trailing bytes. ContentInfo type 1.2.840.113549.1.9.16.1.23; AuthEnvelopedData version 0; originatorInfo and unauthAttrs absent; encrypted content type id-data (1.2.840.113549.1.7.1), encryptedContent present, including empty input. AES-256-GCM OID 2.16.840.1.101.3.4.1.46 with GCMParameters nonce exactly 12 octets and explicit icvLen INTEGER 16; mac exactly 16 octets. Fresh 32-octet CEK per encryption. AuthAttrs mandatory and exactly two attributes: content-type (1.2.840.113549.1.9.3, one id-data OID value), and application binding attribute 2.25.143892597981495862445474874584502378963 (one OCTET STRING containing JCS binding bytes). This UUID-derived OID is reserved by this proposed profile for Nuxt Layers metadata, not an IANA algorithm identifier. GCM AAD is DER AuthAttributes with universal SET OF tag (RFC 5083), not the implicit context tag. Authenticate the entire content and metadata before release.

Binding object adds mode (symmetric or recipient), keys (array of objects {key:Locator,wireIdentifier:base64url}, sorted by canonical locator bytes), and recipients (base64url of the exact DER RecipientInfos SET OF, including tag and length). Require the recipients value to equal actual DER bytes, not just the selected entry. Each entry's wireIdentifier must equal exactly one KEKIdentifier or subjectKeyIdentifier in RecipientInfos; identifiers must be distinct across the complete set. Key locator entries must bijectively correspond to recipient entries; reject duplicate, omitted, substituted or additional recipients. The expected recovery selection must match one locator and its independently resolved provider identifier. Other entries are authenticated but grant no authority. This binds all recovery data, not just the chosen entry. No unauthenticated recovery path is allowed.

Symmetric mode: exactly one KEKRecipientInfo (RFC 5652 version 4), KEKIdentifier keyIdentifier equal to provider's stable independently resolved opaque identifier (1–128 octets, unique within namespace); date and other absent. AES-256-KW OID 2.16.840.1.101.3.4.1.45, absent parameters, wraps the 32-octet CEK into 40 octets. No bare KW output is exposed as standalone authenticated wrapping. Provider key identifier is supplied in the resolved key contract and authenticated via the recipient set and locator mapping.

Recipient mode: one OtherRecipientInfo of type id-ori-kem (1.2.840.113549.1.9.16.13.3) per locator; KEMRecipientInfo per RFC 9629/9936, version 0, rid subjectKeyIdentifier equal to the independently trusted provider public-key identifier (1–128 octets; for certificates, actual SKI), kem OID 2.16.840.1.101.3.4.4.2 absent parameters, kemct exactly 1088 octets, kdf OID 1.2.840.113549.1.9.16.3.28 absent parameters, kekLength 32, wrap OID 2.16.840.1.101.3.4.1.45 absent parameters, encryptedKey 40 octets. ukm present: JCS of {"context":Context,"key":Locator,"kind":"envelope","profile":"cms-a256gcm-mlkem768-v1","version":1}. HKDF salt empty, IKM FIPS 203 shared secret, info DER CMSORIforKEMOtherInfo as RFC 9629 specifies, output 32 octets. Apply AES-KW to the same CEK for each recipient. Use fresh encapsulation per recipient. Validate UKM against trusted context and selected locator before key use. No raw secret or derived key leaves the provider. Implicit ML-KEM rejection remains opaque; authenticated unwrap and content authentication determine success. No claim of sender identity. Authentication of recipient metadata protects against parties without the CEK; an authorised recipient holding the CEK can construct another valid envelope, so authenticity against recipients or proof of origin requires independent signature and owner policy.

For both CMS envelope profiles the provider supplies protected key operations; the library owns DER recipient construction, metadata and AAD, parsing and final assembly. Resolve recipient mapping from trusted selected locator and provider identifier, never from an attacker-controlled key reference. When decoding, recover logical metadata from the binding attribute and verify its exact correspondence to wire fields. Decoded data exposes role-neutral KeyLocator objects only; independently supplied recovery KeyRef resolves the appropriate private role. Decoding never constructs an authorised KeyRef.

#### Direct and standalone wrapping profiles

Use RFC 9052 COSE_Encrypt0 and RFC 9053 A256GCM (algorithm integer 3). Wire is the tagged CBOR item 16 containing a three-element array [protected:bstr, unprotected:{}, ciphertext:bstr]. Encode using RFC 8949 §4.2.1 core deterministic encoding, definite lengths and shortest integer/length representations; reject duplicate or additional keys, noncanonical encodings, indefinite lengths, untagged/detached content and trailing bytes. The protected byte string encodes exactly the CBOR map {1:3,2:[-65537],5:nonce,-65537:JCS-binding-bstr}; -65537 is a private-use label specific to this proposed profile, mandatory critical understanding. Nonce exactly 12 octets. AAD is deterministic CBOR encoding of ["Encrypt0",protected,empty-bstr] under RFC 9052. Ciphertext bstr is ciphertext followed by exactly 16 tag octets; no external AAD or alternate algorithm. Direct Binding adds mode:"direct", key:Locator. Wrap Binding adds key:Locator, dataPurpose (identifier), and, only for derived recipient wrapping, recipient (Locator) and encapsulationDigest (64 lowercase hexadecimal characters of SHA-256 over the complete canonical standalone encapsulation wire). These two fields are mandatory together for derived wrapping and absent for durable wrapping. The dataPurpose is independently supplied to generation, encapsulation/decapsulation, wrapping and unwrapping and equals the trusted Context.purpose for initial profiles. The provider and library bind the opaque derived handle to that purpose, exact encapsulation digest and context; standalone decapsulation reconstructs the same binding. The library checks the wrapped value against the handle's recorded facts before invoking the provider. For derived wrapping, key is the recipient locator and recipient must equal it; the derived handle is bound to that locator and exact context. For durable wrapping, key is the wrapping locator, recipient absent. Wrap plaintext is exactly the 32-octet temporary data key, exclusively within authorised custody; ciphertext bstr is 48 octets. Unwrap returns a handle, never key bytes. Direct use requires explicit policy, a durable reservation for the actual data key, and no mandatory recipient/hybrid policy. Durable wrapping requires its own atomic nonce/byte reservation against the actual wrapping key. A fresh derived wrapping key may be used once, with a fresh nonce; consume its reservation even on failure. Independent wrap is COSE_Encrypt0 rather than bare AES-KW. CMS internal wrapping uses only the CMS operation with the authenticated complete envelope and is not exposed as a standalone wrapped-key value.

#### Standalone ML-KEM

Encapsulation is the canonical JCS object Binding plus key:recipient Locator, dataPurpose:identifier (equal to expected Context.purpose) and ciphertext:base64url of exactly 1088 octets. The canonical metadata without ciphertext is the KDF input component. Derive the opaque 32-octet wrapping key with RFC 5869 HKDF-SHA-256, empty salt, FIPS 203 shared secret as IKM, and info equal to the JCS binding without ciphertext, augmented by the field nextProfile:'cose-a256gcm-wrap-v1'. This profile-specific use of the standard KDF is deliberately distinct from CMS AES-KW derivation and requires security review. The resulting key is used only for standalone COSE wrapping, never CMS internal wrapping. Key access uses independently trusted ML-KEM-768 public/private operations. Decapsulation does not authenticate the standalone representation or disclose implicit rejection; COSE authentication establishes successful recovery. The recipient handle is single-use for wrapping, scoped to context, locator and purpose; recovery handle permits only its matching unwrap. No key material or shared secret is public.

#### Detached signatures

Use RFC 5652 ContentInfo id-signedData (1.2.840.113549.1.7.2) wrapping DER SignedData, version 3; digestAlgorithms exactly SHA-512 OID 2.16.840.1.101.3.4.2.3, absent parameters; encapContentInfo id-data, eContent absent; certificates and crls absent; exactly one SignerInfo version 3 with subjectKeyIdentifier equal to independently resolved trusted public-key identifier. digestAlgorithm SHA-512 as above; signatureAlgorithm ML-DSA-65 OID 2.16.840.1.101.3.4.3.18, absent parameters; signature exactly 3309 octets; unsignedAttrs absent. signedAttrs contains exactly content-type id-data, message-digest (1.2.840.113549.1.9.4, one 64-octet SHA-512 of exact message), and binding attribute 2.25.143892597981495862445474874584502378963 with JCS Binding plus key:signature Locator, representation:"message". Sign complete DER SET OF signedAttrs with universal tag, pure ML-DSA, empty ML-DSA context under RFC 9882; hedged randomness from approved entropy. No HashML-DSA or caller digest accepted by this initial profile. Verification recomputes the message digest, checks independent expected context and signer locator, then verifies pure ML-DSA signature; mismatch after structurally valid authorised check is invalid, malformed/unsupported or unavailable prerequisite indeterminate. Neither embedded identifier nor signature proves identity, time or legal trust.

#### Transport authentication signatures (`ed25519-transport-v1`)

An additive profile for interoperability protocols that authenticate one short-lived exchange, first for HTTP Message Signatures (RFC 9421) in Federation's native peer profile. It does not lower the ML-DSA floor and is never used for long-lived signatures, stored evidence, encryption or key establishment.

| Item | Rule |
|---|---|
| Algorithm | Pure Ed25519 (RFC 8032 §5.1); no Ed25519ph or Ed25519ctx, no prehash |
| Input | `SignatureInput` of kind `message` only, 1 to 16384 bytes, signed exactly as supplied. A `digest` input is PROTECTION_REFUSED; an empty or longer message is INVALID_INPUT |
| Purpose | `context.purpose` must be exactly `transport-authentication`, and `KeyRef.purpose` and `KeyRef.scope.purpose` match it (§8.3); otherwise PROTECTION_REFUSED. A key used here is used for nothing else |
| Signature value | `bytes` is the 64-octet RFC 8032 signature; `representation` is `message`; `key` and `context` are the caller's trusted values and are not part of the signed or encoded representation |
| Encoding | `encodeValue` with format `ed25519-raw`, version 1, returns the 64 octets. The bytes carry no metadata, so `decodeValue` is UNSUPPORTED_PROFILE: a verifier builds the `Signature` value from the received bytes and its own expected locator and context |
| Keys | Roles `signing-private` and `verification-public`. The public key is the 32-octet RFC 8032 encoding, held and resolved by the provider or in-process access from the trusted `KeyRef`. The library exports no key; publishing a public key is the custodian's facility |
| Provider | `KeyProvider.sign` and `verify` receive the exact message in the parameter named `derSignedAttributes`, and sign or check pure Ed25519 over it. `PortCall` carries the profile, so a provider never infers it from the bytes |
| Verification | As RFC 8032 §5.1.7, refusing non-canonical encodings. A signature that is not 64 octets is INVALID_INPUT and indeterminate; a completed failed check is invalid |

The signed bytes alone bind the protocol's recipient, purpose and validity. The consumer must build them so that the signature expires within 300 seconds, check that validity with its own trusted time, and refuse replay. The library has no clock and checks neither. Policy disposition and flags apply as for other profiles (§8.2): a disabled or unlisted profile refuses without fallback, and `hybridRequired` refuses it. Known-answer inputs are the RFC 8032 §7.1 Ed25519 test vectors.

#### Public value encoding and decoding

`encodeValue` and `decodeValue` require the exact format and profile in the table, version 1. Digest uses 64 ASCII lowercase hex as specified below. Other values carry canonical complete wire bytes in their bytes field (Envelope.wire for envelope); decoded logical metadata must match the canonical representation, never override it. CMS/COSE parsing reconstructs the visible context, mode, locator(s), representation and nonce/tag as applicable. For CMS recovery metadata the canonical wire contains internal wrapped CEKs and KEM ciphertexts; these are not standalone WrappedKey or Encapsulation values and cannot be passed to standalone APIs. Do not duplicate untrusted metadata in a serialised value. Reject inconsistent logical and wire values; encoding validates then returns an independent byte copy. For stream output the staged bytes are the exact same canonical format, not an alternative framing protocol. Stream content length is independently declared; DER or CBOR lengths can be computed before output from bounded metadata and known payload length. Metadata, framing and byte counts are checked incrementally. For COSE, definite CBOR byte-string lengths permit incremental binary output; total wire overhead is within the original 1 MiB bound, with no base64 expansion of payload. Where whole-message verification requires staging, use isolated working storage and bounded buffers. No provider finalises or publishes consumer output. Initial format profiles have no framed variant.

#### Known-answer references and required profile vectors

The following published independent primitive and protocol vectors are normative acceptance inputs: NIST CAVP GCM validation vectors (AES-256, 96-bit IV, 128-bit tag); RFC 3394 §4.6 (256-bit KEK wrapping 256-bit key); RFC 5869 Appendix A.1 HKDF-SHA-256; FIPS 203 ML-KEM-768 and FIPS 204 ML-DSA-65 via NIST ACVP-Server sample vector sets; RFC 9936 Appendix C and RFC 9882 Appendix examples as protocol interoperability controls (their parameter choices need not match this restricted profile); RFC 9052/9053 and RFC 8949 deterministic CBOR processing controls; RFC 8785 Appendix B and canonical metadata example above. The profile-specific CMS attribute, UKM, complete recipient-set binding and COSE header require additional independent full-wire vectors; these are not supplied by those standards. The [reference fixtures](docs/reference-vectors/README.md) specify deterministic synthetic inputs, independently generated expected complete-wire lengths and SHA-256 commitments, and a standalone writer that reproduces the exact bytes and intermediate metadata/AAD/UKM. The fixture reader recovered or verified every initial profile on the recorded reference environment, independently of any artefact implementation. Full independent provider diversity, negative-path testing and profile review remain mandatory for acceptance. Never publish real keys or permit deterministic production randomness. The reference inputs above and the acceptance test specification are not executed evidence.


### Digest reference profile

The initial fully specified digest profile is `sha256-v1`: FIPS 180-4, exact supplied octets, 32-byte digest, canonical lowercase hexadecimal interchange. `encodeValue` with format `sha256-hex`, version 1 returns exactly 64 ASCII bytes; `decodeValue` requires kind digest, profile sha256-v1, format sha256-hex, version 1, exactly 64 lowercase hex digits and reconstructs algorithm SHA-256. No prefix, whitespace, Unicode normalisation or implicit content conversion. Empty input digest: `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`; ASCII abc: `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`. These are reference vectors, not executed test evidence.


### Standalone derived-handle association

The standalone derivation info is the canonical JCS input specified above, including context, purpose, recipient locator and nextProfile. Each provider-issued derived handle is bound by the provider to the exact KEM ciphertext, issuing scope, direction and permitted use. The library records the validated canonical encapsulation SHA-256 commitment, direction, issuer, context, recipient and purpose against handle identity in bounded transient state. Before wrapCose or unwrapCose, compare those facts with the expected operation and authenticated COSE metadata; reject mismatch before dispatch. The provider independently enforces the matching facts and supplied AAD, reconstructing the canonical encapsulation from the standalone derivation info (omitting nextProfile) and the associated KEM ciphertext where needed. No extra port or KDF, portable handle or durable registry. Expiry/release invalidates both local use and provider eligibility; no new work through an invalidated handle.

### Consumer example (target only)

```ts
import { generateDigest, verifyDigest } from '@nuxt-layers/cryptographic'
import type { Request } from '@nuxt-layers/cryptographic'
const request: Request = {
  ownership: 'installation',
  authority: { check: async () => true }, // synthetic test only; real callers revalidate authority
  profile: 'sha256-v1',
  context: { installation: 'example', source: 'audit', purpose: 'commitment',
    scope: 'platform', resource: 'record-1' },
  policy: { revision: 'approved-1', profiles: { 'sha256-v1': 'create-and-read' },
    directKeyAllowed: false, recipientRequired: false, historicalReadAllowed: false,
    nonExportableRequired: false, hybridRequired: false }
}
const content = { kind: 'bytes' as const, bytes: new TextEncoder().encode('abc') }
const digest = await generateDigest({ ...request, content })
if (digest.status === 'success') {
  const check = await verifyDigest({ ...request, content, expected: digest.value })
  // Only success/valid establishes a completed positive comparison.
}
```

The caller constructs its own authorised canonical commitment representation and independently obtains policy and context; this example uses synthetic inputs. In a keyed consumer, supply an authorised KeyProvider, selected reviewed profile and Protection to encrypt; persist only the complete successful Envelope, then supply independent Recovery and expected Context to decrypt in a new process. For streaming use the same operations with a declared-length single-use Content stream and isolated StagingPort. Migration accepts distinct source and destination requests and never changes the original. No consumer sequences constituent cryptographic primitives to implement the high-level operation.

### Keyed use (target only)

```ts
import { createInProcessBinding, encrypt, encodeValue } from '@nuxt-layers/cryptographic'
import type { LocalKeyAccess, Request, KeyRef } from '@nuxt-layers/cryptographic'

declare const access: LocalKeyAccess   // host-owned custody
declare const request: Request         // profile cms-a256gcm-kek-v1, trusted context and policy
declare const wrappingKey: KeyRef      // role wrapping; purpose and scope match the context
declare const plaintext: Uint8Array

const binding = await createInProcessBinding({ access, request })
if (binding.status === 'success') {
  const sealed = await encrypt({ ...request, provider: binding.value,
    content: { kind: 'bytes', bytes: plaintext }, protection: { mode: 'symmetric', wrappingKey } })
  if (sealed.status === 'success' && sealed.value.kind === 'envelope') {
    const stored = encodeValue({ value: sealed.value, format: 'cms-der', version: 1 })
    // Persist stored.value on success. Later: decodeValue, then decrypt with
    // independently supplied context and { mode: 'symmetric', wrappingKey }.
  }
}
```

The [acceptance test specification](docs/acceptance-tests.md) defines required reproducible evidence for G2–G4; no execution is implied.

## 2. Functional design and lifecycle

**Profiles.** Each immutable profile version defines permitted operations, algorithms, parameters, key purposes, encodings, context binding and usage limits. The library publishes supported profiles and their compatibility. Creation requires a currently approved profile; historical-only profiles permit authorised reading, verification and migration, not new protection. Disabled profiles are refused. The caller supplies current policy and the library enforces its security floor; unknown eligibility or unavailable mandatory mechanisms block the operation. Use AES-256-GCM for initial authenticated encryption, appropriate hash and key derivation mechanisms, and operating-system-backed cryptographic randomness. Adopt ML-KEM (FIPS 203) for applicable post-quantum key establishment and ML-DSA (FIPS 204) for applicable long-lived signatures from initial release. Assess SLH-DSA and reviewed hybrid profiles according to risk and interoperability. Every required hybrid component must succeed. Use reviewed standardised mechanisms; no custom primitives, handshakes or silent downgrade.

For the initial release the following security floors apply in addition to profile-specific restrictions. The library assigns stable, immutable profile identifiers, never aliases that silently change meaning. Its catalogue distinguishes implementation support from eligibility for a particular operation.

| Protection | Initial minimum requirements |
|---|---|
| Authenticated encryption | AES-256-GCM (NIST SP 800-38D), 96-bit nonces and full 128-bit authentication tags. Reject truncation and unsupported parameter combinations. |
| Symmetric key protection | A 256-bit wrapping key and reviewed authenticated wrapping mechanism. AES-KW under RFC 3394 is permitted only within a reviewed protection format that also authenticates the expected context and recovery metadata; independent wrap/unwrap must provide the same binding, not bare AES-KW. Distinguish data, wrapping and signing key purposes. |
| Recipient protection | ML-KEM-768 or stronger under FIPS 203 and SP 800-227, with the reviewed profile's purpose-separated derivation and 256-bit wrapping protection. RFC 9629 and RFC 9936 define interoperable CMS KEM recipient processing. |
| Signatures | ML-DSA-65 or stronger under FIPS 204 for long-lived signatures; reviewed standard representations such as RFC 9882. Use the profile-defined signing representation; no arbitrary prehash substitution. |
| Short-lived transport authentication | Ed25519 under RFC 8032 (`ed25519-transport-v1`), only where an approved interoperability protocol requires it; never for long-lived signatures. |
| Content digests | SHA-256 under FIPS 180-4; exact supplied bytes as specified below. |

Use reviewed standard envelope/signature formats, for example CMS AuthEnvelopedData (RFC 5083, RFC 5084) and SignedData where their selected profiles meet every binding and custody requirement. A standard container alone does not authenticate all recipient metadata: the chosen profile must authenticate the complete recovery set and expected context using its reviewed authenticated-data or signed-content mechanism. Do not add a bespoke cryptographic combiner or imply that an RFC for one mechanism defines a complete protection protocol. The library publishes the exact interoperable format, algorithm identifiers, canonical encoding and known-answer vectors in its public contract and associated versioned definitions; this is required before G2 completion. Initial whole-message profiles must support both bounded byte inputs and protected staging for streams; a distinct framed profile is optional, not a prerequisite for streaming functionality.

Profile policy has three dispositions: create-and-read, historical-read-only and disabled. Creation includes new encryption, signing, wrapping, encapsulation and digest generation; recovery, verification and migration-source reads may use historical-only profiles when expressly permitted. Destination migration always uses a create-eligible profile. Profile discovery reports supported capabilities, not authority to use a key. Validate the intersection of the library's security floor, the caller's effective policy and the actual provider capabilities. Denial or absence wins over permission; no operation may negotiate a weaker mechanism. A policy revision is an opaque trusted identifier, not an authorisation credential. No fallback from mandatory hybrid protection or from non-exportable custody. The caller supplies a current decision for each invocation and establishes the applicable assurance and revocation requirements. The provider revalidates eligibility for each key use; an invocation must not release protected output following a known invalidation of its authority. Historical eligibility cannot reactivate a revoked key. Where the owner permits historical signature verification after key revocation, verify with the independently trusted public key and report cryptographic validity separately from trust or legal standing.

**Encryption and decryption.** Encrypt is a complete envelope operation, not a bare cipher call. The caller supplies the content, expected context and approved key-protection mode and applicable recipient, wrapping or direct data-key references. The library establishes a fresh temporary data-encryption key by default, protects the content and produces all key-recovery material needed for subsequent decryption. It supports the following modes through reviewed interoperable profiles:

| Key-protection mode | Creation and later recovery |
|---|---|
| Symmetric envelope | Generate a fresh data key and wrap it under the authorised durable wrapping key. Recover it by authenticated unwrapping with the matching key version. |
| Recipient envelope | Generate a fresh data key. For each authorised recipient, encapsulate to its approved public key, derive a purpose-separated wrapping key and protect the data key using the profile. Recover the data key through the matching recipient private-key operation, derivation and authenticated unwrapping. |
| Direct key | Use an explicitly authorised durable data-key version without wrapping, only where current policy and the profile permit it. Recover through the matching durable data-key operation. This is not the default or a fallback for unavailable envelope protection. |

The library owns the whole sequence, including temporary key creation or derivation, encryption, key protection and finalisation. A successful envelope is complete and recoverable using its published representation, compatible profile, independently authorised key access and expected context after all original temporary handles and process state have gone. Success does not establish the future availability or possession of a recipient's key. For multiple recipients, validate the entire authorised recipient set and protect the same data key for every required recipient; no silent omission, substitution or partial success. Every permitted recovery path must satisfy current protection requirements, including any mandatory post-quantum or hybrid protection. No weaker parallel recovery path may defeat them.

Decrypt resolves the profile and recorded key-protection mode, validates the envelope against the independently supplied expected context and authorised recovery selection, recovers or accesses the correct data key, authenticates the content and returns only authenticated plaintext. The library performs these steps; the caller never reconstructs the cryptographic workflow. Envelope metadata cannot select or authorise arbitrary provider operations. Unavailable, revoked or mismatched required keys, failed recovery and incomplete or unauthentic envelopes produce no successful plaintext result.

The library owns safe nonce selection and enforcement for every nonce-based protection operation. A key/nonce pair must not be reused, including after cancellation, failure, concurrent execution or restart. Direct key use or any other permitted reuse across envelopes requires a conforming provider's durable, concurrency-safe nonce and usage reservation for the actual key, including aliases; spent or uncertain reservations cannot be reclaimed. Within an envelope, enforce the selected profile's nonce and invocation limits. Refuse operation if the guarantees cannot be established. Authenticate content, its expected context and all security-relevant fields, including the association between content and its authorised recovery material, using the profile's reviewed protection format. The consumer owns replay prevention and freshness.

**Streams.** Apply the same complete protection and recovery operations to bounded streams using a reviewed interoperable streaming profile that authenticates framing, order and completion. Alternatively, use a reviewed whole-message profile with protected staging and bounded working memory. Encryption, decryption and migration receive a conforming caller-owned staging destination whenever output cannot be returned atomically. Provisional output, including individually verified plaintext portions, must remain isolated from authoritative or externally visible destinations until whole-message completion succeeds. Where whole-message authentication has not yet been established, any necessary unverified plaintext may exist only within protected internal working material or explicitly isolated staging, never as a readable consumer result. Reject missing, duplicated, reordered or extra frames, length mismatches and failed final authentication. Finalisation returns a completed authenticated result or invalidates the provisional output. On failure, timeout or cancellation, the staging owner discards or quarantines incomplete work and prevents publication; the library reports any uncertain cleanup. A partial stream is never a valid envelope or successful plaintext result.

The input stream is single-consumption and ordered; its declared byte length is required for initial profiles, including zero-length content. Do not assume it is seekable, replayable or stable across separate reads. Reject premature termination and trailing bytes. The library returns success only after exact length, complete authentication and confirmed staging finalisation. A staging acknowledgement identifies the same isolated session, output kind and exact completed byte count; any mismatch is a failed or uncertain effect. Finalisation makes the result available only to the authorised consumer, not to a public destination. Staging must remain protected even when remote invalidation is uncertain; the consumer may not publish it until reconciliation establishes a valid completed result. Source owners retain responsibility for closing their inputs and committing authorised completed output. Never consume the same input twice unless the source explicitly supports a stable replay and the operation requires it.

**Key establishment and protection.** The library also exposes bounded constituent operations for consumers requiring key-envelope functionality independently. Generate a fresh temporary data key within the permitted custody boundary. Encapsulation establishes a fresh shared secret for an approved recipient key and returns its encapsulation and an opaque handle for the profile-defined derived key; decapsulation obtains the corresponding handle using the authorised recipient private-key operation. Neither exports the raw shared secret nor establishes sender identity, recipient possession or successful decryption. Follow the profile's rejection semantics and confirm protection through its authenticated mechanism without revealing decapsulation validity through an oracle. Wrap accepts a permitted data-key handle and an authorised durable wrapping key or a compatible derived wrapping-key handle; unwrap uses the corresponding key and authenticated expected profile, recipient, purpose and context to return a temporary data-key handle. Wrapped key material is portable independently of the original handle. Use reviewed profile-defined key derivation and wrapping, not consumer-written protocols. Refuse incompatible custody boundaries unless a conforming protected key operation or transfer preserves the required non-exportability.

**Temporary keys.** An opaque handle represents transient key access, not key bytes or authority. Bind it to its issuing provider, approved operation or bounded protection session, key purpose, profile, scope and expiry. Prevent serialisation, cross-session substitution and use after release, expiry or revocation. Internal temporary keys and intermediate material are released on every terminal path; a successful constituent operation may transfer a bounded handle to the authorised caller, who must release it when finished. The library enforces lifetime and refusal after release or expiry, including on provider failure; use trusted monotonic elapsed-time limits for local lifetimes and provider-enforced expiry for provider handles, not caller-supplied wall-clock claims. The provider disposes of its temporary material; enforce bounded active handles and expiry even if a caller abandons one. Unsuccessful or uncertain remote cleanup is not confirmed release. No raw shared secrets, private keys or data keys leave the public interface. No durable key generation, import, export or administration is provided.

**Content digests.** Produce and verify a versioned, unkeyed digest of exact bounded bytes under a supported, independently approved digest profile. The initial interoperable profile `sha256-v1` uses SHA-256 as specified by FIPS 180-4 over the supplied bytes without implicit text conversion, framing, prefix, canonicalisation or context concatenation; return exactly 32 digest octets (canonical lower-case hexadecimal when serialised). For other approved profiles publish algorithm, output size, byte representation and limits. The consumer constructs its own canonical, purpose- and scope-bound representation and supplies the expected profile independently of untrusted input. Hashing does not establish provenance, identity, authenticity, trusted time, confidentiality or resistance to replacement of both content and digest. Do not use unkeyed digests as message authentication, password protection or anonymisation; authenticated or independently witnessed commitments require the appropriate additional mechanism.

Accept a bounded immutable byte input or bounded byte stream (including empty input); verify exact declared length and completion, reject unsupported profiles or malformed expected digests, and compare the computed and expected bytes using the reviewed runtime mechanism. A completed mismatch is invalid verification; incomplete input, cancellation, timeout or unavailable mechanism is indeterminate, not a mismatch. No partial digest, key-provider requirement, network, persistence or hidden consumer conversion. Enforce at least the initial supported 1 MiB input and 64 MiB streaming workload, default maximum 64 MiB per streamed invocation, four concurrent invocations, bounded buffering (maximum 1 MiB additional library-owned buffering per digest stream), 30 s deadline for a 64 MiB stream; caller limits may only tighten. For the initial in-process profile, four simultaneous 1 MiB digests or checks each complete within 250 ms p95, and four 64 MiB streams each sustain at least 4 MiB/s. Historical profiles may verify recorded commitments under policy without authorising new creation; never silently reinterpret a historical digest using another algorithm. Return explicit failure when a mandatory profile cannot be used.

**Signatures.** Sign bounded content or a profile-defined digest representation with its expected context and approved signing key. Verify the same representation against the independently trusted verification key, profile and context. A negative cryptographic check is an invalid verification, not an infrastructure failure. Neither a valid signature nor a digest establishes identity, current trust, legal validity or trusted signing time.

Initial signing accepts bounded exact message bytes, including empty content, and binds an independently supplied expected purpose and scope through the reviewed profile. A digest representation is accepted only when the specific signature profile defines the digest algorithm, representation and context semantics; a bare digest cannot be silently treated as a message or substituted for a standard prehash variant. A signature created over a commitment proves only the signed representation; the consumer verifies the original content commitment independently when needed. Key roles distinguish private signing from public verification access. Verification never accepts an embedded key, certificate or signer identifier as independent trust evidence. It supports detached signatures with independently supplied content; embedded content, if a format carries it, must exactly match the expected representation. A completed negative check is invalid, malformed or unsupported representations and unavailable prerequisites are indeterminate. Do not release or infer the identity, trust status or signing time of a claimed signer.

**Migration.** Authenticate the original envelope and recover or access its data key using an authorised source recovery path under the current or permitted historical profile. Validate the complete destination protection requirements, including the authorised recipient set. Rewrap only for an existing wrapped data key when the original content protection and context remain acceptable and the reviewed format permits replacing key-protection material without invalidating content authentication or reusing an unsafe nonce; otherwise decrypt and re-encrypt with fresh protection. A changed protected context requires re-encryption. Return a complete, independently recoverable destination envelope, with no unauthorised retained recovery paths; do not alter the original. Reuse the complete encryption, decryption and staging semantics above. The consumer commits the replacement, reconciles interrupted work and decides when the old key may be retired. Historical verification and decryption remain subject to current policy and key availability. Revocation, compromise and recovery are governed by the owner and custodian; removing a recipient from a replacement or rewrapping cannot revoke access to previously obtained envelopes or repair earlier disclosure.

**Failure and capacity.** Validate all required inputs, authority and limits before expensive or irreversible work. An invocation ends in success, a negative verification, refusal, failure, cancellation or timeout; an external provider's effect can remain unknown. Never publish a partial result or accept a late success after cancellation or timeout. Release local resources promptly and invalidate affected temporary handles; do not claim remote work stopped unless confirmed. Do not automatically repeat an uncertain provider operation. The caller reconciles it before further use; a safe restart uses new protection material and does not reuse uncertain nonce or key-use reservations. Do not mutate caller inputs or interfere with independent operations.

Publish finite per-profile limits on content, metadata, recipients, frames, memory, simultaneous operations, temporary-handle count and lifetime, deadlines and per-key usage. Callers may request tighter limits, never relax security bounds. Reject over-limit work without unbounded allocation or waiting. Support incremental processing with bounded buffering independent of total stream length. Randomised operations need not be deterministic. Minimise the lifetime and exposure of working material without claiming guaranteed erasure in a managed runtime. Not Applicable — owned persistence, transactions and durable background jobs: the library retains no durable information; any protected staging, durable key custody or nonce reservation belongs to the supplied facility.

Initial operation defaults and hard upper limits are defined below. Additional profiles may specify tighter limits or separately declared larger workloads with the same security and bounded-resource guarantees. No limit may be disabled, caller controls may only tighten a selected profile, and profile-specific cryptographic limits always take precedence.

| Limit | Initial default and upper limit |
|---|---|
| Byte input/output | 1 MiB direct content; 64 MiB streamed content; bounded format overhead in addition to content, at most 1 MiB. Larger inputs require an explicitly supported profile; never silently truncate. |
| Context and metadata | Context at most 16 KiB; combined serialised metadata at most 1 MiB; at most 32 recipients and 16 KiB per key reference or recipient entry. Refuse duplicate key/recipient identity or ambiguous encoding. |
| Signature representation | At most 1 MiB of supplied message bytes, or exact profile-defined digest length; at most 64 KiB signature representation. |
| Active work | At most four simultaneous admitted cryptographic operations per binding (and four per direct digest executor); 64 live temporary handles per binding; no unbounded waiting queue. Account for aggregate library-owned buffers and provider calls. |
| Time and temporary access | 30 s whole-operation deadline, including streams and provider calls, 10 s maximum for one blocking provider call within that deadline; temporary handle lifetime at most 60 s from issue, never extended by use. Caller cancellation and tighter limits apply. |
| GCM use | One content encryption per fresh data key in initial whole-message profiles. If reuse is expressly authorised, the provider reserves unique nonces and charges the complete data volume before use; cap at 2^20 invocations and 2^36 plaintext bytes per actual key version or a stricter profile/provider bound. Include uncertain and failed reserved work in the budget. Exhaustion requires a new authorised key version. |

Published LIMITS and each profile's limits include all fields in the typed Limits definition. Initial maxima: bytes 1048576; streamBytes 67108864; metadataBytes 1048576; recipients 32; frames 65536 (framed profiles only); concurrency 4; handles 64; deadlineMs 30000; providerDeadlineMs 10000; handleLifetimeMs 60000; contextBytes 16384; keyReferenceBytes 16384; recipientEntryBytes 16384; chunkBytes 1048576; signatureBytes 65536; messageBytes 1048576; wireOverheadBytes 1048576; digestBufferBytes 1048576; protectedBufferBytes 16777216; gcmFreshInvocations 1; gcmReusedInvocations 1048576; gcmReusedPlaintextBytes 68719476736; cleanupDeadlineMs 2000; secondaryFacts 128; effectFacts 256. Profile and applicable provider ceilings may only tighten these bounds. Controls.limits accepts only the listed Pick fields: bytes for direct content, streamBytes/chunkBytes for stream content, metadataBytes/contextBytes/keyReferenceBytes/recipientEntryBytes/wireOverheadBytes for applicable protected representation or context/key access, recipients for recipient creation/recovery-set processing, frames for framed profiles, signatureBytes/messageBytes for signature operations, deadlineMs/providerDeadlineMs for asynchronous work (providerDeadlineMs only when a provider is used). Structural operations without controls use fixed limits. Reject unknown, inapplicable, non-integer, negative, nonfinite or relaxing controls as INVALID_INPUT; deadlines must be positive; other zero ceilings are valid only for operations that can complete within zero. Provider limits further restrict applicable work. Concurrency, handles, handle lifetime, working memory, GCM use and cleanup/evidence bounds are not per-invocation overrides. Migration's outer controls cap the whole operation; source and destination controls only further tighten their respective phases. Initial whole-message profiles do not admit framed controls.

Admission is immediate: four active cryptographic operations per binding (four per direct digest executor) or a tighter provider limit; the next invocation returns RESOURCE_LIMIT with outcome rejected, without protected dispatch or queue. Independent bindings have independent local admission counters, subject to shared actual provider limits. Pure synchronous operations do not occupy these slots. Release a slot after local terminal handling and resource accounting; uncertain dispatched work remains accounted for by actual provider capacity until safe admission is established.

Use bounded chunks, at most 1 MiB each; for a framed profile cap framing overhead within the metadata limit and frame count at 65,536. Reject resource claims before allocation wherever possible; check actual work and byte counts throughout processing. Direct calls are independently isolated even when sharing a provider. The library initiates no new protection work after a terminal response. A previously dispatched provider operation may continue; its effect and cleanup remain uncertain until confirmed. A conforming provider must prevent further use of invalidated or expired handles regardless of whether cleanup was confirmed.

Initial local acceptance must support at least four simultaneous operations. On a documented representative local development runtime with a conforming in-process provider, the 95th-percentile completion time for 1 MiB authenticated encryption or decryption and for signing or verifying a 1 KiB message and for fresh temporary data-key generation, encapsulation, decapsulation, wrapping or unwrapping a profile-supported key must not exceed 250 ms per operation at that concurrency. Four simultaneous 64 MiB streams must each sustain at least 4 MiB/s of payload throughput, with at most 16 MiB of additional library-owned working memory per stream, excluding caller-owned input, output and staging storage. Measure complete stream finalisation. These are minimum supported workloads, not maximum input sizes. Publish separate finite deadlines and capacity targets for each additional provider mode; remote delays are not part of the local benchmark. Do not weaken protection to meet a target.


## 3. Public interfaces

The following behavioural requirements apply to the typed root signatures above. Every applicable operation receives independently trusted profile selection, expected context, current authority, limits and cancellation/deadline constraints; a conforming provider binding is required for key access. Streaming output uses the staging contract in §2. The library supplies complete high-level protection operations as well as constituent key operations; the latter are not prerequisites the consumer must orchestrate for encryption, decryption or migration.

| Typed operation | Input → Output |
|---|---|
| Discover profiles | Operation or supported version filter → supported immutable profile descriptions and limits |
| Construct in-process binding | Trusted scoped key access, compatible runtime and applicable reservation facilities → validated provider binding |
| Validate profile | Profile, intended operation, current policy and provider capabilities → supported and eligible, or qualified failure |
| Validate envelope | Bounded envelope, expected context and profile → structurally valid or qualified failure; structural validity is not authentication |
| Encode public value | Supported format/version and bounded envelope, digest, signature, encapsulation or wrapped key → canonical independent bytes |
| Decode public value | Independently expected format/version and kind, bounded bytes → validated structural value; no authentication or authority |
| Encrypt | Bounded plaintext or stream, approved key-protection mode and all required authorised key references, staging for streaming output → complete recoverable envelope or completed envelope staging result |
| Decrypt | Complete envelope or stream, independently expected context and authorised recovery key selection, protected staging for streaming output → authenticated plaintext or completed authenticated staging result |
| Generate temporary data key | Approved profile, key purpose, scope and compatible custody binding → fresh temporary data-key handle |
| Encapsulate | Authorised recipient public-key reference → encapsulation and temporary derived-key handle |
| Decapsulate | Encapsulation and authorised matching recipient private-key operation → temporary derived-key handle under the profile's semantics |
| Wrap | Permitted data-key handle and authorised durable wrapping key reference or derived wrapping-key handle → authenticated wrapped key material |
| Unwrap | Wrapped key material and corresponding authorised wrapping key reference or derived handle → temporary data-key handle |
| Release temporary handle | Handle bound to the current caller/session → confirmed release or qualified failure; unusable locally thereafter |
| Generate digest (`generateDigest`) | Approved digest profile, bounded content bytes or stream, applicable controls → versioned Digest |
| Verify digest (`verifyDigest`) | Independently expected profile, bounded content bytes or stream, expected Digest, applicable controls → valid, invalid or indeterminate |
| Sign | Bounded content or supported digest representation and authorised signing key reference → versioned signature |
| Verify | Content or supported digest, signature and trusted expected verification key reference → valid, invalid or indeterminate |
| Migrate | Existing envelope or stream, expected source context, approved source profile and authorised recovery selection, complete destination protection selection and context, protected staging where required → recoverable replacement envelope or completed envelope staging result, and qualified migration result |

| Public value | Type and constraints |
|---|---|
| Profile | Immutable versioned definition of algorithms, operation eligibility, key purpose, representations, interoperability and limits. Caller policy can restrict its use. |
| Key reference | Stable logical key identifier and version within a trusted custody namespace, with explicit role (durable data, wrapping, recipient or signature key), purpose and scope. Trusted provider binding resolves the reference and actual key status; the identifier alone grants no authority. Portable references identify the same key material or an authorised compatible recovery operation, not a process handle. |
| Protection selection | Approved profile and mode, complete permitted recipient/wrapping key references or direct data-key reference, expected context and applicable policy/limits. Recovery selection identifies an independently authorised matching path. |
| Temporary handle | Non-serialisable opaque capability for temporary key operations, bound to provider, session, scope, profile, allowed use and expiry. No raw key exposure. |
| Context | Required purpose, source artefact, installation scope and resource binding; explicitly typed visibility scope and optional authorised tenant, group, resource-version and protocol-specific context as defined below. Canonical encoding is profile-owned; associated data is authenticated, not confidential. |
| Encapsulation / wrapped key | Distinct profile-defined versioned representations: encapsulation bytes for the recipient key version and authenticated wrapped data-key bytes for the wrapping mechanism. Include or bind the applicable recipient/wrapping reference, purpose and context. Neither contains a raw secret or proves authority. |
| Envelope | Versioned format, content and key-protection profile identifiers, mode, protected content, required nonce/framing and authentication data. Symmetric mode carries the wrapping-key reference/version and wrapped data key; recipient mode carries the complete profile-defined recipient entries, each with recipient key reference/version, encapsulation and wrapped data key; direct mode carries the durable data-key reference/version. Include all required derivation and decoding parameters. Bind the applicable recovery material and metadata to the protected content; reject incomplete, inconsistent, duplicate or ambiguous representations. No temporary handle, raw key or private process state is required for later recovery. |
| Digest | Immutable profile identifier/version, algorithm identifier and exact digest bytes; canonical hex on interchange (32 octets/64 lowercase hex characters for sha256-v1). No key reference; reject wrong profile, encoding or length. Return independent bytes, never a mutable alias. |
| Signature | Versioned profile, key reference/version, representation and signature bytes. Claims are untrusted until independently verified. |
| Stream result | Qualified completion, output kind, bounded length/framing information and the caller's opaque staging reference. Usable only after successful whole-message completion; no partial success or assertion of durable publication. |
| Migration result | Complete replacement or completed staging result, source/destination protection profiles and relevant key references/versions, actual rewrap or re-encryption outcome; no claim of consumer commitment or key retirement. |

Scope and context are trusted inputs, not inferred from the envelope. Request.ownership is an independently supplied classification, not a portable Context field. Authority.check receives it. Tenant ownership requires a tenant ID for every permitted scope, including public; installation ownership requires its absence and excludes tenant scope. Platform scope requires installation ownership. Group and personal require group ID; platform, tenant and public prohibit group ID in the initial profiles. Reject missing or contradictory ownership as INVALID_INPUT; valid independently expected context mismatch is PROTECTION_REFUSED. Structural validateEnvelope checks supplied classification without invoking authority. Encode/decode without Request validate intrinsic field/scope consistency only; they do not determine resource ownership. The trusted caller and provider establish key-scope compatibility, including explicitly scoped platform access; the library performs no membership or ownership lookup. Authenticated wire Context remains unchanged. The following fields form the minimum logical context; the profile defines an unambiguous canonical byte representation with explicit field presence and order, no implicit locale or Unicode conversion. Use opaque identifiers, not personal names or secret values.

| Field | Type | Required / cardinality | Meaning, authority and constraints |
|---|---|---|---|
| Installation | Opaque identifier | One | Independently trusted installation namespace; no default global namespace. |
| Source and purpose | Opaque source ID and purpose ID | One each | Consumer-owned purpose and operation domain; separate unrelated uses of the same content or key. |
| Scope | Enum | One | Platform, tenant, group, personal or public; public is a visibility classification, not unrestricted access. |
| Tenant | Opaque identifier | Required for tenant-owned resources | Explicit tenant isolation, including public tenant-owned content. Absent only for genuinely installation-wide resources. |
| Group | Opaque identifier | Required for group or personal scope | Identity-owned group; personal scope binds the personal group. Group ownership is independent of actor or creator. |
| Resource | Opaque identifier | One | Stable resource or operation-intent binding; consumer establishes meaning and uniqueness. |
| Resource version / additional context | Opaque identifier / bounded bytes | Optional, one each | Independently expected source revision or protocol context when required by the consumer; distinguish absence from empty input. |

Identifiers are 1–128 ASCII characters, beginning alphanumeric and followed by letters, digits, dot, underscore, colon or hyphen. Reject inconsistent or missing required fields and exact-context mismatch. Tenant-owned personal/group resources also carry their tenant identifier; installation-wide group contexts require an explicit installation-wide decision. Key and handle scope must be compatible with the independently authorised operation; a platform key may protect tenant data only through an explicitly authorised scoped binding, never by implicit inheritance. Cross-installation use is refused unless an authorised transfer is executed as source recovery and destination protection with separate bindings and contexts. No sharing is inferred from a common user, parent group, organisation, recipient or administrator.

Public values may contain sensitive information even without secret keys: ciphertext, digest, signature and key identifiers retain the source classification and disclosure restrictions. Portable values contain no live handles, credentials or provider implementation objects. The library exposes canonical encode/decode functionality through the public value definitions, with bounded structural validation and qualified errors; decoding never authenticates a value or grants key access. Consumers may store or transmit those values unchanged; no library-owned import/export records or implicit persistence.

Validate untrusted data against canonical versioned public definitions. Reject malformed, oversized, ambiguous and unsupported representations; never interpret untrusted metadata as authority. The library owns serialisable schemas and typed operation and provider contracts, independently of provider SDKs. Compatible consumers share those definitions rather than recreate them.

### Published schema contract

PUBLIC_SCHEMAS is deeply immutable, JSON-compatible and contains exactly the fourteen SchemaName definitions, each a JSON Schema Draft 2020-12 object with $schema and stable $id https://github.com/nuxt-layers/cryptographic/schema/1/<name>. All references resolve against the exported definitions and local $defs, without a network request. The schemas describe logical JSON projections of the typed values, not the binary wire format or live provider objects. Use the exact public property names and discriminants, required/optional properties and closed field sets defined in the typed root; omit absent optional fields, never replace with null. Project Uint8Array to canonical unpadded base64url except Digest.bytes, which is 64 lowercase hexadecimal characters for sha256-v1. Project nested values recursively; envelope.wire and the complete wire in signature/encapsulation/wrappedKey.bytes are base64url. Error catalogue/facts, effects, failure, verification and streamResult retain their typed fields and exact closed variants. Numbers are finite safe integers where counts, versions or lengths are specified. No functions, opaque handles or SDK values are projected. Schema validation alone cannot establish canonical base64 round-trip, actual binary format validity, cross-field cryptographic constraints, authenticity or authority; apply the normative profile and runtime validation as well. No new serialization operation or alternate portable envelope format is introduced. ERROR_CATALOGUE also conforms to the published Error Normalisation contract; no runtime dependency.

### Common typed contracts

The public package exposes immutable versioned contract definitions, supported limits and the source error catalogue. Each operation has typed inputs and a closed result type. Publish canonical schemas for serialisable values and public types for callable interfaces, not provider SDK types. Pure discovery, canonical value encoding/decoding and structural validation are synchronous; profile validation requiring provider evidence, binding construction, cryptographic operations, release and migration use asynchronous results with the same closed result semantics. Byte-only digest calls use the same asynchronous result contract; no separate synchronous cryptographic API is required. A caller need not poll a library-owned job. Contain exceptions and rejected promises as typed failures where the runtime remains able to execute.

| Common value | Required meaning |
|---|---|
| Scope and policy | Trusted context and operation-specific eligibility decision; policy revision required for protection, recovery and verification; no policy supplied by an untrusted representation. |
| Protection profile description | Stable ID/version, supported operation set, algorithm suite, key purpose and required custody, representation, current library security constraints, default/hard limits and interoperability. |
| Operation context | Trusted authority, current policy and eligibility revision, expected context, selected profile/mode and scoped key access, as applicable. |
| Execution controls | Published finite default limits on bytes, recipients, frames, work, concurrency, active handles, duration and provider deadlines; optional tighter caller limits and cancellation. Use elapsed time for deadlines. |
| Content | Bounded bytes or byte stream with declared length or profile-defined bounded completion; signature input is bounded bytes or an explicitly profile-identified digest. |
| Provider binding | Version, custody namespace, supported operations, key resolution and guarantees including freshness, non-exportability, reservation, expiry and actual effect reporting. |
| Staging binding | Versioned protected source/destination with scoped session, byte limit, provisional access, finalisation and invalidation guarantees. |
| Contract definitions | Supported versions, operation/value schemas, profiles, limits and source-owned error catalogue. |

The in-process binding constructor validates authorised caller-supplied key access and applicable reservations without provisioning durable keys or stores. Supplied ports are public contracts. Every potentially blocking port receives applicable execution controls. Their complete intended operation groups are:

| Port operation | Input → successful output |
|---|---|
| Capabilities and key resolution | Expected namespace, key reference/version, purpose, scope and operation → supported capabilities and resolved authorised key access/status |
| Temporary key generation/derivation | Profile, purpose, scope and compatible source material where required → scoped handle with use and lifetime constraints |
| Reserve key usage | Actual key identity, operation and bounded nonce/use requirement → confirmed non-reusable reservation and permitted allocation |
| Encapsulate/decapsulate | Authorised recipient key access, profile, context, encapsulation for decapsulation → encapsulation and derived handle / derived handle |
| Wrap/unwrap | Authorised wrapping access, profile, expected context and data-key handle or wrapped material → authenticated wrapped material / recovered data-key handle |
| Encrypt/decrypt | Authorised key access, profile, expected context, bounded content and applicable reservation → profile-defined protected content / authenticated plaintext; provisional stream output stays isolated |
| Sign/verify | Authorised key access, profile, context and representation, signature for verification → signature / completed valid or invalid check |
| Release temporary key | Scoped handle and authority → confirmed release |
| Reconcile provider operation | Opaque operation reference and authority → confirmed, absent or unknown effect; no recovered secret or retry authorisation |
| Staging begin/read/write | Scoped bounded input/output session, permitted offset/order and byte data where applicable → session reference, bounded bytes or provisional-write acknowledgement |
| Staging finalise | Session and verified whole-message completion facts supplied by Cryptographic → confirmed completed staging reference and length; not consumer commitment |
| Staging invalidate/reconcile | Session or operation reference and authority → confirmed invalidation/disposal or actual known/unknown cleanup state; never usable incomplete output |

Every port returns its defined value or a bounded qualified failure. Negative cryptographic checks differ from operational failure. Provider failures report invalid input, unsupported capability, refused access, missing key, negative authentication, exhausted capacity, unavailable facility, cancellation, timeout, uncertain effect or fault. Staging failures report invalid input, refusal, capacity, unavailable facility, I/O or finalisation failure, cancellation, timeout or uncertain effect. Report actual effects and safe reconciliation references when applicable. Map these facts to the source catalogue below; contradictory or unmapped facts fail safely. Acknowledgements prove only their stated effect. Reconciliation is a supplied-facility operation under caller authority, not a library-owned service.

### Results and errors

Every callable package operation returns a discriminated result with the supported contract version and exactly one of these variants:

| Variant | Contents and meaning |
|---|---|
| Success | The operation-specific value. Verify and verifyDigest return valid; validation establishes eligibility or structural validity only. No error. |
| Invalid verification | Verify or verifyDigest only: completed negative signature or digest check, VERIFICATION_FAILED and known failure facts. |
| Failure | Primary source failure and bounded secondary failure facts if applicable; no usable operation output. Verify and verifyDigest return indeterminate, never a false invalid signature or digest. |

Failed content or key authentication returns failure, not partial success. Decapsulation follows the reviewed profile's rejection semantics without exposing secret-dependent distinctions. Each error fact contains the catalogue identity/revision, inputCode, stable code, category, messageKey, retry and actual canonical outcome. Optional safe opaque correlation/cause references require caller authority. Bound external effect records by the operation limits: identify the affected facility and operation, effect (confirmed, absent, unknown or not applicable) and available opaque reconciliation reference. Qualify unavailable references and refuse unsafe reuse. A timeout or cancellation never proves rollback. No result establishes consumer persistence, delivery, identity or authority.

#### Source-owned error catalogue

Conform to the Error Normalisation information model (entry *Error Normalisation design*) and its public contract. Cryptographic exports one immutable machine-readable catalogue with schemaVersion 1, source `cryptographic`, revision `1`. Each row defines inputCode, code, category, messageKey and retry. Both code and messageKey are `cryptographic.<lowercase-inputCode>`, preserving underscores. Optional severity, field and correction key are omitted initially. Use the canonical token and enum constraints; preserve stable meanings across revisions. Outcome belongs to the occurrence, not the catalogue. Consumers use this catalogue directly, without reconstructing definitions.

| Input code | Category | Retry | Meaning and occurrence outcome |
|---|---|---|---|
| INVALID_INPUT | invalid | no | Malformed, contradictory or out-of-bounds representation, control or handle shape; rejected before work, failed if discovered during processing. |
| UNSUPPORTED_PROFILE | invalid | no | Unsupported profile, format, contract version, operation or mandatory mechanism; rejected or failed as observed. |
| PROTECTION_REFUSED | forbidden | no | Missing authority, policy/scope mismatch, disallowed profile or key use, revoked/expired/invalidated handle, incompatible custody guarantees or unsafe reservation; rejected or failed as observed. |
| KEY_UNAVAILABLE | unavailable | conditional | Required authorised key/version cannot be resolved or accessed; rejected or failed as observed. |
| VERIFICATION_FAILED | invalid | no | Completed negative cryptographic integrity or authenticity check; failed. |
| RESOURCE_LIMIT | throttled | conditional | Exhausted capacity, rate, active handles, work, usage or reservation budget; rejected or failed as observed. |
| PROVIDER_UNAVAILABLE | unavailable | conditional | Required provider, entropy, runtime facility or authorised operation unavailable; rejected or failed as observed. |
| STAGING_FAILED | unavailable | conditional | Required staging or stream source cannot be opened, read, written or finalised; rejected or failed as observed. |
| CLEANUP_UNCONFIRMED | unavailable | unknown | Required release, disposal or staging invalidation failed or cannot be confirmed; failed if known, uncertain if in doubt. |
| CANCELLED | conflict | conditional | Cancellation accepted before terminal success; cancelled. |
| TIMEOUT | unavailable | conditional | Deadline exceeded before terminal success; timed_out. |
| PROVIDER_OUTCOME_UNKNOWN | unavailable | unknown | Required external effect, including reservation or staging, is in doubt independently of cancellation or deadline expiry; uncertain. |
| INTERNAL_FAILURE | internal | unknown | Unmapped/contradictory provider result, unexpected runtime fault or internal invariant failure; failed if known, unknown otherwise. |

Use the canonical Error Normalisation outcome tokens exactly. Preserve external effect certainty separately. Before work, rejected describes refusal; after work starts, failed requires known failure. Do not infer not_committed or committed from acknowledgements. Retain the first established terminal cause, with subsequent cleanup failures and uncertain effects as secondary facts. Required cleanup or finalisation failure alone prevents success; if no reliable cause is established, return INTERNAL_FAILURE with unknown outcome. An accepted cancellation or deadline remains the primary reason even if a later effect is uncertain.

#### Complete error mapping

The following abbreviations denote catalogue input codes, not additional codes: I = INVALID_INPUT; U = UNSUPPORTED_PROFILE; P = PROTECTION_REFUSED; K = KEY_UNAVAILABLE; V = VERIFICATION_FAILED; R = RESOURCE_LIMIT; A = PROVIDER_UNAVAILABLE; S = STAGING_FAILED; L = CLEANUP_UNCONFIRMED; C = CANCELLED; T = TIMEOUT; Q = PROVIDER_OUTCOME_UNKNOWN; F = INTERNAL_FAILURE.

All callable operations can return I for malformed inputs, R for exhausted applicable budgets, F for unexpected faults; U applies to incompatible versions, P to applicable policy/authority refusal, C/T to cancellation/deadline-bound operations, Q to uncertain external effects and L to required cleanup not established. These common conditions apply only where the operation can encounter them. In addition:

| Operation | Specific failure conditions |
|---|---|
| Discover profiles | U for unsupported contract version; a valid filter without matches succeeds with an empty list. |
| Construct in-process binding | U for incompatible versions; P for insufficient custody/reservation guarantees; K for missing required authorised key access; A for unavailable facilities. |
| Validate profile | U for unsupported mechanism/version; P for ineligible policy or incompatible guarantees; A for unavailable required capability evidence. |
| Validate envelope | U for unsupported format/profile; I for malformed or incomplete structure; P for expected context mismatch. No V from structural inspection. |
| Encode / decode public value | U for unsupported version/format; I for malformed, non-canonical, wrong-kind or over-limit representations. R for exhaustion of an otherwise valid work budget; F for unexpected faults. No verification or authority is established. |
| Encrypt | K/A for unavailable key/provider; P for disallowed mode, unsafe reservation or custody; U for unsupported profile; R for exhausted usage; S for staging/source failure. |
| Decrypt | K/A for unavailable recovery access; U for unsupported representation; P for disallowed recovery/context; V for negative key/content authentication; S for staging/source failure. |
| Generate temporary data key | P for incompatible custody/purpose; U for unsupported generation; A for unavailable entropy/provider. |
| Encapsulate | K/A for unavailable recipient/provider; P for disallowed key/purpose/custody; U for unsupported mechanism. |
| Decapsulate | K/A for unavailable recipient private-key access; P for disallowed key/context/custody; U for unsupported mechanism; V only for a profile-permitted completed negative authentication check; implicit rejection remains opaque. |
| Wrap | K/A for unavailable wrapping access; P for invalidated handle or forbidden key/custody use; U for unsupported wrapping; R for exhausted usage. |
| Unwrap | K/A for unavailable wrapping access; P for forbidden scope/handle; U for unsupported wrapping; V for negative wrapped-key authentication. |
| Release temporary handle | P for unauthorised or expired/invalidated handle; A for unavailable provider; L when required disposal fails or is uncertain. Repeated authorised release succeeds only if already confirmed by evidence. |
| Generate digest | U for unsupported profile; P for policy-ineligible creation; A for unavailable reviewed digest mechanism; S for incomplete or failed stream source. |
| Verify digest | U for unsupported profile; P for policy-ineligible verification; I for malformed/mismatched expected profile or representation; A/S for unavailable mechanism or failed source; V only for a completed digest mismatch. |
| Sign | K/A for unavailable signing access; P for disallowed purpose/representation or unsafe use; U for unsupported signature profile. |
| Verify | K/A for unavailable verification access; P for disallowed key/context; U for unsupported profile; I for malformed representation; V only for completed negative verification. Operational failure is indeterminate. |
| Migrate | All applicable Decrypt and Encrypt conditions, including V for source authentication, S for staging/source failure and P for unauthorised destination or unsafe rewrap. Original remains unchanged. |

Map supplied port facts deterministically: invalid input → I; unsupported capability → U; refusal → P; missing key → K; negative authentication → V; capacity → R; unavailable provider/entropy → A; staging/source availability or I/O failure → S; failed/unconfirmed required release or invalidation → L; cancellation/deadline → C/T; uncertain external effect → Q; contradictory/unmapped facts → F. Preserve the primary cause and secondary facts as above. Known policy/scope refusal takes P rather than K. Malformed or excessive declared input takes I; exhaustion of an otherwise valid operation's budget takes R. Ineligible policy takes P; unsupported implementation or version takes U. Unsafe reservation takes P, exhausted reservation R, unavailable facility A and uncertain reservation Q. An uncertain reservation is spent regardless of the result.

For competing conditions, preserve the first established terminal cause. Within the same pre-dispatch validation phase apply this precedence: malformed or contradictory input/control I; well-shaped unsupported version/profile/format/mechanism U; known policy/context/key-use denial P; missing authorised key K; unavailable capability/entropy A; exhausted valid budget R; missing required staging S. Incompatible staging version U, insufficient isolation guarantee P, unavailable or I/O failure S. An unsupported mandatory mechanism U differs from a supported but prohibited mechanism or insufficient guarantee P. Known incorrect/contradictory staging acknowledgement F; explicitly failed finalisation I/O S; genuinely uncertain effect Q. Malformed provider result F. Structural mismatch P never becomes a cryptographic negative; V only follows completed negative authentication/check. If cancellation and deadline coincide, a signal observed before deadline check wins C, otherwise elapsed deadline T. Never change confirmed terminal success retrospectively. Preserve the existing no-oracle restrictions.

Required cleanup on a success path completes inside the original protection deadline. After failure, cancellation or timeout, local handle invalidation and suppression of usable output are immediate; a separate total elapsed cleanup budget of at most 2000 ms (or tighter applicable provider call ceiling) uses a fresh cleanup signal, never authorises protection work, and may extend terminal failure response by at most that budget when the runtime remains able to execute. Expired or pending cleanup reports L and qualified uncertain effects without claiming remote disposal. Retain the primary cause. Secondary facts are capped at 128 and external effects at 256; preserve actionable unknown effects in dispatch order and coalesce repeated facts for the same facility, operation and reference without losing uncertainty. Avoid exceeding limits by bounded admission/work. If defensive overflow occurs, reserve the final secondary slot for INTERNAL_FAILURE with unknown outcome and the final effect slot for {facility: affected facility, operation:'evidence-overflow', state:'unknown'} without invented reference. Overflow prevents success and unsafe reuse of unresolved material. This is not routine truncation.

No automatic retry. Conditional advice requires the caller to establish authority, capacity, reconciliation and fresh protection material where required. Consumers pass the exported catalogue and actual source facts to Error Normalisation for approved public and diagnostic projections. Cryptographic neither duplicates normalisation nor imports its runtime. Full results are trusted source data only; default projections are generic. Public details, diagnostic details and opaque references require separate appropriate approval. Collapse distinctions that could reveal key existence or create authentication, decapsulation or padding oracles. Never return raw exceptions, provider text, secrets, plaintext or arbitrary input in error facts.

Not Applicable — HTTP endpoints, events, owned queries and record export: the library has no transport or owned records. Portable envelopes and signatures require compatible profiles and authorised key providers.


## 4. Roles, permissions and data protection

Trusted callers establish identity, assurance, purpose, scope and current authority. The library validates required context, profile and key-use constraints; the provider enforces the actual permitted key operations. Missing or unknown mandatory authority blocks use. No library-owned IAM roles or permission grants apply. IAM decisions, required recency and phishing-resistant assurance, approval procedures and revocation bounds remain with the consuming owner. The library does not resolve identities or membership or accept raw user claims as authority. Privileged Domain 1, Domain 2 and Domain 3 contexts confer no inherent access to one another. Trusted server-side bindings alone may perform privileged durable-key operations; client-side cryptography is permitted for explicitly authorised local-only operations, never as a substitute for server authority.

Protect plaintext, secrets and sensitive metadata in memory and across the provider boundary. Assess side channels, timing, entropy, dependency assurance and resource-exhaustion threats. Keep sensitive material out of public client configuration, errors and diagnostics. Do not retain it beyond the operation or bounded protection session. Consumers and custodians own inventory, legal holds, erasure, compromise handling and attributable audit evidence. Safe source outcomes support that evidence without inventing commitment or invoking Logging, Audit or Observability.

**Privacy and accountability.** Apply UK GDPR Articles 25 and 32 and the ICO encryption guidance where personal information is processed. Encryption is not anonymisation, a lawful basis or proof of compliance. The consumer owns retention, data-subject access, lawful transfer, disclosure, deletion and legal hold decisions. Destroying a key does not prove deletion of all copies; consumers and custodians reconcile backups, prior disclosure and other recovery paths. No telemetry, persistent cache or browser storage is introduced by the library itself. Where supplied staging or reservations create persistent information, their owner inventories, scopes and disposes of it under the Privacy Standard.

The safe diagnostic projection consists of caller-observed operation kind, profile/version, elapsed duration and known byte count, and the existing qualified result/error/effect facts including outcome, certainty and authorised opaque references when appropriate. Byte count is unknown unless independently observed or established by a complete result; never infer partial work from failure. No additional diagnostic field, observer, event or telemetry interface is required. Do not emit plaintext, digest values, signatures, ciphertext, key material, raw key identifiers, tenant details or attacker-controlled provider text as diagnostic fields. The consumer owns severity, diagnostic correlation, report metrics, attributable actor/resource evidence, required audit gating and failure handling; provider-owned administrative events remain with the custodian. No dependency on Logging, Audit, Reporting, Observability, Clock, Caching, Configuration, Message Queue, Scheduler, Workflow or IAM is introduced. No direct log or audit event vocabulary applies to the library; the source-owned operation and error facts are not proof of audit custody. A caller requiring evidence before releasing a result must enforce that condition at its own boundary.

## 5. Dependencies and composition

Use direct package exports without Nuxt, service initialisation or library-owned settings. The caller supplies approved policy, scope, limits and conforming operation-specific key/custody bindings. The library owns the provider-neutral contract, complete envelope orchestration and validation; no consumer-written cryptographic mechanism or provider-specific type is needed. A facility is required when the selected operation needs it, not for unrelated operations.

| Required facility for selected operation | Responsibility and failure behaviour |
|---|---|
| Local cryptographic runtime | Reviewed primitives and secure entropy; refuse if required capabilities or randomness are unavailable. |
| Key provider | Resolve stable scoped key identities, versions, roles, current eligibility and compatible operations. Provide fresh temporary data-key generation or approved derivation within the required custody boundary; wrap, unwrap, encapsulate, decapsulate, encrypt, decrypt, sign and verify as needed by the selected mode. Supply durable key resolution for later recovery, protected temporary handles, release/expiry, key-use limits and durable nonce reservation for reused keys. Preserve non-exportability and approved custody during protected key operations. Report outcomes and reconciliation information; refuse missing or incompatible guarantees. |
| Protected stream staging | Caller-owned bounded, protected destination for provisional input/output as required; isolate it until successful whole-message finalisation, prevent premature publication, acknowledge completion or invalidate/discard incomplete work and report uncertain cleanup. Refuse affected streaming operations without conforming staging. |

The library supplies a conforming in-process key-operation binding for authorised caller-supplied key access and locally generated temporary keys, without storing durable keys. Remote or non-exportable custody is supported through compatible provider operations where selected, without a mandatory remote KMS. A provider may perform only part of the workflow; the library selects and validates the complete compatible operation path without exposing protected key material or requiring consumer cryptographic composition. Never fall back to exportable keys or weaker protection. Provider calls obey authorised scope and deadlines; unavailable or uncertain operations fail safely. The library owns no provider provisioning or lifecycle. Assess environment support against the cryptographic technology inventory (entry *Infrastructure technology record*).

**Configuration and operation.** There are no persistent settings, environment variables or implicit configuration lookups. Per-invocation profile, policy, scope, key selection and optional tighter controls constitute the full configuration surface in §3. A binding declares compatible contract version, custody namespace, capabilities, applicable reservation support, maximum admitted concurrency and provider deadlines, before use. The library rejects missing or incompatible required values, never substitutes a test provider, and revalidates selected capabilities when their revision or status changes. The source owner obtains authorised settings and policy from their designated owners, including Configuration where applicable, and selects a new binding or invocation when effective settings change. The library's hard limits override looser settings. Scope-specific policy restrictions are intersected, not overridden by less restrictive settings. No secrets appear in configuration documents, logs or public client runtime configuration. Binding construction establishes capability compatibility only, not operational or installation readiness. No separate background health, scheduler, workflow, cache or data service is needed. The caller can inspect supported profiles and validate the selected binding before accepting protected work.

The initial headless acceptance target is Node 26.14.0. Initial browser acceptance targets secure-context desktop Chromium, Firefox and WebKit revisions supplied by the latest accepted Playwright baseline; record exact tested revisions and document supported minimums from actual evidence, not universal browser compatibility. Applicable browser operations are discovery, canonical structural functions, SHA-256 byte/stream digest, independently trusted public-key ML-DSA verification and compatible public-only binding. Browser private-key protection, signing, decryption or generation is not initial supported functionality; refuse unsupported operations. Require compatible ES modules, typed arrays, AbortSignal, async iteration and reviewed cryptographic mechanisms, no Node-only imports, private server credentials or hidden network/storage. Unsupported mechanism U and unavailable runtime facility A as observed. Selected additional provider-mode limits must be documented and independently accepted. The runtime supports the accepted Node toolchain in a headless TypeScript consumer. Browser-safe direct digest and public-key verification operations are supported on compatible browser runtimes without Node-only imports, private keys or server credentials. Verification uses a binding restricted to independently trusted public verification keys; further browser modes may be explicitly supported when equivalent entropy, custody, limits and reviewed primitives are established. Unsupported operations refuse safely. No Nuxt, Nitro or Vue dependency. An independent consumer supplies the provider/staging contract only where required. Local in-process bindings and any selected remote custody or protected staging must use scoped facilities and pass the applicable real-provider acceptance under ADR-0012; no external network or mandatory KMS for direct digests. No installation-specific service, commercial activation or hardware purchase is required by the design.

**Compatibility.** Publish immutable profile definitions, format version and contract compatibility independently of package versions. New versions may add profiles but must not reinterpret existing identifiers or stored bytes. Preserve eligible historical reading and verification across upgrades, including in a new process, and document the exact compatibility and migration window. If a mechanism is disabled for safety, refuse affected operations, preserve original data and report the affected profile; never silently weaken protection or claim recovery without the required key. Consumer and custodian coordinate migration, backup/restore and key retirement. The library owns no migration schedule or storage lifecycle.

The root `CONTRACT.md` and public definitions specify exact exports, supported runtimes, profiles, encodings, provider/staging signatures and guarantees, limits, the exported source-owned catalogue, error mappings, interoperability and independent consumption examples. Declare applicable selected-mode infrastructure requirements under ADR-0012 DEP-01–08; supplied runtime, custody and staging facilities do not in themselves imply a named peer artefact. No dedicated infrastructure service, persistent settings, startup, readiness service or shutdown interface is required. No discovery, search, reporting or derived information contribution applies beyond package declarations. Compatible upgrades preserve supported calls and protected formats; unsupported or unsafe profiles require controlled migration.

No named peer artefact is a runtime dependency of this package; [§9](#9-consumers-providers-and-obligations) lists its relationships. Exact reviewed interoperable format representations, dependency versions and conforming provider implementations belong to implementation and acceptance; the mandatory behaviours, initial security floors, supported workloads and operating bounds are fixed here. Unsupported mandatory protection blocks the affected operation.

## 6. Presentation, help and internationalisation

Not Applicable — presentation and navigation: no user interface or rendering. Native user help: no user-facing operation; developer guidance belongs in the public contract. Translated interface messages: consumers own presentation and translation of the stable message references in §3. Not Applicable — native operational help and translated interface resources: no library-owned end-user interaction. The contract explains each operation, profile and authority boundary, safe error projections, key and staging lifetimes, migration and recovery, and provides complete direct-use examples. Consumers own translated safe messages and accessible interaction; source message keys remain stable and locale-neutral. No artificial UI or resource directories.


## 7. Acceptance criteria

| Gate | Observable outcome |
|---|---|
| G2 | All §3 operations, binding construction, typed values, result variants, provider/staging ports, source-owned catalogue and initial applicable lattice-based profiles are implemented; canonical definitions, security limits, threat assessment and self-contained public contract agree. |
| G3 | Validate the exported catalogue against the designated Error Normalisation schema and compatible public contract. Resolve every code without reconstructed mappings, duplicate/unknown definitions or invalid tokens. Exercise every applicable package and supplied-port success/failure condition, canonical occurrence outcomes, secondary/uncertain effects, retry advice, default and authorised disclosure, and safe fallback; no raw provider exception or exploitable error oracle. |
| G3 | Generate and verify SHA-256 digests against independent FIPS 180-4 known-answer vectors (including empty input and streamed multi-chunk inputs); reject altered bytes, unsupported or mismatched profiles, malformed expected digest, incomplete streams and unavailable mechanisms without a false negative check or partial digest. Verify independent concurrent calls, policy-restricted historical verification, declared limits and latency/throughput/buffering targets. Consume without a key provider. Audit independently constructs the commitment representation and consumes the digest contract without copying cryptographic primitives. |
| G3 | Independently consume every public operation from the contract alone. Establish known-answer and independent interoperability evidence for each supported profile, encoding and provider mode, including applicable ML-KEM/ML-DSA and hybrid profiles. Verify profile discovery and eligibility, structural validation, signature result distinctions, context/key substitution, tampering, malformed data and downgrade refusal. |
| G3 | For symmetric, recipient and permitted direct-key protection, encrypt bytes and streams through the high-level operation and decrypt in a new invocation/process using only the persisted complete envelope, independently authorised recovery access and expected context. Verify every required recipient path, fresh-key generation, matching key roles/versions, independent constituent generate/encapsulate/decapsulate/wrap/unwrap/release operations, missing or altered recovery material, incompatible custody, and refusal of unauthorised, weaker or incomplete recovery paths. No original temporary handle, consumer cryptographic orchestration or raw key exposure is permitted. |
| G3 | Establish nonce and key-use safety across concurrency, retry, cancellation and restart; verify temporary-handle isolation, expiry and release, non-exportability where required, and absence of secret disclosure or exploitable failure oracles within the assessed threat model. Establish side-channel, entropy, dependency-integrity and abuse-resistance evidence under the Security Standard. Verify complete stream authentication and rejection of missing, duplicated, reordered, extra or corrupt frames; no publication on failure. |
| G3 | Exercise provider outage, incompatible capabilities, uncertain effects, timeouts, cancellation, late results, staging and cleanup failure and safe restart at each protection stage. Verify the original survives failed migration; successfully decrypt replacements independently using the authorised destination recovery paths. Verify authorised rewrapping/re-encryption, context and recipient changes, rotation, historical verification, revocation, compromise recovery and compatible upgrades with conforming providers. |
| G3 | Meet the §2 local workload, latency, throughput and memory targets and documented additional-mode limits; measure on recorded runtime/provider revisions, including concurrent work, over-limit rejection, bounded buffering and resource release. |
| G4 | Logging consumes the public contract directly for diagnostic protection and archive authenticity. Verify persistence and subsequent authorised recovery after process restart, archive verification, actual configured protection, rotation, migration, historical readability, failure isolation and safe refusal of unavailable mandatory protection, without copied cryptography or recursive dependencies. |
| G3 | Demonstrate the initial profile security floors, canonical value encoding/decoding across independent implementations, supported and historical/disabled dispositions, exact context binding, profile metadata integrity and strict format rejection. Verify empty content, maximum and over-limit values, declared-length mismatches, malformed signatures, independently supplied verification keys, no implicit prehash conversion, no unauthorised cross-purpose or cross-scope use, and unchanged input bytes. Verify provider capability and policy invalidation, refusal of weaker parallel paths, and documented interoperability with the selected reviewed standards. |
| G3 | Exercise concurrent admission at four active calls, exhaustion of temporary handles, elapsed-time expiry, bounded provider deadlines, budget tightening, key-usage exhaustion and no reuse after uncertain work. Confirm no provisional staging publication and no late success after timeout, cancellation or known authority invalidation. Verify the initial Node headless consumer and the supported browser-safe digest and verification modes separately, without Node-only dependencies or secret exposure. |
| G4 | Each affected consuming owner demonstrates complete representative journeys using the accepted public contract: Audit commitments, Authentication protected state, Authorisation/Identity/Message Queue/Workflow scoped opaque cursors and immutable commitments, Media byte integrity, and Logging archive protection. Other consumers verify the profiles they select. Exercise explicit public, personal, group, tenant and installation-wide resource contexts, concurrent independent callers, changed membership or authority, cross-tenant substitution, provider outage, historical readability and safe failure, without claiming that library success proves owner persistence or audit custody. |

No test-only provider establishes operational custody assurance. Apply the governing production-representative and production-specific security acceptance requirements.

## 8. Observable behaviour

These rules apply to every implementation and substitute. They refine §§2–3 and add no operation, export or dependency.

### 8.1 Profile descriptions

`discoverProfiles` returns these eight descriptions (seven initial profiles and the additive transport profile) with `version: 1`, `hybrid: false` and `limits` equal to `LIMITS`.

| Profile ID | `format` | `algorithms` | `roles` | `nonExportableSupported` |
|---|---|---|---|---|
| sha256-v1 | sha256-hex | SHA-256 | none | false |
| cms-a256gcm-kek-v1 | cms-der | AES-256-GCM, AES-256-KW | wrapping | true |
| cms-a256gcm-mlkem768-v1 | cms-der | ML-KEM-768, HKDF-SHA-256, AES-256-KW, AES-256-GCM | recipient-public, recipient-private | true |
| cose-a256gcm-direct-v1 | cose-encrypt0 | A256GCM | data | true |
| mlkem768-kek-v1 | jcs | ML-KEM-768, HKDF-SHA-256 | recipient-public, recipient-private | true |
| cose-a256gcm-wrap-v1 | cose-encrypt0 | A256GCM | wrapping | true |
| cms-mldsa65-v1 | cms-der | ML-DSA-65, SHA-512 | signing-private, verification-public | true |
| ed25519-transport-v1 | ed25519-raw | Ed25519 | signing-private, verification-public | true |

`interoperability` is non-empty informative text naming the applicable standards; do not branch on it. `operations` contains exactly:

| Profiles | `operations` |
|---|---|
| Every profile | validateProfile, encodeValue |
| Every profile except ed25519-transport-v1 | also decodeValue |
| sha256-v1 | also generateDigest, verifyDigest |
| The three envelope profiles | also createInProcessBinding, validateEnvelope, encrypt, decrypt, migrate |
| The two CMS envelope profiles | also generateTemporaryDataKey, releaseTemporaryHandle |
| mlkem768-kek-v1 | also createInProcessBinding, encapsulate, decapsulate, releaseTemporaryHandle |
| cose-a256gcm-wrap-v1 | also createInProcessBinding, generateTemporaryDataKey, wrap, unwrap, releaseTemporaryHandle |
| cms-mldsa65-v1 and ed25519-transport-v1 | also createInProcessBinding, sign, verify |

`discoverProfiles` belongs to no profile, so filtering by it returns an empty list. Invoking an operation with a profile that does not list it returns UNSUPPORTED_PROFILE. A provider or runtime may support less; `validateProfile` reports that.

### 8.2 Policy evaluation

*Creation* is encrypt (including a migration destination), generateTemporaryDataKey, encapsulate, wrap, sign and generateDigest. *Reading* is validateEnvelope, decrypt (including a migration source), decapsulate, unwrap, verify and verifyDigest.

| Disposition of the exact profile | Creation | Reading |
|---|---|---|
| create-and-read | Allowed | Allowed |
| historical-read-only | PROTECTION_REFUSED | Allowed only when `historicalReadAllowed` is true |
| disabled, or no entry | PROTECTION_REFUSED | PROTECTION_REFUSED |

releaseTemporaryHandle is never refused by disposition. `validateProfile` applies the row for its `operation` input. encodeValue and decodeValue take no policy.

| Policy flag | Refuses with PROTECTION_REFUSED |
|---|---|
| `directKeyAllowed: false` | Direct-mode creation only. Recovery of existing direct-mode content follows the disposition table |
| `recipientRequired: true` | Creation of symmetric or direct envelopes |
| `hybridRequired: true` | Use of any initial profile, since none is hybrid |
| `nonExportableRequired: true` | Keyed use of a provider whose capabilities report `nonExportable: false` |

### 8.3 Key references

The required `KeyRef.role` is: symmetric protection and recovery and durable wrap or unwrap, `wrapping`; recipient protection and encapsulate, `recipient-public`; recipient recovery and decapsulate, `recipient-private`; direct protection and recovery, `data`; sign, `signing-private`; verify, `verification-public`.

Before any provider call the library refuses with PROTECTION_REFUSED a reference whose role is wrong or where:

- `purpose` or `scope.purpose` differs from the request `context.purpose`;
- `scope.installation` differs from `context.installation`;
- `scope.tenant` or `scope.group` is present and differs from the request's value.

All other scope compatibility, including `source`, `resource`, `resourceVersion`, `additionalContext` and use of a platform-scoped key for tenant data, is the provider's eligibility decision. A resolved reference that differs in any field from the supplied `KeyRef` is a contradictory provider result: INTERNAL_FAILURE.

### 8.4 Authority, bindings and capacity

- Every asynchronous operation except releaseTemporaryHandle calls `authority.check` before protection work and again before returning usable output. `false`, a rejection or a throw is PROTECTION_REFUSED; cancellation and deadline keep their own codes. Synchronous operations never call it.
- `operation` in `authority.check` and `PortCall` is the public operation the caller invoked. migrate calls the source authority with the source context for recovery and the destination authority with the destination context for protection, both with `migrate`.
- A *binding* is one `KeyProvider` object; a *direct digest executor* is one loaded instance of the package. Each has its own four admission slots. A binding is not limited to the profile named in the request that constructed it: its capabilities list what the supplied access supports.
- validateProfile for a keyed profile without `provider` is PROVIDER_UNAVAILABLE. A provider whose capabilities no longer list the profile and operation is UNSUPPORTED_PROFILE.

### 8.5 Handles, effects and staged results

- Releasing a handle again returns success, without dispatch, only when this binding has already confirmed its release. An expired, foreign, forged or unconfirmed handle returns PROTECTION_REFUSED, or CLEANUP_UNCONFIRMED where disposal is in doubt. Confirmation records live no longer than the handle object.
- `Effect.facility` names the port and `Effect.operation` the `KeyProvider` or `StagingPort` method concerned, for example `reserve` or `invalidate`. `evidence-overflow` is the only other value.
- `StreamResult.reference` is chosen by the staging owner and returned unchanged. The consumer reads completed output through its own facility using that reference; `StagingPort.read` serves the library only.

## 9. Consumers, providers and obligations

This package requires no other artefact at runtime. Every relationship is through its root exports or a port the host supplies.

| Relationship | Provider → consumer | Interface and information | Owner and security | Failure and lifecycle |
|---|---|---|---|---|
| Content digests | Cryptographic → data owners | generateDigest, verifyDigest; exact bytes in, versioned digest out | Consumer owns canonical bytes, context, policy and authority | Failure or indeterminate, never a partial digest; nothing retained |
| Envelopes and key protection | Cryptographic → data owners | encrypt, decrypt, migrate and constituent operations; content in, portable values out | Consumer owns plaintext, stored values, key selection and replay control | No partial output; consumer commits and reconciles |
| Signatures | Cryptographic → evidence owners | sign, verify | Consumer owns signed representation and trust in the verification key | Invalid differs from indeterminate |
| Key custody | Host or custodian → Cryptographic | `KeyProvider` or `LocalKeyAccess` (§ Supplied facility contracts) | Custodian owns keys, eligibility, reservations, rotation and recovery | Affected operations refused; unknown effects reported, never retried |
| Protected staging | Host → Cryptographic | `StagingPort` | Staging owner owns storage, isolation and disposal | Streaming refused without it; incomplete output is never usable |
| Error projection | Cryptographic → caller → Error Normalisation | `ERROR_CATALOGUE` (catalogue schema 1) and source facts | Cryptographic owns codes; caller authorises disclosure | No runtime dependency either way |

No edge points back from a facility to Cryptographic at runtime, so implementation and installation order is free. A key custodian or staging owner that itself consumes Cryptographic must not do so inside the port serving the same call.

### Consumer obligations

- Supply every required `Context` field, including `resource`, and `ownership`, from trusted server-side information, never from the protected value.
- Supply a `Policy` naming the exact profile and an `authority` reflecting a completed, current access decision. A callback that always returns true is for synthetic tests only.
- Treat only `status: 'success'` as success, and only `success` with `value: 'valid'` as a positive verification.
- Bound your own concurrency: a fifth simultaneous call returns RESOURCE_LIMIT; the library neither queues nor retries.
- Persist complete portable values; never persist handles, sessions or provider objects. Release every handle you receive.
- Reconcile `unknown` effects before reusing the affected material, and keep the keys and profiles that historical values need.
- Record audit evidence, diagnostics and publication at your own boundary.

## 10. Compatibility, versioning and deprecation

- `CONTRACT_VERSION` changes only for an incompatible change to exports, signatures, results, errors or behaviour. It is independent of the package version.
- Compatible additions include new profiles, new optional input fields and new catalogue definitions under a new catalogue `revision`. Consumers must tolerate unknown profile IDs from discovery and map an unknown error code to a generic failure.
- A profile ID, wire format, error code meaning or schema `$id` is never reused or reinterpreted.
- A profile is deprecated by announcing it in the changelog and the consumer's policy moving it to historical-read-only; removing read support requires a new contract version and a documented migration.
- Contract 1 has no earlier released surface.

## Contract substitute and acceptance status

A substitute implements the same root signatures and closed result semantics, limits, authority checks, isolation, key role/lifetime and staging transitions, cancellation, refusal, verification distinctions and uncertain effects. It must be explicitly test-only and isolated; synthetic envelopes cannot claim production wire compatibility or enter production data. Do not substitute weak algorithms or a mock provider in a production path. Verify independent consumption and profile vectors as described above. G2, G3 and G4 are not met. The concrete initial keyed profiles are specified above for review; reference fixture evidence is recorded separately; security review and implementation evidence remain mandatory before G2. No production interoperability or complete acceptance is claimed. No named peer dependency is required; Error Normalisation consumes the source-owned catalogue through its existing contract without a runtime dependency from this package.

Consumers may build a substitute before a package exists, in their own test code, typed against these declarations. It is not an export of this package. To be conformant it reproduces:

| Behaviour | Substitute requirement |
|---|---|
| Digests | Real SHA-256 for sha256-v1, so published vectors and stored commitments agree with the production library |
| Keyed values | Visibly synthetic bytes beginning with a zero octet, so no production parser accepts them. Content and binding facts may be held in process memory, keyed by the synthetic value; say that recovery across processes is not simulated |
| Context and keys | Exact context, ownership and key-reference checks (§8.3); substitution or mismatch refuses |
| Policy and authority | §8.2 and §8.4, including both authority checks |
| Lifecycle | Handle scope, single use, 60 s expiry, 64-handle and four-call limits, release rules, stage finalise and invalidate |
| Failures | Each catalogue code, outcome, secondary fact and effect selectable by the test, including cancellation, timeout, unknown effects and indeterminate verification |

A substitute throws on construction outside a test environment, and is never evidence of cryptographic security, interoperability or custody.

## Technical review boundary

The [profile security review](docs/profile-security-review.md) records the standards reconciliation, threat treatment, reference evidence and remaining assurance gates. The initial selection is proposed for owner acceptance; neither fixture verification nor this review establishes an external cryptographic audit or production assurance.

The owner-approved test specification decisions are incorporated into this target contract. See [acceptance tests](docs/acceptance-tests.md) for verification requirements and [decision record](docs/test-specification-decisions.md) for rationale. Contract changes are pre-implementation; no existing released package compatibility is claimed.


### Message Queue digest and cursor binding (contract version 1)

The approved consumer uses generateDigest with profile sha256-v1 over its RFC 8785 UTF-8 canonical immutable claim bytes; encodeValue digest format sha256-hex, version 1, returns canonical 64 lowercase ASCII hex characters. verifyDigest recomputes over identical bytes and accepts only verified matching result; never a hash of mutable transport metadata. Historical profile eligibility is checked under current policy.

Opaque scoped cursor protection uses the existing cose-a256gcm-direct-v1 profile, encodeValue/decodeValue format cose-encrypt0, version 1, with eligible durable scoped data key and provider-managed nonce reservation under the profile. Use Request.context.additionalContext for exact canonical associated bytes binding installation, verified principal, session authority, tenant/group scope, filters and ordering; context source message-queue and purpose transport-cursor. Bind actual resource and policy; do not expose key material, use temporary handles or bypass directKeyAllowed, non-exportable, hybrid or recipient requirements. Policy incompatibility refuses cursor use rather than another cipher/profile. Use encrypt with protection {mode:'direct',dataKey}, decrypt with recovery {mode:'direct',dataKey}. Accept only successful complete buffered envelope/plaintext, never provisional material. MQ owns base64url token representation, expiration and interpretation of its own cursor payload; reject invalid/expired/mismatched cursor before disclosure. Profile eligibility, exact context and key binding are verified by the existing library contract; no new cryptographic primitive or provider interface. No runtime availability is asserted.
