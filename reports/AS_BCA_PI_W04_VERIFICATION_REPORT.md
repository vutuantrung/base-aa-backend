# AS-BCA-PI W04 — Final Verification & Knowledge Update

**Disposition: IMPLEMENTED — VERIFICATION PENDING**
**Repository:** `base-aa-backend`
**Branch / committed HEAD:** `main` / `7415f91f750397cf0b1820c161b24144a2e1bb34`
**Execution date:** 2026-12-01

## 1. Executive summary

W01–W03 implementation is present in the uncommitted working tree. Source review found no concrete implementation defect against the accepted feature contract. BCA uses the existing `/peers` gateway, the strict v1.0 peer envelope and `peer:message`; production admission is explicit and independent of `ENABLE_TEST_PEERS`; peer-specific authentication cannot fall back to `API_KEY`.

W04 typecheck, build, manifest validation, diff check and focused deterministic test invocations passed. A new listener-based integration suite covers RT-01–RT-22 and is registered in the manifest, but it could not be executed in this environment. Architecture and full-profile verification remain pending because the previously observed sandbox `spawnSync git EPERM` is unchanged; `test:full` invokes that architecture check first.

No W04 source defect is known. No actual AS↔BCA Socket.IO runtime connection, external client compatibility or end-to-end BCA business flow is claimed. D10-G01 and D10-G02 remain unresolved.

## 2. Repository baseline and working tree

- Branch `main`; committed HEAD `7415f91f750397cf0b1820c161b24144a2e1bb34`, matching the requested baseline.
- W01 identity/directory changes, W02 credentials/authentication, and W03 production admission were present at entry and preserved.
- The accumulated dirty paths are feature-specific W01–W04 work; no unrelated user changes were found or overwritten.
- No checkout, reset, stash, commit, push, merge, tag, external repository change or deployment configuration change occurred.
- `reports/AS_BCA_PI_W04_VERIFICATION_REPORT.md` is execution evidence, not architectural authority.

## 3. W01–W03 implementation review

- **W01:** `bca` is a generic logical source/destination and an independent single-instance directory identity. EServer retains its instance map; SPA and AA retain single-instance behavior. BCA has no instance-aware routing.
- **W02:** `PEER_API_KEY_BCA`, `PEER_API_KEY_ESERVER`, `PEER_API_KEY_SPA`, and `PEER_API_KEY_AA` resolve to an optional static map. Startup and `createApplication` validation reject empty/whitespace credentials, duplicates and a value equal to `API_KEY`, without logging the values. Handshake authentication uses a configured peer key exactly and never falls back to the shared key. Legacy falsey/shared-key behavior is preserved when no peer-specific key exists.
- **W03:** `ENABLE_PRODUCTION_PEERS` is enabled only by exact `1`. `PRODUCTION_PEERS` is a validated comma-separated subset of `bca`, `eserver`, `spa`, and `aa`; each listed peer requires its own valid peer key. Production and test modes activate the same gateway. BCA is never eligible through legacy mode. A production-listed identity continues to require its specific key in mixed mode.
- The handshake sequence is identity schema validation → mode/allowlist admission → peer credential authentication → application lifecycle admission → directory registration. Authentication/admission failures occur before registration.
- CDC, HTTP, generic `/session` and `/worker` auth, peer routing algorithms, workflows, durable persistence and shutdown ownership have no W01–W03 source changes beyond the documented shared gateway activation/configuration propagation.
- The strict envelope remains version `1.0`; `from` is checked against authenticated connection identity; client-supplied server-owned source metadata remains rejected; AS assigns `sourceInstanceId` only from EServer connection identity.
- No BCA browser-domain authorization, payload handling, business transformations or BCA-specific persistence was introduced.

## 4. Accepted contract compliance

