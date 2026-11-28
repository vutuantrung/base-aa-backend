# ARM-managed AS Deployment Verification

**Status:** DEFERRED

**Priority:** REQUIRED BEFORE PRODUCTION DEPLOYMENT

**Type:** Independent integration verification task

**Owner:** TBD

## Reason for deferral

SRD.3.D.2.V ended **BLOCKED** for deployment/lifecycle verification because the task-owned root contains no accepted upload/install, activation, managed lifecycle, health, restart, stop or post-stop fixture results. Decision SRD.3.D-D03 Option B authorizes deferring this remaining ARM-managed runtime work to this independent task. The Human Operator's bounded cleanup evidence was accepted during SRD.3 closure: recorded CDC/Supervisor PIDs had no process rows and all three recorded ports were successfully inspected empty. This cleanup finding does not prove host-wide process absence and does not satisfy deployment/lifecycle gates. Do not continue from stale PIDs or start duplicate processes.

This task is not eligible to start until safe resource cleanup is reconciled and the SRD.3.D.2 closure report is reviewed and accepted. It does not reopen accepted prior gates.

## Accepted evidence to reuse

- SRD.2 implementation completion and scoped governance supersession, as recorded in [SRD.2.D](../../SRD_2_D_IMPLEMENTATION_RECONCILIATION_REPORT.md).
- SRD.3.A PASS, SRD.3.B PASS, SRD.3.C accepted 18/18 evidence, and SRD.3.D.1 7/7 PASS. Reuse these results without rerunning their suites or packaging.
- Accepted AS release archive identity and SHA-256 from [SRD.3.D.1 packaging closure](../../SRD_3_D_1_V_OFFLINE_PACKAGING_CLOSURE_REPORT.md).
- Scope decisions SRD.3.D-D02 Option B and SRD.3.D-D03 Option B, recorded in the [managed runtime verification report](../../SRD_3_D_2_V_ARM_MANAGED_RUNTIME_VERIFICATION_REPORT.md) and the [deferred verification closure report](../../SRD_3_D_2_C_DEFERRED_VERIFICATION_CLOSURE_REPORT.md).

Reuse is limited to the assertions those reports actually support. Regression evidence is not managed-process evidence; packaging success is not installation or runtime evidence.

## Preconditions for resuming

1. Preserve the accepted SRD.3 closure and task-root evidence. If the deferred task uses any new process, establish its identity and successful listener ownership checks before mutation; never use historical PIDs as signal authority.
2. SRD.3.D.2.C is CLOSED, SRD.3.D.2 is CLOSED WITH LIMITATIONS / VERIFICATION DEFERRED, and SRD.3 is COMPLETED WITH LIMITATIONS after accepted bounded cleanup. Do not reopen or repeat those accepted checks without new contradictory evidence.
3. Use the accepted AS archive, source and toolchain baselines; verify their identities without repackaging or rerunning accepted suites.
4. Use a fresh, task-owned isolated root and protected disposable credentials. Confirm loopback listener ownership and process inspection are permitted in the operator host context before starting anything. Keep `arm.enabled: false`, npm offline and all application storage paths task-owned.
5. Review the current runbook and D-D02 exclusions. Do not access deployed state or existing persistent data. Stop on identity mismatch, unexpected listener ownership, offline install failure, or unavailable isolation evidence.

## Remaining mandatory verification

Perform one independent, bounded integration verification for the ARM–AS deployment and managed process lifecycle boundary:

1. Isolated ARM Supervisor startup, identity, task-owned environment, listener ownership and authenticated management API.
2. Upload the accepted AS archive and perform ARM offline **Install Release**; verify receipt, release listing, version and checksum.
3. Write and validate task-owned application configuration with distinct M12/M13 storage paths; perform ordinary activation.
4. ARM-managed Start; verify process identity, expected port/readiness and AS health.
5. ARM-managed Restart; verify previous process termination, changed process identity, listener owner and post-restart health.
6. ARM-managed Stop; verify process termination, listener release, and synthetic legacy fixture hash/metadata comparison. Hash equality is not evidence that no reads occurred.
7. Identity-checked cleanup with independent AS, CDC and Supervisor outcomes.

Do not execute managed M12/M13 business flows or business-record recovery. They remain **SCOPE_EXCLUDED** under SRD.3.D-D02 Option B. Do not mark excluded assertions PASS.

## Acceptance criteria

- Every mandatory reduced-scope gate has direct, task-owned evidence and meets the runbook's response, identity, checksum, state, health and bounded-time requirements.
- The archive receipt and installed listing identify `as@1.0.0` with the accepted SHA-256; installation is evidenced as offline.
- Configuration and activation preserve `arm.enabled: false`, use task-owned paths and keep M12/M13 stores separate.
- Start/restart/stop responses agree with live process identities. The old process is absent or its PID start time changed; the replacement PID/start time is distinct; health returns HTTP 200 with the expected body and listener ownership before and after restart.
- Stop leaves no task-owned AS process or AS listener. The synthetic legacy fixture comparison is recorded with its no-read limitation.
- CDC and Supervisor cleanup are identity-checked; no historical PID is signaled without current PID, start-time, command, environment, working-directory and applicable listener-owner checks. Every listener-release claim follows a successful inspection.
- D.2.1–D.2.9 results retain PASS/FAIL/BLOCKED/NOT RUN/SCOPE_EXCLUDED distinctions. D.2.6 and managed recovery remain excluded.
- No production readiness claim follows from this task alone; production readiness requires its separate release decision.

## Environment and evidence limitations

The prior executor could not inspect the Human Operator host's process namespace or netlink sockets. The previous execution root has no runtime result bundle. A future task must run in a host context that supports permitted `/proc` identity checks and successful loopback listener inspection. If those checks remain unavailable, retain BLOCKED and provide the exact host action needed. Do not use sandbox escalation, privilege elevation, network-rule changes or external network access.

## References and authority

- [SRD.3.D.2.V managed runtime report](../../SRD_3_D_2_V_ARM_MANAGED_RUNTIME_VERIFICATION_REPORT.md)
- [SRD.3.D.2.P accepted runbook](../../SRD_3_D_2_P_ARM_MANAGED_RUNTIME_VERIFICATION_RUNBOOK.md)
- [SRD.3.D.2.C deferred verification closure](../../SRD_3_D_2_C_DEFERRED_VERIFICATION_CLOSURE_REPORT.md)
- [SRD.3.D.1 offline packaging closure](../../SRD_3_D_1_V_OFFLINE_PACKAGING_CLOSURE_REPORT.md)
- [SRD.3.C runtime/data safety report](../../SRD_3_C_RUNTIME_DATA_SAFETY_VERIFICATION_REPORT.md)
- [Current project checkpoint](../architecture/PROJECT_STATE.md)

Decision references: **SRD.3.D-D02 Option B** retains reduced scope and the managed business-flow/recovery exclusions. **SRD.3.D-D03 Option B** defers the remaining managed runtime verification to this independent task. This backlog item does not itself close SRD.3.D.2 or accept the SQLite removal feature.
