# SRD.1 — SQLite Removal Implementation Plan

**Repository:** AS (`base-aa-backend`)
**Planning baseline:** `main` at `fae1bd275c07336f725d81e1ab27fb7bf5ae621e`
**Recommendation:** **CONDITIONAL** — complete enough for owner review, with external compatibility and staged verification prerequisites unresolved.
**Execution state:** Planning only. No implementation, tests, build, install, packaging, startup, network access, database access or governance edits were performed.

## 1. Baseline, scope and evidence limits

| Item | Finding |
|---|---|
| Branch / HEAD | `main`; HEAD exactly matches expected development baseline `fae1bd275c07336f725d81e1ab27fb7bf5ae621e`. The prior discovery commit `099f75a0fe273af3755925519b9d2df0799c3d13` is its ancestor. |
| Local status | Only untracked `prompts/SRD_1_IMPLEMENTATION_PLANNING_CODEX_PROMPT.md` was present at task start. No staged or modified paths. |
| Baseline delta since SRD.0 | SRD.0 report was committed. Commit range includes task message discriminants updated to `automation.task.request` and `automation.task.result` in M05/M12, matching tests, playground fixtures and current flow/Socket.IO docs; M13 storage edit is formatting-only; remaining committed edits include related records/reports/prompts/docs/tests. |
| Retained behavior at baseline | M05 dispatch (`peer-gateway.ts:59-64`) and M12 validation (`task-workflow.ts:67-71,127-132`) accept the `automation.task.*` types. Tests use those values. Preserve them as baseline behavior; do not restore `demo.task.*`. Durable task keys, task JSON and outbox format show no change attributable to that wire rename in the inspected diff. |
| Compatibility uncertainty | Older CDC/EServer peers may still send or expect `demo.task.*`; mixed-version compatibility and migration of pre-existing outbox records were not tested. Do not rename or migrate durable records in SQLite work. |
| Inputs | `AGENTS.md`, `docs/architecture/PROJECT_STATE.md`, committed `SRD_0_ARCHITECTURE_IMPACT_DISCOVERY_REPORT.md`, SRD.0 prompt/handoff, SRD.1 prompt, and targeted current source/test/policy/manifest reads. |
| Limits | Local source inspection only. No credentials, deployed state, legacy SQLite files, WAL/SHM, remote consumer inventory or ARM repository/runtime inspection. Test success and external compatibility at this baseline are unverified. |

The expected baseline contains no unrelated local dirty changes. The supplied prompt is preserved and is not counted as a task-created change.

## 2. Binding decisions and cross-cutting acceptance

| IDs | Planning interpretation |
|---|---|
| SR-001, SR-002 | Remove SQLite and only M14–M17 persistence/capabilities. Do not make AS stateless. |
| SRG-01, SRG-02, SRG-03 | Remove M14 Generic Session, M15 Process Usage, M16 AA Catalog, their models, contracts/adapters, exports, app handles and routes. |
| SR-003 | Remove M17 SQLite infrastructure; do not repurpose M17 or introduce another DB/persistence abstraction. |
| SR-004 | Preserve M12/M13 storage and shared atomic JSON/outbox helper behavior, format, locations, locks, ACK/delivery/retry/dedupe/recovery and lifecycle. Keep M12/M13 TBD and M02 extraction deferred. |
| SR-005 | Retire M14–M17 IDs without renumbering/reuse; retain all other IDs; next new module ID is M19. |
| SR-006 | Never access, migrate, archive, create, truncate or delete existing DB/WAL/SHM data. No deployed config changes. |
| SR-007 | Remove eleven REST routes and SQLite-specific application/repository contracts. Preserve authentication ordering; configured invalid/missing API key remains 401; successful auth followed by removed route is ordinary unmatched handling, expected 404. No compatibility handlers. |
| SR-008 | Remove SQLite config keys, direct/transitive deps and lock entries, preflight and SQLite-only packaging/test/CI assumptions. No legacy warnings or aliases. Preserve general tooling. |
| SR-009 | Comprehensive future verification per RV-01–08 and V01–06; never weaken retained assertions or claim unrun checks passed. |

Unrelated retained contracts to preserve and test where affected: `/health`; `/api/messages`; Socket.IO `/session` and `/worker` namespaces; feature-gated `/peers`; CDC root `/ws` registration/session protocol; peer identity/auth; M12/M13 `automation.task.*` workflow payloads and durable state; all other channel/event/ACK semantics.

## 3. File/symbol impact and dependency order

Disposition is a planning category, not an implementation patch. File references are relative to repo root; line references are at planning baseline.

