# AS — Architecture decisions

Older entries below may use AAB-era terminology. The following 28 decisions are transcribed from user-supplied `AAB_REFACTOR_R0_R8_HANDOFF.md` §§4,6–8 (conversation handoff dated 2026-11-18). This is historical secondary evidence, not original ADR files or renewed user approval. The standalone original R0–R5 records were absent in the inspected repository. Do not represent these summaries as independently recovered original ADRs. Preserve decisions; resolve contradictions through explicit review. Current Naming Migration policy is recorded at the end of this register and indexed by [Naming Migration closure](../../NAMING_MIGRATION_CLOSURE.md).

## Current scoped supersession — SRD.2

The accepted SR-001–SR-009 and SRG-01–03 decisions, PA-01–PA-04, and SRD.2.B-D01 authorize the cumulative removal recorded in the [SRD.2.D reconciliation report](../../SRD_2_D_IMPLEMENTATION_RECONCILIATION_REPORT.md). For current source, they supersede only these clauses: ES-D04 and ES-D05's M14/M15 APP classifications; ES-D06's M16 APP classification; the affected M14–M16 portions of R7.3-D03/D04; R7.5-D06's M16 catalog-preservation clause; R7.6 clauses that require M17 SQLite acquisition/close; R7.7 native-SQLite-only test requirements; and affected M14–M17 statements in R6, R7.10 and R8 policy/roadmap text. M14–M17 are retired/reserved without renumbering; M18 is unchanged and M19 is next available. M12/M13 remain TBD; M02 extraction remains deferred; R7.5 P01–P06 and retained R7.6 lifecycle guarantees remain binding. This is scoped supersession, not debt closure, feature acceptance, or a rewrite of historical evidence.

| ID | Subject | Decision |
|---|---|---|
| ES-D01 | Generic Messaging | APP |
| ES-D02 | Task Workflow | TBD |
| ES-D03 | Resource Selection | TBD |
| ES-D04 | Generic Session | TBD |
| ES-D05 | Process Usage | TBD |
| ES-D06 | AA Catalog | APP |
| R3-D01 | PServer Transport & Protocol | Separate |
| R3-D02 | Peer Directory | Separate |
| R3-D03 | Generic & Peer Messaging | Separate |
| R3-D04 | Message Transformation | Separate |
| R3-D05 | Access Control | Distributed |
| R3-D06 | Persistence | Hybrid |
| R4-D01 | State Ownership | Single Owner |
| R4-D02 | Peer Directory State | Logical State Only |
| R4-D03 | Dependency Direction | Acyclic Dependencies |
| R4-D04 | Messaging Connection Access | Capability-based |
| R4-D05 | Resource Lifecycle | Coordinated Lifecycle |
| R4-D06 | Application Readiness | Separate Readiness States |
| R4-D07 | Pending Operations on Shutdown | Bounded Graceful Drain |
| R4-D08 | Environment State Isolation | Per-instance Isolation |
| R5-D01 | Interface Design | Consumer-driven |
| R5-D02 | Transport Contract | Protocol-neutral Event Transport |
| R5-D03 | Peer Directory Access | Separate Reader / Writer |
| R5-D04 | Messaging Contracts | Independent Contracts |
| R5-D05 | Inbound Operation Dispatch | Explicit Handler Composition |
| R5-D06 | Acknowledgment Semantics | Separate Semantics |
| R5-D07 | Repository Contracts | Domain-specific Repositories |
| R5-D08 | External Contract Compatibility | Preserve Existing Contracts |

## Accepted SQLite Removal feature decisions — current

SR-001–SR-009 and SRG-01–SRG-03 are accepted and implemented as reconciled in [SRD.2.D](../../SRD_2_D_IMPLEMENTATION_RECONCILIATION_REPORT.md). In summary: remove SQLite; remove only M14–M17 capabilities; retire M14 Generic Session, M15 Process Usage, M16 AA Catalog and M17 SQLite Persistence Infrastructure; preserve M12/M13 independent persistence; permanently reserve retired IDs; preserve existing legacy database files without migration/archive/deletion; remove SQLite-dependent public contracts and configuration/dependencies/tooling; and retain comprehensive verification requirements. Detailed per-decision acceptance and evidence limits are in [SRD.4](../../SRD_4_CONDITIONAL_FEATURE_ACCEPTANCE_REPORT.md).

