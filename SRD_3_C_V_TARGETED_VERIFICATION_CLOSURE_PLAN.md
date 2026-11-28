# SRD.3.C.V — Targeted Runtime Verification Closure Plan

**Disposition:** The `unauthorized` result is explained by a harness client/auth mismatch. It is expected for the current invalid verification client and is not evidence of a production regression. The failed gate remains FAIL until rerun with valid disposable credentials. Nine later runtime gates remain BLOCKED.

**Stop for review:** This is diagnosis and runbook preparation only. No harness/source/test changes or runtime execution were performed. Do not proceed to SRD.3.D.

## 1. Authentication contract diagnosis

### `/session` and `/worker`

`src/infrastructure/socket/socket-gateway.ts` installs middleware on each generic channel namespace. When the application has `apiKey` configured, it accepts a connection only if:

```text
socket.handshake.auth.token === configured API_KEY
```

The standalone verifier always configures a fresh random API key in its AS child environment. Its current `connectSocket(namespace, auth = {})` passes only `auth` to Socket.IO. `testGenericSockets()` calls it for `/session` and `/worker` without an auth argument, so the handshake token is absent. The observed `Error: unauthorized` is the expected response to this verifier client. The harness has not yet tested a valid generic Socket.IO client in the standalone process.

The relevant existing passing client contract is consistent: `src/infrastructure/integration-clients/socket-message-client.ts` sends `auth: { token: apiKey }` when configured; `tests/integration-clients.test.ts` asserts the token is received. `tests/forwarding.test.ts` and `tests/integration.test.ts` connect without a token only because their test applications were created without an API key.

### `/peers`

`src/infrastructure/socket/socket-peer-gateway.ts` accepts `peerId` only from `eserver`, `spa`, or `aa`. `instanceId` is optional and validated when supplied. If the application has an API key, the client must also provide a matching `auth.token`; with no configured API key, the token may be omitted.

The verifier's enabled peer clients already pass `peerId` and the fresh `API_KEY`, matching the contract. Existing `tests/peer-connections.test.ts` uses `auth: { peerId, token: 'dev-key' }` against an app configured with `apiKey: 'dev-key'`. The handshake test likewise uses a matching key. The no-key peer connection in `tests/application-surface-compatibility.test.ts` is specifically a no-key application case. CDC is outbound from AS and is not a valid inbound `/peers` identity.

The disabled-peer probe currently omits the token while the disabled process still has `API_KEY` configured. It observes rejection, but a rejection alone is ambiguous if a peer namespace were accidentally present and rejected the missing token. The probe should send a valid disposable token and valid peer ID; rejection then demonstrates that `/peers` is unavailable when the peer gateway is disabled.

### Minimal correction proposed, not applied

After review, the smallest harness-only correction is to default the generic helper's auth to the configured disposable key while preserving explicit peer fields:

```js
auth: { token: API_KEY, ...auth }
```

Also give the disabled-peer probe valid identity credentials:

```js
auth: { peerId: 'eserver', token: API_KEY }
```

This does not weaken or bypass authentication. It makes the verifier authenticate as the disposable client expected by the configured standalone server. No production change is indicated.

## 2. Evidence already accepted

The latest operator summary is reused without re-running it: 8 PASS, 1 FAIL, 9 BLOCKED; 130/130 source inventory with no drift; official fresh build PASS; 100/100 generated artifacts intact; standalone AS startup PASS at 521 ms; CDC registration/session PASS; all 33 retired route/auth outcomes and retained HTTP contracts PASS; failure-path cleanup PASS; AS exited 0; CDC fixture closed; no cleanup errors.

The accepted SRD.3.B regression evidence remains command-level evidence for the required fast/integration/full command executions supplied by the operator. It supports retained regression coverage, but does not substitute for the remaining standalone compiled-process observations. SRD.3.B itself predates that operator evidence and records its own earlier BLOCKED state; the later explicit operator results supersede those command outcomes only.

The exact `verification-report(3).md`, `verification-results(3).json`, and process log were not available in this checkout. The status details above are the supplied operator summary. No assertion counts or unprovided runtime details are inferred.

## 3. Remaining runtime gates

Based on the 18-gate sequence and supplied 8/1/9 result, the previously passed gates are source/build identity, clean task paths/port preflight, synthetic sentinel creation/baseline, CDC fixture startup, standalone startup/readiness/health/artifact scan, CDC session, HTTP contracts, and failure-path cleanup. The failed gate is generic Socket.IO authentication. The later gates were blocked because the verifier stops at that failure:

| Gate | Remaining independent process observation |
|---|---|
| C.4 generic sockets | Reconnect `/session` and `/worker` with matching `auth.token`; send each existing generic message envelope and record successful ACK/data. |
| C.4 peer/task/selection | Connect valid AA and EServer peers with matching tokens; use existing fixture envelopes for generic peer message, `automation.task.request`, `automation.task.result`, and `demo.resource-selection`; record recipient/CDC ACKs and observed forwarded data. |
| C.5 M12/M13 | Confirm task request/result JSON files under the task-owned M12 path and the selection receipt/status under the separate task-owned M13 path. Do not infer persistence from ACK alone. |
| C.4 disabled peers | Connect to the disabled process's `/peers` with valid `peerId` and token; require namespace rejection while `/health` remains ready. |
| C.7 process 1 shutdown | Explicitly signal the owned process, record signal-to-exit duration/code and listener release against the accepted 15-second lifecycle deadline. The prior failure-cleanup exit code 0 is useful cleanup evidence but is not this full gate observation. |
| C.6 after process 1 | Compare synthetic DB/WAL/SHM fixture path, size, mtime and SHA-256 against the baseline. This does not prove absence of reads. |
| C.8 restart recovery | Start independent process 2 with the same M12/M13 paths; verify task and selection recovery through the supported AA snapshot events. |
| C.8 final shutdown | Gracefully stop process 2; record exit code/duration and listener release. |
| C.6 final | Recompare synthetic fixtures and task-root database artifact inventory after restart. State file-access observation limits explicitly. |
| C.9 normal cleanup | Confirm owned peer/client sockets and CDC fixture close, both AS processes have exited, descriptors are closed, and no unrelated process was signaled. Failure-path cleanup PASS does not establish this normal-path gate. |

Do not repeat accepted HTTP, build/source, or regression checks solely to regenerate evidence. The current verifier is sequential and aborts at the first failed gate; after approval of the two minimal auth-client corrections, one complete run is the existing mechanism to reach the remaining gates. Its earlier accepted gates will execute again as prerequisites, not as a request to replace their existing evidence.

## 4. Minimal operator command

After review and authorization to apply the two verifier-only auth corrections above, run once from the root of the same previously authorized disposable source snapshot:

```sh
SRD3C_SOURCE_ARCHIVE=/tmp/srd3b-current-source.tar ./verification/srd-3-c/run-verification.sh
```

Use a fresh default task output directory. Preserve all earlier failed run reports/logs. Record the new gate statuses, authenticated ACKs, per-store files and paths, restart snapshot contents, signal exit times/codes, fixture before/after table, and cleanup outcomes. Do not run the command unchanged: its current generic client is known to omit the required token and will fail again at C.4.

**SRD.3.C.V stops for review.** No runtime gate is automatically accepted from this diagnosis, and no SRD.3.D work is authorized.
