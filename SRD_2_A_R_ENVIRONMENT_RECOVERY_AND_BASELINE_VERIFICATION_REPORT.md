# SRD.2.A.R — Environment Recovery & Baseline Verification Report

**Repository:** AS (`vutuantrung/base-aa-backend`)
**Checkpoint:** SRD.2.A.R only
**Verdict:** **BLOCKED** — runtime and isolated preflight checks passed, but the full profile stopped at the architecture step when the sandbox denied its child `git` process. Backend and playground suites did not run.
**SRD.2.B readiness:** **NOT READY**; do not treat this as a complete baseline characterization.

## 1. Scope and inherited evidence

This recovery reused the accepted SRD.1 plan, PA-01–PA-04 and the SRD.2.A checkpoint. Discovery and planning were not repeated. The earlier checkpoint had the expected source baseline but stopped at its Node/npm version gate before running verification. No production or test changes were made in this checkpoint.

The prior characterization identifies `npm run test:manifest` and `npm run test:full` as the optimized verification set. PA-01 favors the full profile plus manifest validation; PA-02–PA-04 constrain the future implementation and governance work and were not changed here. The accepted SRD.1 inventory records 56 manifest entries (11 fast, 17 integration, 56 full) and 12 accepted feature decisions; this report does not reclassify those decisions.

## 2. Baseline identity and working-tree evidence

| Item | Evidence |
|---|---|
| Expected / observed HEAD | `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` / exact match |
| Branch | `main` in the original checkout |
| Original checkout status before verification | Pre-existing untracked SRD.1 and SRD.2.A reports/prompts; no tracked modifications. |
| Verification checkout | Local detached clone at the same exact commit under `/tmp/srd-2ar.LY4QFB/checkout`; its Git object store shared locally with the source repository. No remote was contacted. |
| Original checkout after verification | Same HEAD and same pre-existing untracked paths; no generated build output was written there. This report is the requested new artifact. |

The first attempt to create a Git worktree could not write `.git/worktrees` because that metadata directory is read-only. It made no source change. A detached local clone in `/tmp` provided a writable, isolated Git checkout instead. The existing dependency directory was linked into that temporary checkout; no install or rebuild was performed.

## 3. Runtime recovery and dependency compatibility

The required runtime was already installed locally at `/home/parker/.nvm/versions/node/v22.23.5/bin` and was selected with a task-local `PATH`.

| Check | Result |
|---|---|
| `node --version` | `v22.23.5` — PASS |
| `npm --version` | `10.9.9` — PASS |
| Installed dependencies | Existing `node_modules` linked read-only for execution; no package install/download. |
| Native addon | `better-sqlite3` loaded under Node ABI 127 and passed an in-memory open/query/close check — PASS. No repository database or persistent data was opened. |

The profile’s own native SQLite preflight also passed under the same runtime. No native dependency was rebuilt.

## 4. Isolation and safety evidence

Verification ran from the detached temporary clone, with a clean environment (`env -i`), the required runtime directory on `PATH`, npm user configuration set to `/dev/null`, and npm cache directed to `/tmp/srd-2ar.LY4QFB/npm-cache`. `AS_TASK_STORE_DIR` and `AS_SELECTION_STORE_DIR` pointed to task-owned temporary paths. The build wrote only to the temporary checkout’s `dist` directory. Those task/selection store directories were not created before the profile stopped.

The profile’s architecture check attempted to spawn `git` in the temporary clone and received `EPERM`; the runner then exited before typecheck/build/backend/playground stages. The separate typecheck and build ran successfully in that same isolated checkout. No backend or playground test fixture ran, so child-process and loopback-listener execution/permission was not exercised and is **unverified**. The checkpoint therefore makes no claim that listener permissions are available.

No deployed state, credentials, existing persistent data, external network, network rule, or system network configuration was accessed. No elevated permission or sudo was used or requested. No install, download, native rebuild, commit, or push occurred.

## 5. Exact commands and dispositions

All commands below ran with the isolated environment described above, unless stated otherwise. `timeout 1200s` bounded the full-profile command. The initial `git worktree add` failure is documented in section 2.

