# SRD.3.D.2.C — Deferred Verification Closure Report

**Closure state: CLOSED.** Decision SRD.3.D-D03 Option B is accepted: defer the remaining ARM-managed runtime verification to an independent future integration verification task. The reduced-scope decision SRD.3.D-D02 Option B remains binding. The Human Operator cleanup evidence has been reviewed and accepted for the recorded process identities and listeners. This does not establish host-wide process absence. SRD.3.D.2 is **CLOSED WITH LIMITATIONS / VERIFICATION DEFERRED** and SRD.3 is **COMPLETED WITH LIMITATIONS**. Production readiness is **NOT ESTABLISHED**.

## 1. Accepted decision and scope

SRD.3.D-D03 Option B authorizes deferral; it does not waive any mandatory D.2 runtime gate, turn an unrun assertion into PASS, or establish production readiness. The D.2.6 managed M12/M13 business flows and D.2.7 business-record recovery assertions remain **SCOPE_EXCLUDED** under D-D02 Option B.

Reuse, without rerunning:

- SRD.2 implementation completed.
- SRD.3.A PASS and SRD.3.B PASS.
- SRD.3.C accepted evidence: 18/18 PASS.
- SRD.3.D.1 packaging verification: 7/7 PASS.

SRD.3.D.2.V remains **BLOCKED** as an ARM-managed runtime verification activity. Its actual D.2.1–D.2.9 gate results are retained below and in the [current managed runtime report](SRD_3_D_2_V_ARM_MANAGED_RUNTIME_VERIFICATION_REPORT.md). The accepted cleanup evidence closes D.2.9 for the recorded task processes/listeners only; D-D03 does not replace or revise the remaining runtime gate results.

## 2. Actual verification disposition

| Gate | Retained result | Reconciliation |
|---|---|---|
| D.2.1 Baseline and isolation | **PARTIAL** | Accepted baseline, archive, toolchain and task-owned setup evidence remain. Current host process/environment/listener reconciliation is absent. |
| D.2.2 Supervisor | **BLOCKED** | Historical startup log and empty readiness file are present; no current ownership verification or authenticated API response is retained. |
| D.2.3 Upload/offline install | **NOT RUN** | No upload receipt, installed release listing or offline install result; `arm-deployment/` is empty. |
| D.2.4 Configuration/activation | **NOT RUN** | No task-owned application config or activation response. |
| D.2.5 Managed start/health | **NOT RUN** | No managed AS identity, status, readiness, listener or health evidence. |
| D.2.6 Managed M12/M13 business flows | **SCOPE_EXCLUDED** | Excluded by D-D02 Option B. |
| D.2.7 Managed restart/health | **NOT RUN; recovery SCOPE_EXCLUDED** | No process replacement or post-restart health evidence. Business-record recovery remains excluded. |
| D.2.8 Managed stop/legacy safety | **NOT RUN** | Current synthetic files match their original baseline, but no managed stop or post-stop comparison is recorded. |
| D.2.9 Resource cleanup | **PASS (recorded task identities/listeners only)** | Accepted Human Operator evidence: `ps` returned no process for CDC PID 1187083 and Supervisor PID 1189828 (exit 1 for each); successful `ss` inspections (exit 0) returned empty output for ports 37617, 43300 and 43873. The retained `logs/cleanup-host-inspection.log` agrees. No additional termination was needed. This is not a host-wide absence claim. No AS PID was recorded; only intended AS listener port 43873 release is established. |

The current synthetic legacy hashes and metadata equal `legacy-before.sha256` and `legacy-before.stat`. This is only a present-time comparison to the original baseline; it is not evidence that a managed stop occurred or that no file reads happened.

## 3. Resource cleanup reconciliation

The current task root is `/home/parker/verification-workspaces/srd-d2-managed.ganYs0`. The accepted `logs/cleanup-host-inspection.log` records both `ps` checks (exit 1, no process row) and all three successful `ss` checks (exit 0, no listener rows). There are no independent `cleanup-as.result`, `cleanup-cdc.result`, or `cleanup-supervisor.result` files; the host inspection log plus the Human Operator's explicit review/acceptance is the cleanup evidence for this closure. The malformed CDC identity file remains historical evidence and was not used as signal authority.

