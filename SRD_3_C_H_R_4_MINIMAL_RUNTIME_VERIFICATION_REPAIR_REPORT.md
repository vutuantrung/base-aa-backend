# SRD.3.C.H.R.4 — Minimal Runtime Verification Repair Report

**Outcome:** C.2 `EISDIR` traced to a harness filesystem inventory bug and corrected. Regular files, directories, symlinks, and other filesystem entries are now handled distinctly. Static syntax checks passed; no runtime gate was executed.

**Stop:** SRD.3.C.H.R.4 only; do not proceed to SRD.3.D.

## Evidence and root cause

The operator's `verification-report(3).md`, `verification-results(3).json`, and AS process log were not present in this checkout or visible harness tree, so their exact runtime path, syscall metadata, and stack could not be independently inspected. I used the supplied observed results and read-only inspection of the current C.2 sequence and filesystem inventory code.

The reported timing places the error after successful AS spawn and readiness. In the harness sequence, the next C.2 operation is `databaseArtifactInventory()`, which recursively calls `inventoryFiles(TASK_ROOT)`. The fresh build root intentionally contains `build/node_modules`, a symlink to the verified dependency tree. Before this repair, `inventoryFiles()` recursed into directories but sent every other directory entry to `readFile(path)`. For that symlink, `readFile()` followed the target and attempted to read the dependency directory as a file, producing the observed `EISDIR: illegal operation on a directory, read`.

This identifies the defect in the verification harness, not production AS. The standalone AS had already returned the expected health response; the failure was in the verifier's subsequent database-artifact scan. This conclusion follows from the reported sequence and matching source path. The absent process log means the operator's exact absolute failing path and stack are not available for independent confirmation.

## Bounded correction

Only `verification/srd-3-c/runtime-verifier.mjs` and its README were changed:

- `inventoryFiles()` now recurses into directories, reads content only for regular files, records symlink targets with `readlink()` without following them, and records other entry types using `lstat()` without reading them.
- Build `artifactInventory()` applies the same type distinction. Artifact integrity continues to compare complete sorted inventories and hashes; symlinks are represented by their target and cannot be silently followed as files.
- Failure reporting now includes error name/message, `code`, `syscall`, `path`, stack, and the active verification step. For the post-readiness scan, the active step is explicitly `C.2 post-readiness database artifact inventory`.
- Existing runtime acceptance gates, statuses, payloads, expected results, shutdown limits, source/build provenance, and cleanup behavior are unchanged. No acceptance assertion was removed or weakened.

## Preservation and validation

The reported third-run outcome (5 PASS, 1 FAIL, 12 BLOCKED), source 130/130 with no drift, official fresh build exit 0, 100 artifact hashes matching, AS readiness at 519 ms, effective loopback CDC URL, AS exit 0, CDC closed, and no cleanup errors is preserved as supplied historical evidence. The original operator report/result/log files were not available locally and were not modified.

Static checks:

| Check | Result |
|---|---|
| Node v22.23.5 `--check verification/srd-3-c/runtime-verifier.mjs` | Exit 0 |
| `sh -n verification/srd-3-c/run-verification.sh` | Exit 0 |
| Targeted trailing-whitespace scan | No matches |

No application startup, listener, build, dependency installation, regression suite, existing runtime-data access, external network request, or elevated action was performed.

## Human Operator rerun command

From the root of the same previously authorized disposable source snapshot:

```sh
SRD3C_SOURCE_ARCHIVE=/tmp/srd3b-current-source.tar ./verification/srd-3-c/run-verification.sh
```

Use the harness's fresh task output directory. Preserve all prior failed execution evidence and provide the new JSON/Markdown results and logs for review.

**SRD.3.C.H.R.4 stops here.** No SRD.3.D work or feature-acceptance claim is authorized.