| Command | Exit | Result |
|---|---:|---|
| `env -i PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin npm_config_userconfig=/dev/null node --version` | 0 | `v22.23.5` |
| `env -i PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin npm_config_userconfig=/dev/null npm --version` | 0 | `10.9.9` |
| `PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:$PATH node -e "const Database=require('better-sqlite3'); const db=new Database(':memory:'); const row=db.prepare('select 1 as value').get(); db.close(); if(row.value!==1) process.exit(2); process.stdout.write('better-sqlite3 in-memory query passed\\n')"` | 0 | Existing native addon loaded and in-memory query passed. |
| `env -i PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin npm_config_userconfig=/dev/null npm_config_cache=/tmp/srd-2ar.LY4QFB/npm-cache AS_TASK_STORE_DIR=/tmp/srd-2ar.LY4QFB/task-store AS_SELECTION_STORE_DIR=/tmp/srd-2ar.LY4QFB/selection-store npm run test:manifest` | 0 | Validated 56 manifest entries against 56 discovered tests; profile counts `{fast:11,integration:17,full:56}`. Npm emitted three `Failed to create stream fd: Operation not permitted` warnings, but the validator completed successfully and npm exited 0. |
| `env -i PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin npm_config_userconfig=/dev/null npm_config_cache=/tmp/srd-2ar.LY4QFB/npm-cache AS_TASK_STORE_DIR=/tmp/srd-2ar.LY4QFB/task-store AS_SELECTION_STORE_DIR=/tmp/srd-2ar.LY4QFB/selection-store timeout 1200s npm run test:full` | 1 | Native SQLite preflight passed (Node `v22.23.5`, ABI 127). Architecture step failed because `scripts/check-architecture.ts` received `spawnSync git EPERM` while running `git ls-files`. Runner stopped there; timeout did not expire. |
| `env -i PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin npm_config_userconfig=/dev/null npm_config_cache=/tmp/srd-2ar.LY4QFB/npm-cache AS_TASK_STORE_DIR=/tmp/srd-2ar.LY4QFB/task-store AS_SELECTION_STORE_DIR=/tmp/srd-2ar.LY4QFB/selection-store npm run typecheck` | 0 | TypeScript no-emit check passed. |
| `env -i PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin npm_config_userconfig=/dev/null npm_config_cache=/tmp/srd-2ar.LY4QFB/npm-cache AS_TASK_STORE_DIR=/tmp/srd-2ar.LY4QFB/task-store AS_SELECTION_STORE_DIR=/tmp/srd-2ar.LY4QFB/selection-store npm run build` | 0 | Build passed; output confined to temporary checkout `dist`. |

The npm commands emitted stream-FD warnings from the execution environment, but the reported exit codes above are their actual process exit codes. No test assertion totals are available: manifest validation reports discovery/registration counts, not test executions.

## 6. Verification coverage ledger

| Check | Disposition |
|---|---|
| Required runtime identity | **PASS** — exact Node/npm versions selected and verified. |
| `better-sqlite3` compatibility | **PASS** — direct in-memory query and profile preflight passed. |
| `npm run test:manifest` | **PASS** — 56/56 discovered tests validated; 11/17/56 profile membership counts. |
| Architecture check inside `test:full` | **BLOCKED/FAIL** — sandbox `spawnSync git EPERM`; no retry or bypass. |
| Typecheck | **PASS** — separately run because the full profile stopped before reaching it. |
| Build | **PASS** — separately run in isolated checkout. |
| Backend tests | **NOT RUN** — full profile stopped before this stage. No test/assertion pass count. |
| Playground tests | **NOT RUN** — full profile stopped before this stage. No test/assertion pass count. |
| Child processes / loopback listeners | **UNVERIFIED** — test stages that exercise them were not reached. |
| Persistence fixtures | **ISOLATED, NOT EXERCISED** — task-local store paths were configured; neither directory was created before the stop. |

No independent test command was run after the profile failure: it would overlap with the uncompleted full profile and could exercise the same child-process/listener capabilities before their sandbox availability is established. The only separate checks were typecheck and build, which are isolated and do not start those fixtures.

## 7. Blockers and next checkpoint readiness

**Blocker:** The architecture checker’s child `git` process is denied by the current sandbox (`spawnSync git EPERM`). Since the full profile halts at this step, backend and playground baseline results are unavailable. Loopback listener permissions are not established by this run.

**SRD.2.B readiness: BLOCKED / NOT READY.** The runtime, native addon, manifest, typecheck and build evidence are positive, but the required full baseline profile did not complete. Do not proceed on the assumption that backend/playground behavior is characterized. Resolve the sandbox execution restriction through an already-authorized environment or configuration, without bypassing controls, then rerun the audited verification set. This report does not authorize SRD.2.B.

**Stopped after SRD.2.A.R.** No SRD.2.B work was started.
