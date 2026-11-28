# SRD.3.C — Runtime & Data Safety Verification Report

**Checkpoint:** SRD.3.C only
**Outcome:** **BLOCKED / PARTIALLY VERIFIED.** The operator supplied successful disposable-snapshot regression command results, which are reused. Actual standalone runtime, HTTP, communication-flow, persistence/restart, graceful-shutdown and synthetic legacy-database gates could not be executed in this sandbox. No runtime PASS is inferred.
**Stop:** Do not proceed to SRD.3.D. This report does not claim feature acceptance.

## 1. Identity, scope and reused evidence

| Item | Evidence |
|---|---|
| Repository/source | AS `base-aa-backend`, branch `main`, committed HEAD `fae1bd275c07336f725d81e1ab27fb7bf5ae621e`; cumulative uncommitted SRD.2.B–D implementation. |
| Worktree | Existing staged implementation changes, unstaged documentation changes, and supplied SRD reports/prompts were preserved. No source/test changes were made. |
| Expected source archive | `43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d` (recorded by A/B). The B disposable tar was present at `/tmp/srd3b-current-source.tar`; its built execution copy was not present. This checkpoint did not recompute or alter that artifact. |
| Pinned runtime available | `/home/parker/.nvm/versions/node/v22.23.5/bin/node` and npm launcher exist. This shell’s default `node --version` / `npm --version` returned `v24.21.0` / `11.19.0`. No C runtime command ran under the pinned versions. |
| Operator-supplied prior results | The user confirmed exit 0 on the required disposable source snapshot/runtime for `npm ci --offline --no-audit --no-fund`, `npm run check:architecture`, `npm run test:fast`, `npm run test:integration`, and `npm run test:full`. Reused as command-level evidence only; no assertion totals, runtime observations, or sandbox permission change are inferred. Regression suites were not repeated. |
| A/B evidence context | A recorded the earlier Codex sandbox `spawnSync … EPERM` on esbuild postinstall and known listener/process restrictions; B had not run suites at that time. The subsequent Human Operator results supersede only those completed command outcomes. They do not establish standalone runtime or data-safety behavior. |

This checkpoint did not install packages, access existing runtime data, create/open a database fixture, start an application, contact external services, inspect deployed configuration, install/activate ARM releases, alter network configuration, or signal any process. No network/elevated-permission request was made. The source archive and prior regression results are accepted as supplied evidence, not independently reproduced here.

## 2. Current contract audit used for the runbook

Current source/configuration and maintained contracts were inspected read-only:

- `src/config/configuration.ts`: `HOST` accepts an IP literal; `PORT` defaults to 3000; `API_KEY` is optional; `ENABLE_TEST_PEERS=1` enables the peer gateway and CDC demo connection; `CDC_URL` defaults to `http://127.0.0.1:3001`; `CDC_SOCKET_PATH` defaults to `/ws`; shutdown deadline defaults to 15,000 ms and is bounded to 1–120,000 ms.
- `src/main.ts` is the standalone entrypoint. `src/app/lifecycle.ts` creates once, listens, and closes through the lifecycle contract. The approved lifecycle decision retains one-shot startup and a single 15-second default total shutdown deadline.
- `src/infrastructure/http/http-server.ts` keeps public `GET /health`, then applies API-key middleware before `/api` routes. `tests/http-gateway.test.ts` records the eleven retired route/method combinations and expected missing/wrong-key 401 and valid-key 404 results, plus valid `/api/messages` 202 and invalid-body 400. These are assertion/source evidence, not C runtime observations.
- `docs/HTTP_API_DESIGN.md` and `docs/flows/DF-07_CDC_TASK_REQUEST_INTEGRATION.md` retain HTTP, Socket.IO `/session` and `/worker`, CDC Socket.IO engine path `/ws`, feature-gated `/peers`, task request/result and resource-selection contracts. Existing actual-process examples/tests include `tests/support/mock-cdc.ts`, `tests/cdc-session.test.ts`, `tests/cdc-aa-task-roundtrip.test.ts`, `tests/aa-resource-selection-routing.test.ts`, `tests/peer-forwarding.test.ts`, and `tests/f09-task-result-receipt.test.ts`.
- M12 and M13 locations are explicitly overrideable through `AS_TASK_STORE_DIR` and `AS_SELECTION_STORE_DIR`; defaults are `./data/tasks` and `./data/resource-selections`. Current stores and atomic shared-file persistence are source-retained. The active database/SQLite implementation and configuration were removed in SRD.2; no compatibility handler is expected.
- Current API and tests establish status/body expectations, but not process-level actual observations for this checkpoint. Static source removal and unchanged fixture checksums cannot prove absence of file reads; the operator runbook requires syscall/file-access observation if available and requires that limitation to be reported honestly.

## 3. Gate results

