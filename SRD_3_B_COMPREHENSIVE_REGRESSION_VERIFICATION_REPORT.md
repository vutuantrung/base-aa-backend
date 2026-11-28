# SRD.3.B — Comprehensive Regression Verification Report

**Outcome: BLOCKED / PARTIALLY VERIFIED.** SRD.3.B did not execute backend or playground regression suites. No gate is waived and no feature acceptance is claimed. Stop at SRD.3.B; SRD.3.C was not started.

## 1. Identity, provenance and isolation

| Item | Evidence |
|---|---|
| Repository / branch / HEAD | AS `base-aa-backend`, `main`, `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` |
| Source state | Expected cumulative uncommitted SRD.2.B–D tree. Tracked implementation delta and supplied SRD reports/prompts were preserved. No new source drift. |
| SRD.3.A source identity | Rebuilt normalized archive from the same allowlist (`src`, `tests`, `testing`, `scripts`, root package files, `tsconfig.json`, maintained test manifest), omitting deleted tracked files. SHA-256: `43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d`, exact match to SRD.3.A. |
| Runtime | Task-local pinned PATH reports Node `v22.23.5`, npm `10.9.9`. Inherited shell defaults remain Node `v24.21.0`, npm `11.19.0`; no verification command used those defaults. |
| Install provenance | Current ordinary offline `npm ci` remains BLOCKED in SRD.3.A at esbuild postinstall child execution (`spawnSync …/esbuild EPERM`). Scripts-ignored offline install and graph inspection are supplemental only (214 dependency occurrences, 0 `npm ls` problems); they are not a clean-install PASS. No install/download was attempted in B. |
| Isolation | Reused A’s allowlisted disposable copy and task-owned cache/install evidence. No original `node_modules`, npm cache, `.env`, deployed state, credentials, M12/M13 data, DB/WAL/SHM, or external network was accessed. No process was killed, and no system/network configuration was changed. |
| Worktree | No source, test, tooling or verification logic changed. Only this requested report was added. `git diff --check` and `git diff --cached --check` exited 0. HEAD unchanged; no commit/push. |

The SRD.3.A report remains **PARTIAL**. This checkpoint has no new Human Operator evidence to upgrade it.

## 2. PA-01 execution plan and profile coverage

The live manifest command confirms **50 entries = 50 discovered files**: Fast 11, Integration 14, Full 50. Selection cardinalities are Fast 11 backend / 0 playground; Integration 9 backend / 5 playground; Full 45 backend / 5 playground. These count files, not registered tests or assertions.

The profile runner’s stages are:

| Profile | Ordered stages | PA-01 disposition in this environment |
|---|---|---|
| `fast` | architecture → typecheck → 11 selected backend files | Not run. Architecture child `git` is a known sandbox `spawnSync git EPERM` blocker; no rerun. |
| `integration` | 9 selected backend files → 5 playground files | Not run. Requires local listener and child-process execution; prior evidence includes `listen EPERM`. |
| `full` | architecture → typecheck → build → unchanged serial full backend (`npm test -- --test-concurrency=1`) → all 5 playground files | Not run. Architecture is first and its child-process failure is already known. Per PA-01, separate duplicate profile invocations are not useful until that prerequisite changes. |

`npm test -- --test-concurrency=1` and `npm --prefix testing run test:playground` are the full profile’s backend and playground stages. They were not run separately: the full profile cannot reach them in this unchanged environment, and listener/child-process permission is not established. No profile PASS is claimed. A’s earlier separate manifest, typecheck and build PASS evidence remains limited to the scripts-ignored partial-install context; it does not establish any backend/playground assertion execution.

## 3. Commands executed in this checkpoint

| Exact command/check | Exit | Outcome |
|---|---:|---|
| `git branch --show-current` | 0 | `main` |
| `git rev-parse HEAD` | 0 | Expected baseline `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` |
| Pinned `node --version` | 0 | `v22.23.5` |
| Pinned `npm --version` | 0 | `10.9.9` |
| Normalized allowlist archive + `sha256sum /tmp/srd3b-current-source.tar` | 0 | Digest exactly matches A’s source digest; no drift. |
| `PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:$PATH npm run test:manifest` | 0 | 50/50 entries discovered; profiles 11/14/50. No test assertions run. |
| `git diff --check` | 0 | PASS |
| `git diff --cached --check` | 0 | PASS |

