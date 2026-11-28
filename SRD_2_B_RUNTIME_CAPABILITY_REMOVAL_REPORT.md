# SRD.2.B — Runtime Capability Removal Report

**Repository:** AS (`vutuantrung/base-aa-backend`)
**Checkpoint:** SRD.2.B only
**Current verdict:** **IMPLEMENTED WITH FOCUSED VERIFICATION BLOCKED/PARTIAL** under the accepted SRD.2.B-D01 waiver.
**Scope outcome:** Runtime capability removal is implemented within SRD.2.B. Listener-dependent focused tests and the architecture checker are blocked by sandbox EPERM. No dependency/package cleanup or SRD.2.C work was started.

## Resume outcome — owner decision SRD.2.B-D01

**ACCEPTED: Option A — Accept Partial Baseline.** The Architecture Owner explicitly accepted the incomplete pre-modification baseline and regression attribution risk, waiving that gate for SRD.2.B only. Source modification was authorized. The partial baseline remains partial: SRD.2.A.R’s full profile exited 1 at architecture (`spawnSync git EPERM`), and its backend/playground stages did not run. The waiver does not change that history into a PASS, waive SRD.3 comprehensive verification, or authorize SRD.2.C.

Resume revalidation: branch `main`, HEAD `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` (expected exact match), no pre-existing tracked changes. The required runtime was verified using task-local `PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:$PATH`: Node `v22.23.5`, npm `10.9.9`. Existing untracked SRD reports/prompts were preserved.

### Implemented changes

- HTTP gateway: removed M14/M15/M16 route consumers, catalog router wiring, SQLite capability fields, and `SQLITE_DISABLED` response gate. API key middleware remains before route handling; `/health`, `/api/messages`, JSON parsing, admission, and error handling remain.
- Application/configuration: removed `DB_PATH`/`ENABLE_SQLITE`, `dbPath`/`enableSqlite`, SQLite overloads, `ApplicationInstance.sessions/usage/catalog`, repository acquisition, persistence handle, and database cleanup. Remaining construction/startup rollback, readiness, one-shot lifecycle, drain, and remaining cleanup order are retained.
- Retired source: deleted session, process-usage and AA catalog contracts/adapters, SQLite database/persistence infrastructure, and AA catalog router. Shared `src/shared/persistence` and M12/M13 implementations were preserved. M18 remains M18; architecture ownership assignments for M14–M17 and the deleted router path were removed.
- Retired-only tests deleted: session/process repository and HTTP tests, AA catalog API and boundary tests. `integration.test.ts` no longer asserts retired REST persistence but retains HTTP/Socket fan-out.
- Mixed tests adapted: configuration, application surface, lifecycle, startup rollback, HTTP gateway and remaining application callers. Obsolete constructor args and SQLite assertions were removed. Startup rollback retains peer/HTTP ordering and admitted-work settlement checks; drain rejection now exercises retained `/api/messages`.
- HTTP gateway test now covers all eleven removed routes with missing/wrong configured keys → 401 and valid key → 404, while retaining health and message assertions. (Execution of this matrix is blocked by the listener restriction below.)
- Test manifest minimally removed six deleted-file entries and retired M14–M17 responsibility labels from remaining rows. `nativeSQLite` schema and remaining metadata were deliberately left for SRD.2.C.
- `docs/architecture/PROJECT_STATE.md` records the current SRD.2.B result and blocked verification gates. Historical decision/debt records were not rewritten.

### Verification outcomes

| Check | Result |
|---|---|
| Runtime identity | **PASS** — Node 22.23.5 / npm 10.9.9 via task-local PATH |
| `npm run typecheck` | **PASS**, exit 0 |
| `npm run build` | **PASS**, exit 0 |
| `npm run test:manifest` | **PASS**, exit 0; 50/50 entries validated; profiles `{fast:11,integration:14,full:50}` |
| `npm run check:architecture` | **BLOCKED**, exit 1; sandbox `spawnSync git EPERM` in `discoverSourceFiles`; checker logic was not modified to bypass it |
| Focused tests | **PARTIAL/BLOCKED**; `configuration.test.ts` passed 9/9. Listener-dependent focused group failed because sandbox rejected loopback bind. Direct `node --import tsx tests/http-gateway.test.ts` confirmed `listen EPERM: operation not permitted 127.0.0.1`; no elevation was requested |
| `git diff --check` | **PASS**, exit 0 |
| Full backend/playground suites, fast/integration/full profiles | **NOT RUN** — focused listener tests blocked; SRD.3 remains mandatory |

Focused group command (Node 22.23.5, clean environment, task-owned M12/M13 paths):