| Order / path | Symbols / current dependency (line evidence) | Planned change | Protected behavior / risk |
|---|---|---|---|
| 1.1 `src/config/configuration.ts` | `ResolvedConfiguration.application.dbPath`, `.enableSqlite`; `DB_PATH`, `ENABLE_SQLITE` at 6-18, 42-45 | Remove fields and reads; keep PORT/HOST/API/CDC/peer/shutdown values and exact validation. | M01 remains M01. No warnings/aliases for ignored legacy environment values. |
| 1.2 `src/modules/session/{contracts.ts,session.ts}` | Session model/port and `SqliteSessionRepository`; adapter re-exports types at `session.ts:4-13` | Remove module files and any imports/tests/tooling refs. | This is M14 Generic Session only; keep M04 CDC session and Socket.IO `/session`. |
| 1.3 `src/modules/process-usage/{contracts.ts,process-usage.ts}` | DTO/port/repo at `process-usage.ts:4-17` | Remove M15 files and refs. | Do not replace with M18 diagnostics or process monitoring. |
| 1.4 `src/modules/aa-catalog/{contracts.ts,sqlite-catalog.ts}` | DTOs, six readers, five upserts (`sqlite-catalog.ts:39-63`) | Remove M16 files, DTO/export/caller refs. | `AaTask` is M16 catalog data; M12 task workflow is distinct and retained. |
| 1.5 `src/infrastructure/database/{sqlite.ts,persistence.ts}` | `openDatabase`, schema/pragmas and `openPersistence` close owner | Remove M17 files and all active references. | Shared `src/shared/persistence/{atomic-json-record-store.ts,reliable-outbox-runner.ts}` are retained support, not M17 removal targets. |
| 2 `src/infrastructure/http/http-api-router.ts` | `sessions`, `usage`, `catalog` capabilities; removed endpoints lines 30-56; retained `/messages` lines 58-62 | Remove retired imports/interfaces/schema/routes and catalog router mounting. | Keep `/api/messages`, auth middleware placement, admission and its validation/status/error behavior. |
| 2 `src/infrastructure/http/aa-catalog-router.ts` | Six catalog GET routes lines 6-47 | Remove file and checker mapping. | Ordinary unmatched handling after auth. |
| 2 `src/infrastructure/http/http-server.ts` | retired imports/dependencies and middleware-router composition lines 2-28 | Remove retired dependency fields and pass only retained auth/sender/admission capabilities. | Preserve JSON parsing, `/health`, API auth before router, error handler and M07 HTTP outbound adapter. |
| 2 `src/infrastructure/http/http-middleware.ts` | `createApiAccessMiddleware(apiKey, sqliteEnabled)` lines 21-27 | Drop SQLite parameter/path checks and `SQLITE_DISABLED`; preserve API key auth. | 401 remains first when key configured and incorrect/missing; authenticated removed route reaches normal not-found. |
| 2 `src/app/create-app.ts` | SQLite imports, `ApplicationInstance` handles, `ApplicationConfig` fields/overloads and acquisition at 6-9, 24-45, 56-80, 100-101 | Remove DB acquisition, repos/handles and SQLite overloads; simplify one application signature/config; adapt rollback/cleanup. | M02 stays composition root. Preserve one-shot listen/close, readiness, admission/drain, CDC/socket resources, app-local transform registry, construction cleanup, startup rollback, root cause and independent aggregated cleanup. Avoid M05 extraction. |
| 2 lifecycle tests/fixtures | M02 startup/shutdown and rollback assertions; see §5 | Remove DB-specific fake resource; preserve peer runner/transport/HTTP cleanup ordering and all active-work settlement assertions. | `application-startup-rollback.test.ts:108-138` currently asserts SQLite closes after other deps; replace resource-specific assertion while keeping peer settles before remaining dependent resources close. |
| 3 `scripts/check-architecture.ts` | Explicit M14–M17 mapping lines 51-54; M01/M02/M07/M12/M13 and Support lines 22-63 | Remove only retired mappings and keep source discovery/rules intact. | Checker must still reject unmapped files, prohibited edges, unresolved imports and cycles; IDs are retired, not recycled. |
| 3 root manifests | `package.json:5-7`; lock direct deps near lines 15-28 and addon entries near 478/637 | Remove `better-sqlite3`, `@types/better-sqlite3` and unused transitive lock graph through approved lock update. | Keep Node engines and Express/Socket.IO/Zod/TS tools. No package installation in planning. |
| 3 `scripts/sqlite-preflight.mjs`, `scripts/run-test-profile.mjs` | Native loader; profile preflight lines 19-35 | Remove native preflight script and invocation/metadata references. | Preserve Node 22.23.5 integration/full baseline, architecture/typecheck/build, selected suites and playground. |
| 3 `scripts/package-for-arm.sh` | Copies root manifest, strips optional addon, regenerates lock lines 109-135 | Remove SQLite-specific manifest exclusion/lock regeneration only if normal copied lock is valid; otherwise retain generic lock generation without SQLite branching. | Keep AS and peer package capability. ARM managed startup is separate V06 proof; no ARM repo/runtime availability evidence. |
| 4 test manifest/inventory + selected test files | `R7_7_TEST_MANIFEST.json`, `R7_7_TEST_INVENTORY.json`; see §5 | Remove retired-only test rows/files, adapt mixed rows and responsibility/profile/native metadata. | Keep `npm test` serial behavior and all retained assertions; preserve `unknown` governance and checker fixture coverage. |
| 4 active architecture docs/config/API docs | §6 matrix | Add explicit scoped supersession, retire IDs only after code is removed, correct ownership wording and describe remaining routes/config. | Historical reports remain unchanged; no blanket history rewrite or debt closure. |

### Public contracts to remove

- `ApplicationInstance.sessions`, `.usage`, `.catalog`; concrete and optional SQLite-specific `createApplication()` overloads; `ApplicationConfig.dbPath`/`enableSqlite`; resolved config members.
- M14/M15 adapter-path repository/type re-exports; M16 DTO, repository and upsert surface; `openDatabase`/`openPersistence` exports.
- `HttpApplicationDependencies`/`HttpApiCapabilities` retired members, `sqliteEnabled`, `SQLITE_DISABLED`, and route schemas.
- Config keys `DB_PATH`, `ENABLE_SQLITE`; `enableSqlite`, `dbPath`; package runtime/development native deps and all SQLite-only profile/preflight requirements.