| Accepted contract set | Assessment | Evidence |
|---|---|---|
| PI-D01–PI-D06 | SOURCE-CONFIRMED | Shared path/event/envelope; identity/credential/admission decisions; ownership and scope retained. |
| PI-C01 | PASS (unit) | Directory tests cover BCA single-instance ownership/reconnect and preserve EServer multi-instance behavior. |
| PI-C02 | PASS (unit) | Configuration and handshake middleware tests cover exact peer credentials, no fallback, admission-before-registration, and immutable directory identity. |
| PI-C03 | PASS (configuration/unit) | Mode parsing, allowlist, required credentials and middleware eligibility tests pass. Actual runtime mode activation is pending. |
| PI-C04 | PASS (unit) | Schema/message-service tests cover v1.0, sender match and trusted source metadata; strict schema excludes client metadata. |
| PI-C05 | PASS (unit/source) | Existing directory, service, destination policy and delivery capability are reused; no BCA queue/retry/correlation state added. |
| PI-C06 | PASS (source review) | No BCA business handler or transformation; existing peer and domain boundaries preserved. |
| ID-01 | PASS | Static four-peer credential mapping, exact values, distinctness and startup validation. |
| ID-02 | PASS | Exact activation flag, explicit valid allowlist and credentials required for listed identities. |
| ID-03 | PASS (unit) | Specific key precedes shared key; BCA requires production admission; credential checks precede lifecycle admission and registration. |
| ID-04 | SOURCE-CONFIRMED | Same peer gateway/workflow composition; production-only CDC config requires explicit valid `CDC_URL`; demo registration remains under the existing top-level test flag. |
| PI-I01–PI-I12 | PASS / SOURCE-CONFIRMED | Existing namespace/event/envelope, single-instance, sender/source metadata, auth, admission, ACK, compatibility and scope invariants are retained. Runtime connection/delivery evidence remains pending. |

No source defect requiring correction was found in this W04 review.

## 5. Accumulated changed-file inventory

W01–W04 work touches 18 paths:

- `src/modules/peer-messaging/contracts.ts` — BCA identity, peer-key and admission types.
- `src/modules/peer-messaging/peer-directory.ts` — single-instance identity set derived from canonical peer IDs.
- `src/config/configuration.ts` — peer credentials, production activation/allowlist, validation and CDC mode semantics.
- `src/app/create-app.ts` — optional programmatic configuration validation and propagation.
- `src/infrastructure/socket/socket-server.ts`, `socket-gateway.ts`, `peer-gateway.ts`, `socket-peer-gateway.ts` — shared gateway activation and mode-aware handshake admission/authentication.
- `tests/configuration.test.ts` — W02/W03 configuration and CDC mode cases.
- `tests/peer-directory.test.ts` — BCA schema and directory lifecycle cases.
- `tests/peer-destination-policy.test.ts` — generic delivery to and from BCA using existing policy.
- `tests/socket-peer-gateway-handshake.test.ts` — W02/W03 middleware authentication/admission unit cases; existing loopback case retained.
- `tests/bca-production-admission.test.ts` — new RT-01–RT-22 Socket.IO integration suite using local credentials, ephemeral ports and temporary task/selection directories.
- `docs/testing/R7_7_TEST_MANIFEST.json` — registration of the new integration file in Full profile.
- `docs/features/AS_BCA_PEER_INTEGRATION.md` — W01–W04 checkpoints, acceptance assessment and disposition.
- `docs/architecture/SOCKET_IO_HOSTS_NAMESPACES_EVENTS_INVENTORY.md` — current BCA peer overlay, handshake/message examples and limits.
- `docs/architecture/PROJECT_STATE.md` — concise W04 checkpoint.
- `reports/AS_BCA_PI_W04_VERIFICATION_REPORT.md` — this report.

The new integration test was not executed in this sandbox. Its manifest entry is `integration`, listener + filesystem, Full profile.

## 6. Configuration and authentication verification

### W04 commands and focused tests

| Command | Result | Evidence |
|---|---|---|
| `npm run typecheck` | PASS | TypeScript checks source and tests, including the new integration suite. |
| `npm run build` | PASS | `tsc -p tsconfig.json` completed. |
| `npm run test:manifest` | PASS | 51 manifest entries match 51 discovered tests; profiles Fast 11, Integration 14, Full 51. |
| `git diff --check` | PASS | No whitespace errors. |
| `node --import tsx --test --test-concurrency=1 tests/configuration.test.ts` | PASS | Current environment/production/credential/CDC cases. |
| `node --import tsx --test --test-concurrency=1 --test-name-pattern='isolated middleware|legacy handshake rejects|peer-specific credentials|legacy peers keep|BCA stays outside|production-only admission|production admission requires|mixed admission|duplicate BCA' tests/socket-peer-gateway-handshake.test.ts` | PASS | Deterministic handshake middleware cases; listener case excluded. |
| `node --import tsx --test --test-concurrency=1 tests/peer-directory.test.ts tests/peer-destination-policy.test.ts tests/peer-message-service.test.ts` | PASS | Three deterministic peer unit files. |
| `node --import tsx --test --test-concurrency=1 --test-name-pattern='Cdc connector exists only|duplicate route IDs|blank Cdc UDID' tests/application-surface-compatibility.test.ts` | PASS | Selected non-listener application/CDC compatibility cases. |

