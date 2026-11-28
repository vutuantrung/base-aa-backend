# SRD.2.A — Baseline Characterization Report

**Repository:** AS (`vutuantrung/base-aa-backend`)
**Verdict:** **BLOCKED** for baseline execution; identity and command/safety characterization are recorded for owner review.
**Checkpoint:** SRD.2.A only. SRD.2.B was not started.

## 1. Executive result

The worktree is on the expected baseline commit and branch, but the available runtime does not match the required characterization environment. The shell reports Node `v24.21.0` and npm `11.19.0`; SRD.2.A requires Node `v22.23.5` and npm `10.9.9` and explicitly says to stop on a version mismatch. I did not run tests, profiles, build, package scripts, startup or listeners. No runtime/test PASS is claimed.

Read-only source inspection confirms existing `node_modules`, `tsx`, and `better-sqlite3` paths are present, but their compatibility or loadability was not exercised. Their presence does not override the version gate. Existing dependency installation was not changed.

## 2. Baseline identity and status

| Item | Evidence |
|---|---|
| Branch | `main` |
| HEAD | `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` (matches expected baseline) |
| Prior SRD.0 HEAD | `099f75a0fe273af3755925519b9d2df0799c3d13`; SRD.0 report is committed at this baseline. |
| Node / npm | `v24.21.0` / `11.19.0` (required `v22.23.5` / `10.9.9`) |
| Initial status | Three untracked paths: `SRD_1_IMPLEMENTATION_PLAN_REPORT.md`, `prompts/SRD_1_IMPLEMENTATION_PLANNING_CODEX_PROMPT.md`, and supplied `prompts/SRD_2_A_BASELINE_CHARACTERIZATION_CODEX_PROMPT.md`. No modified/staged paths. |
| Existing dependencies | `node_modules`, `node_modules/.bin/tsx`, and `node_modules/better-sqlite3` paths were found. No install or load test was performed. |
| Source-control vs execution baseline | Source-control baseline matches exactly; execution baseline is blocked by Node/npm mismatch. No remote state was queried. |

The two SRD.1 files and SRD.2.A prompt were present before this task and were preserved.

## 3. Safety and feasibility audit

No environment changes or process launches were made. The selected runtime/profile commands were not safe to execute under the prompt’s hard stop on the version mismatch. The following are source-level observations only:

| Area | Audited behavior and safety relevance |
|---|---|
| Root scripts | `package.json` maps `build` to `tsc -p tsconfig.json`, `start` to `node dist/src/main.js`, `test` to `node --import tsx --test --test-concurrency=1 tests/*.test.ts`, and profiles to `scripts/run-test-profile.mjs`. A build writes generated `dist`; npm scripts execute from the checkout unless separately isolated. |
| Profile runner | `scripts/run-test-profile.mjs:7-17` uses `spawnSync` with `cwd: process.cwd()` and inherited `process.env`; integration/full explicitly require Node `v22.23.5` and invoke native preflight. Full invokes architecture, typecheck, build, backend tests and playground. No runtime command was invoked. |
| Manifest validator | `scripts/test-manifest.mjs:19-25,50-60` reads the manifest and enumerates tests; its direct validation path is read-only by source inspection. It was not executed because the prompt says stop after the version mismatch. |
| Database fixtures | SQLite initialization (`src/infrastructure/database/sqlite.ts`) creates schema/tables and may create the parent directory for non-memory DB paths. Repository tests use `:memory:` or test-owned `mkdtemp` paths. Existing DB/WAL/SHM metadata or contents were not inspected. No database was opened. |
| M12/M13 stores | Defaults are `./data/tasks` and `./data/resource-selections`; outbox paths are `.r7.5-outbox`. Environment overrides exist, but some tests create their own `mkdtemp` paths and mutate process environment. Those stores were not initialized. Existing persistent paths were not inspected. |
| Listener fixtures | Tests and playground helpers create HTTP/Socket.IO listeners, generally on loopback and often ephemeral ports; examples include `tests/application-lifecycle.test.ts`, `tests/aa-catalog-boundary.test.ts`, and `testing/shared/create-peer-server.mjs`. Listener permission and process cleanup were not tested. |
| Child processes | `tests/reliable-crash-process.test.ts` has child-process crash fixtures and writes temporary state; `tests/architecture-check.test.ts` creates a temporary Git fixture. Neither was executed. |
| External endpoints | Several test flows use local mock CDC/peer servers. `tests/application-lifecycle.test.ts` includes a local webhook fixture; other files use test URLs. No network/external request was made. |
| Playground | `testing/package.json` defines `test:playground` as local Node tests; helpers include HTTP servers. It was not executed. No ARM package/deployment command was considered or run. |
| Isolation feasibility | No fresh task-owned checkout/build tree was prepared because the required version gate failed before execution. Running root npm scripts in the original checkout could write `dist`, temporary test data and start subprocesses/listeners. An environment override alone cannot prove all test writes are confined. |

No deployed services, credentials, releases, legacy DB/WAL/SHM, existing M12/M13 stores, external networks or network rules were accessed or modified. No sudo, elevation request, package install, rebuild, cleanup, or process termination was used.

## 4. Command composition (PA-01) and disposition

Current command definitions were read from `package.json`, `scripts/run-test-profile.mjs`, `scripts/test-manifest.mjs`, `testing/package.json`, and the accepted SRD.1 plan. The intended minimum full coverage remains the SRD.1 plan’s `test:full` plus manifest validation; however, the required runtime mismatch blocks execution, and the root profile runs in the checkout, writes build output, spawns child commands, and starts listener fixtures. Therefore no command was selected for execution.