### Eleven removed HTTP routes

| Method | Path | Owner |
|---|---|---|
| GET | `/api/sessions` | M14 |
| GET | `/api/sessions/:id` | M14 |
| POST | `/api/sessions` | M14 |
| GET | `/api/process-usage` | M15 |
| POST | `/api/process-usage` | M15 |
| GET | `/api/aa` | M16 |
| GET | `/api/browser/all` | M16 |
| GET | `/api/browser/:id` | M16 |
| GET | `/api/extension/:id` | M16 |
| GET | `/api/extension/:id/activities` | M16 |
| GET | `/api/extension/:id/tasks` | M16 |

Do not remove `/health`, `/api/messages`, Socket.IO `/session`, `/worker` or feature-gated `/peers`. `session` is also a generic message channel, not the M14 route/model.

### Dependency sequence

M01 config shape and M14–M17 domain/adapter removal are source prerequisites for M02 composition and M07 router signatures. M02 and M07 must land coherently with tests/type fixtures; do not leave an intermediate commit that cannot compile. Checker mappings must be updated in that same coherent source checkpoint so removed tracked source no longer appears as missing ownership. Dependency/tooling clean-up follows coherent runtime removal. Governance supersession follows the accepted implementation and must not describe IDs as already retired before code removal.

## 4. Ordered implementation checkpoints

All commands below are future commands, not executed in SRD.1. Stop conditions are fail-closed. For every checkpoint, record HEAD, dirty paths, changed assertions and exact command results before proceeding.

### SRD.2.A — Baseline characterization and case ledger

- **Prerequisite:** owner authorizes implementation checkpoint; Node `v22.23.5`, npm `10.9.9` verification environment identified. Confirm current baseline HEAD remains `fae1bd2…` or record a reviewed descendant.
- **Allowed:** isolated temporary test fixture preparation only, with explicit path under a new task-specific `/tmp` directory; no repo source changes. Baseline logs/evidence stored locally outside tracked tree.
- **Forbidden:** production/deployed runtime, existing app data, credentials, actual DB/WAL/SHM, migration/deletion, network access, ARM mutation.
- **Future commands:** `node --version`; `npm --version`; `npm run test:manifest`; `npm run check:architecture`; `npm run typecheck`; `npm run build`; `npm test -- --test-concurrency=1`; `npm run test:fast`; `npm run test:integration`; `npm run test:full`. These profiles include redundant checks; run and record as required by SR-009 rather than assuming one subsumes another. Capture native preflight status from integration/full output and local listener permission results.
- **Expected evidence:** baseline test/manifest/profile counts; any native addon failure or `listen EPERM` labeled BLOCKED with bounded excerpts; retain full assertion mapping in §5. No PASS inferred from historical reports.
- **Rollback boundary:** no source changes; discard only newly created isolated temp fixture after recording evidence, never existing files.
- **Stop if:** wrong source baseline, environment/version mismatch, unbounded failure, unexpected modified paths or unsafe/non-isolated state path.
- **Report:** `SRD_2_A_BASELINE_CHARACTERIZATION_REPORT.md` (future; not created now).

### SRD.2.B — Coherent runtime detach: M01/M02/M07/M14–M17

- **Prerequisite:** SRD.2.A reviewed; external API compatibility risk explicitly accepted by owner; protocol contract baseline recorded; no unresolved dirty source drift.
- **Allowed files:** `src/config/configuration.ts`; `src/app/create-app.ts`; M07 HTTP server/router/middleware/catalog router; M14/M15/M16 source files; M17 SQLite files; directly affected tests in §5; `scripts/check-architecture.ts` mappings. Any additional caller file must be added to the reviewed diff ledger before edits.
- **Forbidden files:** M12/M13 stores/workflows, shared persistence helpers, M03/M04 protocol implementation, M05 gateway behavior and unrelated generic message/channel behavior, package manifests/scripts/governance docs until their later checkpoints; legacy DB/WAL/SHM and deployed configs.
- **Future focused commands:** `node --import tsx --test tests/configuration.test.ts tests/http-gateway.test.ts tests/application-lifecycle.test.ts tests/application-peer-ack-drain.test.ts tests/application-startup-rollback.test.ts tests/application-surface-compatibility.test.ts`; `node --import tsx --test tests/architecture-check.test.ts`; `npm run typecheck`; `npm run check:architecture`. These commands are plans only; ensure Node 22.23.5 and local loopback capability before running listener suites.
- **Expected evidence:** no active M14–M17 imports/handles/routes/config in source; normal 401 on configured invalid/missing auth for removed paths; authenticated path ordinary unmatched 404; `/health` and `/api/messages` preserved; feature mode, CDC connector selection, listener, failure cleanup, drain and ACK tests preserved; checker maps all retained source and preserves forbidden-edge/cycle rules.
- **Rollback boundary:** revert only this checkpoint's reviewed patch if focused gates fail; do not restore or alter existing DB files. Reverting source does not establish rollback compatibility for any deployment, which was not modified.
- **Stop if:** retained lifecycle/readiness/drain assertions cannot be preserved without out-of-scope redesign; caller evidence demands a compatibility handler; check fails, mixed test coverage is dropped, or new dependency edge/cycle appears.
- **Report:** `SRD_2_B_RUNTIME_REMOVAL_REPORT.md` (future; not created now).

### SRD.2.C — Dependency, test tooling and ARM packaging cleanup

