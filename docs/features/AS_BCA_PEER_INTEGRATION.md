# AS–BCA Peer Integration

**Status:** VERIFIED — FEATURE COMPLETE
**Scope:** AS peer identity, registration, authentication, admission, routing and delivery integration. BCA browser-domain behavior remains owned by BCA.

## Accepted decisions

| ID | Accepted decision |
|---|---|
| PI-D01 | Reuse `/peers`, `peer:message`, envelope version `1.0` and `payload.type`. |
| PI-D02 | BCA is an independent, single-instance peer with identity `bca`. |
| PI-D03 | Use peer-specific credentials with permitted legacy compatibility. |
| PI-D04 | Production admission has an independent policy. |
| PI-D05 | AS owns generic communication, identity propagation and routing; BCA owns browser-domain contracts and authorization. |
| PI-D06 | Keep AS changes minimal; external repositories require separate authorization. |

## Contracts

- **PI-C01 Peer identity:** Add BCA as a single-instance identity. Allow at most one active BCA connection per AS instance. Reuse directory duplicate, lookup, disconnect and reconnect behavior. Do not route BCA by instance ID. Preserve EServer multi-instance routing.
- **PI-C02 Authentication:** Authenticate logical identity during handshake with peer-specific credentials. A configured specific credential is mandatory and cannot fall back to the shared credential. Preserve permitted legacy behavior; authenticate before registration. Keep connection identity immutable and credentials out of messages, ACKs and logs.
- **PI-C03 Production admission:** Production communication is independent of `ENABLE_TEST_PEERS`, disabled by default, and explicitly configured. Only admitted production peers may connect through this mode. BCA is never a legacy/test peer. Preserve CDC and legacy behavior.
- **PI-C04 Message identity:** Keep envelope v1.0 and existing `from`, `to`, `kind`, `correlationId`, `payload.type` and `payload.data`. Check `from` against connection identity. AS assigns trusted EServer `sourceInstanceId`; reject server-owned metadata under the strict schema. Add no BCA-specific envelope fields.
- **PI-C05 Routing and delivery:** Reuse `PeerDirectory`, `PeerMessageService`, `PeerDestinationPolicy` and `SocketPeerMessageDelivery`, `peer:message`, the 5,000 ms destination ACK timeout and existing delivery errors. Business responses are separate peer messages. Add no BCA queue, automatic retry, outbox or correlation state.
- **PI-C06 Responsibility and compatibility:** AS owns communication admission, authentication, validation, identity propagation, routing and delivery. BCA owns browser authorization, payload validation, profiles, task sessions, execution and business results. Preserve CDC, EServer, SPA and AA; add no BCA business handling or transformation in AS.

## Accepted implementation designs

- **ID-01 Static credentials (W02):** `PEER_API_KEY_BCA`, `PEER_API_KEY_ESERVER`, `PEER_API_KEY_SPA`, `PEER_API_KEY_AA`; retain `API_KEY`. Specific credentials must be non-empty, distinct from each other and from `API_KEY`. Resolve and validate at startup; no dynamic credential management. CDC retains its separate outbound authentication contract.
- **ID-02 Production admission (W03):** `ENABLE_PRODUCTION_PEERS` activates only for exact `1`; `PRODUCTION_PEERS` allows `bca`, `eserver`, `spa`, `aa` only. Each configured peer requires a specific credential. Enabled mode with empty/invalid allowlist fails startup. BCA is excluded from legacy/test admission.
- **ID-03 Authentication precedence (W02–W03):** Validate identity and admission, require the configured specific credential, never fall back to `API_KEY` on specific-credential failure, preserve legacy auth only for permitted identities, then register. Shared legacy credentials do not strongly isolate identities; EServer credentials do not authenticate individual instances. Protect all identities BCA trusts. CDC trust depends on external endpoint guarantees; AS–BCA transport trust remains a deployment requirement. D10-G01 is not resolved by design alone.
- **ID-04 Gateway composition (W03):** Reuse the peer gateway and workflow composition. Production mode may initialize current task/resource workflows, JSON stores, outbox recovery and writer locks. Preserve workflow lifecycle, demo-registration top-level test flag, independent top-level/nested test flags and legacy CDC defaults. For production-only CLI config, construct CDC config only when `CDC_URL` is explicit and valid. Do not implicitly enable `ENABLE_TEST_PEERS` or extract a communication subsystem.

