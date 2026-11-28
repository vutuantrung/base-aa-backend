# SRD.2.D — Implementation Reconciliation Report

**Repository:** AS (`base-aa-backend`)
**Checkpoint:** SRD.2.D only
**Outcome:** **READY FOR SRD.3**; SRD.3 and final acceptance are not started.
**Source baseline:** `main` at `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` (unchanged HEAD; dirty cumulative B–D worktree).

## 1. Scope, authority, and source identity

This checkpoint continued the existing cumulative SRD.2.B–C tree. It reused the accepted SRD.1 plan, SRD.2.A/A.R baseline evidence, SRD.2.B implementation report, SRD.2.C cleanup report, and current source. Discovery, baseline recovery, and dependency cleanup were not repeated. The twelve accepted SR-001–SR-009/SRG-01–03 decisions, PA-01–PA-04, and SRD.2.B-D01 remain binding. D01 authorized implementation against a partial baseline; it did not waive SRD.3 or turn the baseline into PASS evidence.

| Identity item | Result |
|---|---|
| Branch / HEAD at entry and exit | `main` / `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` |
| Working tree at entry | Expected cumulative B–C tracked modifications/deletions and untracked SRD.1/B/C reports and prompts; preserved. No incompatible drift found. |
| Node / npm used | Node `v22.23.5`, npm `10.9.9` |
| Commit / push / branch change | None |
| Historical baseline limitation | Baseline full profile had stopped at architecture `spawnSync git EPERM`; backend and playground suites were not run. This limitation remains. |

### Binding decisions carried through

| Accepted decision | Reconciliation disposition |
|---|---|
| SR-001/SR-002; SRG-01/02/03 | Remove SQLite and only M14–M17 capabilities; do not make AS stateless. |
| SR-003 | Remove M17 SQLite infrastructure; introduce no replacement database/persistence abstraction. |
| SR-004 | Preserve M12/M13 file stores and shared atomic JSON/outbox behavior, formats, paths, locks, ACK/delivery/retry/dedupe/recovery/lifecycle. M12/M13 remain TBD; M02 extraction remains deferred. |
| SR-005 | Retire M14–M17 without renumbering/reuse; M18 unchanged; next available ID M19. |
| SR-006 | No DB/WAL/SHM access, migration, archive, creation, truncation or deletion; no deployed config changes. |
| SR-007 | Remove eleven REST routes and SQLite-specific application/repository contracts; preserve API auth order (configured missing/wrong key 401; valid key reaches ordinary unmatched 404). No compatibility handlers. |
| SR-008 | Remove SQLite config/dependencies/tooling/preflight/native test assumptions; preserve generic tooling and peer packaging. |
| SR-009 | Keep comprehensive SRD.3 gates mandatory; do not weaken assertions or claim unrun checks. |
| PA-01 | Retain manifest/full-suite gate intent and exact Node baseline; no profile coverage inference. |
| PA-02 | B removed the runtime capability coherently; no partial runtime reattachment. |
| PA-03 | C removed active `nativeSQLite` metadata and schema without an alias. |
| PA-04 | Implementation, verification and governance closure remain separate. |

## 2. D-only implementation change

Only one implementation assertion line changed in D:

| Path | Before | After | Reason |
|---|---|---|---|
| `tests/host-binding.test.ts:22` | `createApplication({ corsOrigin: * })` | `createApplication({ corsOrigin: '*' })` | Restore the exact intended string literal and retained wildcard CORS value. |

No CORS behavior or application configuration changed. The obsolete `dbPath` and `enableSqlite` properties had already been removed in B and were not reintroduced. The source contract is `ApplicationConfig { corsOrigin: string; ... }` in `src/app/create-app.ts`.

### Syntax defect provenance

The original baseline file at `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` had `createApplication({ dbPath: ':memory:', corsOrigin: '*', enableSqlite: false })`. The C report records `corsOrigin: *` and TS1109 at this location; the B report records typecheck PASS. The retained reports do not establish whether the malformed token was introduced after B's successful typecheck, whether B's compile did not include that file, or whether the earlier PASS evidence had another provenance. No cause is inferred. The repaired current file now passes typecheck and build on the isolated current tree.

## 3. Cumulative implementation ledger (baseline → current B–C–D)

No cumulative B/C implementation changes were rewritten in D. The following ledger records the reviewed state and scope disposition.

