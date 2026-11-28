# SRD.4 — Conditional SQLite Removal Feature Acceptance

**Recommendation: ACCEPTED WITH LIMITATIONS.** This is an evidence-based recommendation for Human Reviewer decision, not final acceptance. Production readiness is **NOT ESTABLISHED**. Stop before SRD.5 pending Human Reviewer acceptance.

## 1. SRD.3 formal closure

Decision SRD.3.D-D03 Option B is accepted: the remaining ARM-managed integration verification is deferred to the independent future task. SRD.3.D-D02 Option B remains binding, including the managed M12/M13 business-flow and business-record recovery exclusions.

| Closure item | Final disposition | Evidence and boundary |
|---|---|---|
| SRD.3.D.2.C | **CLOSED** | Cleanup evidence reviewed and accepted; details in the [closure report](SRD_3_D_2_C_DEFERRED_VERIFICATION_CLOSURE_REPORT.md). |
| SRD.3.D.2 | **CLOSED WITH LIMITATIONS / VERIFICATION DEFERRED** | D.2.1 PARTIAL; D.2.2 BLOCKED; D.2.3–D.2.5 NOT RUN; D.2.6 SCOPE_EXCLUDED; D.2.7 NOT RUN with recovery SCOPE_EXCLUDED; D.2.8 NOT RUN; D.2.9 PASS for bounded recorded-resource cleanup. No managed install/activation/start/restart/health/stop behavior is accepted. |
| SRD.3 | **COMPLETED WITH LIMITATIONS** | Reuses SRD.3.A PASS, SRD.3.B PASS, accepted SRD.3.C 18/18 PASS, and SRD.3.D.1 7/7 PASS. The D.2 limitations remain explicit; no unrun gate is converted to PASS. |

### Cleanup evidence

The accepted host inspection is retained in `/home/parker/verification-workspaces/srd-d2-managed.ganYs0/logs/cleanup-host-inspection.log`. It records no process row for CDC PID 1187083 and Supervisor PID 1189828 (`ps` exit 1 for each), plus successful listener inspections (`ss` exit 0) with empty output for ports 37617, 43300, and 43873. The Human Operator reviewed and accepted this evidence. No additional termination was required.

Cleanup disposition is independent by resource: CDC **CLEAN for recorded PID/listener**; Supervisor **CLEAN for recorded PID/listener**; AS **intended listener released**, with no AS PID recorded. The malformed CDC identity remains preserved as historical evidence. These observations are limited to those two recorded PIDs and three ports; they do not establish host-wide process absence. No cleanup operation was performed by Codex.

### Accepted evidence classes

| Evidence class | Accepted result | Limit |
|---|---|---|
| Implementation | SRD.2 implementation completed; source and active governance reconciled in SRD.2.D. | Does not establish every runtime property or external-consumer compatibility. |
| Standalone runtime | SRD.3.C final accepted result: **18/18 PASS**, reused as directed. | Applies to the accepted C assertions only. It does not prove ARM-managed deployment behavior or waive D.2 gates. This accepted final result supersedes older blocked summaries for the C disposition; those reports remain historical records. |
| Regression | SRD.3.B PASS, reused without rerun. | No new tests or counts are claimed in SRD.4. |
| Packaging | SRD.3.D.1 **7/7 PASS** for the five package archives, integrity/inventory and source-level ARM compatibility. | Packaging is not upload, installation, activation or managed runtime evidence. |
| ARM-managed runtime | **DEFERRED / UNVERIFIED**, except bounded cleanup at D.2.9. | Required before production deployment; see the [deferred backlog](docs/upcomming-features/ARM_MANAGED_AS_DEPLOYMENT_VERIFICATION.md). |

## 2. Feature Decision Acceptance Matrix

The following matrix assesses the accepted requirements against the SRD.2.D implementation reconciliation and accepted SRD.3 evidence. “ACCEPTED WITH LIMITATIONS” is a recommendation for feature scope, not a claim that every associated runtime gate passed.