## Invariants

- PI-I01 `/peers`; PI-I02 `peer:message`; PI-I03 envelope `1.0`; PI-I04 one active BCA connection per AS instance.
- PI-I05 sender identity equals connection identity; PI-I06 AS assigns source instance metadata; PI-I07 no specific-to-legacy credential fallback; PI-I08 independent production admission.
- PI-I09 no BCA business logic in AS; PI-I10 delivery ACK is not business completion; PI-I11 preserve existing peer behavior; PI-I12 no unauthorized external changes.

## Work packages and acceptance

- W01 Peer Identity & Registration — implemented; verification limitations recorded below.
- W02 Peer-specific Authentication — implemented; verification limitations recorded below.
- W03 Independent Production Admission — implemented; runtime integration verification pending W04.
- W04 Verification & Knowledge Update — verified; feature acceptance is complete. External BCA integration and deployment trust remain separate conditions.

Acceptance criteria: AC-01 BCA uses `/peers`; AC-02 identity is `bca`; AC-03 duplicates rejected; AC-04 invalid credentials rejected; AC-05 shared credentials cannot bypass a configured peer-specific credential; AC-06 existing peers can send generic messages to BCA; AC-07 BCA can send generic messages to existing peers; AC-08 sender verification and trusted identity propagation hold; AC-09 production admission works with test peers disabled; AC-10 existing communication/delivery/lifecycle contracts hold; AC-11 no BCA business logic in AS; AC-12 integration knowledge updated after verification. Do not mark criteria PASS without evidence.

Known risks: legacy peer impersonation; EServer instance-level impersonation; production mode activating persistent workflows; strict peer enums in external clients; existing handshake registration lifecycle gap; external CDC endpoint trust; loopback test environment restrictions.

## W01 checkpoint

**Baseline:** `main` at `7415f91f750397cf0b1820c161b24144a2e1bb34`; clean worktree before W01.

**Implementation:** Added `bca` to source/destination identity collections; derived directory single-instance identities from `DirectoryPeerId`, preserving EServer's separate multi-instance map. Kept the current handshake identity allowlist unchanged, so W01 does not admit BCA through legacy/test auth. Generic routing and existing `toInstanceId` validation apply without BCA-specific code. W03 must add explicit production-only admission before BCA registration.

**Changed files:** `src/modules/peer-messaging/contracts.ts` (identity collections); `src/modules/peer-messaging/peer-directory.ts` (derived single-instance map type); `tests/peer-directory.test.ts` (schema and directory lifecycle); `tests/peer-destination-policy.test.ts` (generic BCA delivery and instance-target rejection); `tests/socket-peer-gateway-handshake.test.ts` (pre-registration legacy rejection); this feature document.

**Verification (source HEAD `7415f91f750397cf0b1820c161b24144a2e1bb34`, dirty worktree):** `npm run typecheck` PASS. Focused peer directory, destination policy and message service files PASS (all contained tests). Handshake suite: 2 relevant middleware tests PASS; existing loopback test ENVIRONMENT LIMITATION (`listen EPERM`). `peer-connections.test.ts` ENVIRONMENT LIMITATION (three cases fail at startup with `listen EPERM` on `0.0.0.0`). `npm run check:architecture` ENVIRONMENT LIMITATION: checker fails while spawning `git ls-files` with `spawnSync git EPERM`, before analyzing edges. `git diff --check` PASS. No test manifest changes were needed.

| Verification | Result | Evidence |
|---|---|---|
| V-W01-01 | PASS | Schema test accepts `from: bca`. |
| V-W01-02 | PASS | Schema test accepts `to: bca`. |
| V-W01-03 | PASS | Directory registers BCA and finds logical identity. |
| V-W01-04 | PASS | Duplicate BCA registration throws. |
| V-W01-05 | PASS | Logical and connection identity lookups return the registration. |
| V-W01-06 | PASS | Removal by a non-owning connection is rejected. |
| V-W01-07 | PASS | Successful removal permits BCA reconnect. |
| V-W01-08 | PASS | Existing SPA/AA duplicate and lookup tests pass. |
| V-W01-09 | PASS | Existing multi-instance EServer registration, lookup and presence tests pass. |
| V-W01-10 | PASS | Generic message service rejects `toInstanceId` for BCA with `INVALID_MESSAGE`. |
| V-W01-11 | PASS | Generic destination policy delivers to the registered BCA connection. |
| V-W01-12 | PASS | Fake middleware rejects BCA with a correct shared key because it is outside the legacy identity schema. |
| V-W01-13 | PASS | Rejected BCA middleware handshake leaves directory lookup empty. |

