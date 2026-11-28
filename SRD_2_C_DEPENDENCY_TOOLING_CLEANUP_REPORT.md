# SRD.2.C — Dependency & Tooling Cleanup Report

**Repository:** AS (`vutuantrung/base-aa-backend`)
**Checkpoint:** SRD.2.C only
**Status:** **IMPLEMENTED; focused verification partial**
**Source HEAD at entry/exit:** `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` (`main`, not committed)

## Scope, baseline and preservation

Read `AGENTS.md`, active `docs/architecture/PROJECT_STATE.md`, the accepted SRD.1 implementation plan, SRD.2.B report and this prompt. Reused accepted discovery; no baseline recovery or broad discovery was repeated. The accepted twelve SR decisions and PA-01–PA-04 remain binding. PA-01 preserved profile selection, exact Node baseline enforcement, failure propagation, architecture/typecheck/build, serial backend and playground coverage. PA-02’s coherent B runtime removal is retained. PA-03 is completed here with full active `nativeSQLite` metadata removal. PA-04 is followed: implementation, verification and governance closure remain distinct.

At entry HEAD exactly matched B’s resume outcome. The tracked dirty set and untracked SRD reports/prompts were present as expected. The B report confirms removal of M14–M17 runtime capability and retired route/module files, preservation of M12/M13 and shared persistence, and focused adaptations. No B changes, reports, prompts or other untracked artifacts were overwritten. The B worktree includes an inherited syntax error in `tests/host-binding.test.ts:22`: `createApplication({ corsOrigin: * })`; this is outside C scope and was left unchanged.

Runtime used for verification: Node `v22.23.5`, npm `10.9.9`, selected through `/home/parker/.nvm/versions/node/v22.23.5/bin` in task-local PATH. No dependency install/rebuild, external network access, deployment/state/data access, elevation or sudo occurred. The first exploratory npm command used `--omit=optional`; it completed without modifying the lock or manifest, and its output was not used as evidence. The actual lock update used offline, lockfile-only mode with scripts disabled.

## C-only change ledger

C changes relative to entry (not relative to HEAD):

| Path | Change |
|---|---|
| `package.json` | Removed optional `better-sqlite3` and dev `@types/better-sqlite3`; retained engines and other package declarations/scripts. |
| `package-lock.json` | Reconciled using offline lockfile-only npm operation; removed direct packages and unreachable native-addon-only dependency graph. |
| `scripts/sqlite-preflight.mjs` | Deleted. |
| `scripts/run-test-profile.mjs` | Removed integration/full preflight subprocesses; retained exact Node v22.23.5 gate, architecture/typecheck/build, selected serial backend, playground command and failure behavior. |
| `scripts/test-manifest.mjs` | Removed `nativeSQLite` from schema and fast restrictions; added rejection for unknown requirement keys. |
| `docs/testing/R7_7_TEST_MANIFEST.json` | Removed `nativeSQLite` from all 50 active entries; preserved other requirements and profile/responsibility membership from B. |
| `tests/test-manifest-validator.test.ts` | Updated active entry count to 50; removed native metadata from fixture; added a negative unknown-requirement-key test. |
| `scripts/package-for-arm.sh` | Removed SQLite-specific package rewrite and unnecessary AS lock regeneration; copies root manifest and matching lock unchanged. |
| `docs/architecture/PROJECT_STATE.md` | Added current C checkpoint and blockers; historical sections unchanged. |
| `SRD_2_C_DEPENDENCY_TOOLING_CLEANUP_REPORT.md` | Added this checkpoint report. |

No runtime, protocol, M12/M13, lifecycle or architecture-checker behavior was changed in C. The generated `docs/testing/R7_7_TEST_INVENTORY.json` is a historical snapshot from a prior source HEAD with stale paths/imports and native-SQLite classification; it was not rewritten as an active inventory or to falsify historical evidence. Historical reports/prompts containing old SQLite observations remain unchanged.

## Dependency and lock evidence

Direct root dependencies removed: `better-sqlite3@^12.2.0` and `@types/better-sqlite3@^7.6.0`. Lockfile direct package records removed at resolved versions `better-sqlite3@12.11.1` and `@types/better-sqlite3@7.6.13`.