| Decision | Accepted requirement | Implementation evidence | Verification evidence | Disposition | Remaining limitation |
|---|---|---|---|---|---|
| SR-001 | Remove SQLite completely from the AS product. | SRD.2.D active scan, dependency/lock reconciliation and source ledger record SQLite runtime/config/dependency removal. | SRD.3.A static/lock evidence; SRD.3.D.1 package scans found no SQLite dependencies/artifacts; accepted SRD.3.C 18/18. | **ACCEPTED WITH LIMITATIONS** | ARM install/runtime remains deferred; acceptance does not prove external systems have no SQLite files. |
| SR-002 | Remove only the selected persistence capabilities; do not make AS stateless. | M12/M13 file-backed persistence retained while M14–M17 are removed. | SRD.2.D ownership and test reconciliation; accepted SRD.3.C 18/18 standalone result. | **ACCEPTED WITH LIMITATIONS** | ARM-managed operation and persisted-record recovery are not verified; existing deployed data was not accessed. |
| SRG-01 | Remove M14 Generic Session. | M14 source/contracts/routes and retired-only tests removed; module ID remains retired. | Static removal and retained contract evidence in SRD.2.D/SRD.3.A; accepted C evidence. | **ACCEPTED WITH LIMITATIONS** | Intentional breaking API change; no external consumer inventory or migration proof. |
| SRG-02 | Remove M15 Process Usage. | M15 implementation, repository/contracts, routes and retired-only tests removed. | Static source/route checks; accepted C evidence. | **ACCEPTED WITH LIMITATIONS** | Intentional breaking API change; external consumers remain outside evidence. |
| SRG-03 | Remove M16 AA Catalog. | M16 catalog source, contracts/router and retired-only tests removed. | Static removal and accepted C evidence. | **ACCEPTED WITH LIMITATIONS** | Intentional breaking API/data capability removal; no catalog data migration or preservation is claimed. |
| SR-003 | Remove M17 SQLite infrastructure without replacement DB abstraction. | SQLite persistence/acquisition modules and preflight infrastructure removed; no substitute DB layer added. | Static scans, dependency/lock review and package scans; accepted A/C/D.1 evidence. | **ACCEPTED WITH LIMITATIONS** | Runtime-level no-access behavior for arbitrary external legacy paths is not established. |
| SR-004 | Preserve independent M12/M13 persistence. | M12 task store and M13 selection store remain separate file-backed responsibilities using shared atomic JSON persistence/outbox behavior. | SRD.2.D source/assertion reconciliation and accepted SRD.3.C 18/18 standalone evidence. | **ACCEPTED WITH LIMITATIONS** | Managed M12/M13 flows and business-record recovery are explicitly SCOPE_EXCLUDED under D-D02. |
| SR-005 | Retire IDs M14–M17 without renumbering or reuse. | SRD.2.D and architecture records reserve M14–M17; M18 is unchanged and M19 is next. | Static architecture inventory/checkpoint evidence; accepted source reconciliation. | **ACCEPTED** | None identified within the scoped ID governance; unrelated architecture debt remains open. |
| SR-006 | Preserve existing legacy database files; do not inspect, migrate, create, truncate or delete deployed files. | Implementation/removal is scoped to product source/config; no migration/deletion path was introduced. | Task-owned synthetic fixture baselines were preserved and compared; packaging scans found no DB/WAL/SHM payloads. | **ACCEPTED WITH LIMITATIONS** | Hash/metadata equality does not prove absence of reads. No existing deployed/persistent data was accessed. D.2 managed-stop comparison was NOT RUN. |
| SR-007 | Remove public SQLite-dependent contracts. | Eleven REST route/method contracts and SQLite-specific app/repository contracts removed; auth ordering retained for remaining API. | Retained route/auth assertions and accepted SRD.3.C evidence; D.2 route behavior is not ARM-managed scope. | **ACCEPTED WITH LIMITATIONS** | Intentional breaking change; no external consumer census. Managed deployment route behavior not observed. |
| SR-008 | Remove SQLite config, dependencies and tooling. | `DB_PATH`/`ENABLE_SQLITE` behavior, SQLite packages, preflight and native-only assumptions removed. | SRD.3.A lock/manifest/static evidence; SRD.2.D typecheck/build and manifest checks; SRD.3.D.1 package review. | **ACCEPTED WITH LIMITATIONS** | A clean ordinary installation had environment limitations in prior evidence; D.1 packaging passed offline. No rerun in SRD.4. |
| SR-009 | Perform comprehensive verification without weakening assertions or treating unrun checks as PASS. | SRD.3 gates were retained and D-D02/D-D03 scope decisions documented. | Reused A PASS, B PASS, C 18/18 PASS, D.1 7/7 PASS; D.2 gate-by-gate ledger retained with explicit limitations. | **ACCEPTED WITH LIMITATIONS** | ARM-managed runtime is deferred; selected D.2 behavior remains unverified or excluded. This does not amount to full deployed-system coverage. |