**Security invariant:** BCA remains rejected by the handshake schema before directory registration, even when the shared `API_KEY` is correct. `ENABLE_TEST_PEERS` does not extend the current handshake identity allowlist.

**Remaining work at W01:** W02 implements static peer credentials and precedence; W03 implements independent production admission and gateway composition; W04 verifies and updates acceptance evidence. W01 does not resolve D10-G01 or D10-G02. Known limits include the existing handshake registration lifecycle gap, loopback tests blocked by sandbox `listen EPERM`, architecture checker blocked by sandbox `spawnSync git EPERM`, and deployment trust requirements.

## W02 checkpoint

**Baseline and continuity:** Branch `main`, committed HEAD `7415f91f750397cf0b1820c161b24144a2e1bb34`. W01 source, tests, feature document and project checkpoint were present and preserved. The handshake identity schema still admits only EServer, SPA and AA; BCA remains excluded.

**Implementation:** Added optional static `peerApiKeys` configuration for BCA, EServer, SPA and AA. `resolveConfiguration` reads the four `PEER_API_KEY_*` variables and validates them; `createApplication` repeats equivalent validation for programmatic callers before composing listeners. Specific values are preserved exactly, must not be empty/whitespace-only, must be pairwise distinct and must differ from a configured `API_KEY`. Errors name the setting/peer only and never include credential values. The credential map is propagated through the existing composition. Handshake precedence is schema validation, specific credential when configured (exact match, no fallback), otherwise legacy shared-key behavior, lifecycle admission and directory registration. Existing falsey shared `API_KEY` semantics remain unchanged. No CDC, HTTP or generic Socket.IO authentication was changed.

**Security invariant:** A configured credential protects only its corresponding admitted peer. A specific-key mismatch, missing token or shared-key token fails before lifecycle admission and directory registration. BCA remains rejected by the identity schema even with correct shared or BCA-specific credentials; its configuration does not enable test or production admission.

**Changed files:** `src/modules/peer-messaging/contracts.ts` (credential map type); `src/config/configuration.ts` (environment resolution and safe validation); `src/app/create-app.ts` (programmatic validation and propagation); `src/infrastructure/socket/{socket-server,socket-gateway,peer-gateway,socket-peer-gateway}.ts` (optional propagation and handshake precedence); `tests/configuration.test.ts` and `tests/socket-peer-gateway-handshake.test.ts` (configuration/authentication cases); this document and `docs/architecture/PROJECT_STATE.md`.

**Verification:** `npm run typecheck` PASS. `node --import tsx --test --test-concurrency=1 tests/configuration.test.ts` PASS. The same focused runner for `tests/peer-directory.test.ts tests/peer-destination-policy.test.ts tests/peer-message-service.test.ts` PASS (3 files). `node --import tsx --test --test-concurrency=1 --test-name-pattern='isolated middleware|legacy handshake rejects|peer-specific credentials|legacy peers keep|BCA stays outside' tests/socket-peer-gateway-handshake.test.ts` PASS. `git diff --check` PASS. No new test files or manifest membership changes; `npm run test:manifest` was not needed. The loopback portion remains unverified due W01 `listen EPERM`; `npm run check:architecture` remains unverified due W01 `spawnSync git EPERM` and was not retried.