| Area / paths | Current disposition and scope rationale |
|---|---|
| M01/M02 configuration and composition: `src/config/configuration.ts`, `src/app/create-app.ts` | Removed `DB_PATH`, `ENABLE_SQLITE`, `dbPath`, `enableSqlite`, SQLite overloads, M14–M16 public handles/acquisition/cleanup and SQLite-specific construction rollback. Kept HOST/PORT/API/CDC/peer config, one-shot lifecycle, readiness/admission, drain, CDC/socket resources, construction cleanup, startup rollback, root cause and cleanup aggregation. No new abstraction. |
| M07 HTTP: `src/infrastructure/http/http-server.ts`, `http-api-router.ts`, `http-middleware.ts`; deleted `aa-catalog-router.ts` | Removed retired route capabilities, schemas, catalog mount, SQLite-disabled response gate and status mapping. Kept JSON parser, public `/health`, auth before `/api` routing, `/api/messages`, admission/error middleware, outbound adapter and unmatched handling. |
| M14–M17 runtime files | Deleted `src/modules/session/{contracts.ts,session.ts}`, `src/modules/process-usage/{contracts.ts,process-usage.ts}`, `src/modules/aa-catalog/{contracts.ts,sqlite-catalog.ts}`, and `src/infrastructure/database/{persistence.ts,sqlite.ts}`. No replacements or aliases. |
| Architecture source ownership: `scripts/check-architecture.ts` | Removed only deleted M14–M17 and catalog-router path assignments. Discovery, unresolved import, unmapped file, edge/cycle and other rule logic remains. Checker execution itself remains environment-blocked from earlier evidence. |
| C tooling/package: `package.json`, `package-lock.json`, `scripts/sqlite-preflight.mjs`, `scripts/run-test-profile.mjs`, `scripts/test-manifest.mjs`, `scripts/package-for-arm.sh` | Removed direct native dependencies, preflight file/invocations, active `nativeSQLite` requirement and SQLite-specific AS ARM lock rewrite. Profile selection, Node gate, architecture/typecheck/build, serial backend, playground, error propagation and peer package generation remain. AS packaging copies root manifest/lock as-is. |
| Retired-only tests | Removed `tests/session-repository.test.ts`, `tests/session-http-api.test.ts`, `tests/process-usage-repository.test.ts`, `tests/process-usage-http-api.test.ts`, `tests/aa-catalog.test.ts`, and `tests/aa-catalog-boundary.test.ts`. These asserted only retired repositories/routes/catalog behavior. Their deletion is intentional, not a missing replacement for retained M12/M13 contracts. |
| Mixed tests and callers | Updated constructor fixtures/removed SQLite-only assertions in `tests/configuration.test.ts`, `application-surface-compatibility.test.ts`, `application-lifecycle.test.ts`, `application-startup-rollback.test.ts`, `http-gateway.test.ts`, and remaining `createApplication` callers. The one D syntax repair is recorded above. Detailed assertion dispositions follow. |
| Active documentation | Updated README/API design, module ownership, architecture/debt, lifecycle, test responsibility, deployment source-version boundary and affected R7.5–R8 policy notes. These are current-source corrections, not historical evidence rewrites. |
| Historical evidence/artifacts | Preserved existing untracked reports/prompts and `docs/testing/R7_7_TEST_INVENTORY.json`. The generated inventory remains the stale R7.7.A historical snapshot; repository search shows no active generator or consumer. Current live inventory is `docs/testing/R7_7_TEST_MANIFEST.json`, checked against discovery. |

No legacy DB/WAL/SHM files or existing persistent runtime data were inspected or touched. No replacement DB, compatibility handler, or SQLite warning/alias remains in active implementation.

## 4. Assertion reconciliation

This is a source/assertion-diff review; test counts are not treated as correctness evidence.

