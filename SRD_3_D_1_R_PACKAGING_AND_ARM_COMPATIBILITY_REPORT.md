# SRD.3.D.1.R — Packaging Blocker & ARM Compatibility Discovery

**Result:** read-only discovery complete. No packaging, service startup, deployment, network access, or persistent-data access occurred. Accepted SRD.3.A/B evidence and the accepted SRD.3.C **18/18 PASS** result are reused. The verified AS archive remains `/tmp/srd-d1-package.ycmimX/packages/as-1.0.0.zip`, SHA-256 `3e3f2d2b04226607505fbbe61e33c8c9ea90352436c4e94049a0650fb2130606`.

## F01 — Offline package generation

Read-only cache inspection found:

- The existing user npm cache is `/home/parker/.npm`. It contains packument metadata for **121/121** package names in the accepted AS lockfile dependency graph under `https://registry.npmjs.com/`. The four generated peers use a subset of that graph (`express`, `socket.io`, `socket.io-client`, and their transitive dependencies).
- The three task-local SRD.3.C npm cache directories under `.srd3-c-verification/` are empty according to the pinned npm cache listing.
- D.1 invoked npm with `npm_config_userconfig=/dev/null`, which selected npm’s default `https://registry.npmjs.org/` registry instead of the existing cache’s `https://registry.npmjs.com/` key. The cache has only **21/121** package-name packuments under the `.org` host, including no `express` packument. This matches the recorded first-peer `ENOTCACHED` failure.

**Finding:** the local user cache has the required peer dependency metadata by package-name coverage, but the D.1 sanitized registry setting did not address that cache namespace. An offline-only attempt with the registry explicitly matched to `https://registry.npmjs.com/` is supported by the cache evidence; it was **not executed**, as required. Therefore peer archive creation remains unverified. No cache was changed or populated.

The AS archive is independently usable as one ARM application release: ARM’s package manager accepts and installs a ZIP per `applicationId`/version, and AS has a complete manifest, package manifest/lock and entrypoint. The four peer ZIPs are separate application releases, not an AS package prerequisite. AS still needs an available configured CDC endpoint for CDC flows, and peer business flows need reachable peers or existing accepted C evidence. The archive does not bundle `node_modules`; ARM’s installer runs `npm ci --omit=dev --ignore-scripts`, so a later no-network install must also inherit offline npm configuration and use an appropriate existing dependency cache.

## F02 — ARM manifest compatibility

The local Supervisor is the expected repository `base-arm-app`, branch `arm-supervisor`, HEAD `4e887715d4576e6fa64644778f0072bc94c018b4`. The inspected implementation paths under `packages/`, `examples/`, `scripts/` and the package manifest have no local changes. The worktree has existing documentation edits and an untracked `AGENTS.md`; they were preserved. No branch change or repository mutation occurred.

Trace of `arm.enabled` for the current schema v1.0:

| Stage | Observed behavior |
|---|---|
| Schema/validation | `validateApplicationManifest` requires `arm.enabled` to be a boolean; `false` is valid. |
| Release installation | `DeploymentManager.installZip` validates manifest/runtime/required files and invokes the npm-ci installer. It does not reject or skip a release when `arm.enabled` is false. |
| Normal activation | `ApplicationLifecycleManager.activateRelease` creates/registers a process spec and persists the selection. It has no `arm.enabled` rejection. |
| Launch and explicit lifecycle | Start, stop and restart call the process manager. `ProcessManager` owns the child process and listener allocation. These paths do not require `arm.enabled=true`. |
| Monitoring/recovery | The runtime monitor observes process status and applies manifest restart policy independently of ARM readiness. With `arm.enabled=false`, readiness is `NOT_CONFIGURED`, so the API start path does not wait for the ARM metrics readiness endpoint. D.2 must separately check ARM process state and AS `GET /health`. |
| ARM Client integration | `false` omits manifest-driven metrics port/URL and does not assert embedded ARM SDK readiness. Supervisor-side injection/bridge is configured separately. The embedded-SDK/bridge conflict guard is only applied when the manifest says enabled. This is integration behavior, not process ownership. |
| Rollout exception | The separate safe-rollout manager requires `allowProcessOnly: true` for a candidate with ARM disabled. Ordinary upload, activation, start, stop and restart APIs do not use that rollout gate. Use ordinary activation for D.2. |