SRD.3.D-D02 Option B narrows ARM integration verification to the deployment and managed process lifecycle boundary; managed M12/M13 business flows and managed business-record recovery are SCOPE_EXCLUDED. SRD.3.D-D03 Option B defers the remaining managed runtime work to the single [DEFERRED backlog item](../upcomming-features/ARM_MANAGED_AS_DEPLOYMENT_VERIFICATION.md), REQUIRED BEFORE PRODUCTION DEPLOYMENT. Human Reviewer acceptance records SRD.4 as ACCEPTED WITH LIMITATIONS. Implementation acceptance, accepted verification evidence, deferred assertions, and exclusions remain distinct. ARM-managed runtime is DEFERRED / UNVERIFIED; production readiness is NOT ESTABLISHED.

## R7.3 compatibility decisions — approved

The architecture owner approved the following preserve-current options after the R7.3.A characterization. These decisions explicitly preserve observed behavior; they do not claim the behavior is ideal or prove compatibility with unknown external consumers. Evidence is summarized in the [R7.3 compatibility baseline](R7_3_COMPATIBILITY_BASELINE.md), characterized in the [R7.3.A report](../../R7_3_A_CONTRACT_COMPATIBILITY_DECISIONS_REPORT.md), and verified in the [R7.3.B report](../../R7_3_B_COMPATIBILITY_CONSOLIDATION_VERIFICATION_REPORT.md).

| Decision | Approved option and invariant | Evidence boundary / consequence |
|---|---|---|
| **R7.3-D01 — TD05 ACK-gated ingress** | **A — Preserve.** Without an ACK callback, M05 and M04 do not process peer-message/workflow payloads. Preserve M04's readiness-specific return/logging distinction from M05. No fire-and-forget, synthetic ACK, retry or implicit rejection. | M05 behavior is covered by local Socket.IO loopback; M04 by deterministic fake transport. No production PServer client was tested. This is compatibility preservation, not an endorsement that every sender currently uses ACKs. |
| **R7.3-D02 — TD06 transformer reference/output behavior** | **A — Preserve.** Retain mutable registered rule references, resolve-once execution, ordering/matching/cloning and existing output checks. Blank output `version` and `data: null` remain accepted where accepted now. No freeze/snapshot or validation tightening. | Mutation and execution behavior is deterministic unit-tested; metadata preservation is service-tested. External transformer consumers and produced payload corpus are unknown. Future tightening requires a new decision. |
| **R7.3-D03 — TD07 optional HTTP capability matrix** | **A — Preserve (historical scope).** Keep remaining active HTTP behavior; M14–M16 catalog/session/usage routes and SQLite-disabled responses are superseded by SRD.2. | Historical local HTTP evidence remains unchanged. Current active `/health`, auth ordering, `/api/messages` and ordinary unmatched-route behavior are retained; no compatibility handlers. |
| **R7.3-D04 — TD08 process-usage validation/response** | **A — Preserve (historical scope).** M15 HTTP/repository behavior is superseded by SRD.2 removal; unrelated input/response contracts are unaffected. | Historical local HTTP and in-memory SQLite evidence remains unchanged and is not current runtime evidence. |

TD12 catalog stored-data/schema migration remains deferred to R7.5; this decision set does not authorize it.

## R7.5 reliability decisions — detailed policy approved for Stage 2

The architecture owner approved D01–D06 and the detailed P01–P06 policy recorded in the
[R7.5 reliability policy](R7_5_RELIABILITY_POLICY.md). The approval authorizes the bounded
implementation described there; it does not claim peer-side deduplication, power-loss
durability, exactly-once business effects, or a shutdown drain. Verification and residual
limits are in the [Stage 2 report](../../R7_5_B_CONSERVATIVE_RELIABILITY_IMPLEMENTATION_REPORT.md).

| Decision | Approved selection | Scope and evidence boundary |
|---|---|---|
| R7.5-D01 — Receipt consistency | **B — approved.** One versioned canonical receipt+outbox record; exclusive temp, file sync, non-overwriting hard-link publication, directory sync attempt; no power-loss promise. |
| R7.5-D02 — Post-ACK recovery | **B — approved.** Only proven-unsent work is retryable. Any possibly-started send without a positive accepted ACK becomes `uncertain`; replay is disabled for current peers. |
| R7.5-D03 — Idempotency | **B — approved.** F08/F09 operation-prefixed task keys; M13 authenticated-AAUI + supplied message ID; exact ACK replay; stable `INVALID_MESSAGE` conflict; no missing-ID dedupe or key expiry. |
| R7.5-D04 — Delivery state | **B — approved.** Canonical persisted state precedes notification; M13 legacy statuses are projections and canonical records override old sidecars. |
| R7.5-D05 — M09 fan-out | **A — preserve current Promise.all/partial outcomes.** No aggregate result or retry change. |
| R7.5-D06 — M16 catalog | **A — preserve current behavior; no migration.** TD12 stays open. |

