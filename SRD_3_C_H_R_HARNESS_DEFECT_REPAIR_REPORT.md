# SRD.3.C.H.R — Verification Harness Defect Repair Report

**Outcome:** Harness repairs are prepared. Static syntax validation passed. No runtime/listener/process checks or regression suites were run. Prior operator failure evidence was not edited or replaced.

**Stop:** SRD.3.C.H.R only; do not proceed to SRD.3.D.

## Evidence availability

The requested `verification-report.md` and `verification-results.json` were not present in the checkout or visible `verification/srd-3-c/` directory, and a bounded filename-only search under `/tmp` did not locate them. I used the supplied primary failure text and inspected the current harness. No prior result artifacts were overwritten, moved, or deleted; retain the operator's originals with the rerun evidence.

## Repairs

### H-D01 — Child process logging

Inspected both `spawn()` call sites in `runtime-verifier.mjs`:

- Utility commands (`npm --version`, `tar`) use Node-supported `pipe` stdio and now wait for the owned child to close after a bounded timeout signal.
- Both standalone AS startup paths use the shared `spawnLoggedAs()` helper. It opens the task-owned log synchronously with `openSync(..., 'wx', 0o600)`, passes the numeric descriptor for stdout and stderr, and closes/removes the parent descriptor in `finally` immediately after `spawn()` returns. This covers ordinary start and synchronous spawn throws without arbitrary delays/retries.
- Spawn errors are captured on the owned child and reported through the relevant gate; they do not become unhandled errors.

### H-D02 — Failure-safe cleanup

The outer `try/finally` always runs cleanup after task-root creation, including failures during CDC or AS startup. Cleanup disconnects harness-created sockets, sends SIGTERM only to child handles stored by this harness, waits within a fixed bound, closes the existing mock CDC fixture, closes any still-tracked parent log descriptors, and records the outcome in an independent `C.cleanup` gate. The gate records cleanup errors separately from startup/runtime gates. Synchronous AS spawn failure closes its log descriptor before propagating. Existing successful per-process shutdown gates and assertions remain unchanged.

The harness never discovers or signals processes by name or port. The port probes only report occupancy; they do not terminate or adopt listeners.

### H-D03 — CDC environment propagation

The harness sets `cdcUrl` from the resolved URL returned by the existing `createMockCdc()` fixture before building the enabled AS child environment. Before spawn, it requires that `CDC_URL` exactly equal the fixture URL and resolve to `127.0.0.1`. The effective child environment is recorded with `API_KEY` redacted, both in process evidence and C.2 evidence. The disabled-peer child records `ENABLE_TEST_PEERS=0` and an intentionally empty `CDC_URL`; it does not start a CDC connector. This is a harness propagation check and does not diagnose production configuration.

### H-D04 — Source/build provenance

The accepted SHA-256 remains **`43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d`**. C.1 now requires all of the following:

1. Hash the supplied normalized archive and match the accepted digest.
2. Compare the archive's complete allowlisted file inventory with the running disposable root's `src`, `tests`, `testing`, `scripts`, package files, `tsconfig.json`, and maintained test manifest.
3. Compare each archived file's bytes with the corresponding executing-root file.
4. Use the already installed TypeScript compiler API in memory to compare every emitted production `dist/src/**/*.js` file with the corresponding transpilation of the verified source. No output is written, and no install or build command is run.

C.1 evidence records archive file count/content match, production source count, compiled entrypoint path and SHA-256. Thus archive identity and entrypoint presence alone are no longer treated as provenance.

## Preserved verification gates and failed evidence

All prior C gate checks/assertions remain. The repair adds provenance and independent cleanup evidence without changing acceptance thresholds: the eleven route auth outcomes remain 401/401/404; health/message statuses remain exact; enabled/disabled peer behavior, CDC registration, generic and peer messages, task/result ACKs, selection delivery, M12/M13 persistence/recovery, 15-second shutdown bound, port cleanup and synthetic fixture comparison are still required.

The prior observed failure (`stdio` received a `WriteStream` with `fd: null`) remains a failed historical run result. The earlier four PASS and twelve BLOCKED outcomes remain historical and must not be rewritten from the prepared harness. The exact result files were unavailable in this workspace, so this report does not reconstruct their per-gate details.

## Validation performed

Only static checks were run:

| Check | Result |
|---|---|
| `node --check verification/srd-3-c/runtime-verifier.mjs` using Node v22.23.5 binary | Exit 0 |
| `sh -n verification/srd-3-c/run-verification.sh` | Exit 0 |
| Source inspection of all `spawn()` calls | Two call sites; utility pipes and shared numeric-fd AS helper as described above |
| `git status --short` scoped to production source/tests/configuration | No changes from this repair |

No archive comparison, TypeScript transpilation check, harness execution, listener bind, child AS start, database access, package installation, build, network access, or regression suite was performed in this sandbox. The provenance checks execute only when the Human Operator runs the harness in the authorized disposable environment.

## Human Operator rerun command

From the root of the same authorized disposable snapshot, retain the prior failed output directory and invoke a fresh harness output directory with:

```sh
SRD3C_SOURCE_ARCHIVE=/tmp/srd3b-current-source.tar ./verification/srd-3-c/run-verification.sh
```

If the accepted archive is at a different verified path, change only the environment variable's path. The harness rejects an existing output root instead of overwriting evidence. Preserve the earlier failed reports and provide the fresh JSON/Markdown report pair and logs for review.

**SRD.3.C.H.R stops here.** No SRD.3.D work or feature-acceptance claim is authorized.
