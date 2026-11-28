# SRD.3.A — Static & Clean Environment Verification Report

**Checkpoint:** SRD.3.A only
**Outcome:** Static and manifest checks pass; dependency graph evidence is partial; ordinary clean install and architecture enforcement are **BLOCKED** by sandbox process-spawn `EPERM`. No implementation defect was found.
**Source:** `main` at `fae1bd275c07336f725d81e1ab27fb7bf5ae621e`; cumulative SRD.2.B–D working tree, uncommitted.

## 1. Identity, preservation and snapshot

Reused the accepted SRD.1 plan, SRD.2.A/A.R, SRD.2.B/C/D reports and active `PROJECT_STATE.md`. The twelve accepted decisions, PA-01–04 and SRD.2.B-D01 remain binding; D01 does not waive the comprehensive SRD.3 gate. Current HEAD and branch match the recorded SRD.2.D state. The tracked dirty tree is the expected cumulative B–D implementation/documentation; supplied reports/prompts and the SRD.3.A prompt were preserved. No untracked source/test files were present.

An allowlisted source archive was built from 130 current tracked files under `src/`, `tests/`, `testing/`, `scripts/`, `package.json`, `package-lock.json`, `tsconfig.json` and `docs/testing/R7_7_TEST_MANIFEST.json`. Deleted tracked paths were omitted from the current archive; no untracked source existed. Report/prompt artifacts, `.git`, `node_modules`, `dist`, `.env`, runtime data and secrets were excluded.

| Isolation item | Evidence |
|---|---|
| Source archive | `/tmp/srd3a-verification/source-snapshot.tar` |
| Reproducible SHA-256 | `43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d` |
| Fresh build/test copy | `/tmp/srd3a-verification/source`; started with no `node_modules` or `dist`. |
| npm cache | Task-local `/tmp/srd3a-verification/npm-cache`; populated only from local cache tarballs, not credentials. |
| HOME/config/TMP | `/tmp/srd3a-verification/home`, `/dev/null` npm user config, task-local temp path. `NODE_PATH` and inherited user configuration were absent (`env -i`). |
| Node/npm | Verification/install commands used sanitized PATH with Node `v22.23.5` and npm `10.9.9`; both verified. The inherited shell default was Node `v24.21.0` / npm `11.19.0` and was used only for read-only inspection before the pinned checks. |
| Original checkout/dependencies/cache | No source/test/tooling files or original `node_modules` were changed. Original npm cache was read only; no install ran against it. The only requested repo artifact from this checkpoint is this report. |

The archive digest can be reproduced from the same checkout and allowlist with `git ls-files` plus normalized tar metadata (`--sort=name --mtime=@0 --owner=0 --group=0 --numeric-owner`). The archive contains current cumulative source, not a pristine HEAD checkout.

## 2. A.1–A.2 — identity, static removal and lock integrity

| Gate | Result | Evidence |
|---|---|---|
| A.1 source identity/isolation | **PASS** | Expected HEAD/branch; 130-file allowlist archive and digest above; clean disposable copy excluded old dependencies/build output/secrets. No relevant untracked source. |
| A.2 active SQLite/removal scan | **PASS** | Targeted scan over active source, tests, playground, scripts, root package/lock and maintained manifest returned no matches for `DB_PATH`, `ENABLE_SQLITE`, `dbPath`, `enableSqlite`, `SQLITE_DISABLED`, `better-sqlite3`, `@types/better-sqlite3`, `nativeSQLite`, `sqlite-preflight`, retired module paths or database infrastructure paths. The old route strings remain only as intentional negative assertions in `tests/http-gateway.test.ts`; historical records are not active implementation. |
| A.2 module/data scope | **PASS (static)** | Current `MODULE_BOUNDARIES.md` marks M14–M17 retired/reserved, M18 unchanged and M19 next. Reused D’s source audit that M12/M13 workflow/file persistence, shared atomic JSON/outbox helper, record formats/locations, locks and lifecycle remain unchanged. No DB/WAL/SHM or runtime data was accessed. |
| A.2 lock integrity | **PASS** | Rechecked original-baseline lock vs current: 165 → 129 non-root records; 36 removed; zero version changes among shared records. Root dependencies/devDependencies/optionalDependencies/engines match `package.json`; all eight retained direct dependencies are represented. This reproduces SRD.2.D evidence; no lock generation was run. |