Offline npm lock reconciliation removed 34 additional optional packages that were reachable only through the native addon’s `bindings` / `prebuild-install` graph. They include `bindings`, `prebuild-install`, `base64-js`, `bl`, `buffer`, `chownr`, `decompress-response`, `deep-extend`, `detect-libc`, `end-of-stream`, `expand-template`, `file-uri-to-path`, `fs-constants`, `github-from-package`, `ieee754`, `ini`, `mimic-response`, `minimist`, `mkdirp-classic`, `napi-build-utils`, `node-abi`, `pump`, `rc`, `readable-stream`, `safe-buffer`, `simple-concat`, `simple-get`, `string_decoder`, `strip-json-comments`, `tar-fs`, `tar-stream`, `tunnel-agent`, `util-deprecate`, and their native-only reachability. The regenerated lock contains 129 package entries; the lock root dependency/devDependency/optionalDependency/engine declarations match `package.json`. All eight retained direct dependencies have their prior resolved versions: express 5.3.0, socket.io 4.8.4, socket.io-client 4.8.4, zod 4.6.7, @types/express 5.0.6, @types/node 22.20.5, tsx 4.23.15, typescript 5.9.3. Retained package records were not version-bumped.

The lock operation was `PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:$PATH npm install --package-lock-only --ignore-scripts --offline --no-audit --no-fund`. It ran against the actual package/lock files and completed in 203 ms; package-lock-only and offline flags precluded node_modules mutation and network fetches. Static root consistency/reachability checks passed. This does **not** prove a clean install; existing node_modules may still contain SQLite packages and were left untouched.

## Manifest, profiles and assertion ledger

| Profile/count | B checkpoint before C | After C | Disposition |
|---|---:|---:|---|
| fast | 11 | 11 | Preserved |
| integration | 14 | 14 | Preserved |
| full | 50 | 50 | Preserved |
| Active manifest/discovered files | 50 | 50 | Preserved |

Only six deleted B test files had already been removed from the active manifest by B. C changed no test membership, profile assignments, runner, responsibility IDs, layer, business-flow mapping, or retained requirement among listener/filesystem/process/timeSensitive. Validator still rejects missing/orphaned/duplicate files, invalid runner/layer/responsibility/profile, missing/nonboolean requirements, empty profiles, unknown requirement keys, and fast listener/process requirements. Focused validator tests pass 4/4, including the new unknown-key negative case.

B preserved the HTTP auth-before-unmatched-route behavior, health/messages, lifecycle/readiness/drain/cleanup, peer/CDC ACK and registration, task protocol, M12/M13 durable data/recovery assertions, and retained app behavior. No retained test or assertion was removed in C. Intentional historical negative references are not active implementation.

## Packaging changes and limits

The AS package now copies the root `package.json` and matching `package-lock.json` directly; no SQLite-specific `npm pkg delete` or lock regeneration remains. AS package layout (`dist/src/main.js`), package identity/version declarations, runtime manifest, `npm-ci` install strategy, and peer package dependencies/layout remain unchanged. `bash -n scripts/package-for-arm.sh` passes.

Full package generation was **NOT RUN**. The script runs typecheck/build and generates peer lockfiles through `npm install --package-lock-only --ignore-scripts` without enforcing offline mode. Running it would violate the no-download/no-install constraints unless an isolated, demonstrably offline package-generation mode and prerequisites are supplied. No archive/ZIP contents or ARM managed startup are claimed as verified. A safe human command for a future authorized isolated environment is: run the script with Node/npm pinned, `npm_config_offline=true`, `npm_config_ignore_scripts=true`, task-owned `ARM_PACKAGE_OUTPUT`, and a fresh isolated staging environment only after confirming all peer lock resolution data is cached; inspect each ZIP’s manifest, lock and required files. Do not install/activate releases as part of that package check.

## Verification evidence