| Assertion class | Disposition and replacement evidence |
|---|---|
| M14 session, M15 process-usage, M16 catalog repository/DTO/upsert/schema/route behavior | Removed with the six retired-only files listed above. No replacement behavior is claimed. |
| Eleven removed REST routes | `tests/http-gateway.test.ts` enumerates `GET/POST /api/sessions`, `GET /api/sessions/:id`, `GET/POST /api/process-usage`, `GET /api/aa`, `GET /api/browser/all`, `GET /api/browser/:id`, `GET /api/extension/:id`, `GET /api/extension/:id/activities`, and `GET /api/extension/:id/tasks`. For each, missing configured key → 401, wrong key → 401, valid key → ordinary 404. This assertion is present; listener execution remains BLOCKED by the inherited environment restriction. |
| Health and generic HTTP messaging | Preserved in `tests/http-gateway.test.ts`: public `/health` 200/body; invalid `/api/messages` 400; valid message 202/body and exact sender input. Authentication remains ahead of router matching. |
| Config and app surface | `tests/configuration.test.ts` keeps PORT/HOST, API key, CDC/VM, exact `ENABLE_TEST_PEERS`, shutdown bounds and HOST validation; removes only SQLite config cases. `tests/application-surface-compatibility.test.ts` removes SQLite overload/handle/native DB assertions and preserves connector eligibility, validation, demo registration order, distinct top/nested peer flags, duplicate route construction failure, `/peers`, listen/close and resolved config behavior. |
| Lifecycle/rollback/drain | `tests/application-lifecycle.test.ts` removes SQLite setup and changes the drain probe from retired process-usage path to admitted `/api/messages`, retaining health, admission 503, lifecycle, readiness/listener, same-directory locks, active-work settlement and deadline assertions. `tests/application-startup-rollback.test.ts` removes SQLite-close-only assertions while retaining peer settlement/fencing, HTTP resource ordering, root startup failure and timeout/close semantics. |
| Retained protocol and data assertions | M03–M06, M08–M13 and M18 test responsibilities remain in the active manifest. The review found no edits to `automation.task.request/result`, ACK payload/order, peer identity/auth, CDC `/ws` registration/session/reconnect, Socket.IO `/session` and `/worker`, feature-gated `/peers`, M12/M13 record formats/paths, atomic publication, locks, recovery, dedupe, retry/uncertain state, snapshot and bounded drain semantics. |
| Other `createApplication` callers | In `aa-resource-selection-routing`, peer/CDC/EServer/SPA/F03/F09/forwarding, reliable crash, selection persistence and task history/routing tests, removed only obsolete SQLite constructor arguments or imports. Their named routing, fan-out, ACK, file persistence and process assertions remain. No relocation or assertion substitution was needed. |
| Test manifest validator | Active rows retain four generic boolean requirement keys (`listener`, `filesystem`, `process`, `timeSensitive`), strict unknown-key rejection, one entry per discovered test and profile checks. The negative fixture uses `legacySQLite` as an unknown generic key; it does not retain a SQLite requirement alias. |

Manifest reconciliation against original baseline: 56 entries → 50. Exactly six entries disappeared, corresponding to the six retired-only test files above; no paths were added. Current profile counts are fast 11, integration 14, full 50. The B–C accepted plan intentionally removes M14–M17 responsibility IDs from remaining rows and C removes native metadata; manifest validation passes. No assertion was moved into a different test file except the removed-route/auth matrix consolidation into `http-gateway.test.ts` already described in B.

## 5. Static removal, dependencies, and packaging

### Active scan

The following scan over active source, tests, playground, root package/lock, scripts and maintained test manifest returned no matches:

```text
rg -n "DB_PATH|ENABLE_SQLITE|dbPath|enableSqlite|SQLITE_DISABLED|better-sqlite3|@types/better-sqlite3|nativeSQLite|sqlite-preflight|src/modules/(session|process-usage|aa-catalog)|src/infrastructure/database" src tests testing package.json package-lock.json scripts docs/testing/R7_7_TEST_MANIFEST.json
```

Historical policy/reports/prompts and the R7.7 inventory snapshot still contain old terms as source-period evidence. Maintained current-facing docs now distinguish those records from present behavior. The old route strings occur in the negative removed-route assertions only; no route handler or compatibility path remains. The active manifest responsibility IDs are `M01`–`M13`, `M18`, `SG02`, and `unknown`; no M14–M17 row remains.

### Exact lock delta and integrity

Compared original-baseline `package-lock.json` to current lock:

- 165 non-root package records → 129 non-root package records.
- 36 removed records = 2 direct packages (`better-sqlite3`, `@types/better-sqlite3`) + 34 transitive entries reachable only through the native add-on graph.
- Shared package records: **zero version changes**.
- Current root package/lock declarations match for dependencies, devDependencies, optionalDependencies and engines; all 8 retained direct dependencies have lock records.
- C's “35 listed native-specific entries” count is `better-sqlite3` plus 34 transitive entries; it excludes the separate `@types/better-sqlite3` development record. Thus 35 scan hits and 36 removed lock records are consistent.