The following were **NOT RUN** in this checkpoint: `npm ci`, architecture checker, typecheck, build, fast/integration/full profiles, serial backend suite, standalone playground suite, focused listener tests, package generation, application startup and ARM managed startup. Reasons: accepted A/D evidence already identifies the unchanged sandbox blockers for child process and loopback execution; offline prerequisites do not establish ordinary install success; B must not retry a known blocked command absent demonstrable environment change. No commands were disguised as PASS or converted from blocked to skipped-success.

## 4. Assertion and accepted-ledger reconciliation

“Present” below means current source/test evidence contains the stated assertions or the prior D reconciliation specifically reviewed their retention. It does **not** mean they executed in SRD.3.B. Runtime suite status is NOT RUN/BLOCKED throughout.

| Accepted ledger / contract | Assertion evidence and B execution status |
|---|---|
| RV-01 / V03 clean install and no native SQLite package | A static lock/manifest review and scripts-ignored physical dependency graph found no native SQLite entries; ordinary offline install remains BLOCKED at esbuild postinstall `EPERM`. No B install. **PARTIAL/BLOCKED**, not clean-install PASS. |
| RV-02 / V01–02 removed implementation and architecture | A/D active-source scan and D reconciliation support static removal; D records architecture checker blocked by `spawnSync git EPERM`. B did not rerun it. Static contract **PASS from prior evidence**; architecture gate **BLOCKED**. |
| RV-03 / V05 local HTTP routes and peer surfaces | `tests/http-gateway.test.ts` retains all eleven removed route cases: missing/wrong configured key → 401; valid key → ordinary 404; health and `/api/messages` assertions remain. CDC registration/session/reconnect, Socket.IO `/session`, `/worker`, gated `/peers`, peer identity/auth and messaging remain in the reviewed test inventory. Listener execution **NOT RUN**; prior sandbox `listen EPERM` evidence applies. |
| RV-04/05 configuration and compile surface | Configuration tests retain PORT/HOST, API key, CDC/VM, peer flag, shutdown bounds and HOST validation; removed SQLite configuration assertions are intentionally retired. A typecheck PASS is partial-install evidence; B did not rerun. Runtime configuration tests **NOT RUN**. |
| V04 profile regression | Current manifest covers 45 backend + 5 playground files in Full. Fast/integration/full and standalone suites did not execute in B; no assertion totals, pass counts, skip counts or failures are available for these suites. **BLOCKED/NOT RUN**. |
| Retained CDC, generic/peer messaging, transformations and task flows | D’s assertion reconciliation found retained M03–M06, M08–M13 and M18 responsibilities, including `automation.task.request/result`, ACK-gated ingress/order/payload, fan-out, F08/F09 receipts and transformation behavior. Tests are present; comprehensive execution **NOT RUN**. |
| M12/M13 independent JSON stores, format/path, locking/recovery, outbox dedupe/retries/uncertain delivery | D reviewed retained file-store ownership, atomic publication, paths/formats, locks, recovery, retry/dedupe and uncertain-state assertions in workflow/outbox/crash tests. No B runtime fixture or assertion executed; **NOT RUN**. No DB/WAL/SHM or existing runtime data accessed. |
| One-shot readiness/admission, construction rollback, bounded drain and cleanup aggregation | Lifecycle/coordinator/startup rollback/peer ACK drain tests and manifest responsibilities remain. Their listener/process-dependent coverage did not execute; **NOT RUN**. |
| Observability and retained configuration | M18 remains unchanged; responsibility map states diagnostics coverage is thin and wider TD15 remains deferred. Configuration assertions are present as above; execution **NOT RUN**. No broader diagnostics claim. |
| Retired M14–M17 | Retired-only test files/routes are intentionally removed; no replacement behavior is claimed. The removed route negative/auth matrix is retained. |
| RV-06 / V06 packaging and managed runtime | Package-generation and ARM managed startup **NOT RUN**. Prior D evidence says generation requires offline peer lock prerequisites and is outside its verified scope. No archive/startup PASS. |
| RV-07 clean startup / RV-08 no legacy data access | No app startup or data fixture was used. No legacy DB/WAL/SHM was accessed. Runtime startup gate remains **NOT RUN**; the no-access handling constraint was respected, not treated as startup proof. |

Assertion totals and per-test counts are unavailable because the backend and playground runners did not start. Do not infer them from 50 manifest files or historical R7.7 counts. There were no test failures or skips to report in B because no suite ran; this is not a zero-failure test result.