W02/W03 test evidence remains applicable because source behavior did not change during W04. The peer destination test was extended with BCA-originated generic routing. The W04 integration test and manifest addition are the only verification-scope additions.

### Configuration/authentication assertions

- Exact `1` production flag; disabled default; empty, malformed, unknown and duplicate allowlists rejected.
- Missing production peer-specific credentials rejected; W02 rejects empty, whitespace, duplicate and shared-equal credentials.
- Programmatic `ApplicationConfig` validates production flags, allowlists and peer keys before application composition.
- Middleware unit tests cover production-only, legacy-only and mixed admission; BCA is denied in legacy mode and requires allowlist + BCA key in production mode.
- In mixed mode a production-listed peer cannot use the shared key. A peer-specific credential for one identity does not authenticate another.
- Middleware tests assert denied admission/auth does not register identity; directory tests cover duplicate BCA and removal/reconnect.
- Legacy shared-key and no-`API_KEY` middleware behavior remain tested. Existing CDC config tests pass; CDC transport auth source is unchanged.

## 7. RT-01–RT-22 runtime verification matrix

The new integration suite contains the following cases, but none were run in W04 because listener binding remains unavailable. Unit evidence is not substituted for actual Socket.IO evidence.

| Runtime assertion | Status | Evidence / reason |
|---|---|---|
| RT-01 Production-only AS starts with test peers disabled | ENVIRONMENT LIMITATION | Integration fixture starts `startApplication`; listener bind not executable here. |
| RT-02 Correct BCA-specific key connects through `/peers` | ENVIRONMENT LIMITATION | Integration case authored; no runtime connection observed. |
| RT-03 Incorrect BCA key rejected | ENVIRONMENT LIMITATION | Middleware unit evidence exists; runtime case unrun. |
| RT-04 Missing BCA key rejected | ENVIRONMENT LIMITATION | Middleware unit evidence exists; runtime case unrun. |
| RT-05 Shared `API_KEY` rejected for BCA | ENVIRONMENT LIMITATION | Middleware unit evidence exists; runtime case unrun. |
| RT-06 Another peer's key rejected for BCA | ENVIRONMENT LIMITATION | Middleware unit evidence exists; runtime case unrun. |
| RT-07 BCA rejected with production mode disabled | ENVIRONMENT LIMITATION | Integration case authored; listener unavailable. |
| RT-08 BCA rejected outside production allowlist | ENVIRONMENT LIMITATION | Middleware unit evidence exists; runtime case unrun. |
| RT-09 Simultaneous duplicate BCA rejected | ENVIRONMENT LIMITATION | Directory/middleware unit evidence exists; runtime case unrun. |
| RT-10 BCA reconnects after disconnect | ENVIRONMENT LIMITATION | Directory reconnect unit evidence exists; runtime socket reconnect unrun. |
| RT-11 Failed admission does not reserve BCA identity | ENVIRONMENT LIMITATION | Middleware unit evidence exists; runtime retry case unrun. |
| RT-12 Existing peer sends generic message to BCA | ENVIRONMENT LIMITATION | Destination-policy unit evidence exists; runtime event/ACK unrun. |
| RT-13 BCA sends generic message to existing peer | ENVIRONMENT LIMITATION | Destination-policy unit evidence exists; runtime event/ACK unrun. |
| RT-14 Request/response/event retain v1.0 | ENVIRONMENT LIMITATION | Envelope unit/source evidence exists; runtime variants unrun. |
| RT-15 Sender mismatch yields `SENDER_MISMATCH` | ENVIRONMENT LIMITATION | Message-service unit evidence exists; runtime ACK unrun. |
| RT-16 Client server-owned metadata rejected | ENVIRONMENT LIMITATION | Strict schema/source evidence exists; runtime ACK unrun. |
| RT-17 EServer source instance assigned from connection | ENVIRONMENT LIMITATION | Message-service unit evidence exists; runtime forwarding unrun. |
| RT-18 Offline BCA returns destination-offline behavior | ENVIRONMENT LIMITATION | Destination-policy unit evidence exists; runtime ACK unrun. |
| RT-19 Rejection and ACK timeout retain delivery failure | ENVIRONMENT LIMITATION | Delivery contract/source evidence exists; runtime ACK and 5-second timeout unrun. |
| RT-20 `toInstanceId` for BCA rejected | ENVIRONMENT LIMITATION | Peer-message unit evidence exists; runtime ACK unrun. |
| RT-21 Production-only mode does not register demo transformation | ENVIRONMENT LIMITATION | Top-level flag source check and composition unit evidence; runtime start assertion unrun. |
| RT-22 Drain/shutdown remains compatible | ENVIRONMENT LIMITATION | Existing lifecycle implementation unchanged; production-mode runtime shutdown assertion unrun. |