The ARM script still copies the root `package.json` and matching `package-lock.json`, preserves AS package layout, npm-ci manifest strategy and peer package setup. Its SQLite-specific `npm pkg delete` and second AS lock rewrite are removed. Static shell syntax passed. Package archive generation was **NOT RUN**: no install/download or peer lock generation was authorized, and no isolated offline package cache proof was made.

## 6. Scoped governance supersession

Current active governance now cites this accepted SRD decision scope. Historical records remain unchanged. Supersession applies only to the listed clauses and does not close technical debt, approve broader feature acceptance, or reclassify M12/M13.

| Prior clause/source | Superseded current-source portion | Preserved portion / treatment |
|---|---|---|
| ES-D04 / ES-D05 / affected ES-D06 in `ARCHITECTURE_DECISIONS.md` | M14/M15/M16 APP classifications. | Other decision meaning is historical; M14–M17 are reserved, not reused. |
| R7.3-D03/D04; TD07/TD08 | Only M14–M16 routes, disabled-SQLite response matrix and M15 repository behavior. | `/health`, `/api/messages`, auth-first and ordinary unmatched behavior remain. TD07/08 rows remain OPEN historical evidence; no external consumer absence inferred. |
| R7.5-D06 catalog clause; TD12/TD20 | M16 catalog preservation/schema/performance clauses as current implementation targets. | R7.5 P01–P06, M09 fan-out, M12/M13 reliability, and TD12/20 historical OPEN evidence remain. |
| R7.6 lifecycle policy/baseline | M17 SQLite acquire/close and SQLite-last dependency ordering. | M02 one-shot lifecycle, readiness, admission, deadline, cleanup aggregation, M12/M13 settlement and shared file-store writer ownership remain binding. |
| R7.7 native requirements | Native SQLite dependency/preflight/requirement from policy and current selection guidance. | Node 22.23.5 baseline, serial behavior, architecture/typecheck/build, listener/filesystem/process/playground coverage, `unknown` governance and generic metadata validation remain. Historical generated inventory is preserved. |
| R6 and R7.10 | Current-source statements for SQLite modes, M14–M17 handles/routes and classifications in current-facing architecture/test/deployment guidance. | R6 source-era evidence and R7.10 reports remain historical. R7.10 C provider/next-scope proposal has a current-source boundary note. |
| R8 policy/roadmap | M14/M15 APP retention and native SQLite runtime assumptions in roadmap candidates. | Pending status, owner prerequisites, M12/M13 TBD and unrelated R8 work remain. R8 matrix now instructs re-evaluation against current source; no R8 approval inferred. |
| `MODULE_BOUNDARIES.md` | M14–M17 source rows and M07 retired ports; sentence that M17 owns file-store locks. | M12/M13 own their workflow stores; shared atomic JSON/outbox helper remains shared support; no code moved. M18 unchanged; M19 next. |
| Active docs: README, HTTP API, lifecycle, test map, DF-07 and NM runbook | Current route/config/database/lock statements that contradicted source. | Closed NM deployment evidence is explicitly marked as prior source; no deployment action or historical report rewrite. |

`TECHNICAL_DEBT.md` preserves OPEN statuses and labels affected M14–M17 findings as historical/superseded for current source. TD14 wording now assigns file-store locks to M12/M13/shared persistence; TD16 no longer classifies M14/M15 as active APP functionality. No debt is marked closed. M12/M13 stay TBD; M02 extraction stays deferred; R7.5 policy and retained R7.6 guarantees remain.

## 7. Active inventory classification

`docs/testing/R7_7_TEST_INVENTORY.json` is a historical R7.7.A snapshot, as also recorded in the SRD.2.C report and responsibility map. `rg` found no active source/script/package consumer or generator. It is intentionally unchanged, even though it contains removed paths, stale imports, native-SQLite labels and historical module IDs. The maintained `R7_7_TEST_MANIFEST.json` is the active inventory; `npm run test:manifest` validates it against current discovery (50/50).

## 8. Verification record

Commands ran against a disposable copy of the **current dirty tree** at source HEAD `fae1bd275c07336f725d81e1ab27fb7bf5ae621e`, under `/tmp/srd2d-final/tree`. `.git`, `node_modules`, and preexisting `dist` were excluded; the copy used a symlink to the existing dependency directory, not a package install. npm config/cache were redirected to task-owned `/dev/null` and `/tmp` paths. Typecheck/build outputs stayed in the copy. No production or persistent runtime data path was used. Npm printed `Failed to create stream fd: Operation not permitted` warnings; commands listed PASS exited 0.

