# SRD.3.C.H.R.3 — Build Provenance Simplification Report

**Outcome:** Redundant single-file compiler comparison removed. The harness now prepares a fresh disposable build root, runs the official project build there using the already installed dependency tree, records generated artifact hashes, and verifies those hashes before each standalone AS launch. Static checks only; no build/runtime gate was executed here.

**Stop:** SRD.3.C.H.R.3 only; do not proceed to SRD.3.D.

## R.1 — Diagnosed compiler output mismatch

Project configuration inspected:

- `package.json` build script: `tsc -p tsconfig.json`.
- `package.json` declares `"type": "module"`.
- `tsconfig.json` selects `"module": "NodeNext"` and `"moduleResolution": "NodeNext"`.
- Existing `dist/src/main.js` is ESM: it begins with `import { resolveConfiguration } ...` and contains top-level `await`.

The removed harness check used the installed TypeScript API's `transpileModule()` on `src/main.ts` in isolation, passing parsed `NodeNext` options but without the full project/package-scope build. A read-only in-memory comparison in the current environment showed:

| Item | Observed |
|---|---|
| Source bytes | 873 |
| Existing `dist/src/main.js` bytes | 902 |
| `transpileModule` output bytes | 1,111 |
| First differing output position | Byte 0 |
| Existing output start | ESM `import ...` |
| Isolated transpile start | `"use strict"; Object.defineProperty(...); const ... = require(...)` (CommonJS) |

This directly explains why the custom comparison rejected `main.js`: it expected CommonJS output while the project’s configured module/package context produces ESM output. Staleness is not established; source mtimes were normalized in the accepted snapshot and no fresh official build was run here. The accepted C.H.R.2 archive hash remains unchanged.

## R.2 — Official fresh-build provenance

The in-memory `transpileModule` comparison has been removed. C.1 now:

1. Verifies the accepted normalized source archive SHA-256: **`43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d`**.
2. Verifies all 130 selected source files against the archive by inventory and byte content, with missing/modified/unexpected file diagnostics and the justified nested `node_modules` exclusion retained.
3. Creates a fresh task-owned build directory and copies only the verified source inventory into it; copy bytes are rechecked before compilation.
4. Symlinks the already present `node_modules` into that build directory. The verifier does not install or alter dependencies.
5. Runs the official `npm run build` from the fresh directory with Node/npm pinned, sanitized task-owned HOME/TMPDIR, offline npm settings, and no install command. The input `dist/` is neither copied nor launched.
6. Records the exact command/exit code, Node/npm/TypeScript versions, dependency symlink target, build output, source-copy verification, and every generated artifact's relative path, size, and SHA-256.
7. Before each enabled/disabled AS process launch, recomputes the complete artifact inventory and requires exact path/size/hash equality with the successful fresh build. It then launches that build root's exact `dist/src/main.js`.

The build helper records a nonzero build result as C.1 failure with captured output; it does not silently fall back to stale output. A missing entrypoint or artifact mismatch blocks startup. No project build script, source, tests, dependency, or test inventory was changed.

## R.3 — Runtime coverage preserved

All existing runtime gate paths and assertions remain: numeric log descriptors (H-D01), failure cleanup (H-D02), exact dynamic CDC URL propagation and redacted child environment (H-D03), strict source inventory/content comparison, HTTP removed-route status matrix, health/message API, existing mock CDC session, generic Socket.IO `/session` and `/worker`, enabled/disabled peer behavior, task request/result and ACKs, resource selection, M12/M13 file creation and snapshot recovery after independent restart, synthetic DB/WAL/SHM comparison and no-read limitation, bounded graceful shutdown, listener cleanup, and independent cleanup reporting.

The source-root `dist/` is deliberately ignored. Runtime child process working directories and entrypoint paths now point into the fresh build root, so stale output cannot satisfy the gate.

## Static validation and boundaries

No official build, dependency install, listener test, application startup, regression suite, external network access, privilege escalation, or network configuration change was performed in the restricted environment. The compiler mismatch diagnosis used only read-only file inspection and an in-memory transpilation comparison; it wrote no artifact. Source/archive inputs and prior failed operator records were preserved.

The JSON/Markdown result files from the prior failed operator run were not present in this workspace. The supplied 1 PASS / 1 FAIL / 16 BLOCKED summary is retained as historical evidence and was not reconstructed or overwritten. The harness uses a fresh timestamped output directory and refuses to overwrite an existing one.

Static validation performed after edits:

| Check | Result |
|---|---|
| Node v22.23.5 `--check verification/srd-3-c/runtime-verifier.mjs` | Exit 0 |
| `sh -n verification/srd-3-c/run-verification.sh` | Exit 0 |
| Targeted whitespace scan | No trailing whitespace |

## Human Operator command

From the root of the same previously authorized disposable source snapshot, with the verified dependencies present and the accepted archive at the path shown:

```sh
SRD3C_SOURCE_ARCHIVE=/tmp/srd3b-current-source.tar ./verification/srd-3-c/run-verification.sh
```

This single command verifies source identity, prepares the fresh build root, runs the official build, validates artifact hashes, and then runs the complete runtime verification sequence. Preserve both previous failed execution records and provide the new task-root JSON/Markdown reports and logs for review.

**SRD.3.C.H.R.3 stops after harness preparation.** No SRD.3.D work or feature-acceptance claim is authorized.