- **Prerequisite:** SRD.2.B coherent source checkpoint reviewed.
- **Allowed files:** `package.json`, `package-lock.json`, `scripts/sqlite-preflight.mjs` removal, `scripts/run-test-profile.mjs`, `scripts/test-manifest.mjs` only if native metadata schema must change, `scripts/package-for-arm.sh`, `docs/testing/R7_7_TEST_MANIFEST.json`, and directly required tests/manifest inventory. Keep manifest schema stable if `nativeSQLite:false` is adequate; do not remove generic `filesystem`, `listener`, `process` or `timeSensitive` keys. If removing `nativeSQLite` key, update validator, tests and every row coherently rather than weakening validation.
- **Forbidden files:** production source except a documented missed active SQLite reference discovered by search and owner-reviewed; active architecture governance (checkpoint D); ARM external checkout/runtime; existing releases/data.
- **Future commands:** `npm run test:manifest`; `npm ci` in a new isolated clean checkout/worktree only after network policy is explicitly compatible with the user instruction then in force; `npm run typecheck`; `npm run build`; `npm run check:architecture`; package script only in isolated output with no ARM deployment; inspect generated package manifest/lock dependency graph and checksums. Current task bars any network and installation; this future plan does not authorize bypassing that constraint.
- **Expected evidence:** SQLite absent from active/resolved dependency graph; package remains generatable and contains needed production files; no native-only preflight; retained tests retain justified profile and environment requirements.
- **Rollback boundary:** revert only manifest/script/test metadata patch. Never restore live data or alter deployed config. Do not reuse a package version/release without separate authorization.
- **Stop if:** lock graph cannot be verified offline, clean install needs blocked network, package tool output/target is not isolated, native SQLite remains in active graph, or profile loses retained assertions.
- **Report:** `SRD_2_C_TOOLING_PACKAGING_REPORT.md` (future; not created now).

### SRD.2.D — Governance reconciliation and comprehensive closure

- **Prerequisite:** SRD.2.B/C reviewed; all gates below have evidence or explicit BLOCKED dispositions; owner accepts external consumer uncertainty.
- **Allowed files:** affected active architecture/config/API/test governance docs in §6; final `SRD_2_IMPLEMENTATION_REPORT.md`; no historical reports.
- **Forbidden files:** historical reports/prompts, production source/tests/scripts/manifests beyond accepted earlier checkpoints, external state, deployed data, network/security controls.
- **Future commands:** static negative scans; `npm run test:manifest`; `npm run check:architecture`; `npm run typecheck`; `npm run build`; `npm test -- --test-concurrency=1`; `npm run test:fast`; `npm run test:integration`; `npm run test:full`; `npm --prefix testing run test:playground`; isolated runtime and ARM package/managed-start checks per §7. Do not execute any during planning.
- **Expected evidence:** active docs show exact scoped supersessions; IDs marked retired only after implementation; no historical rewrite; complete gate table with exact versions, counts, failures, blocker reasons and no PASS for unrun work.
- **Rollback boundary:** docs can be revised in the checkpoint if inaccurate; preserve historical snapshots and previous source evidence. Stop rather than claim complete if runtime/ARM/data-safety gates are unavailable.
- **Report:** `SRD_2_IMPLEMENTATION_REPORT.md` (future; not created now).

## 5. Assertion-level test case ledger

Classification: **REMOVE** = only retired behavior; **ADAPT** = remove obsolete setup/assertions but preserve the named retained behaviors; **PRESERVE** = retained responsibility; **INVESTIGATE** = classification/requirement must be resolved by source-level assertion mapping before edits. Profile membership is current manifest membership; do not infer it from a filename. Current profile counts from manifest data are fast 11, integration 17, full 56 entries; selected counts include separate runner types. No test counts represent future PASS.