Prior listener failures were `listen EPERM: operation not permitted 127.0.0.1` in the handshake loopback test and `listen EPERM: operation not permitted 0.0.0.0` in `peer-connections.test.ts`. The new suite was not run to reproduce these failures.

## 8. Regression and architecture verification

| Check | W04 result |
|---|---|
| `npm run typecheck` | PASS |
| `npm run build` | PASS |
| `npm run test:manifest` | PASS (51/51) |
| `git diff --check` | PASS |
| `npm run check:architecture` | NOT RUN in W04; prior attempt is ENVIRONMENT LIMITATION. |
| `npm run test:full` | NOT RUN; Full profile starts by invoking the blocked architecture check. |
| Listener-based integration/full regression | ENVIRONMENT LIMITATION / NOT RUN. |

The prior architecture command was `npm run check:architecture`; observed error: `Error: spawnSync git EPERM` from `scripts/check-architecture.ts` `discoverSourceFiles` while invoking `git ls-files` (before dependency-edge analysis). The environment condition is unchanged, so the command was not repeated. `scripts/run-test-profile.mjs` confirms Full begins with architecture, then typecheck/build, backend `npm test -- --test-concurrency=1`, and playground tests. Full regression is therefore not claimed.

Source ownership review confirms CDC, EServer multi-instance, SPA/AA identity, task/resource workflows, persistence/recovery/locks, and app lifecycle implementations were not refactored. Focused tests exercised directory, peer service/routing, configuration, handshake middleware and selected CDC/application compatibility. Presence, full workflow/persistence, startup rollback, drain and shutdown regression suites remain unverified in W04.

## 9. Commands executed and actual results

Passing commands:

```text
npm run typecheck                                      PASS
npm run build                                          PASS
npm run test:manifest                                  PASS (51 entries / 51 discovered)
git diff --check                                       PASS
node --import tsx --test --test-concurrency=1 tests/configuration.test.ts  PASS
node --import tsx --test --test-concurrency=1 --test-name-pattern='isolated middleware|legacy handshake rejects|peer-specific credentials|legacy peers keep|BCA stays outside|production-only admission|production admission requires|mixed admission|duplicate BCA' tests/socket-peer-gateway-handshake.test.ts  PASS
node --import tsx --test --test-concurrency=1 tests/peer-directory.test.ts tests/peer-destination-policy.test.ts tests/peer-message-service.test.ts  PASS
node --import tsx --test --test-concurrency=1 --test-name-pattern='Cdc connector exists only|duplicate route IDs|blank Cdc UDID' tests/application-surface-compatibility.test.ts  PASS
```

Not executed under the unchanged environment:

```text
npm run check:architecture
npm run test:full
node --import tsx --test --test-concurrency=1 tests/bca-production-admission.test.ts
```

The exact prior architecture/listener errors and reasons are recorded above. No test manifest update beyond registering the new test was needed; manifest validation was run after that change.

## 10. AC-01–AC-12 acceptance matrix

| Criterion | Status | Supporting evidence |
|---|---|---|
| AC-01 BCA uses `/peers` | ENVIRONMENT LIMITATION | Source/middleware use the shared namespace; actual connection not run (RT-02). |
| AC-02 Identity is `bca` | PASS | Contract/schema and directory unit tests. |
| AC-03 Duplicate BCA connections rejected | PASS (unit) | Directory duplicate test; runtime RT-09 pending. |
| AC-04 Invalid credentials rejected | PASS (unit) | W02/W03 config and middleware tests. |
| AC-05 Shared key cannot bypass peer key | PASS (unit) | Specific-before-shared middleware cases. |
| AC-06 Existing peer delivers generic message to BCA | ENVIRONMENT LIMITATION | Destination-policy unit test passes; actual Socket.IO delivery pending RT-12. |
| AC-07 BCA delivers generic message to existing peer | ENVIRONMENT LIMITATION | BCA-originated policy unit test passes; actual Socket.IO delivery pending RT-13. |
| AC-08 Sender verification and trusted identity propagation | PASS (unit) | Message-service sender/source metadata tests; RT-15/17 remain runtime-pending. |
| AC-09 Production admission with test mode disabled | PASS (unit) | Production config, app composition and middleware tests; actual start/connect pending RT-01/02. |
| AC-10 Existing communication/delivery/lifecycle compatibility | SOURCE-CONFIRMED | Focused peer/config/selected compatibility tests pass; full/runtime suites pending. |
| AC-11 No BCA business logic in AS | PASS (source review) | No BCA business handlers, transforms or persistence added. |
| AC-12 Integration knowledge updated after verification | PASS | Feature doc, Socket.IO inventory, project checkpoint, test manifest and this report. |