| Verification | Result | Evidence |
|---|---|---|
| V-W02-01 | PASS | Existing configuration defaults test remains green. |
| V-W02-02 | PASS | All four environment variables resolve to their respective exact values. |
| V-W02-03 | PASS | No specific credential resolves successfully. |
| V-W02-04 | PASS | Empty and whitespace-only values are rejected. |
| V-W02-05 | PASS | All six credential pairs reject duplicates. |
| V-W02-06 | PASS | Specific credential equal to `API_KEY` is rejected. |
| V-W02-07 | PASS | Assertions verify validation errors omit secret values. |
| V-W02-08 | PASS | Programmatic `createApplication` rejects empty, whitespace, duplicate and shared-equal credentials. |
| V-W02-09 | PASS | Middleware unit test accepts the matching SPA-specific credential. |
| V-W02-10 | PASS | Middleware unit test rejects an incorrect specific credential. |
| V-W02-11 | PASS | Middleware unit test rejects a missing specific credential. |
| V-W02-12 | PASS | Shared credential is rejected when a specific credential is configured. |
| V-W02-13 | PASS | Another peer's specific credential is rejected. |
| V-W02-14 | PASS | Legacy shared-key authentication succeeds when no peer-specific key is configured. |
| V-W02-15 | PASS | Legacy no-`API_KEY`, no-token behavior succeeds. |
| V-W02-16 | PASS | Failed authentication leaves peer directory lookup empty. |
| V-W02-17 | PASS | BCA remains rejected with the correct shared key. |
| V-W02-18 | PASS | BCA remains rejected with the configured BCA-specific key. |
| V-W02-19 | PASS | BCA key alone leaves test-peer mode off and CDC unconfigured. |
| V-W02-20 | PASS | Existing EServer multi-instance directory unit tests pass. |
| V-W02-21 | PASS | Existing SPA/AA single-instance directory unit tests pass. |
| V-W02-22 | PASS | Existing CDC configuration contract tests pass; CDC auth code is unchanged. |
| V-W02-23 | SOURCE-CONFIRMED | HTTP and generic `/session`/`/worker` auth implementations and tests were not changed; no runtime integration claim. |

**W04 carry-forward:** Handshake loopback tests remain ENVIRONMENT LIMITATION (`listen EPERM`); `peer-connections.test.ts` remains ENVIRONMENT LIMITATION (`listen EPERM` on `0.0.0.0`); architecture checking remains ENVIRONMENT LIMITATION (`npm run check:architecture` → `spawnSync git EPERM` before analysis). Preserve these distinctions and retry only when the environment changes. W03 still owns independent production admission, the production allowlist and startup credential requirements. D10-G01 and D10-G02 remain unresolved.

## W03 checkpoint

**Baseline and continuity:** Branch `main`, committed HEAD `7415f91f750397cf0b1820c161b24144a2e1bb34`; W01/W02 changes and tests remain in the worktree. Reused the W02 static credentials and validator. The peer gateway now recognizes BCA at handshake parsing and applies explicit admission before authentication, lifecycle admission and directory registration.

**Configuration contract:** `ENABLE_PRODUCTION_PEERS` enables only for exact `1`. `PRODUCTION_PEERS` is a comma-separated, trimmed, case-sensitive list containing one or more of `bca`, `eserver`, `spa`, `aa`; empty entries, duplicates and other identities fail configuration. Every listed identity requires its own valid `PEER_API_KEY_*`, whether the allowlist is enabled immediately or configured for later activation. Programmatic `ApplicationConfig` receives optional `enableProductionPeers` and `productionPeers` and receives the same validation. Production-only CLI configuration creates no CDC connector unless `CDC_URL` is explicitly supplied and is a valid HTTP(S) URL. Legacy test mode retains CDC defaults and overrides. A production-only example (use distinct real secrets in deployment):

```dotenv
ENABLE_PRODUCTION_PEERS=1
PRODUCTION_PEERS=bca,eserver
PEER_API_KEY_BCA=<unique-bca-secret>
PEER_API_KEY_ESERVER=<unique-eserver-secret>
API_KEY=<optional-legacy-shared-secret>
# Optional; without this, production-only mode creates no CDC configuration.
# CDC_URL=https://cdc.example
```

**Admission matrix:** With both modes off, `/peers` is not attached. Test mode admits only legacy EServer/SPA/AA and never BCA. Production mode admits only its allowlist and requires each peer-specific key. Mixed mode admits the union; a production-listed identity always requires its own key, even if it is also a legacy identity. BCA is never legacy-admitted. The existing gateway, directory, workflows, stores, outbox recovery, locks and lifecycle remain shared. Demo transformation registration remains controlled only by the existing top-level test flag.