| Command | Current intended coverage | SRD.2.A result |
|---|---|---|
| `npm run test:manifest` | Validates manifest schema, discovers test files, checks one entry per path, profile/runner/layer/requirements metadata. | **BLOCKED / NOT RUN** — baseline version mismatch stop applies; no duplicate direct validator run. |
| `npm run check:architecture` | Source ownership, resolved import graph and architecture rules. | **BLOCKED / NOT RUN** — baseline version mismatch; it launches Node/tsx. |
| `npm run typecheck` | `tsc --noEmit`. | **BLOCKED / NOT RUN** — baseline version mismatch; no typecheck result at this baseline. |
| `npm run build` | TypeScript build to configured `dist` output. | **BLOCKED / NOT RUN** — mismatch and checkout output isolation not established. |
| `npm test -- --test-concurrency=1` | All `tests/*.test.ts` serial backend tests, including listener, native SQLite and child-process coverage. | **BLOCKED / NOT RUN** — mismatch; would run against checkout and test fixtures. |
| `npm run test:fast` | Architecture, typecheck, selected fast backend tests. | **BLOCKED / NOT RUN** — it spawns nested npm/node commands; not independently run to avoid redundant/partial baseline evidence. |
| `npm run test:integration` | Enforces Node 22.23.5, native SQLite preflight, selected integration tests and playground selection. | **BLOCKED / NOT RUN** — explicit gate would reject current Node; no override. |
| `npm run test:full` | Enforces Node 22.23.5, native preflight, architecture, typecheck, build, full backend and all playground tests. | **BLOCKED / NOT RUN** — explicit gate would reject current Node; no override. |
| `npm --prefix testing run test:playground` | Playground Node tests, including local peer/server fixtures. | **BLOCKED / NOT RUN** — mismatch stop; listener/process feasibility not established. |
| `node --version`, `npm --version` | Environment identity only. | **PASS — identity read only:** Node `v24.21.0`, npm `11.19.0`; these values trigger the required stop. |

No command has `COVERED BY` status because no execution profile ran. Manifest entry counts in SRD.1 are planning evidence, not executed characterization results. No test registration counts or assertion pass counts were observed in this checkpoint.

## 5. Characterization ledger delta from SRD.1

The accepted SRD.1 report remains the test/assertion ledger; no whole-codebase discovery was repeated. This checkpoint adds no runtime assertion result because tests were not run. Existing planning classification is unchanged:

- **Retired-only / planned REMOVE:** M14 session repository/HTTP tests, M15 process-usage repository/HTTP tests, M16 catalog repository/API tests and their SQLite-specific assertions.
- **Mixed / planned ADAPT:** M01 config, M02 application compatibility/lifecycle/rollback, M07 HTTP auth/gateway, integration and boundary tests. Retain `/health`, `/api/messages`, auth-first behavior, startup/construction cleanup, drain, feature modes, CDC connector behavior, and unmatched-route expectations for the eventual target.
- **Retained / planned PRESERVE:** M05/M12/M13 peer workflows, `automation.task.request/result`, ACKs, file formats/locations, outbox/recovery/dedupe/retry/locks/snapshots, CDC `/ws`, Socket.IO `/session` and `/worker`, `/peers`, peer identity/auth and generic messaging.
- **Manifest reference:** the accepted SRD.1 report records 56 total manifest entries with 11 fast, 17 integration and 56 full entries, and nativeSQLite flags in 6 integration / 24 full entries. These were not recalculated or validated by execution here; they remain prior planning evidence rather than fresh PASS evidence.

No baseline failures were observed because no tests ran. No causal attribution is made. Regression status for the committed `automation.task.*` protocol change, existing file records, external peers and mixed-version compatibility remains unverified.

## 6. PA-01–PA-04 alignment

| Decision | Characterization treatment |
|---|---|
| PA-01 — Optimize baseline checks | The proposed full profile would cover architecture/typecheck/build/backend/playground/native preflight, while manifest validation is separate. Execution stopped before any of these due to runtime mismatch. No duplicate checks were run. |
| PA-02 — Coherent runtime removal | No source/runtime changes made. The SRD.1 coherent M01/M02/M07/M14–M17 checkpoint remains a future plan only. |
| PA-03 — Remove `nativeSQLite` metadata entirely later | No manifest/schema edits made. Existing metadata remains untouched; any future change must update validator and rows together while preserving other requirements. |
| PA-04 — Separate implementation, governance and verification | No changes to source, tests, scripts, dependencies or architecture docs. This is only baseline characterization reporting. |

## 7. Readiness and prerequisites for SRD.2.B

**Readiness: BLOCKED.** Baseline identity is correct, but no required runtime/build/test/native/listener evidence was obtained. SRD.2.B should not begin on the assumption that the baseline is characterized. Before that checkpoint, provide an authorized Node `v22.23.5` / npm `10.9.9` environment and a safe isolation method for generated build output, temporary stores, child processes and loopback listeners. Then rerun only audited baseline checks in that environment and record exact results. Do not use this report as a regression PASS or final acceptance.

The owner-accepted scoped governance supersession and unknown external consumer risk from SRD.1 remain planning inputs. No new owner decision was inferred. External compatibility, mixed-version protocol compatibility, and existing record compatibility remain unverified.

## 8. Closure and final status

Final read-only status shows only this report added by SRD.2.A; the pre-existing SRD.1 report and SRD.1/SRD.2.A prompts remain untracked and untouched. HEAD remains `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` on `main`. No source, tests, scripts, configuration, dependencies, architecture documents, historical reports or prompts were modified. No network access, sudo/elevation, deployed state or existing persistent data access occurred. No services, tests, builds, profiles, packages or databases were run/opened.

SRD.2.A ends here. SRD.2.B was not started.