| Test path / named assertion | Current responsibility/profile evidence | Class and planned assertion disposition |
|---|---|---|
| `tests/session-repository.test.ts`: `neutral session repository contract accepts a fake implementation`; `legacy session module re-exports...`; `SQLite session repository...`; `SQLite sessions remain...`; `application instances own isolated session repositories...` | Full; M14/M17, native SQLite and filesystem (`manifest` around 1049-1066) | REMOVE all five: their sole behavior is retired contract/adapter/data. No substitute M14 behavior tests. Confirm no unrelated cleanup assertion is embedded. |
| `tests/process-usage-repository.test.ts`: neutral fake/legacy identity; SQLite order/filter/constraints; direct ID spread; reopen; per-app isolation | Full; M15/M17, native SQLite/filesystem (781-798) | REMOVE all six, including direct-vs-HTTP mismatch; no remaining consumer for repository semantics. Preserve general global HTTP 500 in applicable retained router behavior only if still exercised by another retained route. |
| `tests/aa-catalog.test.ts`: five catalog GET/DTO tests | Full; M16/M17, native/listener (137-155) | REMOVE all catalog REST behavior assertions and app fixture. No M16 DTO replacement. |
| `tests/aa-catalog-boundary.test.ts`: neutral port fake; SQLite query/upsert/reopen; route wrappers/order/parent; absent route/SQLite auth matrix; app handles; HTTP 500 | Integration + full, mixed M07/M16/M17, listener/native/filesystem (115-135) | REMOVE port/adapter/upsert/reopen and catalog-route-specific assertions. ADAPT auth matrix into all eleven removed paths: invalid/missing configured key → 401; valid key → unmatched route 404. ADAPT generic HTTP 500 only if another remaining route can still trigger it; otherwise classify as tied solely to removed catalog and remove. Preserve fixture cleanup/server close. |
| `tests/session-http-api.test.ts`: list/get/create validation; optional repository empty response | Integration + full, M07/M14/M17, listener (1027-1047) | REMOVE route parsing/CRUD and absent-port 200/201 tests. Add those paths to shared or focused removal-route/auth assertions; preserve helper cleanup. |
| `tests/process-usage-http-api.test.ts`: GET filter/coercion; POST strict validation; absent port; repository exceptions | Integration + full, M07/M15/M17, listener; native flag false (759-779) | REMOVE usage-specific parsing/validation/repository behavior and absent-port matrix. ADAPT exceptions assertion only if retained `/api/messages` or another handler can exercise equivalent global error mapping; avoid a contrived compatibility layer. |
| `tests/http-gateway.test.ts`: `health is public and API authentication precedes SQLite availability`; `message validation and response remain available...` | Integration + full, M07, listener; native false (522-542) | ADAPT first assertion: preserve public health 200; invalid/missing key on removed URL 401; valid key on same URL ordinary 404 (no `SQLITE_DISABLED`). PRESERVE full `/api/messages` invalid 400, valid 202 response and sender input assertions. |
| `tests/configuration.test.ts`: standalone defaults/SQLite mode; environment overrides; PORT/HOST; shutdown; CDC exact flag; cross-boundary CDC types | Fast + full M01 (343-361) | ADAPT SQLite fields/env checks out. PRESERVE defaults/overrides for PORT/HOST, API, CDC, VM info, `ENABLE_TEST_PEERS`, shutdown; preserve CDC contract compatibility and HOST validation. Replace exact-flag loop with feature flag only, not a silent alias test. |
| `tests/application-surface-compatibility.test.ts`: SQLite overload/handles; CDC selection; duplicate route/database reopen; CDC validation; example registration; peer-mode mismatch; listen/close; resolved config | Full mixed M02/M05/M07/M08/M14–M16, listener/native (281-304) | ADAPT remove compile-time repo handles/overloads, test-only native Database import/reopen and SQLite config values. PRESERVE duplicate-route constructor error independent of DB; construction rollback/connector cleanup; CDC exists only with peers+config; top-level vs nested test-peer modes; registration ordering; `/peers` connection; ephemeral bound port/close; resolved config and close-only input. |
| `tests/application-lifecycle.test.ts`: one-shot listen/close; close-before-listen; EADDRINUSE locks; close during recovery; same-dir runner lock; drain/health/HTTP; deadline | Integration + full, M02/M05/M12/M13/M17; native flag true (204-228) | ADAPT all app configs to remove `dbPath`/`enableSqlite`. Remove process-usage 503 check from drain scenario; retain 503 for admitted `/api/messages` only if directly under drain. PRESERVE lock, startup, readiness/listener, health, M09 in-flight settlement and deadline assertions. Correct manifest native flag after proving no native import. |
| `tests/application-peer-ack-drain.test.ts`: peer ingress/outbound ACK settle before cleanup; new ingress rejected | Integration + full, M02/M05/M12/M13/M17, listener/native (230-254) | ADAPT app config/native flag only. PRESERVE exact peer ACK and drain/cleanup ordering. |
| `tests/application-startup-rollback.test.ts`: activation failure cleanup; post-bind rollback; timeout keeps failed-state close pending | Integration + full M02/M05/M12/M13; native false (256-279) | ADAPT second test's synthetic `sqliteClosed` assertions/variable to express remaining resource cleanup only. PRESERVE peer settles, roots fenced, HTTP held until admitted operation settles, root startup error, timeout and delayed close behavior. |
| `tests/integration.test.ts`: HTTP session/process persistence; HTTP/socket routing and fan-out | Full; M02/M05/M07/M09/M10/M12/M13, native flag true (583-605) | REMOVE session/process integration case. PRESERVE socket/message route and fan-out assertions; ensure M12/M13 persistence is asserted in dedicated durable flow tests. Correct native flag after fixture audit. |
| `tests/task-workflow.test.ts`: named F08/F09 envelope, ACK, dedupe, target capture, retry/forwarding/history cases | Full M05/M10/M12; native false (1197-1217) | PRESERVE all 18 listed tests and the `automation.task.request/result` baseline values. No data format/key rename. |
| `tests/task-received-routing.test.ts`: CDC→AS persistence/delivery/ACK; offline EServer; F09 return | Integration + full; M05/M10/M12 and likely M17 metadata (1171-1195) | PRESERVE all route/ACK/recovery assertions and automation type discriminants. Remove only obsolete DB fixture/config; correct `nativeSQLite` metadata after checking full source. |
| `tests/f09-task-result-receipt.test.ts`, `tests/cdc-aa-task-roundtrip.test.ts`, `tests/application-peer-ack-drain.test.ts` | Full (F09 is full; CDC roundtrip per manifest around 801); M12 and retained CDC/peer flow | PRESERVE durable task result, CDC peer roundtrip, ACK and `automation.task.*` messages. Drop DB-only app options and native requirement only where source confirms none. |
| `tests/reliable-outbox.test.ts`, `tests/reliable-crash-process.test.ts` | Full; M12/M13, filesystem/process requirements; some rows flag SQLite/native due to app subcase | PRESERVE all atomic publication, quarantine, retry, uncertain, no-replay, lock, lease, capacity, crash and child-process assertions. ADAPT only embedded `createApplication` options; no shared helper or outbox test removal. |
| `tests/resource-selection-persistence.test.ts`, `tests/resource-selection-store.test.ts`, `tests/resource-selection-workflow.test.ts`, `tests/resource-selection-snapshot-adapter.test.ts`, `tests/task-history-snapshot*.test.ts` | Integration/full, retained M12/M13; native flags vary | PRESERVE file receipt, status projection, snapshot and recovery assertions. ADAPT SQLite-only app options/manifest requirement where verified. Do not move/split workflows or rename legacy records. |
| `tests/peer-message-handler.test.ts`, `tests/cdc-protocol.test.ts`, `tests/cdc-session.test.ts`, socket handshake/peer tests | Fast/full/integration per manifest; M04/M05/M10 | PRESERVE dispatch precedence, ACK-gated ingress, CDC registration/reconnect/session readiness, auth and namespace behavior. Distinguish M04 session and Socket.IO `/session` from M14. Keep `automation.task.*` dispatch. |
| Other `createApplication()` callers found by `rg` | `f03-spa-routing`, peer connect/forwarding, presence, VM forwarding, selection, crash, CDC/demo, etc.; profiles vary | ADAPT only obsolete `dbPath`/`enableSqlite` constructor arguments. PRESERVE each test's named peer, feature-mode, transport, HTTP, routing, or workflow assertions. Do not bulk-rewrite protocol/payload assertions. |
| `tests/architecture-check.test.ts` | Full architecture fixture tests | PRESERVE all existing rule checks (type/runtime edge, unresolved imports, dynamic require, cycles, unmapped files/current source discovery). ADAPT/add negative fixture to ensure M14–M17 are absent/retired without weakening other rules. |
| `tests/test-manifest-validator.test.ts` and `scripts/test-manifest.mjs` | Fast/full manifest governance | ADAPT requirement schema only if nativeSQLite key is removed; retain one-row-per-discovered-file, valid responsibilities/layers/runners/profiles and fast restrictions for listener/process. |
| `testing/aa/tests/task-flow.test.cjs`, `testing/shared/task-flow.cjs` | Playground integration/full; modified at baseline for automation wire types | PRESERVE current discriminants and assertions; no SQLite dependency found. |
| Any unlisted test/import surfaced during authorized full tracked-source and test scan | Profile membership to be read from current manifest | INVESTIGATE and add row here before touching it. Negative search hits in historical docs/fixtures are not automatically active implementation. |