**Conclusion:** `arm.enabled: false` does **not** prevent AS from being installed, activated, started, stopped, restarted, or process-monitored by this Supervisor. It means the manifest does not declare ARM metrics/readiness integration. Process ownership remains with the Supervisor `ProcessManager`. This is supported by source inspection, not a Supervisor runtime test.

Relevant implementation: `packages/package-manager/src/application-package-validator.ts`, `deployment-manager.ts`, `packages/adapter-process/src/application-lifecycle-manager.ts`, `packages/process-manager/src/process-manager.ts`, `packages/runtime-monitor/src/application-runtime-monitor.ts`, `packages/adapter-process/src/application-management-api.ts`, `packages/supervisor-host/src/supervisor-host.ts`, and `packages/runtime-injection/src/arm-runtime-injector.ts`. Existing Supervisor docs confirm one ZIP upload, immutable release version, activation and managed lifecycle operations.

## F03 — Managed-runtime preparation for D.2

The existing management entrypoint is `npm run dev:management` (`examples/supervisor/src/management-api.ts`), with loopback API default port `3300` and bearer authentication via a fresh disposable `ARM_MANAGEMENT_TOKEN`. Set `ARM_DEPLOYMENT_ROOT` to a new task-owned root before Supervisor startup. Do not run the standalone `deploy:zip`/`app:manage` CLIs concurrently with the management daemon against the same root.

Existing authenticated API sequence:

1. `POST /deployments/upload` with `Content-Type: application/zip` and the verified AS ZIP body.
2. `GET /applications/as/releases` to record the uploaded immutable version/checksum.
3. `POST /applications/as/activate` with `{"version":"1.0.0"}`.
4. `POST /applications/as/start`; inspect using `GET /applications/as`.
5. Verify the process is `RUNNING` in ARM and independently poll `http://127.0.0.1:<AS_PORT>/health` because readiness will be `NOT_CONFIGURED`.
6. Exercise the local CDC fixture against the configured `CDC_URL`; use `POST /applications/as/restart`, inspect recovery and M12/M13 files, then `POST /applications/as/stop` and confirm the owned process exits.

The per-app config file is `<ARM_DEPLOYMENT_ROOT>/applications/as/application-config.json` with `{"schemaVersion":1,"environment":{...}}`; the existing store has no management API write route. Prepare it only in the fresh task root, before activation/start. Configure `HOST=127.0.0.1`, a task-owned `PORT`, loopback `CDC_URL` and `/ws`, a fresh API key if needed, and distinct absolute `AS_TASK_STORE_DIR` and `AS_SELECTION_STORE_DIR` paths. Keep the task/selection stores, ARM deployment root, logs and synthetic legacy DB/WAL/SHM sentinels separate and under the disposable root. Preserve the C sentinel inventory/hash/size/mtime comparison; unchanged contents alone do not prove no read occurred.

The existing local CDC fixture is sufficient for a representative **managed AS + health + CDC session registration / incoming task-dispatch validation** check (`tests/support/mock-cdc.ts` and `tests/cdc-session.test.ts`). It is not sufficient for the full CDC→AS→EServer→AA round trip or peer-gateway/resource-selection flows; those require the existing peer fixture clients or accepted C process-level evidence. Reuse accepted C peer-flow evidence rather than regenerating peer archives solely for those flows; if D.2 explicitly requires peer flows through ARM-managed AS, launch only the existing task-owned peer fixtures on loopback.

## Recommended path to D.2

1. Preserve the verified AS archive and accepted 18/18 C evidence.
2. If complete peer ZIPs are still needed for D.1, request a separate packaging rerun using the already-populated cache with npm registry set to `https://registry.npmjs.com/` and offline mode retained. This report did not run it.
3. For managed AS lifecycle verification, use a fresh isolated Supervisor storage root at the confirmed `arm-supervisor` baseline, configure the app file and distinct M12/M13/sentinel paths, then execute the API sequence above with external network disabled.
4. Record process state and `/health` separately; `arm.enabled=false` intentionally yields `NOT_CONFIGURED`. Verify managed restart recovery, M12/M13 data recovery, graceful stop and synthetic sentinel comparison. Do not inspect or reuse any existing deployment state or credentials.

No Supervisor/API runtime was started. No archive was uploaded, installed, activated or modified. This is a discovery report only and is not deployment authorization or feature acceptance.