Historical generated `docs/testing/R7_7_TEST_INVENTORY.json` remains untouched. It is the R7.7.A snapshot and has no active generator/consumer. The maintained manifest remains the current inventory.

## 3. A.3 — clean offline install and lifecycle scripts

The original local npm cache was inspected read-only through cacache APIs. It contained 3.4 GB / 14,363 cache files. From it, 103 applicable Linux/x64 lock tarballs (12,742,115 bytes) were integrity-checked against the current lock and copied into the task-local cache. The 26 uncached tarballs are optional binaries for other OS/architectures, including macOS-only `fsevents`; no applicable Linux/x64 artifact was missing. The copied cache contains package tarball artifacts only; no `.npmrc`, credentials or original cache files were copied or changed.

Root package scripts define no install/prepare hook. Lockfile lifecycle inspection found `esbuild@0.28.2` and `fsevents@2.3.3` with install scripts. `fsevents` is Darwin-only and is not applicable to this Linux/x64 copy. The esbuild `postinstall` checks/resolves the matching optional `@esbuild/linux-x64@0.28.2` package and then executes its local binary to validate the version; only if the binary package cannot be resolved does this script attempt npm install/direct HTTPS fallback. The matching optional binary tarball was cached and the ordinary install log reached the local binary version check; no fallback/network request occurred.

| Install command | Exit | Disposition |
|---|---:|---|
| `npm ci --offline --no-audit --no-fund` with sanitized environment, task-local HOME/cache, Node/npm pinned | 1 | **BLOCKED** — esbuild postinstall’s `spawnSync …/node_modules/esbuild/bin/esbuild EPERM`. The error occurred while invoking the local binary for `--version`; sandbox process execution is the blocker. It is not a cache miss or package-resolution failure. |
| `npm ci --offline --no-audit --no-fund --ignore-scripts` with the same isolated environment | 0 | **PARTIAL ONLY** — completed offline (`added 103 packages`). Lifecycle scripts were skipped; this does not establish an ordinary clean install or configured esbuild postinstall. |

The actual first command was:

```text
env -i HOME=/tmp/srd3a-verification/home TMPDIR=/tmp/srd3a-verification/tmp PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin npm_config_userconfig=/dev/null npm_config_cache=/tmp/srd3a-verification/npm-cache npm_config_offline=true npm_config_audit=false npm_config_fund=false npm ci --offline --no-audit --no-fund
```

The fallback command appended `--ignore-scripts`. Both ran only in `/tmp/srd3a-verification/source`. No network fallback, elevated action or install against original `node_modules`/npm cache occurred. Npm emitted sandbox stream-FD warnings; the actual exit codes are listed above.

## 4. A.4 — installed graph after partial install

`npm ls --all --json` exited 0 after the explicitly partial `--ignore-scripts` installation. Its parsed tree reported 214 installed dependency occurrences, zero problems, zero extraneous entries, and no missing required dependency. The eight direct package versions were express 5.3.0, socket.io 4.8.4, socket.io-client 4.8.4, zod 4.6.7, @types/express 5.0.6, @types/node 22.20.5, tsx 4.23.15 and typescript 5.9.3. `better-sqlite3`, `@types/better-sqlite3`, SQLite-related names and native SQLite addon were absent from the actual task-local installed graph and package directories.

**A.4 status: PASS for graph inspection, with the explicit `--ignore-scripts` limitation.** This records physical installed-tree evidence; it is not a clean-install PASS.

## 5. A.5–A.7 — architecture, manifest, typecheck and build

| Gate | Result | Evidence |
|---|---|---|
| A.5 architecture enforcement | **BLOCKED / NOT RUN** | SRD.2.B/D records `spawnSync git EPERM`; current environment has not demonstrably changed. The clean source archive intentionally has no `.git`; no fake git output or checker modification was used. The checker was not retried. |
| A.6 manifest | **PASS** | `npm run test:manifest`, exit 0 in clean allowlist copy: 50 manifest entries = 50 discovered; profile file counts fast 11, integration 14, full 50. Counts are files, not assertions. |
| A.7 typecheck | **PASS (partial-install context)** | `npm run typecheck`, exit 0 after `--ignore-scripts` install. |
| A.7 build | **PASS (partial-install context)** | `npm run build`, exit 0 after `--ignore-scripts` install. Output `dist/src/main.js` exists only at `/tmp/srd3a-verification/source/dist/src/main.js`. |

