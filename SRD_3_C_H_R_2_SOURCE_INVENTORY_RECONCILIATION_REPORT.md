# SRD.3.C.H.R.2 — Source Inventory Reconciliation Report

**Outcome:** Inventory comparison corrected to match the accepted SRD.3.A archive selection while retaining strict file and compiled-output provenance checks. Read-only comparison found no source drift. Static syntax validation passed. No runtime gate was executed.

**Stop:** SRD.3.C.H.R.2 only; do not proceed to SRD.3.D.

## Archive selection and cause

SRD.3.A says its normalized archive came from 130 current tracked files selected from `src/`, `tests/`, `testing/`, `scripts/`, `package.json`, `package-lock.json`, `tsconfig.json`, and `docs/testing/R7_7_TEST_MANIFEST.json`, using `git ls-files`; deleted tracked paths were omitted and no untracked source files were included. `node_modules`, `dist`, generated/runtime data and unrelated reports were excluded.

The harness instead recursively enumerated every regular file below `testing/` without pruning installed dependency directories. Read-only inventory produced:

| Inventory | Count |
|---|---:|
| Accepted archive regular-file entries | 130 |
| Previous harness current regular files | 1,992 |
| Additional files under `testing/node_modules/` | 1,862 |
| Comparable source files after that justified exclusion | 130 |
| Missing expected files | 0 |
| Modified expected files | 0 |
| Unexpected comparable source files | 0 |

The 1,862 files are all within `testing/node_modules/`, an installed third-party dependency tree omitted by the original archive selection. They are not additional project source and do not represent source drift. Path classification of those dependency files is exhaustive and mutually exclusive:

| Dependency-tree file class | Count | Disposition |
|---|---:|---|
| Package `dist/` files | 314 | Excluded as installed dependency contents |
| Package `build/` files | 248 | Excluded as installed dependency contents |
| Package `test/` or `tests/` path files | 59 | Excluded as installed dependency contents |
| Other package files | 1,241 | Excluded as installed dependency contents |
| **Total regular dependency files** | **1,862** | **Excluded only beneath `node_modules/`** |

There are also four symlinks under the dependency tree and four nested `node_modules` directories. These are dependency installation artifacts; the prior `Dirent.isFile()` traversal did not count symlinks. No source-tree symlinks outside dependency trees were found by the comparison.

The accepted archive at `/tmp/srd3b-current-source.tar` was read only. Its SHA-256 remains **`43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d`**. A read-only byte comparison of all 130 archived files against the current execution root found zero missing, modified, or unexpected comparable files. The archive was not modified or regenerated.

## Harness correction

`sourceInventory()` now traverses the same four source roots but prunes any directory named `node_modules` at every depth. It counts regular files below each pruned dependency directory and reports `dist`, `build`, test-path, other-file, and symlink counts with the reason for exclusion. It also records non-regular entries outside dependency trees; these cause source identity failure rather than disappearing silently.

`verifyArchiveMatchesSource()` no longer aborts at a count-only equality check. It reports:

- expected archive source count;
- actual comparable current source count;
- missing files;
- modified files, determined by byte-content SHA-256 comparison;
- unexpected source files;
- excluded dependency artifact counts and classifications.

The checker still fails C.1 if the expected and actual file sets differ, any expected source bytes differ, any unexpected source file appears, or a non-regular source entry appears outside excluded dependency trees. It records diagnostics in the C.1 gate evidence and machine-readable report before failing.

The separate compiled output provenance check remains in place: after archive/source identity passes, the installed TypeScript compiler API compares every emitted production JavaScript file against an in-memory transpilation of the verified source. It writes no output and invokes no build command. H-D01 through H-D04 repairs and all runtime assertions/gates remain intact.

## Validation

Read-only inventory comparison used the accepted tar listing/content and the current source-tree paths. Results: 130 expected, 1,992 old-traversal regular files, 1,862 dependency files excluded, 130 comparable, 0 missing, 0 modified and 0 unexpected. Archive SHA-256 matches the accepted value above.

Static checks:

| Check | Result |
|---|---|
| `/home/parker/.nvm/versions/node/v22.23.5/bin/node --check verification/srd-3-c/runtime-verifier.mjs` | Exit 0 |
| `sh -n verification/srd-3-c/run-verification.sh` | Exit 0 |
| Trailing-whitespace scan of `verification/srd-3-c/` | No matches |

No application startup, listener bind, dependency installation, build, regression suite, external network access, or runtime verification was performed. Both prior failed Human Operator execution records remain untouched. The supplied per-run `verification-report.md` and `verification-results.json` were not present in this checkout; their reported 1 PASS / 1 FAIL / 16 BLOCKED status and failure text remain as supplied, not reconstructed.

## Human Operator rerun command

From the root of the same previously authorized disposable source snapshot, execute:

```sh
SRD3C_SOURCE_ARCHIVE=/tmp/srd3b-current-source.tar ./verification/srd-3-c/run-verification.sh
```

Keep the two previous failed execution records. Use the harness's fresh task output directory and provide the new JSON/Markdown reports and logs for review.

**SRD.3.C.H.R.2 stops here.** No SRD.3.D work or feature-acceptance claim is authorized.