| Gate | Result | Evidence / limitation |
|---|---|---|
| C.1 snapshot/runtime/isolation | **PARTIAL** | Expected HEAD and archive digest are recorded in A/B; Human Operator confirms required disposable snapshot/runtime for regression commands. Exact C process-owned HOME/TMP/store/log/fixture paths and a currently available compiled standalone copy were not supplied. Pinned Node/npm binaries exist but C did not verify their versions. |
| C.2 standalone `dist/src/main.js` startup, readiness, `/health`, SQLite absence/artifacts | **BLOCKED / NOT RUN** | No disposable built execution tree remained. Recreating it entails dependency/build execution and listener/process observation; existing sandbox child/listener blockers are unchanged and prompt forbids repeating recovery or known blocked commands without changed environment. |
| C.3 retired HTTP routes and retained HTTP contracts | **NOT RUN** | Source assertions/contracts were audited. No actual HTTP statuses observed in this checkpoint. |
| C.4 CDC, Socket.IO, peer, ACK, task and selection flows | **NOT RUN** | Actual fixtures and contracts are identified above. No process-level flow was executed; no PASS is inferred from regression command success. |
| C.5 independent M12/M13 persistence and restart recovery | **NOT RUN** | Store paths and source ownership were audited. No C task-owned records, process restart, or recovery observation occurred. |
| C.6 synthetic legacy DB/WAL/SHM sentinels | **NOT RUN** | No fixtures were created and no actual former DB locations were exercised. Existing data was not accessed. Static removal cannot establish no file reads. |
| C.7 process 1 graceful termination/listener cleanup | **NOT RUN** | No owned app process was started; no signal, exit status/timing, or listener observation exists. |
| C.8 process 2 restart/recovery and graceful termination | **NOT RUN** | Dependent on C.2/C.5/C.7, all not run. |
| C.9 owned-resource cleanup | **NOT RUN** | No task-owned runtime process/resources were created in this checkpoint. |
| Regressions supplied by operator | **PASS (reused command evidence)** | All five listed commands reportedly exited 0 on the correct disposable snapshot/runtime. No counts or runtime properties are invented. |

There are no C runtime HTTP status rows, flow outcomes, process exit codes, shutdown durations, persistence recovery records, or fixture before/after measurements because no such observations were collected. This is not a zero-failure runtime result.

## 4. Consolidated Human Operator runbook for remaining C gates

Run only in the already authorized isolated disposable environment whose source archive is the expected digest above and whose prior regression commands completed. This runbook does not request environment recovery. Use new task-owned paths, preserve offline operation, constrain all listeners/clients to loopback, and stop if a prerequisite cannot be demonstrated. Do not use deployed data/configuration, production credentials/endpoints, external network, sudo/elevation, network-rule changes, or ARM lifecycle actions. Do not run regression suites again.

### 4.1 Preconditions and isolated paths

The operator must use a copy of the same verified source snapshot and the installed dependencies/build produced in that authorized environment. Set these placeholders to fresh paths beneath one task-owned disposable root; confirm every path is absent or empty before use. Use an unused high loopback port for AS (example 43873) and an unused loopback CDC fixture port (example 43874); verify they are available with ordinary unprivileged local inspection. Keep all client URLs literal `127.0.0.1`. Do not rely on DNS or unset/override ambient proxy variables.

```sh
export PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin
export HOME=<task-root>/home TMPDIR=<task-root>/tmp
export AS_TASK_STORE_DIR=<task-root>/m12-tasks
export AS_SELECTION_STORE_DIR=<task-root>/m13-selections
export API_KEY=<fresh-disposable-random-key>
export HOST=127.0.0.1 PORT=43873 SHUTDOWN_TIMEOUT_MS=15000
export ENABLE_TEST_PEERS=1 CDC_URL=http://127.0.0.1:43874 CDC_SOCKET_PATH=/ws
unset HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy NODE_OPTIONS NODE_PATH
node --version # require v22.23.5
npm --version # require 10.9.9
test -f dist/src/main.js
```

Do not use the default persistent `./data` paths. The C process, local CDC fixture, logs, task stores, selection stores and legacy sentinels must all live beneath the task root. Record paths and process ownership. For any command failure due to sandbox policy, stop and record it; do not retry, escalate, or change the environment as part of this checkpoint.

### 4.2 Synthetic legacy database sentinels

Use the accepted SRD.2 baseline/configuration evidence to enumerate former database locations; do not search or inspect any real data directories. In the task root only, make synthetic files with recognizable nonsecret bytes for each relevant former location: database sentinel, `-wal`, and `-shm` companions. Capture file inventory, byte length, SHA-256 and mtime. Record OS-level file open/read/write observation if an already permitted tool is available. Hash equality alone only proves content remained equal; it does **not** prove no reads. If no access observation is available, explicitly report that limitation.

### 4.3 Start process 1 and verify standalone HTTP

Start the compiled entrypoint directly, not a dev/test runner. Capture stdout/stderr locally and retain its PID. The shell process must be the owned Node process; do not use broad process-name kills.