Manifest, typecheck and build were run with sanitized environment, task-local HOME/npm cache, no `NODE_PATH`, Node `v22.23.5` and npm `10.9.9`. Typecheck/build use locally installed TypeScript and do not establish that esbuild’s lifecycle script completed. No full regression, listener test, package generation or managed startup was run in this checkpoint.

## 6. RV/V carry-forward

| Accepted ledger item | SRD.3.A evidence / remaining status |
|---|---|
| RV-01 / V03 clean install and no native package | **PARTIAL:** lock/manifest and actual `--ignore-scripts` graph are clean; ordinary `npm ci` is BLOCKED at esbuild postinstall spawn. Full isolated startup is not run. |
| RV-02 / V01 / V02 source removal and architecture | Static scan, retired IDs and lock are **PASS**; architecture checker remains **BLOCKED / NOT RUN** due known `spawnSync git EPERM`. |
| RV-03 / V05 local HTTP, Socket.IO, CDC and peer assertions | **NOT RUN**; listener-dependent checks retain known `listen EPERM` blocker. All eleven route/auth assertions are present per D, not runtime-executed here. |
| RV-04 / RV-05 compile surface and config removal | Active-key/path scan **PASS**; clean-copy typecheck **PASS (partial install)**. Configuration behavior tests were not rerun in A. |
| RV-06 manifest, tooling and packaging | Manifest **PASS**; active preflight/native metadata scan **PASS**. Package generation **NOT RUN** by A scope. |
| RV-07 clean install/typecheck/build/startup | Typecheck/build pass only under scripts-ignored graph; ordinary install **BLOCKED** and startup **NOT RUN**. |
| RV-08 no legacy database access | No DB/WAL/SHM or runtime data accessed; no disposable SQLite fixture was needed or created. Hash-before/after fixture gate remains **NOT RUN**. |
| V04 full profiles/backend/playground | **NOT RUN**; mandatory later verification, no coverage or acceptance inferred. |
| V06 package archive/managed runtime | **NOT RUN**; outside A scope and requires separately isolated prerequisites. |

## 7. Defects, safety and operator prerequisites

No source or test defect was found. The `npm ci` failure is classified as a sandbox process-spawn blocker, not a code failure. No source/test/tooling/governance file, commit or branch was changed; no external network, package fetch, network rule, sudo/elevation, deployment, credentials or existing runtime data were touched. The original worktree remained unchanged except for this requested report. Original `node_modules` and npm cache were not modified.

To complete blocked environment evidence, a Human Operator needs a disposable source snapshot with the same tracked inventory, pre-populated task-local offline tarball cache, and an execution environment that permits the esbuild child process and child `git` process. Safe commands, run only in that disposable copy:

```text
# Ordinary offline install (must start from a fresh copy with no node_modules/dist)
env -i HOME=<task-home> TMPDIR=<task-tmp> PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin npm_config_userconfig=/dev/null npm_config_cache=<task-cache> npm_config_offline=true npm ci --offline --no-audit --no-fund

# Architecture check after a local snapshot repository tracks the equivalent source inventory
git init
git add src tests testing scripts package.json package-lock.json tsconfig.json docs/testing/R7_7_TEST_MANIFEST.json
env -i HOME=<task-home> PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin npm_config_userconfig=/dev/null npm_config_cache=<task-cache> npm run check:architecture
```

The snapshot must contain the cumulative B–D current files, no historical database/runtime data, no credentials, and no dependency or build directories. The local repository is only to provide real `git ls-files` discovery for the unchanged checker; do not commit or fake checker output. If the sandbox still denies either spawn, retain **BLOCKED**. Do not switch online or use elevation.

**SRD.3.A stops here.** This report does not claim complete baseline, feature acceptance, or authorize SRD.3.B.
