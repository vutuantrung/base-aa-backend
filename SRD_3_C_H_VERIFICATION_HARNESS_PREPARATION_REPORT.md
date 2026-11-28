# SRD.3.C.H — Verification Harness Preparation Report

**Outcome:** Harness prepared for Human Operator execution in the previously authorized disposable environment. Static checks passed. No runtime, listener, child-process, persistence, or external-network verification was executed in this sandbox.

**Stop:** SRD.3.C.H preparation only; do not proceed to SRD.3.D.

## Deliverables

- [Operator launcher](verification/srd-3-c/run-verification.sh) — pins the required Node path, checks the existing build/dependencies, and starts the verifier. It does not install or build.
- [Runtime verifier](verification/srd-3-c/runtime-verifier.mjs) — performs the isolated runtime checks and writes structured JSON and Markdown evidence into the task-owned output directory.
- [Harness README](verification/srd-3-c/README.md) — prerequisites, safety properties, outputs, and operator invocation.

No production source, existing tests, package manifests, architecture enforcement, or active test inventory were modified. The earlier SRD.3.A/B accepted evidence and the successful Human Operator regression commands recorded in the SRD.3.C report are reused; no regression suite was rerun.

## Coverage implemented

The harness independently records PASS/FAIL/BLOCKED gates and returns nonzero unless every recorded gate passes. It checks the expected source archive SHA-256, Node `v22.23.5`, npm `10.9.9`, and existing compiled entrypoint; checks dedicated loopback ports; creates a fresh task-owned HOME/TMP/log/store/output tree and synthetic DB/WAL/SHM sentinel files; inventories size, SHA-256 and mtime; starts a local CDC `/ws` fixture and standalone compiled AS process; polls readiness with finite bounds; and captures runtime logs.

It exercises all eleven retired route/method combinations with missing, invalid and valid disposable API keys, public health, valid and invalid `/api/messages`, Socket.IO `/session` and `/worker`, enabled and disabled `/peers`, CDC session registration, the fixture-defined generic peer event, `automation.task.request`, `automation.task.result`, and resource selection. It verifies created files in separate M12/M13 paths, uses the supported AA task lifecycle and resource-selection snapshot events for process-2 recovery, gracefully signals only its spawned Node processes, checks exit/deadline and port cleanup, and compares sentinel inventories after shutdown/restart. It explicitly records that unchanged fixture hashes do not prove absence of reads; no OS-level observer is invoked.

The harness imports and runs the existing `tests/support/mock-cdc.ts` fixture through the existing `tsx` dependency. Task payloads and ACK behavior come from `tests/cdc-aa-task-roundtrip.test.ts`, `tests/aa-resource-selection-routing.test.ts`, and `tests/demo-cdc-aa.test.ts`. Recovery uses the maintained `task:lifecycle:refresh` and `resource-selection:refresh` events from the existing snapshot tests and peer gateway. No unsupported recovery API was introduced.

## Legacy path boundary

The accepted baseline documents removal of `DB_PATH`/SQLite configuration, but retained SRD.1–SRD.2 evidence does not specify the old default database filename or a deployed path. The harness therefore creates only synthetic stand-ins under `<task-root>/legacy/` (`former-as.sqlite`, `-wal`, and `-shm`). It does not search for or inspect former/deployed files and does not claim these names reproduce an undocumented default path. This satisfies synthetic no-mutation safety, but a result cannot prove behavior for an unspecified former deployment path.

## Static validation performed

The current sandbox execution restrictions are unchanged. Only safe syntax/format checks were run:

| Command | Result |
|---|---|
| `/home/parker/.nvm/versions/node/v22.23.5/bin/node --check verification/srd-3-c/runtime-verifier.mjs` | Exit 0 |
| `sh -n verification/srd-3-c/run-verification.sh` | Exit 0 |
| Targeted trailing-whitespace scan of `verification/srd-3-c/` | No matches |

No harness execution, listener bind, child application startup, port probe, dependency installation, build, or network request was performed here. Runtime results do not exist yet.

## Human Operator command

From the root of the previously authorized disposable source snapshot, with its existing installed dependencies, `dist/src/main.js`, and accepted archive available at `/tmp/srd3b-current-source.tar`, execute:

```sh
SRD3C_SOURCE_ARCHIVE=/tmp/srd3b-current-source.tar ./verification/srd-3-c/run-verification.sh
```

The harness writes `verification-results.json` and `verification-report.md` under a new `.srd3-c-verification/<timestamp>/` task directory (or the explicitly configured `SRD3C_TASK_ROOT`). It preserves evidence on failure and exits nonzero for any failed or blocked mandatory gate. The operator must retain the complete task directory and provide both reports for review.

**SRD.3.C.H stops after harness preparation.** No SRD.3.D work or feature-acceptance claim is authorized by this report.
