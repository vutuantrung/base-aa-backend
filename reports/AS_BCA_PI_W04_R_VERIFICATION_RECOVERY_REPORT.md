# AS-BCA-PI W04.R Verification Recovery Report

## 1. Repository baseline and working tree continuity

- Branch: `main`.
- Committed HEAD: `7415f91f750397cf0b1820c161b24144a2e1bb34` (expected baseline).
- W01–W04 source, test, manifest and knowledge changes were present in the working tree and preserved. No checkout, reset, stash, commit or push occurred.
- Pre-existing W01–W04 production source changes remain in the dirty tree. W04.R itself changed no production source, application lifecycle implementation, routing, authentication, admission, persistence or architecture tooling.
- W04.R edits: `tests/bca-production-admission.test.ts`, `tests/test-manifest-validator.test.ts`, `docs/features/AS_BCA_PEER_INTEGRATION.md`, `docs/architecture/PROJECT_STATE.md`, and this report.

## 2. User-provided manual verification evidence

The user reports executing verification outside the Codex sandbox using Node.js v22.23.5:

| Check | User-provided result | Detail |
|---|---|---|
| Architecture verification | PASS | `npm run check:architecture` passed. |
| BCA runtime integration | FAIL | DEF-01 at `tests/bca-production-admission.test.ts:185`: expected `false`, observed `true` after application close. |
| Full regression | FAIL | `tests/test-manifest-validator.test.ts:7`: expected 50, observed 51; backend command exited 1. |

These are operator-provided results; this report does not infer other runtime assertions passed.

## 3. DEF-01 root cause and source evidence

**Confirmed root cause:** The shutdown test asserted the Socket.IO client-side `bca.connected` flag immediately after `await app.close()`. It did not subscribe to or await the client `disconnect` event. The application cleanup awaits `sockets.close()`, and `src/infrastructure/socket/socket-gateway.ts` implements that close by awaiting the Socket.IO server's `io.close()` callback. The test therefore lacked client-side event synchronization before reading client state.

This confirms a test synchronization omission. It does **not** prove that every server shutdown behavior is correct; the corrected runtime test has not passed yet, so an actual shutdown defect is not ruled out by execution evidence.

**Correction implemented:** The test now registers a `disconnect` listener before initiating close, awaits `app.close()`, awaits the listener with a 3-second bound, and asserts `bca.connected === false`. Timeout and listener cleanup are performed on either outcome. It does not manually disconnect the client before the assertion and does not use a sleep.

**Correction verified:** NOT RUN. Local listener execution remains unavailable in this Codex environment; rerun the focused integration test on the user's local terminal.

## 4. DEF-02 root cause and source evidence

**Confirmed root cause:** `tests/test-manifest-validator.test.ts` independently hard-coded `50` for both `manifest.entries.length` and `discoverTestFiles().length`. W04 added and registered `tests/bca-production-admission.test.ts`, making both actual counts 51. `scripts/test-manifest.mjs` already validates exact manifest-to-discovery paths, duplicate entries, profile membership and metadata.

**Correction implemented:** Replaced the stale literal count assertions with an equality assertion between manifest entry count and discovered test count. The underlying exact path and profile consistency checks remain unchanged; the BCA integration suite remains in the Full profile.

**Correction verified:** PASS. `npm run test:manifest` reports 51 manifest entries matching 51 discovered test files. The focused validator test passes.

## 5. Changes made and justification

- `tests/bca-production-admission.test.ts`: wait for the observed Socket.IO client disconnect after server close, bounded by a timeout, before asserting the disconnected state. This fixes the unsynchronized assertion without weakening shutdown coverage.
- `tests/test-manifest-validator.test.ts`: compare manifest and discovered counts instead of pinning both to a stale historical number. Exact validation remains provided by the manifest validator.
- `docs/features/AS_BCA_PEER_INTEGRATION.md`: append W04.R evidence and outstanding verification.
- `docs/architecture/PROJECT_STATE.md`: update the current concise feature checkpoint.
- `reports/AS_BCA_PI_W04_R_VERIFICATION_RECOVERY_REPORT.md`: record the recovery evidence.

No production source changes were made during W04.R.

## 6. Changed-file inventory

W04.R touched paths:

1. `tests/bca-production-admission.test.ts`
2. `tests/test-manifest-validator.test.ts`
3. `docs/features/AS_BCA_PEER_INTEGRATION.md`
4. `docs/architecture/PROJECT_STATE.md`
5. `reports/AS_BCA_PI_W04_R_VERIFICATION_RECOVERY_REPORT.md`

The accumulated W01–W04 implementation files remain as documented in the historical [W04 report](AS_BCA_PI_W04_VERIFICATION_REPORT.md); this recovery did not alter those production sources.

## 7. Verification commands and actual outcomes

Executed in this Codex environment after the corrections:

| Command | Result |
|---|---|
| `npm run typecheck` | PASS — `tsc --noEmit` exit 0. |
| `npm run test:manifest` | PASS — 51 entries / 51 discovered; Fast 11, Integration 14, Full 51. |
| `node --import tsx --test --test-concurrency=1 tests/test-manifest-validator.test.ts` | PASS — 1 test file, 1 pass, 0 failures. |
| `git diff --check` | PASS — no whitespace errors. |

Not executed in this environment:

| Command | Status | Reason |
|---|---|---|
| `node --import tsx --test --test-concurrency=1 tests/bca-production-admission.test.ts` | ENVIRONMENT LIMITATION / NOT RUN | It requires loopback listener binding. Prior attempts in this environment failed with `listen EPERM`; environment conditions are unchanged. |
| `npm run test:full` | NOT RUN in this recovery | The user's prior full run failed on DEF-02. Rerun is required after correction; this Codex environment is not being used to repeat listener-dependent full tests. |
| `npm run check:architecture` | NOT RUN in this recovery | User supplied PASS from the normal Node 22.23.5 terminal; no need to repeat it in the unchanged sandbox. |

## 8. Production source status

Production source was not modified during W04.R. The existing W01–W03 production source changes remain in the dirty working tree and are outside this recovery's edits. No lifecycle semantics or authentication/admission behavior were changed.

## 9. Outstanding verification requirements

- The corrected shutdown synchronization has not been runtime-verified.
- Full regression must be rerun after the manifest test correction.
- The user's manual architecture PASS is accepted evidence; no additional architecture run is needed unless later source changes warrant it.
- Do not mark AS-BCA-PI VERIFIED. Do not mark D10-G01 or D10-G02 resolved.

## 10. Exact manual rerun commands

Run from the repository root with Node.js v22.23.5:

```sh
node --import tsx --test --test-concurrency=1 tests/bca-production-admission.test.ts
npm run test:full
```

Confirm the shutdown test passes and record all remaining integration/full-regression results. The existing manifest check is included in the full suite; it can also be rerun separately with `npm run test:manifest`.

## 11. Recommended feature disposition

**IMPLEMENTED — VERIFICATION PENDING.** DEF-02 is corrected and verified. DEF-01 has a confirmed test synchronization omission and a bounded correction, but the corrected runtime test is not yet verified. Rerun the two commands above in the local environment that permits listeners, inspect any remaining failures, then update W04 acceptance evidence. The historical W04 report remains unchanged as evidence of its original execution.