### Required retained assertion inventory

- Construction failure: duplicate route IDs, invalid CDC config and partial acquired socket/CDC cleanup (`application-surface-compatibility`, startup rollback).
- Readiness/start/drain: pre-bind recovery, activation after successful bind, listener actual port, one-shot lifecycle, admitted operation settlement, timeout does not claim cancellation, retryable queued work remains durable.
- Auth/order: configured API key remains ahead of unmatched-route processing; `/health` stays public; message body/parser validation order remains as current; Socket.IO namespace auth unchanged.
- Feature modes: top-level vs nested `ENABLE_TEST_PEERS`, `/peers` conditional existence, CDC connector only when both peers and config exist, example registration order and app-local registry.
- Workflow/recovery: M12/M13 ACK exactness, durable JSON/outbox format and location, dedupe keys, retries/uncertain rules, writer lock ownership, snapshots/history, F08/F09 and resource selection flows.
- Protocols: CDC `/ws` session registration/readiness/reconnect; Socket.IO `/session` and `/worker`; M05 authenticated peer IDs; preserve `automation.task.*` at this baseline.

### Native flag/profile review

At baseline manifest totals: 56 entries; fast 11, integration 17, full 56. `nativeSQLite` is false for all fast entries, true for 6 integration entries and 24 full entries. These are file-level flags, not proof each assertion imports SQLite. Specifically inspect `aa-catalog-boundary`, `aa-catalog`, lifecycle, peer drain, app compatibility, integration, F09, peer/CDC flow, crash, task history and selection rows. Remove only the nativeSQLite requirement; retain listener/filesystem/process/timeSensitive requirements based on the actual fixture. Keep profile membership unless a retired-only test file disappears or a retained assertion must be relocated. Do not move retained tests into fast merely to avoid native preflight.

## 6. Governance supersession and debt treatment

Later implementation must create one explicit current architecture decision/addendum naming the accepted SRD IDs and precise superseded clauses. Keep historical reports and decision snapshots unchanged.