## 3. Verification Acceptance Matrix

RV and V requirements originate in the [SRD.1 implementation plan](SRD_1_IMPLEMENTATION_PLAN_REPORT.md). These statuses reconcile accepted evidence across SRD.2 and SRD.3. They do not imply new verification was run in SRD.4.

| Requirement | Verification requirement | Disposition | Evidence / limitation |
|---|---|---|---|
| RV-01 | Clean isolated install; SQLite absent from manifest/resolved graph. | **ACCEPTED WITH LIMITATIONS** | A recorded static/lock and scripts-ignored graph evidence; ordinary clean install encountered an environment blocker. D.1 offline packaging passed. |
| RV-02 | Active-source removal and architecture enforcement. | **ACCEPTED WITH LIMITATIONS** | Static source and retired-ID checks passed; architecture checker remained blocked in earlier evidence. |
| RV-03 | Eleven removed HTTP routes and retained HTTP/peer surfaces. | **ACCEPTED WITH LIMITATIONS** | Assertions/contracts are retained; accepted C 18/18 applies to its final scope. No ARM-managed HTTP observations. |
| RV-04 | Compile surface and removal of SQLite-dependent contracts. | **PASS** | SRD.2.D typecheck/build and static/source reconciliation passed in its isolated context. |
| RV-05 | Configuration behavior and absence of SQLite settings. | **ACCEPTED WITH LIMITATIONS** | Active config scan and implementation evidence pass; no new runtime/config check in this checkpoint. |
| RV-06 | Manifest/tooling cleanup and isolated ARM package generation. | **PASS** | SRD.3.D.1 package workflow and archive checks passed 7/7. This is packaging only. |
| RV-07 | Clean installation, typecheck/build and standalone startup with isolated stores. | **ACCEPTED WITH LIMITATIONS** | Build/typecheck evidence and accepted SRD.3.C runtime evidence are reused; C result is bounded to its 18 assertions. No ARM-managed startup is included. |
| RV-08 | No access to synthetic legacy DB/WAL/SHM fixture. | **ACCEPTED WITH LIMITATIONS** | Synthetic task-owned fixture hash/metadata comparison is retained; equality cannot prove no reads. No existing data was accessed. |
| V01 | Negative source/config/package/test scans and contract surface. | **PASS** | SRD.2.D and SRD.3.A static evidence; D.1 archive scans corroborate package absence. |
| V02 | Architecture checker, ownership mappings, retired ID gap and cycle/rule integrity. | **ACCEPTED WITH LIMITATIONS** | Retired ownership and active architecture evidence are recorded; checker execution was blocked in prior verification evidence. |
| V03 | Clean offline install/typecheck/build/startup without native addon. | **ACCEPTED WITH LIMITATIONS** | Typecheck/build and accepted C runtime evidence are reused; ordinary clean-install limitations remain. |
| V04 | Fast/integration/full and playground suites. | **PASS** | Reuse accepted SRD.3.B PASS; no rerun or new count is claimed. |
| V05 | Local CDC, peer, HTTP, task, persistence/recovery and shutdown flows. | **ACCEPTED WITH LIMITATIONS** | Accepted SRD.3.C final 18/18 PASS is reused within its scope. Managed M12/M13 business flows and managed business-record recovery are **SCOPE_EXCLUDED** under D-D02. |
| V06 | Package archive and ARM-managed startup. | **ACCEPTED WITH LIMITATIONS** | Packaging is PASS under D.1; ARM-managed startup/install/activation/lifecycle remains **DEFERRED / UNVERIFIED** under D-D03. |

### Managed runtime gate ledger (preserved)

| Gate | Result |
|---|---|
| D.2.1 Baseline and isolation | **PARTIAL** |
| D.2.2 Supervisor | **BLOCKED** |
| D.2.3 Upload and offline installation | **NOT RUN** |
| D.2.4 Configuration and activation | **NOT RUN** |
| D.2.5 Managed startup and health | **NOT RUN** |
| D.2.6 Managed M12/M13 business flows | **SCOPE_EXCLUDED** |
| D.2.7 Managed restart and health | **NOT RUN**; business-record recovery **SCOPE_EXCLUDED** |
| D.2.8 Managed stop and synthetic legacy safety | **NOT RUN** |
| D.2.9 Identity-checked resource cleanup | **PASS** for accepted bounded cleanup evidence only |

## 4. Architectural integrity assessment