## 11. D10-G01 and D10-G02 assessment

- **D10-G01 — Trusted originator identity: NOT RESOLVED.** W02 authenticates logical peer IDs where peer-specific credentials are configured. Legacy identities without individual keys still share trust; EServer's logical key does not authenticate each instance; CDC trust depends on its external endpoint and contract. Actual connected-identity behavior remains runtime-unverified. Do not claim strong originator or instance-level authentication.
- **D10-G02 — BCA peer registration, routing and delivery: IMPLEMENTED AT SOURCE/UNIT LEVEL, NOT RESOLVED.** Production admission, BCA single-instance directory semantics and generic destination policy are implemented and unit-tested. Actual BCA Socket.IO connect, bidirectional `peer:message`, ACK/error behavior, disconnect and reconnect remain unverified. External BCA client compatibility and BCA end-to-end business behavior are not established.

AS implementation readiness is stronger than W03; AS runtime verification remains incomplete. External client compatibility, BCA end-to-end readiness and deployment security are separate conditions.

## 12. Security limitations

- Legacy peers without peer-specific credentials do not have strong identity isolation.
- EServer's peer-specific key authenticates logical `eserver`, not the truth of each claimed `instanceId`.
- A peer-specific key must be provisioned and protected across AS and its peer; configuration errors avoid printing values, but deployment secret storage remains external.
- CDC origin trust relies on CDC endpoint guarantees. AS-to-BCA transport protection is a deployment condition.
- BCA browser-domain authorization and business payload decisions remain BCA responsibilities.
- No credentials are added to envelope, ACK or normal peer logging paths; the handshake emits generic auth errors.

## 13. Outstanding verification debts

- Run the new RT integration suite on a host where ephemeral loopback listeners are permitted.
- Run architecture analysis where Node can spawn `git ls-files` (`spawnSync git EPERM` previously stopped analysis).
- Run `npm run test:full` after architecture succeeds; it includes backend and playground suites.
- Verify presence snapshots, full workflow/persistence/recovery/writer-lock behavior, startup rollback, drain and shutdown under the accepted full profile.
- Confirm external BCA client's handshake identity schema and message compatibility; no external repository was changed or tested.
- Keep D10-G01 and D10-G02 open until evidence supports separate dispositions.

## 14. Exact manual verification commands

Run from the repository root with Node `v22.23.5` and local dependencies installed:

```bash
npm run check:architecture
npm run test:full
```

Full includes the architecture check, typecheck, build, serial backend tests and playground tests. For isolated BCA runtime evidence (also included in Full after manifest validation):

```bash
node --import tsx --test --test-concurrency=1 tests/bca-production-admission.test.ts
```

The integration test uses only local ephemeral listeners, temporary task/selection directories and clearly local placeholder keys. Do not replace its runtime results with middleware or destination-policy unit evidence.

## 15. Canonical knowledge updates

- `docs/features/AS_BCA_PEER_INTEGRATION.md` now records W04 disposition, AC evidence and open D10 gaps.
- `docs/architecture/SOCKET_IO_HOSTS_NAMESPACES_EVENTS_INVENTORY.md` has a current AS-BCA overlay, handshake/message examples, admission/auth rules and runtime evidence limits. Its older source checkpoint remains historical provenance.
- `docs/architecture/PROJECT_STATE.md` links the W04 status and report.
- `docs/testing/R7_7_TEST_MANIFEST.json` includes the new RT integration suite.
- No external/BCA architecture document or unrelated historical report was modified.

## 16. Recommended feature disposition and next action

**IMPLEMENTED — VERIFICATION PENDING.** Run the exact architecture, Full profile and targeted BCA integration commands above in a normal local terminal with loopback and child-process execution available. Review actual RT-01–RT-22 results, then update this report and AC/D10 assessments. Do not claim full feature or external BCA integration closure from source review and unit tests alone.