## 5. Mandatory gates and blockers

| Gate | Status |
|---|---|
| Source identity / no unexplained drift | **PASS** — exact A digest and expected HEAD/tree. |
| Node/npm exact versions | **PASS** — pinned task-local PATH. |
| Maintained manifest discovery | **PASS** — 50/50; profile file counts 11/14/50. |
| Ordinary offline clean install / lifecycle | **BLOCKED** — A recorded esbuild `spawnSync … EPERM`; scripts-ignored install is supplemental only. |
| Architecture enforcement | **BLOCKED / NOT RUN in B** — known `spawnSync git EPERM`; do not retry in unchanged environment. |
| Typecheck/build | **PASS in A only, partial-install context**; not rerun in B. Not equivalent to full profile completion. |
| Fast / integration / full backend and playground regressions | **BLOCKED / NOT RUN** — full halts at known first architecture stage; independent integration/listener execution is covered by existing `listen EPERM` blocker. |
| Assertion ledger runtime validation | **NOT RUN** — assertions reviewed for presence, no regression execution evidence. |
| Package archive / ARM managed runtime | **NOT RUN** — later V06 prerequisites/evidence absent. |
| Overall SRD.3.B | **BLOCKED / PARTIALLY VERIFIED**; no gate waived. |

### Exact Human Operator instructions for blocked gates

Use an **already authorized ordinary isolated execution environment** and a fresh disposable copy whose normalized source archive matches `43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d`. Do not use network, elevate permissions, change firewall/network rules, or reuse original data. Prepare task-owned `HOME`, `TMPDIR`, npm cache, M12/M13 store paths, and an offline cache containing every applicable lock artifact. Confirm Node `v22.23.5` / npm `10.9.9`; if an artifact is missing or offline mode cannot be guaranteed, stop and report blocked.

From that disposable copy, with a fresh empty `node_modules`/`dist` and the environment variables below set to new task-owned paths, run the commands **in order** and record each exit status and complete per-stage output. Preserve `npm_config_offline=true`; do not remove it or fall back online.

```sh
export PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin
export HOME=<task-owned-home>
export TMPDIR=<task-owned-tmp>
export npm_config_userconfig=/dev/null
export npm_config_cache=<task-owned-offline-cache>
export npm_config_offline=true
export npm_config_audit=false
export npm_config_fund=false
export AS_TASK_STORE_DIR=<task-owned-m12-store>
export AS_SELECTION_STORE_DIR=<task-owned-m13-store>

node --version                         # must print v22.23.5
npm --version                          # must print 10.9.9
npm ci --offline --no-audit --no-fund  # ordinary lifecycle scripts must complete
npm run test:manifest
npm run test:full                      # architecture, typecheck, build, serial backend, playground
```

If `npm ci` fails, stop dependent execution and report exact failure; do not substitute `--ignore-scripts` as clean-install evidence. If full fails at architecture, the operator must supply a real disposable tracked snapshot repository so unchanged `git ls-files` can execute; do not fake output or modify the checker. Once architecture completes, run the separate focused coverage gates that SR-009 keeps mandatory, recording overlap rather than claiming redundancy as coverage:

```sh
npm run test:fast
npm run test:integration
```

Fast’s architecture/typecheck overlaps full; integration supplies its selected 9 backend and 5 playground files, while Full covers all 45 backend and 5 playground files. Do not repeat standalone `npm test -- --test-concurrency=1` or `npm --prefix testing run test:playground` when their equivalent full-profile stages completed with recorded exit evidence; if Full stops before a stage, run that safe independent stage only after verifying its own listener/process prerequisites and record it separately, never as a Full PASS. Human evidence must include the same source digest, pinned runtime, install mode, task-owned isolation paths, exact command exit statuses, per-stage backend/playground registered-test counts, assertion outcomes, failures/skips/cancellations, and any blocked listener/process tests. Keep A PARTIAL until this evidence is reviewed; do not claim ARM/runtime acceptance from tests or package generation.

## 6. Recommendation and stop condition

**Recommendation: BLOCKED; continue no further checkpoint until comprehensive operator evidence is available.** SRD.3.A remains PARTIAL. Mandatory regression suites, architecture enforcement and ordinary clean install remain unresolved. Source assertions are retained according to the reconciliation review, but their execution is not proven here. No verification gate was waived; no defect was repaired; no feature acceptance is claimed. Stop after this report. Do not proceed to SRD.3.C.