| Command/check (Node 22.23.5/npm 10.9.9 unless noted) | Result |
|---|---|
| `node --version`; `npm --version` via task-local PATH | PASS: `v22.23.5`; `10.9.9` |
| Offline lockfile-only npm reconciliation (above) | PASS, exit 0; no install scripts/network; lock updated |
| Lock root/manifest consistency and retained direct versions | PASS; 8 direct packages present; 129 package entries |
| Lock native-only graph scan | PASS; 35 listed native-specific direct/transitive entries absent |
| `npm run test:manifest` | PASS, exit 0; 50/50 active files; profiles 11/14/50 |
| `node --import tsx tests/test-manifest-validator.test.ts` | PASS, exit 0; 4/4, zero skipped |
| `bash -n scripts/package-for-arm.sh` | PASS, exit 0 |
| `git diff --check` | PASS, exit 0 |
| `npm run typecheck` | BLOCKED by inherited B syntax error `tests/host-binding.test.ts:22`, TS1109 at columns 55 and 57; no C file implicated |
| `npm run build` | NOT RUN; combined typecheck/build command stopped at typecheck failure. Build therefore unverified. |
| `npm run check:architecture` | NOT RUN; B report records sandbox `spawnSync git EPERM`; do not repeat without new authorized environment evidence |
| Listener-dependent tests / fast, integration, full suites | NOT RUN in C; B report records `listen EPERM` for local listener tests. Carry to SRD.3. |
| Package generation / clean install | NOT RUN; package script has unaudited-unenforced network-capable lock generation; no downloads/install authorized. |

A static negative scan over active package manifests/lock, scripts, tests and active manifest finds no `better-sqlite3`, `nativeSQLite` or `sqlite-preflight` references. Historical generated inventory/reports are excluded intentionally. `git diff --check` is against the full dirty worktree and passed.

## Acceptance criteria

| ID | Status | Evidence / limitation |
|---|---|---|
| C-AC01 direct SQLite dependencies absent | PASS | Root manifest and lock root omit both direct packages. |
| C-AC02 lock graph consistent, SQLite-only unreachable packages removed, retained versions unchanged | PASS | Offline npm lock-only result; root consistency and 8 retained direct versions checked; 34 addon-only packages removed. Static evidence is not clean-install proof. |
| C-AC03 no SQLite preflight/invocation | PASS | Preflight file deleted; integration/full runner invocations removed; scoped active scan clean. |
| C-AC04 active `nativeSQLite` metadata/schema completely removed | PASS | Validator schema, all 50 active manifest rows and test fixtures contain no key; no compatibility alias. Historical inventory is preserved. |
| C-AC05 retained profiles, requirements and validator assertions preserved | PASS | Counts 11/14/50 unchanged from B; retained requirement keys/membership unchanged; validator 4/4. |
| C-AC06 SQLite-specific AS packaging logic removed; generic contract preserved | PASS (static) | Manifest/lock copied directly; layout/install strategy unchanged; shell syntax passes. Archive contents were not generated/inspected. |
| C-AC07 B changes preserved without unrelated runtime edits | PASS | Entry-vs-exit C ledger is tooling/package/docs/test-validator only; B report and runtime changes preserved. |
| C-AC08 focused verification evidence with actual dispositions | PASS | Exact commands, counts, failures and unrun checks above; no blocked check reported as PASS. |
| C-AC09 no unauthorized data/network/deployment changes | PASS | No network, installs, node_modules edits, runtime data, credentials or deployment actions. |

## Blockers, final status and next step

B’s architecture checker `spawnSync git EPERM` and listener `listen EPERM` remain **BLOCKED** and must carry forward to SRD.3. The inherited `host-binding.test.ts` syntax error prevents typecheck and thus build; repair belongs to review of the already-dirty B implementation, not this C scope. Clean-install proof remains deferred to SRD.3 under compatible offline prerequisites. Package archive generation remains unverified for the reason above.

**SRD.2.C outcome: IMPLEMENTED WITH PARTIAL VERIFICATION.** C-AC01–05 and C-AC07–09 pass; C-AC06 passes static contract review only, with archive proof limited. All RV-01–08 and V01–06 remain mandatory at SRD.3. This report does not upgrade the partial SRD.2.A baseline, waive any verification gate, close architecture/debt, authorize deployment, or claim full verification. SRD.2.D has not started. Stop here; no commit or push.