**Changed files:** `src/modules/peer-messaging/contracts.ts` (production peer identity/admission config types); `src/config/configuration.ts` (production flags, allowlist, credential checks and production-only CDC rules); `src/app/create-app.ts` (programmatic validation and forwarding); `src/infrastructure/socket/{socket-server,socket-gateway,peer-gateway,socket-peer-gateway}.ts` (shared gateway activation and mode-aware admission); `tests/configuration.test.ts`, `tests/socket-peer-gateway-handshake.test.ts` and `tests/peer-destination-policy.test.ts` (mode, config, admission and generic BCA routing coverage); this document and `docs/architecture/PROJECT_STATE.md`.

**Verification:** `npm run typecheck` PASS. `node --import tsx --test --test-concurrency=1 tests/configuration.test.ts` PASS. Focused handshake middleware cases pass with `node --import tsx --test --test-concurrency=1 --test-name-pattern='isolated middleware|legacy handshake rejects|peer-specific credentials|legacy peers keep|BCA stays outside|production-only admission|production admission requires|mixed admission|duplicate BCA' tests/socket-peer-gateway-handshake.test.ts`. Peer directory, destination policy and message service tests PASS (3 files). `git diff --check` PASS. The initial handshake run caught and corrected a stale W02 assertion; the subsequent focused run passed. No test manifest membership changed. Loopback and architecture checks were not repeated because the recorded environment conditions are unchanged.

| Verification | Result | Evidence |
|---|---|---|
| V-W03-01 | PASS | Configuration default test resolves production mode as disabled. |
| V-W03-02 | PASS | Exact-`1` flag matrix; other values remain disabled. |
| V-W03-03 | PASS | Explicit allowlist resolves all supported identities. |
| V-W03-04 | PASS | Enabled mode without a non-empty allowlist fails. |
| V-W03-05 | PASS | Unknown IDs, empty elements and duplicate IDs fail. |
| V-W03-06 | PASS | Allowlisted peer missing its own credential fails. |
| V-W03-07 | PASS | Programmatic startup rejects missing list/key, duplicate list entries and invalid credential values. |
| V-W03-08 | PASS | Both modes off leave the shared peer gateway/CDC connector inactive in the application configuration test. |
| V-W03-09 | PASS | Legacy-mode middleware tests still admit existing legacy identities. |
| V-W03-10 | PASS | Legacy-only admission rejects BCA despite its configured key. |
| V-W03-11 | PASS | Unit middleware admits allowlisted BCA with its specific key; no runtime socket claim. |
| V-W03-12 | PASS | Production-only middleware rejects an identity outside the allowlist. |
| V-W03-13 | PASS | Missing specific key and failed specific-key matches are rejected. |
| V-W03-14 | PASS | Shared key is rejected for a production-listed peer. |
| V-W03-15 | PASS | Mixed mode admits legacy peers while enforcing specific credentials for production-listed peers. |
| V-W03-16 | PASS | Duplicate BCA registration is rejected by the existing directory. |
| V-W03-17 | PASS | Failed authentication, non-admission and lifecycle rejection leave no identity reserved. |
| V-W03-18 | PASS | Production-only app construction creates the shared peer gateway (observed through its configured CDC connector capability); no listener claim. |
| V-W03-19 | SOURCE-CONFIRMED | Production flag does not change the top-level demo-registration condition in `startApplication`. |
| V-W03-20 | SOURCE-CONFIRMED | Top-level demo and nested gateway flags remain independent; existing listener integration remains environment-limited. |
| V-W03-21 | PASS | Existing legacy CDC default/override configuration tests pass. |
| V-W03-22 | PASS | Production-only without `CDC_URL` resolves no CDC configuration. |
| V-W03-23 | PASS | Production-only with explicit valid HTTP(S) `CDC_URL` resolves CDC configuration. |
| V-W03-24 | PASS | Existing EServer multi-instance and SPA/AA single-instance directory tests pass. |
| V-W03-25 | SOURCE-CONFIRMED | Shared peer gateway composition and workflow/store lifecycle code remains in place; no workflow or persistence source changed. |
| V-W03-26 | ENVIRONMENT LIMITATION | Actual Socket.IO `/peers` connection not run; prior listener attempts fail with `listen EPERM`. |
| V-W03-27 | PASS | Unit destination policy resolves a registered BCA and invokes the existing delivery capability; runtime `peer:message` integration not run. |
| V-W03-28 | PASS | Unit destination policy sends a generic BCA-originated envelope to an existing peer identity; runtime `peer:message` integration not run. |
| V-W03-29 | PASS | Existing message-service tests verify sender identity and trusted EServer source-instance metadata at unit level; no socket integration claim. |
| V-W03-30 | PASS | BCA directory duplicate/removal/reconnect tests pass; runtime disconnect/reconnect not run. |