SRD.2 supersedes only R7.5-D06's M16 catalog preservation clause; the old decision and evidence remain historical. R7.5 P01–P06, M09 fan-out, M12/M13 guarantees and TD12's existing governance status are not otherwise changed.

R7.5.A evidence is in the [A report](../../R7_5_A_DURABILITY_CONTRACTS_FAILURE_POLICIES_REPORT.md)
and [durability baseline](R7_5_DURABILITY_DECISION_BASELINE.md). The earlier
[policy-gate report](../../R7_5_B_POLICY_GATE_REPORT.md) records the former pending state;
the explicit approval and implementation supersede that gate.

R7.5.C was reviewer-accepted and conditionally closed for the scoped Linux process-crash
contract at commit `9c3cb2bec19dcc2cf9d31ce505bd84dc7a90a539`. See the committed
[C report](../../R7_5_C_FAILURE_RESTART_VERIFICATION_REPORT.md). C03 remains a usage risk:
same-key prepare/transform can run more than once, so transformers should be side-effect-free
or idempotent. This status does not claim power-loss durability, receiver deduplication or
exactly-once effects.

## R7.6 lifecycle decisions — approved D01–D06

The architecture owner approved the coordinated one-shot M02 lifecycle, internal readiness,
admission cutoff and tracked drain, single 15-second monotonic total deadline, dependency-safe
aggregated cleanup, and entrypoint-only signal ownership. The implemented contract and evidence
are recorded in the [R7.6.B report](../../R7_6_B_COORDINATED_BOUNDED_LIFECYCLE_IMPLEMENTATION_VERIFICATION_REPORT.md)
and [lifecycle policy](R7_6_LIFECYCLE_POLICY.md). The application API remains unchanged;
`SHUTDOWN_TIMEOUT_MS` is the approved bounded configuration. `/health` is unchanged and no
readiness endpoint is added. Evidence is local Linux loopback and process tests, not deployed
filesystem, remote receiver, power-loss, or unconditional delivery evidence. R4-D05–D08 and
R5-D08 remain preserved constraints.

For current AS composition, SQLite/M17 acquisition and close references in the historical R7.6 decision evidence are superseded by SRD.2. The one-shot lifecycle, readiness, admission, deadline, cleanup aggregation, shutdown diagnostics, shared-file writer-lock ownership and retained workflow guarantees remain binding.

## Interpretation and unresolved matters
- Architecture targets are not current conformance claims. R4-D03 acyclic dependencies and R4-D07 bounded graceful drain require R7 verification/implementation. R5 contract names in handoff are illustrative, not mandatory exports.
- APP/DEMO/TBD: current module inventory has 14 active modules (M01–M13 and M18) and 4 permanently retired/reserved IDs (M14–M17). M12/M13 remain TBD in ownership classification while their current persistence responsibilities and accepted guarantees remain. Target app/test/demo separation remains as recorded; current `testing/` playground remains. Generic Messaging retained APP; mock generation DEMO, receiving/forwarding APP.
- R6 implementation choices (not new approved ADRs): minimal contract extraction, preserve adapter import compatibility, independent M12/M13 workflow classes and scheduler injection; no generic workflow/repository framework; M16 existing reader port sufficient, no hypothetical writer. Evidence: R6.4.A–E reports.
- No automatic retry, durability or ACK policy change; existing external shapes retained. Any intentional behavior correction requires task-level authorization and a recorded decision where appropriate.
- The historical R6/R7.10/R8 material may describe SQLite defaults, M14–M17 capabilities or associated routes. Apply the scoped current-source supersession above; preserve those records as historical evidence, and do not infer broader ownership or debt closure.

## Naming Migration decisions — accepted by operator

This section records accepted Naming Migration decisions, not NM-D10. Historical evidence is linked; the closure document summarizes current implementation and verification limits.