| Resource | Evidence inspected | Result / safe disposition |
|---|---|---|
| AS | No `as-start.identity` or `as-restart.identity`; `arm-deployment/` is empty. Accepted `ss` inspection for intended AS port 43873 succeeded and returned empty output. | **CLEAN for the recorded task listener; process absence not independently asserted.** No AS PID exists in task evidence, and no host-wide process absence is claimed. |
| CDC | Historical PID 1187083; malformed `cdc.identity` retained. Accepted host `ps` check returned no process (exit 1); accepted `ss` check for 37617 succeeded with empty output. | **CLEAN for recorded PID/listener.** No signal was needed. The malformed identity remains historical and was not repaired because the process was absent. |
| Supervisor | Historical PID 1189828; saved identity remains historical. Accepted host `ps` check returned no process (exit 1); accepted `ss` check for 43300 succeeded with empty output. | **CLEAN for recorded PID/listener.** No signal was needed. |

No cleanup signal was sent by Codex. Human Operator evidence, rather than Codex host inspection, establishes the recorded-resource cleanup disposition. The process observations are bounded to the two historical PIDs and the three specified ports; they do not establish host-wide process absence.

No managed start/restart/stop duration is recorded. The Supervisor log-to-readiness-file timestamp interval (~9.33 seconds) and CDC REPL transcript interval (~5m15s) are file/session timing only, not measured service lifecycle durations.

### Cleanup commands

No further cleanup command is required for the recorded process identities/listeners. The Human Operator's accepted results are retained at `logs/cleanup-host-inspection.log`. Preserve the malformed CDC identity record and all other historical evidence. Do not infer host-wide process absence.

The following historical operator instructions are superseded by the accepted cleanup evidence and are not to be rerun for this closure:

First capture successful listener inspections for all owned ports. Empty output is meaningful only if `ss` exits successfully:

```bash
TASK_ROOT=/home/parker/verification-workspaces/srd-d2-managed.ganYs0
LOG="$TASK_ROOT/logs"
umask 077
for port in 37617 43300 43873; do
  if ss -H -ltnp "sport = :$port" > "$LOG/cleanup-listener-$port.txt"; then
    printf 'INSPECTED port=%s rows=%s\n' "$port" "$(wc -l < "$LOG/cleanup-listener-$port.txt")"
  else
    printf 'UNVERIFIED port=%s: listener inspection failed\n' "$port"
  fi
done
```

While the identity-checked Supervisor is still available, capture its read-only AS status. Do not print or source the credential file:

```bash
API=http://127.0.0.1:43300
code=$(curl --silent --show-error --connect-timeout 2 --max-time 5 \
  --config "$TASK_ROOT/curl-auth.conf" -o "$LOG/cleanup-as-status.json" \
  -w '%{http_code}' "$API/applications/as") || code=000
printf '%s\n' "$code" > "$LOG/cleanup-as-status.http"
test "$code" = 200
node - "$LOG/cleanup-as-status.json" <<'NODE'
const x=JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8'));
const a=x?.application, p=a?.process;
if(a?.applicationId!=='as'||!['RUNNING','STOPPED'].includes(p?.status))process.exit(1);
if(p.status==='RUNNING'&&(!Number.isInteger(p.pid)||p.pid<=0||p.port!==43873))process.exit(1);
console.log(JSON.stringify({applicationId:a.applicationId,status:p.status,pid:p.pid??null,port:p.port??43873}));
NODE
```

If status is RUNNING, first validate that PID using the AS process matcher and require the `43873` listener snapshot to show that exact PID on loopback. Then run the existing ARM Stop API **only for cleanup** and validate the response:

```bash
code=$(curl --silent --show-error --connect-timeout 2 --max-time 30 \
  --config "$TASK_ROOT/curl-auth.conf" -X POST \
  -o "$LOG/cleanup-as-stop.json" -w '%{http_code}' "$API/applications/as/stop") || code=000
printf '%s\n' "$code" > "$LOG/cleanup-as-stop.http"
test "$code" = 200
node - "$LOG/cleanup-as-stop.json" <<'NODE'
const x=JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8'));
if(x?.application?.applicationId!=='as'||x.application.process?.status!=='STOPPED')process.exit(1);
NODE
```

Then verify process termination using the saved live PID/start time and capture a new successful `ss` inspection with empty output on 43873. If status was already STOPPED, still require successful empty listener inspection and no live task-owned process identity. A non-200/malformed response, listener mismatch or identity failure is UNVERIFIED; do not signal.

After cleanup of each service, inspect its listener again; these commands must succeed, and each saved output must be empty before recording listener release:

```bash
ss -H -ltnp 'sport = :43873' > "$LOG/cleanup-listener-43873-after.txt" && test ! -s "$LOG/cleanup-listener-43873-after.txt"
ss -H -ltnp 'sport = :37617' > "$LOG/cleanup-listener-37617-after.txt" && test ! -s "$LOG/cleanup-listener-37617-after.txt"
ss -H -ltnp 'sport = :43300' > "$LOG/cleanup-listener-43300-after.txt" && test ! -s "$LOG/cleanup-listener-43300-after.txt"
```

After AS reconciliation, use the guarded identity repair in [report Section A](SRD_3_D_2_V_ARM_MANAGED_RUNTIME_VERIFICATION_REPORT.md) and the identity-checked CDC/Supervisor termination commands in [runbook §Cleanup](SRD_3_D_2_P_ARM_MANAGED_RUNTIME_VERIFICATION_RUNBOOK.md#cleanup), with the F05 `process_observation`/`await_terminated` distinctions in [report Section C](SRD_3_D_2_V_ARM_MANAGED_RUNTIME_VERIFICATION_REPORT.md). These are cleanup checks only; omit all install/configure/start/restart/business-flow steps. Before any signal, validate the **current** `/proc` PID, Linux start time, expected command marker, task-owned environment and working directory. CDC's malformed saved start time must be ignored: establish the live process using `--import`, `TASK_ROOT`, expected cwd and the `37617` listener owner, then capture and recheck its current start time immediately before any signal. If its PID is absent, only a distinct `FileNotFound` observation plus successful empty listener inspection can establish release; permission errors are not absence. For Supervisor, additionally require the saved numeric start time, `management-api.ts`, task deployment root/cwd and `43300` listener owner. If any check fails or is permission-denied, record that resource `UNVERIFIED` and do not signal it.

For AS, first require a live-identity-checked Supervisor and use the existing authenticated read-only `GET http://127.0.0.1:43300/applications/as`. If status is RUNNING, validate the returned positive PID against `dist/src/main.js`, task-owned M12/M13 paths and loopback port owner before issuing the existing ARM **Stop** endpoint as cleanup. Then verify STOPPED, process termination and successful empty `ss` inspection of 43873. If Supervisor/API identity, AS identity, or listener ownership cannot be established, record AS `UNVERIFIED` and do not signal.

Only after all applicable identity checks pass may the operator send `kill -TERM "$VERIFIED_CURRENT_PID"` to the freshly verified PID. Do not use the historical PID by itself, `pkill`, `killall`, process-group signals, or SIGKILL. Poll process state for at most 15 seconds; distinguish ABSENT, changed start time/PID reuse, ZOMBIE, PERMISSION_DENIED and other inspection errors. Only ABSENT or changed start time, followed by a successful listener inspection showing empty output, establishes release. Retain independent outcomes at `cleanup-as.result`, `cleanup-cdc.result`, and `cleanup-supervisor.result`; do not aggregate a PASS when any outcome is UNVERIFIED.

If cleanup cannot be verified, the minimum required operator action is to run these host-context identity/listener checks and provide the three redacted result files plus the listener snapshots. No cleanup conclusion is requested from a PID or log timestamp alone.

## 4. Formal disposition

`SRD.3.D.2.C — CLOSED`; `SRD.3.D.2 — CLOSED WITH LIMITATIONS / VERIFICATION DEFERRED`; `SRD.3 — COMPLETED WITH LIMITATIONS`. These dispositions reflect accepted cleanup and formal closure only. Conditional SQLite Removal Feature Acceptance is now authorized for its separate acceptance checkpoint; it is not a production-readiness finding, and final feature acceptance belongs to the Human Reviewer.

**Production readiness is NOT ESTABLISHED.** D.2.3–D.2.5, D.2.7 and D.2.8 remain NOT RUN; D.2.2 remains BLOCKED; D.2.1 remains PARTIAL; D.2.6 and D.2.7 recovery remain excluded. D.2.9 is PASS only for accepted bounded cleanup of recorded resources. None of the other gates is converted to PASS by D-D03.

## 5. Evidence boundaries

| Evidence class | Accepted result | Limit |
|---|---|---|
| Verified implementation behavior | SRD.2 implementation completed; SRD.3.A/B accepted results are reused. | Source/build/regression results establish only the behavior and scope recorded in those reports. |
| Verified standalone runtime behavior | Accepted final SRD.3.C evidence is 18/18 PASS and is reused without rerun, as directed for this closure. | This accepted result is bounded to SRD.3.C's final 18 assertions. It does not prove ARM-managed lifecycle behavior or authorize managed M12/M13 business-flow/recovery claims. The earlier C blocked report is historical and is not the controlling summary of the accepted final result. |
| Verified packaging behavior | SRD.3.D.1 7/7 PASS; accepted AS archive identity/checksum retained. | Packaging does not prove ARM upload, install, activation, or runtime. |
| ARM-managed runtime behavior | **UNVERIFIED / deferred.** | No deployment, activation, managed start/restart/stop, process replacement or health outcome was evidenced. Cleanup is separately accepted for the recorded PIDs/listeners only. |

## 6. Deferred integration verification backlog

Created one backlog item: [ARM-managed AS Deployment Verification](docs/upcomming-features/ARM_MANAGED_AS_DEPLOYMENT_VERIFICATION.md). Status is **DEFERRED**; priority is **REQUIRED BEFORE PRODUCTION DEPLOYMENT**. It records the deferral reason, accepted evidence, remaining mandatory scope, D-D02 exclusions, environment limitations, resume preconditions, acceptance criteria, and references to D-D02/D-D03, the runbook and reports.

The repository has no separate SRD verification-ledger file or dedicated SRD backlog index. The D.2.1–D.2.9 table in the existing managed runtime report is the verification ledger; this report and the PROJECT_STATE checkpoint link the one deferred backlog item. No second backlog record was created.

## 7. Project checkpoint and remaining phases

`docs/architecture/PROJECT_STATE.md` records accepted D-D03 deferral, preserved D.2 outcomes, accepted cleanup, conditional acceptance boundary, production-readiness limitation, and the deferred backlog item. SRD.3 is **COMPLETED WITH LIMITATIONS**.

SRD.4 Conditional SQLite Removal Feature Acceptance is authorized and handled in [SRD.4 Conditional Feature Acceptance Report](SRD_4_CONDITIONAL_FEATURE_ACCEPTANCE_REPORT.md). SRD.5 remains final active documentation/checkpoint reconciliation. Historical evidence remains preserved. Stop before SRD.5 pending Human Reviewer acceptance of SRD.4.

## 8. Risks and limitations

| Risk | State / required handling |
|---|---|
| Host-wide process absence | Not established. Accepted checks address only the two recorded PIDs and ports 37617, 43300 and 43873; do not generalize them. |
| D.2 mandatory runtime evidence absent | Deferred independent integration task required before production deployment. |
| Offline ARM install unproven | Reuse accepted cache preparation, but future ARM `Install Release` must demonstrate offline success. |
| Legacy fixture no-read claim | Hash/metadata equality is not access-observer evidence; report only the exact comparison. |
| D-D02 scope exclusions | Managed business flows and business-record recovery remain excluded and must not be represented as runtime PASS. |
| Sandbox restrictions | Codex cannot reconcile host process namespace/netlink state; no escalation or workaround is authorized. |
| Downstream acceptance | SQLite Removal Feature Acceptance and production readiness remain conditional/not established. |

## References

- [SRD.3.D.2.V managed runtime verification report](SRD_3_D_2_V_ARM_MANAGED_RUNTIME_VERIFICATION_REPORT.md)
- [SRD.3.D.2.P ARM managed runtime runbook](SRD_3_D_2_P_ARM_MANAGED_RUNTIME_VERIFICATION_RUNBOOK.md)
- [Deferred integration verification backlog](docs/upcomming-features/ARM_MANAGED_AS_DEPLOYMENT_VERIFICATION.md)
- [SRD.2.D implementation reconciliation](SRD_2_D_IMPLEMENTATION_RECONCILIATION_REPORT.md)
- [SRD.3.A static/clean environment report](SRD_3_A_STATIC_CLEAN_ENVIRONMENT_VERIFICATION_REPORT.md)
- [SRD.3.B comprehensive regression report](SRD_3_B_COMPREHENSIVE_REGRESSION_VERIFICATION_REPORT.md)
- [SRD.3.C runtime/data safety report](SRD_3_C_RUNTIME_DATA_SAFETY_VERIFICATION_REPORT.md)
- [SRD.3.D.1 offline packaging closure](SRD_3_D_1_V_OFFLINE_PACKAGING_CLOSURE_REPORT.md)
- [Project checkpoint](docs/architecture/PROJECT_STATE.md)

**Stop point:** SRD.3 closure is complete with limitations. SRD.4 report is prepared for Human Reviewer acceptance. Do not proceed to SRD.5.