**W04 carry-forward:** V-W03-26 through V-W03-30 still need actual listener-based integration evidence where stated. The prior handshake loopback and `peer-connections.test.ts` failures were `listen EPERM`; `npm run check:architecture` failed at `spawnSync git EPERM` before analysis. Do not treat those as passes or retry under unchanged conditions. Mixed-mode legacy identity limits, EServer instance-level identity limits, CDC endpoint trust and AS–BCA transport trust remain. W04 owns final integration verification and acceptance updates; D10-G01 and D10-G02 remain unresolved.

## W04 checkpoint (historical execution status)

**Disposition at the W04 checkpoint: IMPLEMENTED — VERIFICATION PENDING.** This paragraph and W04 evidence below are historical; current disposition is recorded in the feature closure section. Branch `main`, committed HEAD `7415f91f750397cf0b1820c161b24144a2e1bb34`; W01–W03 changes were preserved. Accumulated source review found no implementation defect against PI-D01–PI-D06, PI-C01–PI-C06, ID-01–ID-04 or PI-I01–PI-I12. AS uses one `/peers` gateway, the v1.0 envelope and `peer:message`; BCA is production-allowlist-only and single-instance. No BCA browser logic or BCA-specific persistence exists. Existing CDC, EServer, SPA, AA, workflow and persistence owners remain unchanged.

**W04 execution:** `npm run typecheck`, `npm run build`, `npm run test:manifest` (51/51 discovered tests; profiles fast 11, integration 14, full 51), `git diff --check`, and focused configuration, handshake-middleware, peer-routing and selected application-compatibility tests PASS. The new [BCA production admission integration suite](../../tests/bca-production-admission.test.ts) is registered in the manifest but was NOT RUN because it requires loopback listeners and prior attempts fail with `listen EPERM`. `npm run check:architecture` was not repeated: the previous exact command failed before analysis with `spawnSync git EPERM` while spawning `git ls-files`. `npm run test:full` was NOT RUN because its first stage invokes that same architecture check; no full regression result is claimed.

The integration suite defines runtime coverage for RT-01 through RT-22 using temporary persistence directories, placeholder credentials and ephemeral ports. It must be run in a normal local environment to establish runtime evidence. W04 did not contact external peers or use deployment credentials.

| Acceptance criterion | W04 assessment | Evidence / limitation |
|---|---|---|
| AC-01 BCA connects through `/peers` | ENVIRONMENT LIMITATION | Gateway path and middleware unit coverage exist; actual connection is RT-02 and remains unrun. |
| AC-02 BCA identity is `bca` | PASS | Contract, directory and middleware unit tests. |
| AC-03 Duplicate BCA connections rejected | PASS | Directory and admission unit tests; RT-09 pending runtime. |
| AC-04 Invalid credentials rejected | PASS | Configuration and middleware unit tests; runtime cases pending. |
| AC-05 Shared key cannot bypass specific auth | PASS | W02/W03 middleware tests; RT-05 pending runtime. |
| AC-06 Existing peer can deliver generic message to BCA | PASS (unit) | Destination-policy capability test; RT-12 runtime pending. |
| AC-07 BCA can deliver generic message to existing peer | PASS (unit) | BCA-originated destination-policy test; RT-13 runtime pending. |
| AC-08 Sender verification and trusted identity propagation | PASS (unit) | Peer-message service tests; RT-15–RT-17 runtime pending. |
| AC-09 Production admission works with test mode disabled | PASS (unit) | Production-only configuration and middleware/application-composition tests; RT-01/02 pending. |
| AC-10 Existing communication, delivery and lifecycle compatibility | SOURCE-CONFIRMED | Focused peer/config compatibility tests pass; full suite and runtime lifecycle checks are incomplete. |
| AC-11 No BCA business logic in AS | PASS | Accumulated source review found identity/admission/routing only; no BCA business handler or persistence. |
| AC-12 Integration knowledge updated after verification | PASS | Feature, socket inventory, project checkpoint and W04 report updated. |