```text
env -i PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin npm_config_userconfig=/dev/null AS_TASK_STORE_DIR=/tmp/srd2b-task-store AS_SELECTION_STORE_DIR=/tmp/srd2b-selection-store node --import tsx --test --test-concurrency=1 tests/configuration.test.ts tests/http-gateway.test.ts tests/application-lifecycle.test.ts tests/application-peer-ack-drain.test.ts tests/application-startup-rollback.test.ts tests/application-surface-compatibility.test.ts tests/host-binding.test.ts tests/integration.test.ts
```

The focused command exited 1: configuration passed; seven listener-dependent test files failed/canceled after the sandbox denied listeners. The direct gateway command also exited with canceled tests and an uncaught listener `EPERM`. A separate configuration run passed all 9 tests (exit 0). Human Operator verification must run the blocked architecture and focused listener gates in an already-authorized environment; do not alter verification logic or use elevation here.

### Active-source scan and scope boundary

Static scans found no active `DB_PATH`, `ENABLE_SQLITE`, `dbPath`, `enableSqlite`, `SQLITE_DISABLED`, repository, catalog router, SQLite opener, or retired module imports in `src`, `tests`, the architecture mapping, or manifest responsibility IDs. Remaining `better-sqlite3` references are confined to `package.json`, `scripts/sqlite-preflight.mjs`, and `scripts/package-for-arm.sh`; these are explicitly deferred to SRD.2.C. No DB/WAL/SHM or existing persistent/deployed data was accessed. No external network, network rules, sudo/elevation, install, or rebuild was used.

`git diff --check` passed. Current source HEAD remains the expected baseline with a dirty worktree; no commit/push. No unrelated changes observed. Residual risk: partial baseline attribution is accepted by D01, and architecture/listener focused verification remains blocked. Stop at SRD.2.B; proceed to SRD.2.C only as separately authorized.

---

## Previous blocked execution history (preserved)

The following sections preserve the original pre-D01 blocked checkpoint report. Its “blocked” decision was correct at that time and is superseded for implementation authorization only by the accepted resume decision above. The historical baseline remains incomplete and is not upgraded to a verification PASS.

## 1. Baseline authorization gate

The prompt requires explicit evidence of full baseline completion at the expected commit/runtime, or explicit owner acceptance of the incomplete baseline gate, before source edits. Neither condition is present.

| Item | Evidence / disposition |
|---|---|
| Expected and observed HEAD | `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` — exact match |
| Branch | `main` |
| Tracked working-tree changes at entry | None; no staged or modified tracked paths |
| Runtime in this shell | Node `v24.21.0`, npm `11.19.0`; required Node `v22.23.5`, npm `10.9.9` |
| Accepted recovery evidence | SRD.2.A.R verified Node 22.23.5/npm 10.9.9 in an isolated checkout, but `npm run test:full` exited 1 at architecture checking due to `spawnSync git EPERM` |
| Baseline test coverage | Backend and playground suites were **NOT RUN**; no assertion totals or full-profile completion evidence |
| Existing PASS evidence reused | `test:manifest` 56/56 discovered entries, typecheck, build, native preflight and in-memory native addon check, as detailed in SRD.2.A.R |
| Owner acceptance of incomplete gate | None supplied in the accepted inputs |
| Authorization decision | **BLOCKED** — do not modify source until full baseline completion is explicitly evidenced or the owner explicitly accepts the incomplete baseline gate |

The user-provided 32/32 passing summary is not a substitute for this gate: the accepted recovery report states command identity, full-profile completion and exit code are unconfirmed, and records that backend/playground tests did not run.

## 2. Repository state and preservation

At entry, the tracked source matched the expected baseline. Existing untracked accepted reports/prompts were preserved:

- `SRD_1_IMPLEMENTATION_PLAN_REPORT.md`
- `SRD_2_A_BASELINE_CHARACTERIZATION_REPORT.md`
- `SRD_2_A_R_ENVIRONMENT_RECOVERY_AND_BASELINE_VERIFICATION_REPORT.md`
- `prompts/SRD_1_IMPLEMENTATION_PLANNING_CODEX_PROMPT.md`
- `prompts/SRD_2_A_BASELINE_CHARACTERIZATION_CODEX_PROMPT.md`
- `prompts/SRD_2_B_RUNTIME_CAPABILITY_REMOVAL_CODEX_PROMPT.md`

This report is the only new path. No branch, HEAD, existing artifact, runtime data, dependency installation, or deployment state was changed.

## 3. Accepted scope and decision traceability

The accepted SRD.1 plan, SRD.0 impact discovery, SRD.2.A baseline characterization, and SRD.2.A.R recovery report were reused; broad discovery was not repeated. The twelve accepted SR-001–SR-009/SRG-01–03 decisions and PA-01–PA-04 remain binding for a future authorized implementation checkpoint. No source implementation occurred, so no decision is reported as implemented.