The accepted SRD.2.D implementation reconciliation and active architecture decision register support the following scoped findings:

- M14–M17 are retired/reserved without renumbering or reuse; M18 remains unchanged and M19 is next available.
- M01 configuration was adapted to remove SQLite settings while retaining non-SQLite configuration.
- M02 application composition was adapted to remove retired SQLite capability wiring while preserving coordinated lifecycle behavior.
- M07 HTTP/API composition was adapted to remove the eleven retired routes and SQLite-dependent contracts while retaining authentication ordering and supported endpoints.
- Retained M03–M13 and M18 responsibilities remain in scope. M12/M13 remain independent persistence responsibilities.
- Shared atomic JSON persistence and reliable outbox behavior are retained according to SRD.2.D source/assertion reconciliation and accepted standalone C evidence. No replacement database abstraction was introduced.
- Prior architecture decisions remain binding except for the explicitly superseded SQLite-specific clauses listed in `docs/architecture/ARCHITECTURE_DECISIONS.md` and SRD.2.D. R7.5 P01–P06 and retained R7.6 lifecycle guarantees remain binding; M12/M13 remain TBD and M02 extraction remains deferred.
- No discrepancy is established by the accepted evidence reviewed for this report. Unrelated technical debt and historical reports remain unchanged. This is not a fresh comprehensive architecture audit.

## 5. Intentional breaking changes

The accepted feature removes M14 Generic Session, M15 Process Usage and M16 AA Catalog, their SQLite-specific implementation/contracts, and eleven REST route/method combinations. Existing clients relying on those module IDs, routes, response types or persistence behavior require independent compatibility planning. No compatibility handlers, data migration, external consumer inventory or consumer-upgrade evidence is claimed. The retired module IDs remain gaps and must not be reused. Existing legacy DB/WAL/SHM files are not migrated or deleted by this feature.

## 6. Residual risks and deferred work

The single backlog item is [ARM-managed AS Deployment Verification](docs/upcomming-features/ARM_MANAGED_AS_DEPLOYMENT_VERIFICATION.md), with status **DEFERRED** and priority **REQUIRED BEFORE PRODUCTION DEPLOYMENT**. Do not create a duplicate or execute it in SRD.4.

The deferred work must establish isolated Supervisor startup; upload and offline Install Release; installed release identity/checksum; task-owned application configuration and ordinary activation; ARM-managed Start; process identity and AS health; ARM-managed Restart with previous-process termination and replacement identity; post-restart health; ARM-managed Stop; synthetic legacy data safety comparison; and identity-checked cleanup. D-D02 continues to exclude managed M12/M13 business-flow execution and managed business-record recovery.

Resume only under the backlog preconditions: independently isolated ARM/AS task environment, accepted baselines, fresh disposable credentials, offline artifacts/cache, known process/listener inventory, task-owned storage, no deployed state/persistent-data access, and permitted host inspection. Prior process IDs are historical, not signal authority. The previous sandbox restrictions around sockets, process namespace and netlink inspection remain relevant. Production readiness is **NOT ESTABLISHED** until deferred mandatory deployment evidence and all required reviews are complete.

Other limitations include intentional public API breaks with external consumers not inventoried; legacy-file hash/metadata equality not proving absence of reads; no access to existing deployed state; architecture checker limitations retained from prior verification; and unrelated open technical debt not resolved by SQLite removal.

## 7. Conditional Feature Acceptance recommendation

**Recommended disposition: ACCEPTED WITH LIMITATIONS.** The implementation removal is reconciled against SR-001–SR-009 and SRG-01–03; accepted source, standalone, regression and packaging evidence is available; module retirement and retained architecture responsibilities are documented; and SRD.3 closure is complete with limitations following accepted cleanup evidence.

The recommendation is limited because ARM-managed upload/install/activation/start/restart/health/stop behavior remains deferred or unverified, managed business-flow/recovery assertions remain scope-excluded, and compatibility with external consumers is not established. These limitations are recorded rather than converted to PASS. This recommendation accepts the scoped SQLite removal feature only; it does not establish production readiness. Final acceptance belongs to the Human Reviewer.

## 8. Readiness for SRD.5

Documentation and evidence reconciliation for SRD.4 is prepared. **Do not begin SRD.5** until the Human Reviewer accepts or otherwise dispositions this report. Once accepted, SRD.5 may perform the previously planned final active documentation/checkpoint reconciliation; it must preserve historical reports and unresolved debt. No SRD.5 work has been performed.