**Integration-gap assessment:** D10-G01 is not resolved. Specific credentials authenticate logical identities where configured, but legacy shared-key peers retain weaker identity isolation; EServer instance IDs are not independently authenticated. CDC origin trust depends on its endpoint contract. D10-G02 is implemented at the AS source/unit level (production admission, single-instance directory and generic routing) but not runtime-verified end to end. External BCA client compatibility and deployment transport trust remain external dependencies.

**Security conditions:** Protect BCA and every identity it trusts with peer-specific credentials and trusted deployment transport. Do not claim strong EServer instance authentication or full originator authentication in mixed legacy mode. Credentials do not enter message envelopes or ACKs; authentication failures return generic errors without the supplied value.

**W04 remaining work:** Run `npm run check:architecture`, `npm run test:full`, and `node --import tsx --test --test-concurrency=1 tests/bca-production-admission.test.ts` in a local environment that permits loopback binding and child `git` execution. Resolve any genuine failures, then update RT/AC evidence. Do not mark D10-G01/D10-G02 resolved solely from source or unit tests.

## W04.R bounded verification recovery (historical checkpoint; consolidated below)

**Disposition at the W04.R checkpoint: IMPLEMENTED — VERIFICATION PENDING.** This is historical evidence superseded by the feature closure below. Baseline remained branch `main` at `7415f91f750397cf0b1820c161b24144a2e1bb34`; W01–W04 changes were preserved. The user reported `npm run check:architecture` PASS on Node.js v22.23.5 and reported the initial BCA production integration and full regression failures.

- **DEF-01 — shutdown assertion synchronization:** The test connected BCA, awaited `app.close()`, and immediately read the client-side `socket.connected` flag. The application cleanup awaits Socket.IO `io.close()`, while the test did not await observation of the client's `disconnect` event. This is a confirmed test synchronization omission; it does not establish a production shutdown defect. Updated the test to install a bounded disconnect observer before shutdown, await `app.close()` and the event, and then assert the client is disconnected. Listener and timer cleanup are included. Correction is implemented but **not runtime-verified** in this sandbox.
- **DEF-02 — stale count:** `tests/test-manifest-validator.test.ts` hard-coded both test totals to 50. The manifest contains 51 entries and discovery finds 51 files, including W04's BCA integration suite; the validator itself checks exact discovered/manifest path consistency. Updated the test to compare the manifest count with the discovered count. Root cause and correction are confirmed; focused test and manifest command pass.

**W04.R verification at that checkpoint:** `npm run typecheck`, `npm run test:manifest` (51/51; Full 51), `node --import tsx --test --test-concurrency=1 tests/test-manifest-validator.test.ts` (1/1), and `git diff --check` PASS. The BCA runtime shutdown test had not yet been confirmed in the sandbox. Subsequent operator-confirmed Full-profile completion is recorded below. Production source was not modified for W04.R. See [W04.R recovery report](../../reports/AS_BCA_PI_W04_R_VERIFICATION_RECOVERY_REPORT.md); the [W04 report](../../reports/AS_BCA_PI_W04_VERIFICATION_REPORT.md) remains historical evidence.

**W04.R carry-forward at the time:** The corrected runtime shutdown test and complete regression still required operator execution. Later operator-confirmed Full-profile completion is recorded below; this historical note is not the current verification status.

## Feature closure checkpoint

**Disposition: VERIFIED — FEATURE COMPLETE.** Branch `main`, committed HEAD `7415f91f750397cf0b1820c161b24144a2e1bb34`; accumulated W01–W04.R changes remain uncommitted. The operator confirms the latest `npm run test:full` completed successfully, including all backend and playground tests. Architecture verification was also reported PASS. This is operator-provided evidence; no numeric exit code, final test count or per-test output is inferred. The Full profile includes the registered BCA production admission integration suite.