```sh
node dist/src/main.js > <task-root>/as-process-1.log 2>&1 &
AS_PID=$!
```

Use bounded polling (for example 30 attempts at 250 ms) against `http://127.0.0.1:43873/health`; stop polling on first success. Require HTTP 200 and body `{"status":"ok"}`. Record the observed listen log/address and PID. If not ready within the bound, capture logs, terminate only this owned PID gracefully, and mark dependent gates BLOCKED.

With the configured disposable `API_KEY`, send each exact request below and record status for missing key, wrong key, and correct key. Do not print/log key values:

```text
GET /api/sessions
POST /api/sessions
GET /api/sessions/<id>
GET /api/process-usage
POST /api/process-usage
GET /api/aa
GET /api/browser/all
GET /api/browser/<id>
GET /api/extension/<id>
GET /api/extension/<id>/activities
GET /api/extension/<id>/tasks
```

For each request, expected missing/wrong key is 401 and correct key is ordinary unmatched 404. Verify valid `POST /api/messages` using an existing fixture envelope (`channel: worker`, event and JSON payload) returns 202 and invalid body returns 400. Confirm `/health` remains public. Record status/body, redact key, and verify no `SQLITE_DISABLED` response or retired compatibility response appears.

### 4.4 Retained process flows

Use the existing fixture implementations and message contracts from `tests/support/mock-cdc.ts` and `docs/flows/DF-07_CDC_TASK_REQUEST_INTEGRATION.md`; keep CDC fixture bound to `127.0.0.1` and AS client targets at `127.0.0.1:43873`. Exercise and record actual observations for:

1. AS outbound CDC `/ws` connection, `peerId: as` registration, `automation_vm:session:connect` acknowledgement and assigned session.
2. Socket.IO `/session` and `/worker` generic message submission/ACK behavior.
3. `/peers` only with `ENABLE_TEST_PEERS=1`; exercise CDC and peer identity/auth as the maintained fixtures do.
4. Generic/peer messaging, ACK-gated ingress, actual `automation.task.request` and `automation.task.result`, and resource-selection submission/receipt using existing fixture envelopes and ACK meanings.

Use bounded waits from existing fixture patterns. Record every flow as PASS/FAIL/BLOCKED with the observed event/ACK/result. Do not invent payloads from prose or interpret a registered test as an executed process flow. Close fixture sockets and CDC server through their own fixture cleanup.

### 4.5 M12/M13 persistence, restart, legacy comparison and shutdown

Create records only by the actual retained task and resource-selection flows above. Record exact task-owned files, formats, hashes and paths, confirming records landed separately under `AS_TASK_STORE_DIR` and `AS_SELECTION_STORE_DIR`. Capture logs and DB artifact inventory. No database should be initialized by current runtime.

Terminate process 1 with graceful `SIGTERM` to its recorded PID. Measure from signal to exit; record exact exit status and elapsed time. Require completion within the accepted 15,000 ms default total lifecycle deadline and verify the owned listener is closed. Do not use `SIGKILL` as a graceful result. After it exits, compare legacy fixture inventory/hash/size/mtime and inspect logs. Record OS file-access observation if available; otherwise say only that fixture contents were unchanged and no database artifact was observed, not that no read occurred.

Start process 2 with the same task-owned M12/M13 paths and a separate log. Recheck bounded readiness/health and query the actual retained flows to verify expected record recovery from both independent stores. Record exact recovered IDs/values and file paths. Gracefully `SIGTERM` only process 2, record exit status/time and listener cleanup, then close any remaining task-owned fixture process and verify no owned listener/process remains. Compare sentinel inventory and hashes a final time. Preserve evidence/logs in the task root until the report is updated; do not delete or modify anything outside it.

### 4.6 Required operator evidence to append

Record source archive digest, actual pinned Node/npm outputs, snapshot/build/install provenance, task root and all child paths, port ownership checks, process PID/command line, readiness timing, redacted HTTP status matrix, each observed communication flow, M12/M13 files and restart recovery, both signal exit statuses and durations, listener/resource cleanup, sentinel before/after table (path, size, mtime, SHA-256), available file-access evidence, logs, and exact failures. Keep gates independent: a blocker in startup blocks dependent runtime gates; it does not turn source/regression evidence into runtime PASS.

## 5. Safety, limitations and stop condition

The supplied clean install and regression results are accepted for the stated disposable runtime and are not repeated. They do not demonstrate standalone HTTP/Socket.IO availability, the retired-route responses at process level, M12/M13 persistence across OS-process restart, graceful signal handling, or absence of legacy DB access. No C runtime gate above is closed by this report. Existing sandbox execution restrictions remain a blocker; there is no evidence they changed. No automatic defect repair or environment recovery was attempted.

**SRD.3.C stops here.** Await review of the operator C evidence before any later checkpoint. Do not proceed to SRD.3.D, package, deploy, or claim feature acceptance.