## References

- [SRD.3.D.2.C closure report](SRD_3_D_2_C_DEFERRED_VERIFICATION_CLOSURE_REPORT.md)
- [SRD.3.D.2.V managed runtime report](SRD_3_D_2_V_ARM_MANAGED_RUNTIME_VERIFICATION_REPORT.md)
- [SRD.3.D.2.P managed runtime runbook](SRD_3_D_2_P_ARM_MANAGED_RUNTIME_VERIFICATION_RUNBOOK.md)
- [SRD.2.D implementation reconciliation](SRD_2_D_IMPLEMENTATION_RECONCILIATION_REPORT.md)
- [SRD.3.A clean environment verification](SRD_3_A_STATIC_CLEAN_ENVIRONMENT_VERIFICATION_REPORT.md)
- [SRD.3.B regression verification](SRD_3_B_COMPREHENSIVE_REGRESSION_VERIFICATION_REPORT.md)
- [SRD.3.C runtime/data safety report](SRD_3_C_RUNTIME_DATA_SAFETY_VERIFICATION_REPORT.md) and [accepted targeted C evidence/closure plan](SRD_3_C_V_TARGETED_VERIFICATION_CLOSURE_PLAN.md)
- [SRD.3.D.1 packaging closure](SRD_3_D_1_V_OFFLINE_PACKAGING_CLOSURE_REPORT.md)
- [Deferred ARM verification backlog](docs/upcomming-features/ARM_MANAGED_AS_DEPLOYMENT_VERIFICATION.md)
- [Project checkpoint](docs/architecture/PROJECT_STATE.md)

## SRD.5.1 reconciliation addendum — accepted operator command results

The Human Reviewer accepted the SRD.4 recommendation as **ACCEPTED WITH LIMITATIONS**. During SRD.5, the Human Operator confirmed exit code 0 for each command below on the approved isolated source snapshot with Node.js `v22.23.5` / npm `10.9.9`:

- `npm ci --offline --no-audit --no-fund`
- `npm run check:architecture`
- `npm run test:fast`
- `npm run test:integration`
- `npm run test:full`

This is accepted Human Operator **command-level evidence**. Raw logs were not independently inspected here and no test counts or additional assertions are inferred. These accepted results supersede the earlier sandbox `EPERM` installation, architecture-checker and regression execution blockers for this approved snapshot. Historical reports remain unchanged; those reports accurately describe their earlier execution contexts.

The affected current dispositions are reconciled as follows. These entries supersede the corresponding SRD.4 matrix rows above only where stated:

| Item | Reconciled disposition | Evidence boundary |
|---|---|---|
| SR-008 | **PASS** for SQLite configuration/dependency/tooling removal | Static/lock review, accepted offline clean install, architecture check, profiles and D.1 archive scans jointly support removal. No ARM-managed install/runtime claim follows. |
| RV-01 | **PASS** | Accepted offline `npm ci` command plus the accepted static/manifest/dependency evidence. No raw install output/count independently inspected. |
| RV-02 | **PASS** | Accepted `npm run check:architecture` exit 0 plus static removal/retired-ID evidence. No fresh architecture graph was generated in SRD.5. |
| RV-07 | **PASS** for isolated standalone startup scope | Accepted install/profile command evidence together with SRD.3.C accepted 18/18 PASS. Does not cover ARM-managed startup. |
| V02 | **PASS** | Accepted architecture-check command exit 0 and retained current ownership/retired-ID evidence. No architecture checker rerun in SRD.5. |
| V03 | **PASS** for accepted isolated install/build/standalone scope | Offline install and full profile exit 0, with accepted C runtime evidence. Does not imply a deployed or ARM-managed runtime. |

Unrelated limitations remain: ARM-managed runtime is DEFERRED / UNVERIFIED; D-D02 managed M12/M13 business flows and business-record recovery remain SCOPE_EXCLUDED; external consumer compatibility is unknown; synthetic hash/metadata equality does not prove absence of reads; production readiness is NOT ESTABLISHED. The prior sandbox restrictions are historical context for earlier attempts, not current blockers for the accepted snapshot evidence.

Accordingly, the original residual-risk descriptions that attributed installation, architecture-checker or regression gaps to sandbox `EPERM` are superseded for the approved isolated snapshot by this addendum. Other residual risks remain unchanged. The original instruction to stop before SRD.5 records the pre-authorization state; the Human Reviewer has since authorized SRD.5, whose report is now prepared pending review.