**Defect disposition:** DEF-01 was a test synchronization omission; the bounded disconnect-event correction passed subsequent Full-profile regression. DEF-02 was a stale hard-coded test count; dynamic manifest/discovery validation and focused checks passed, followed by successful Full-profile completion. DEF-03 remains a historical intermittent F09 task-result-receipt failure: one earlier backend regression failure, isolated verification 2/2 PASS, repeated stability PASS, and final Full regression PASS. Its root cause remains unknown; no corrective source or test changes were made for DEF-03.

### Consolidated acceptance

| Criterion | Final status | Evidence and limits |
|---|---|---|
| AC-01 BCA uses `/peers` | PASS | BCA Socket.IO integration suite is included in the operator-confirmed successful Full profile. |
| AC-02 Identity is `bca` | PASS | Contract, directory, handshake and Full-profile integration coverage. |
| AC-03 Duplicate BCA connections rejected | PASS | Directory and integration duplicate-connection coverage in the successful Full profile. |
| AC-04 Invalid credentials rejected | PASS | Configuration, handshake and BCA production integration credential cases in Full. |
| AC-05 Shared credentials cannot bypass peer-specific auth | PASS | Middleware precedence and BCA shared/other-peer credential integration cases in Full. |
| AC-06 Existing peer delivers generic messages to BCA | PASS | Destination-policy unit coverage and bidirectional Socket.IO integration suite in Full. |
| AC-07 BCA delivers generic messages to existing peers | PASS | BCA-originated generic message integration coverage in Full. |
| AC-08 Sender check and trusted source metadata | PASS | Message-service and integration checks for sender mismatch, strict metadata and EServer `sourceInstanceId` in Full. |
| AC-09 Production admission works with test mode disabled | PASS | Production-only configuration and admission integration coverage in Full. |
| AC-10 Existing communication, delivery and lifecycle compatibility | PASS | Operator confirms complete backend and playground Full profile success; DEF-03 later passed final Full regression after isolated and stability checks. |
| AC-11 No BCA business logic in AS | PASS (source review) | No browser-domain handler, transformation or BCA-specific persistence was added. |
| AC-12 Integration knowledge updated | PASS | This feature document, project state, Socket.IO inventory, manifest and W04/W04.R/closure reports. |

Earlier W04 command evidence remains in the [W04 verification report](../../reports/AS_BCA_PI_W04_VERIFICATION_REPORT.md); W04.R's correction and focused evidence remains in the [recovery report](../../reports/AS_BCA_PI_W04_R_VERIFICATION_RECOVERY_REPORT.md). The [feature closure report](../../reports/AS_BCA_PI_FEATURE_CLOSURE_REPORT.md) records the operator-supplied later evidence and its limits.

### Integration gaps and security limits

- **D10-G01 — Trusted originator identity: PARTIALLY ADDRESSED; NOT FULLY RESOLVED.** AS logical peer authentication, exact specific-credential precedence, connection-bound sender identity, sender validation and server-owned EServer source metadata are implemented and verified. Legacy shared-key identities retain weaker isolation; EServer logical authentication does not independently verify each instance; CDC endpoint trust and AS-to-BCA transport trust remain deployment conditions.
- **D10-G02 — BCA peer registration, routing and delivery: AS-SIDE CAPABILITY IMPLEMENTED AND VERIFIED.** Production allowlist admission, BCA single-instance registration, generic bidirectional v1.0 peer messages, existing ACK/error behavior, disconnect and reconnect are covered by the successful Full profile. External BCA client compatibility and BCA end-to-end browser business behavior remain pending and are not claimed.

Production remains explicitly configured: `ENABLE_PRODUCTION_PEERS=1`, `PRODUCTION_PEERS=bca,eserver`, with distinct required `PEER_API_KEY_BCA` and `PEER_API_KEY_ESERVER`; the existing shared `API_KEY` is optional for eligible legacy peers and cannot override a specific credential. Production-only activation reuses current workflows/stores/outbox recovery/writer locks and does not enable demo registration. Legacy identity weakness, EServer instance identity, CDC endpoint trust, transport security, external client compatibility and the existing handshake registration lifecycle caveat remain explicit.

**Remaining conditions:** External BCA client compatibility, BCA business behavior, deployment secret handling and trusted transport remain outside this AS feature. D10-G01 remains partially addressed and D10-G02 remains open for external integration; neither is closed merely by AS feature verification. Git finalization is pending user review and remains unperformed.