| Decision | Accepted decision and rationale | Implementation implications and constraints | Related boundaries and evidence |
|---|---|---|---|
| **NM-D01–NM-D03 — accepted Naming Migration policy set** | Use `PServer → CDC`, `AAB → AS`, `SServer → SPA`, and `AAUI → AA`; EServer and ARM names and repository names stay unchanged. Do not add legacy aliases. Preserve generic protocols, message fields/events, namespaces, paths, ports and architecture module IDs; preserve AA domain terminology and SQLite schema. Use controlled fresh state for new ARM identities and preserve historical reports/prompts and unrelated worktree changes. | Current code, config, package, peer, demo and maintained-doc names follow the mapping. Name changes do not authorize protocol/ACK/retry/delivery/persistence changes, migration/replay of old state, repository renames, or history rewriting. | This is the accepted policy content retained by NP-01–NP-08 in [NM.1 audit](../../NM_1_NAMING_INVENTORY_AND_IMPACT_DISCOVERY_REPORT.md). The retained reports do not map each individual NM-D01/D02/D03 identifier to a separate NP item; they are therefore recorded collectively rather than given an invented one-to-one split. |
| **NM-D04-B — isolated ARM runtime** | Use only the explicitly approved isolated ARM environment and application IDs for the bounded deployment. | Do not modify any non-isolated deployment; ARM management and application authentication stay enabled. | Approved in the NM.3.3.B operator authorization; deployment evidence is in [NM.3.3.B report](../../NM_3_3_B_ARM_FRESH_DEPLOYMENT_AND_RUNTIME_VERIFICATION_REPORT.md). |
| **NM-D05 — persistent verification environment** | Use `/home/parker/nm-verification/naming-migration-v1.1.0/` as the persistent isolated verification root. | Keep storage, state, secrets and logs separated and owner-restricted. Preserve the existing isolated environment; never substitute legacy state. | Accepted by operator in the NM.3.3 continuation; state and deployment evidence are in [NM.3.3.B report](../../NM_3_3_B_ARM_FRESH_DEPLOYMENT_AND_RUNTIME_VERIFICATION_REPORT.md). |
| **NM-D06-A — AS HOST** | AS supports optional `HOST`, following ARM's trusted runtime contract; absence preserves prior listener behavior. | Accept valid IPv4/IPv6 literals, reject empty/invalid values, and pass supplied HOST to the single shared HTTP/Socket.IO listener. ARM supplies trusted `HOST=127.0.0.1`; do not configure HOST in per-app config. Runtime bind remains unverified. | AS M01 configuration/M02 lifecycle and shared HTTP/Socket.IO listener. Source and focused tests are recorded in [NM.3.3.D report](../../NM_3_3_D_TARGETED_REMEDIATION_REPORT.md); runtime status in [V-R report](../../NM_3_3_V_R_STARTUP_DIAGNOSIS_AND_VERIFICATION_RECOVERY_REPORT.md). |
| **NM-D07-A — EServer ports** | EServer 1 and 2 request fixed ARM ports 3002 and 3012; retain EServer's existing `PORT`-first precedence. | Set `PORT` in each ARM config and omit redundant `ESERVER_PORT`. Do not add an ARM application-specific workaround or change EServer source. Runtime listeners remain unverified. | ARM process port assignment and EServer config contract; source cause in [NM.3.3.C report](../../NM_3_3_C_RUNTIME_CONFIGURATION_ROOT_CAUSE_ANALYSIS_REPORT.md), templates in [NM.3.3.D report](../../NM_3_3_D_TARGETED_REMEDIATION_REPORT.md). |
| **NM-D08-A — `process.port` semantics** | Retain existing public API/runtime semantics: `process.port` is assigned metadata. | Do not imply `BOUND` or `READY`, add listener discovery, or change API fields as part of this migration. Verify actual OS listener separately. | ARM ProcessManager/monitoring/discovery boundary; documented in ARM `docs/CHILD_ENVIRONMENT_BUILDER.md` and `docs/DYNAMIC_ENDPOINTS.md`; analysis in [NM.3.3.C report](../../NM_3_3_C_RUNTIME_CONFIGURATION_ROOT_CAUSE_ANALYSIS_REPORT.md). |
| **NM-D09-A — CDC and SPA ports** | Configure CDC `PORT=3001` and SPA `PORT=3003` under ARM; do not modify their source. | Keep these fixed values in the isolated ARM configs; check assignment against actual listener before claiming runtime verification. | ARM application configuration/process launch; templates and source-scope evidence in [NM.3.3.D report](../../NM_3_3_D_TARGETED_REMEDIATION_REPORT.md). |

Operator closure does not mark unverified runtime findings PASS or establish production readiness. RF-22/RF-23 remain runtime-unverified; NM.3.3.V-R.2 is deferred and NM.4 was not run. See [current project state](PROJECT_STATE.md).