| Command/check | Exit / count | Result |
|---|---:|---|
| `node --version`; `npm --version` with task-local PATH | 0 / — | **PASS:** `v22.23.5` / `10.9.9`. |
| `npm run test:manifest` | 0 / 50 files | **PASS:** 50 manifest entries = 50 discovered; profiles fast 11, integration 14, full 50. |
| `npm run typecheck` | 0 | **PASS:** repaired `host-binding.test.ts` compiles. |
| `npm run build` | 0 | **PASS:** build generated only in isolated copy. |
| `node --import tsx --test tests/test-manifest-validator.test.ts tests/configuration.test.ts` | 0 / 2 files | **PASS:** 2/2 files, zero failures/skips. (C had separately recorded validator 4/4; this command ran file-level runner counts.) |
| `bash -n scripts/package-for-arm.sh` | 0 | **PASS:** syntax only; no package generation. |
| Lock consistency comparison | — | **PASS:** root declarations match, 8 direct retained package records present, 129 package records, zero retained version changes. |
| Active implementation/static removal scan | 1 / no matches | **PASS:** expected no-match result for retired config, module, SQLite and preflight terms in active source/test/config/script/manifest areas. |
| `git diff --check` | 0 | **PASS:** current cumulative diff whitespace check. |
| `npm run check:architecture` | **NOT RUN** | Carry forward known sandbox `spawnSync git EPERM`; no alternate execution or bypass. |
| Listener-dependent focused tests, backend/playground suites, fast/integration/full profiles | **NOT RUN** | Carry forward known `listen EPERM`; avoid repeating without new authorized environment evidence. |
| Clean offline install, package archives, ARM managed startup | **NOT RUN** | Required for SRD.3 under safe disposable/offline prerequisites. |

No test suite assertion totals are claimed by manifest validation. Full baseline remains partial; typecheck/build success here does not convert the prior baseline run into complete regression evidence.

## 9. Safety, final worktree, and SRD.3 handoff

No external network, package fetch/install, native rebuild, elevation/sudo, network rule/system configuration, deployed state, credentials, legacy DB/WAL/SHM, or persistent runtime data was accessed or modified. Existing `node_modules` was not written by these commands. No ARM code, package archive, app installation or managed startup was performed. Existing untracked SRD reports/prompts were preserved. HEAD remains unchanged; cumulative worktree is dirty and uncommitted.

SRD.3 should run the required comprehensive verification in an already authorized, isolated environment:

1. Prove a fresh temporary source/build/test/data root and offline npm cache; then run `npm ci --offline` in a disposable copy with Node `v22.23.5` / npm `10.9.9`. Prerequisite: every lockfile artifact is already cached; if any is missing, stop without trying a network fallback. Preserve the original `node_modules`.
2. Run `npm run test:manifest`, `npm run check:architecture`, `npm run typecheck`, and `npm run build` from that isolated copy. Architecture checking needs an environment where child `git` execution is permitted; the existing sandbox EPERM remains a blocker until that environment is available.
3. Run `npm test -- --test-concurrency=1`, `npm run test:fast`, `npm run test:integration`, `npm run test:full`, and `npm --prefix testing run test:playground` as required by SR-009. Backend/playground listener tests require permitted loopback binds; process/crash tests need task-owned temporary files and child-process support. Report each result independently, including overlap and skips.
4. If packaging is selected within SRD.3, use a new empty `ARM_PACKAGE_OUTPUT` under a task-owned temporary root, pinned Node/npm, `npm_config_offline=true`, `npm_config_ignore_scripts=true`, and verify peer lock metadata is cached before invoking `bash scripts/package-for-arm.sh`. Inspect archive manifests, AS lock/manifest consistency, entrypoint, peer files and checksums. Do not contact external services or install/activate packages as part of packaging.
5. Any ARM managed startup or runtime claim requires its own approved isolated managed environment, disposable state, stopped/known process inventory, safe loopback boundary, package/checksum verification and explicit runtime evidence. No production or legacy data. If prerequisites are unavailable, report BLOCKED rather than bypassing them.

**Recommendation: READY FOR SRD.3.** After repairing the only identified implementation syntax defect, the cumulative source and tests are internally consistent with the accepted removal scope; typecheck and build pass, active static scans are clean, and no unresolved implementation defect or scope drift was found. Architecture/listener/baseline/package/runtime verification limits remain mandatory SRD.3 work, never waived. This is not SRD.3 authorization, feature closure or final acceptance. Stop here.