| Accepted policy | SRD.2.B disposition |
|---|---|
| SR-001, SR-002; SRG-01/02/03 | Runtime capability removal not started |
| SR-003, SR-004 | No SQLite infrastructure or independent file persistence changed |
| SR-005, SR-006 | IDs and legacy DB/WAL/SHM untouched |
| SR-007, SR-008 | Contract/configuration/dependency/tooling removal not started |
| SR-009 | Comprehensive verification remains for SRD.3 |
| PA-01 | Reused accepted baseline evidence; did not repeat checks to bypass the gate |
| PA-02 | No partial runtime detach was made |
| PA-03 | `nativeSQLite` metadata/schema work remains deferred to SRD.2.C |
| PA-04 | Implementation, verification, and governance closure remain separate |

### Supersession scope

The prompt’s accepted decisions scopedly supersede conflicting prior architecture decisions for the planned removal of SQLite and M14 Generic Session, M15 Process Usage, M16 AA Catalog, and M17 SQLite infrastructure; retirement of IDs without reuse/renumbering; and complete removal of those contracts without compatibility aliases. Unknown external consumers of retired contracts are accepted within that scope. Mixed-version task protocol compatibility is out of scope. No historical architecture document was rewritten, and no supersession was enacted in source because the baseline gate blocked implementation.

## 4. Implementation and assertion ledger

No files or symbols were edited or removed. The planned route, application, module, test, and ownership-mapping changes remain **NOT STARTED**. Accordingly, no route was removed, no HTTP response behavior was changed, no retained assertion was adapted or removed, and no manifest reconciliation was performed.

The accepted prompt’s contract matrix remains the future implementation ledger:

- Planned removal: `GET/POST /api/sessions`, `GET /api/sessions/:id`, `GET/POST /api/process-usage`, `GET /api/aa`, `GET /api/browser/all`, `GET /api/browser/:id`, `GET /api/extension/:id`, `GET /api/extension/:id/activities`, and `GET /api/extension/:id/tasks`.
- Planned retained behavior: `/health`, `/api/messages`, API authentication before routing, body parsing, admission/error handling, CDC `/ws`, Socket.IO `/session` and `/worker`, feature-gated `/peers`, generic/peer messaging, M12/M13 file persistence and `automation.task.request/result` behavior.
- Planned auth assertion: with configured API key, missing/wrong key remains 401; valid key for removed paths reaches ordinary unmatched 404.
- Planned retained assertions include lifecycle construction/startup rollback, root-cause reporting, readiness, one-shot lifecycle, bounded drain, resource cleanup ordering, feature modes, ACK semantics, outbox formats/locations, dedupe, locks, recovery, retries, uncertain-state policy and shutdown guarantees.

No tests were removed, weakened, adapted, or added. No architecture ownership mapping changed. No manifest rows changed. Any future mixed-test adaptation or minimal manifest reconciliation remains contingent on an authorized implementation checkpoint and the baseline gate.

## 5. Verification, safety, and outcomes

| Gate/check | Outcome |
|---|---|
| HEAD and tracked status | **PASS** — expected commit, clean tracked tree |
| Required runtime in current shell | **BLOCKED** — current shell is Node 24.21.0/npm 11.19.0 |
| Full baseline authorization | **BLOCKED** — accepted recovery run failed at architecture (`spawnSync git EPERM`) before backend/playground stages |
| Source changes | **NOT RUN** — deliberately stopped before edits |
| Typecheck/build/test/architecture after implementation | **NOT RUN** — no implementation exists |
| Safety constraints | **PASS** — no external network, network rules, elevation, sudo, deployed state, credentials, existing persistent data, installs, or rebuilds were accessed or changed |

Exact baseline commands and exit codes are recorded in [SRD.2.A.R](SRD_2_A_R_ENVIRONMENT_RECOVERY_AND_BASELINE_VERIFICATION_REPORT.md). This report does not reinterpret its full-profile exit 1 as a pass. No verification command was run during this blocked checkpoint beyond read-only identity/status inspection.

## 6. Change summary and remaining risks

- Changed files: this report only.
- Source/test/config/tooling changes: none.
- New untracked files: this report; all entry-time untracked reports/prompts preserved.
- Diff summary: no tracked diff; one added untracked checkpoint report.
- Unexpected changes: none observed.
- Baseline risks: backend and playground baseline behavior remains uncharacterized at the expected runtime; architecture checker child-process permission remains unresolved. The 32/32 summary remains unverified against an exact command, full-profile completion and exit code.
- SRD.2.C readiness: **NOT READY**. SRD.2.B implementation is blocked at its authorization gate, and no dependency/tooling phase may be inferred or started.

## 7. Next step

Obtain either (a) explicit evidence that the full baseline completed at `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` under Node `v22.23.5`/npm `10.9.9`, or (b) explicit owner acceptance of the incomplete baseline gate. Then resume only the authorized SRD.2.B checkpoint, revalidate source drift, and follow the accepted decisions and PA-01–PA-04. This report does not authorize SRD.2.C, SRD.3, commit, or push.