| Governance source / clause | Scoped supersession required | Preserve / debt proposal (not closure) |
|---|---|---|
| `docs/architecture/ARCHITECTURE_DECISIONS.md:10-12`, ES-D04/05/06 | M14/M15 APP and M16 APP capability become retired per SRG-01/02/03; preserve ES-D06 only where unrelated. | M12/M13 stay TBD; no module renumber. |
| `R7_8_DEMO_EXTRACTION_DECISION_POLICY.md:58-90,145` | Supersede ES-D04=A/ES-D05=A retention and related routes/SQLite gates. | Retain historical approval record; do not rewrite it. |
| `ARCHITECTURE_DECISIONS.md:44-45` R7.3-D03/D04; `R7_3_COMPATIBILITY_BASELINE.md` | Supersede only M14–M16 absent-port/status/body/SQLite-disabled route matrix and M15 repository behavior. | Preserve 401-before-routing and normal errors for retained endpoints; no normalization outside removed APIs. |
| `ARCHITECTURE_DECISIONS.md:64`, `R7_5_RELIABILITY_POLICY.md:148-149` R7.5-D06 | Supersede M16 catalog persistence/DTO/relationship preservation only. | Retain R7.5 P01–P06, D01–D05 including M09 partial fan-out, M12/M13 data/recovery guarantees. TD12 disposition requires separate debt update decision; do not claim schema/data migration. |
| `R7_6_LIFECYCLE_POLICY.md:19,23,35,57`; `docs/operations/R7_6_LIFECYCLE.md` | Remove SQLite readiness/mode, disabled-route mapping, SQLite-last cleanup and M17 caller reference. | Preserve internal readiness, auth priority, admission cutoff, single deadline, drain, writer ownership and dependency-safe aggregated cleanup for remaining resources. |
| `R7_7_TEST_ARCHITECTURE_POLICY.md:9,45-61`; R7.7 manifest/inventory | Replace native SQLite baseline preflight only; remove retired responsibility IDs after code removal. | Keep Node 22.23.5, serial/full/playground/profile rules and `unknown` rows; preserve all retained test assertions. |
| `R8_0_ARCHITECTURE_OWNER_DECISION_POLICY.md:13,49,63`; R8 roadmap/reconciliation | Explicitly supersede M14/M15 APP retention and native SQLite target assumptions only insofar as they govern this accepted removal. | R8-D05 pending/conflict authority must be reviewed by owner; do not silently treat this plan as rewriting R8 decisions. No blanket R8 scope/debt change. |
| `DEPENDENCY_INVENTORY.md:26-29,47-48,59,70,78-90,102,105` | Update active ownership/edges/overloads after code removal and mark previous M02 API audit superseded. | Preserve M01/M02/M07/M12/M13 rules, M05 composition, checker constraints; external consumer unknown remains. |
| `MODULE_BOUNDARIES.md:22-29` | Retire M14–M17 rows after implementation; remove M07 retired ports and correct the line saying “M17 file stores enforce” locks. | Source ownership: M12/M13 stores and shared helper own file persistence; do not move them. |
| `R7_10_A_ARCHITECTURE_SCOPE_RESPONSIBILITY_MATRIX.md:20-22,36,41-46`; `R7_10_C_ARCHITECTURE_SCOPE_DECISION_POLICY.md:9,93` | Add scoped supersession for M14–M17 and relevant external API assumptions, resolving conflicting “keep APP” claims only for these accepted decisions. | M12/M13 remain TBD; M02 extraction deferred; no broad scope reclassification. |
| `TECHNICAL_DEBT.md` TD08, TD12, TD16, TD18, TD20; TD14 references M17 | Propose disposition after implementation; no debt closure implied by feature completion. | TD08: removed M15 behavior no longer maintained, but status needs recorded supersession. TD12/20: catalog behavior retired, not optimized/migrated. TD16: remove only statement M14/M15 are independent of peer gate; retain remaining peer-mode uncertainty. TD18: native-addon compatibility row may be superseded/closed only with evidence and owner decision; no Node compatibility claim. TD14: reword resource set only in active debt text, retain M02 drain risk/gates. |

R6.4 choices and application surface evidence: supersede only the session/process/catalog/SQLite functionality and route preservation clauses (R6.4.C/D/E reports remain historical). Keep generic M02 composition, no broad extraction, no speculative framework, feature-mode behavior and retained external integration contracts.

## 7. Verification plan — all NOT RUN

Exact current commands from root manifest/scripts:

```text
npm run test:manifest
npm run check:architecture
npm run typecheck
npm run build
npm test -- --test-concurrency=1
npm run test:fast
npm run test:integration
npm run test:full
npm --prefix testing run test:playground
```

The future environment should be Node `v22.23.5`, npm `10.9.9` for baseline comparisons; integration/full profile scripts enforce Node `v22.23.5` (`scripts/run-test-profile.mjs:23-35`). Clean install/package verification must use a fresh isolated worktree/package output and only proceed if permitted network/cache prerequisites exist at that future phase. This plan does not authorize network use. If installation needs network and the governing task still bars it, report BLOCKED; do not use an alternate fetch path. If listener tests fail with `listen EPERM`, mark those checks BLOCKED under the authorized environment policy; do not alter tests or bypass restrictions.

