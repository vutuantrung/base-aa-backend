# SRD.3.A — Static & Clean Environment Verification

## Authority and inputs
Execute SRD.3.A only for AS (`base-aa-backend`, main). Reuse AGENTS.md, active PROJECT_STATE.md, accepted SRD.1 plan, SRD.2.A/A.R, SRD.2.B/C/D reports. All twelve accepted decisions, PA-01–04 and SRD.2.B-D01 remain binding. Original HEAD: `fae1bd275c07336f725d81e1ab27fb7bf5ae621e`; verify current cumulative dirty B–D worktree, not a pristine baseline checkout. Stop on incompatible drift. D01 waived only the incomplete pre-modification baseline; no comprehensive gate is waived.

## Safety and authority
Verification only: no production/test/tooling/governance edits, commits, pushes, resets, dependency upgrades, deployment or ARM changes. No external network, network-rule changes, elevated permissions or sudo. Do not read/copy credentials, .env secrets, existing runtime data, DB/WAL/SHM, or deployed state. Do not mutate original node_modules or npm cache. Offline clean install is authorized only in a task-owned disposable directory using a task-owned cache populated from permitted local npm package cache artifacts (not credentials). No network fallback. If necessary prerequisites are missing, mark BLOCKED. Never bypass sandbox restrictions or ask for elevated execution. Do not re-run known EPERM commands unless execution environment has demonstrably changed.

## A.1 Source identity and isolation
Record HEAD, branch, tracked status and a reproducible digest of the actual cumulative source snapshot (including relevant untracked source if any; exclude report/prompt artifacts from source digest). Use an allowlist of required source, tests, scripts, manifests, lockfiles and non-secret build configuration. Exclude old node_modules, dist, runtime data and secrets. Preserve tracked-file discovery semantics for the architecture checker: use a disposable local repository with equivalent tracked inventory and cumulative changes if permitted; otherwise mark architecture verification BLOCKED, do not alter checker or fake git output. Verify original worktree is unchanged by this checkpoint except the requested report. Pin Node v22.23.5/npm 10.9.9 via the previously verified local runtime PATH. Use sanitized environment, isolated HOME/npm config/cache and task-owned data paths.

## A.2 Static removal and integrity
Reuse D evidence; check snapshot identity and perform targeted scans against active source/tests/scripts/manifests/lock. Verify no retired SQLite runtime, config, package, preflight, compatibility aliases or active nativeSQLite metadata; distinguish negative route assertions and historical records from active behavior. Verify M14–17 retired, M18 unchanged, M19 next; M12/M13/shared persistence unchanged relative to accepted scope. Verify root lock/manifest consistency and no retained version changes (165→129 non-root records, 36 removals). Do not redo broad discovery.

## A.3 Clean offline install
Verify no node_modules or dist in disposable copy. Inspect applicable root and dependency lifecycle scripts and cache prerequisites without executing unsafe scripts. Use pinned runtime and task-local npm cache; run `npm ci --offline --no-audit --no-fund` only if scripts can be safely executed within authorized offline boundaries. If scripts cannot be safely verified, an explicitly labeled `--ignore-scripts` install may provide partial dependency evidence only; do not equate it to ordinary clean install. Record command, exit code, cache limitations and script policy. Missing cache artifact means BLOCKED, never retry online. Do not symlink existing node_modules or use global dependency fallback. Ensure NODE_PATH and inherited config cannot resolve old dependencies.

## A.4 Actual installed graph
After clean install, inspect `npm ls --all --json` and installed package manifests in the disposable tree. Verify absence of better-sqlite3, @types/better-sqlite3, and SQLite-only removed graph entries; distinguish platform-specific optional packages from missing required dependencies. Verify 8 retained direct dependencies and lock-resolved versions, no unexpected/extraneous dependencies, no SQLite native addon. Record actual evidence; do not infer physical absence from lock alone.

## A.5 Architecture enforcement
Run `npm run check:architecture` with unchanged rules and correct tracked inventory if environment permits. Known `spawnSync git EPERM` must be reported BLOCKED if unchanged. Provide exact safe Human Operator commands and snapshot prerequisites for any blocked check. Do not disable rules or substitute static scans for checker PASS.

## A.6 Manifest
Run `npm run test:manifest` in clean tree. Expected 50 discovered/manifest entries, profiles 11/14/50. Counts are files, not assertions. Generic requirement metadata remains; historical inventory untouched.

## A.7 Clean typecheck/build
Run `npm run typecheck` and `npm run build` against fresh installed dependencies. Record exit codes and build artifact location; no original dist modification. If clean install is blocked, mark dependent checks BLOCKED or explicitly partial; prior D results are not clean-install evidence. Do not run full regression, listener tests, package generation or managed startup here.

## Deliverable
Write `SRD_3_A_STATIC_CLEAN_ENVIRONMENT_VERIFICATION_REPORT.md` with source identity/digest, isolation setup, runtime, exact commands and exits, A.1–A.7 dispositions (PASS/FAIL/BLOCKED/NOT RUN), installed graph evidence, safety checks, carry-forward mapping to accepted RV/V ledger where supported by SRD.1, and precise Human Operator prerequisites/commands for blockers. Separate environment blockers from actual code defects. If defects appear, report and stop without repair. Record original source preservation and any deviations. Do not claim full baseline or feature acceptance. SRD.3.B is not authorized by this prompt. Stop at report.