| Gate | Planned method and evidence | State now |
|---|---|---|
| RV-01 | Clean isolated install; inspect active root manifest and resolved lock graph for `better-sqlite3`, its type package and transitive addon remnants. | NOT RUN |
| RV-02 | Tracked active-source negative scan for M14–M17 files/imports/mappings; distinguish historical docs and negative fixtures. Run architecture checker. | NOT RUN |
| RV-03 | Local loopback matrix for all 11 routes: unauthenticated/wrong configured key → 401; valid key → ordinary unmatched 404. Test route verbs and path edge cases, and ensure `/health`/`/api/messages` unaffected. | NOT RUN |
| RV-04 | Typecheck compile-surface tests/negative source scan for removed app properties, overloads, repository exports and direct DB API. | NOT RUN |
| RV-05 | Configuration tests and static scan: `DB_PATH`, `ENABLE_SQLITE`, `dbPath`, `enableSqlite`, `SQLITE_DISABLED` absent as active behavior; remaining config defaults/validation preserved. | NOT RUN |
| RV-06 | Manifest/profile review, test-manifest validator, script scan, isolated AS package generation; verify no SQLite preflight/exclusion and non-SQLite tests/packages remain. | NOT RUN |
| RV-07 | Clean isolated `npm ci`, `npm run typecheck`, `npm run build`, startup against isolated empty M12/M13 dirs; no DB path supplied/created. Capture exact environment/logs. | NOT RUN |
| RV-08 | Use a newly generated disposable SQLite fixture only if needed to test absence of application access: record hashes before/after for fixture DB/WAL/SHM; isolate it outside existing data. Static review must show no open/create/delete path. Never inspect deployed/legacy files. | NOT RUN |
| V01 | Source/config/package/test negative scans and contract surface checks, excluding historical records and intentional negative fixture strings. | NOT RUN |
| V02 | `npm run check:architecture`; inspect retained mappings, no unmapped source, preserved existing cycles/rules and retired-ID gap. | NOT RUN |
| V03 | Clean isolated install/typecheck/build/startup with exact Node/npm and no native addon. | NOT RUN |
| V04 | Fast/integration/full profiles; `npm test -- --test-concurrency=1`; playground tests. Compare test registrations and assertion ledger; no test-count target. | NOT RUN |
| V05 | Local isolated loopback only: CDC registration/session readiness; peer identity/auth; `/session`, `/worker`, `/peers`; health/HTTP messaging; fan-out; ACK/delivery; transform; M12/M13 persistence/recovery; diagnostics/shutdown. Preserve `automation.task.*`. | NOT RUN |
| V06 | Generate AS ARM package in isolated output, inspect archive/manifest/dependencies, then managed startup only in separately approved isolated ARM environment with fresh state and no deployed releases modified. Package generation alone is not managed-start PASS. | NOT RUN |

### Retained behavior acceptance matrix

| Area | Acceptance evidence required |
|---|---|
| HTTP/auth | `/health` remains public 200; configured auth retains 401 precedence; all removed paths with successful auth are ordinary unmatched; `/api/messages` validation and 202 sender response retain current behavior. |
| Socket/CDC | `/session`, `/worker`, `/peers` presence/feature mode, auth, CDC `/ws` registration/reconnect and ACK remain intact. |
| M12/M13 persistence | Existing task/selection formats/locations untouched; recovery, locking, exact ACK, dedupe, retry/uncertain, snapshots and graceful shutdown retain current assertions. |
| Lifecycle | No DB acquisition/close remains; construction/startup failure still cleans acquired resources, drain waits admitted work and active runners, failure aggregation/root cause remains, timeout does not claim cancellation. |
| Protocol baseline | `automation.task.request/result` accepted and emitted according to current committed tests/docs. Mixed-version compatibility with older names is a separate open question; no dual alias is added without decision. |
| Data isolation | No existing DB file or deployed config touched; fixture hashes provide only bounded local evidence, not rollback proof. |

## 8. Risk and blocker register

| ID | Risk / blocker | Required disposition before affected work |
|---|---|---|
| P-01 | R8/current architecture documents conflict with accepted SRD decisions. | Owner accepts explicit scoped supersession record; do not defer indefinitely or silently overwrite prior decisions. |
| P-02 | External API/app-handle/package consumers unknown; removed routes are intentional breaking changes. | Owner confirms consumer review/communication boundary before SRD.2.B. Do not infer no external callers. |
| P-03 | `automation.task.*` rename may be incompatible with old CDC/EServer versions; local pass status unknown. | Preserve exact baseline; owner decides whether mixed-version compatibility needs a separate protocol task. No migration in SQLite work. |
| P-04 | Existing M12/M13 durable records and locks not inspected. | Keep them opaque and untouched; verify with new isolated fixtures only. Existing durable record compatibility with code baseline is unverified. |
| P-05 | ARM repo/runtime and isolated verification target unknown at this baseline. | V06 remains BLOCKED until an authorized isolated target/tooling owner supplies prerequisites. Never substitute archive generation for managed startup. |
| P-06 | Clean install may require network/cache, prohibited by the current task. | Future phase must respect that phase’s explicit network constraints; if unavailable, mark RV-01/RV-07 and related gates BLOCKED. |
| P-07 | Loopback listener permission/environment feasibility untested. | Future local listener tests; if sandbox reports EPERM, report BLOCKED and use only approved execution path. |
| P-08 | Test manifest currently treats many retained tests as nativeSQLite-dependent; file flags may combine removed setup with retained behavior. | Assertion-level audit before changing metadata; keep listener/filesystem/process requirements. |
| P-09 | Current active docs describe M17 as file-store lock owner in one sentence. | Correct source ownership in active docs: M12/M13 stores/shared helper own file records/locks; preserve location/code. |
| P-10 | `application-startup-rollback.test.ts` encodes SQLite-last close. | Replace only DB-specific mock/assertions; retain settlement, fencing, cleanup order and timeout coverage. |

## 9. Readiness, authorization gate and closure

Planning completeness: file dependencies, removed public contracts, 11 routes, assertion ledger, checkpoint sequence, governance clauses and future gates are mapped from current local evidence. The plan is **CONDITIONAL** for owner review because external breaking-change acceptance and conflicting R8/active decisions need explicit acknowledgment, while ARM/runtime/install prerequisites and baseline verification are unproven.

No implementation follows automatically. SRD.2 requires separate explicit owner authorization after review of this report and confirmation of the compatibility boundary. No new implementation Codex prompt is created in this phase.

Final read-only status at report closure: expected pre-existing untracked SRD.1 prompt plus this new untracked report; no tracked paths modified. HEAD remains `fae1bd275c07336f725d81e1ab27fb7bf5ae621e`. No source, test, configuration, dependency, script or architecture-governance file was changed. All test/build/runtime/package/database gates remain NOT RUN.
