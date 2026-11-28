# SRD.3.D.1.V — Offline Packaging Verification Closure

**Result: D.1 packaging verification complete.** The official five-package pipeline ran once from the accepted source archive in a fresh task-owned environment with npm offline and its registry matched to the existing cache. It exited 0. All five release archives passed independent integrity, inventory, manifest/lock, entrypoint, SQLite/native-artifact and prohibited-file checks. No ARM runtime was started or deployed.

## Source and execution identity

- Accepted source archive: `/tmp/srd3b-current-source.tar`; SHA-256 verified as `43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d`.
- Fresh extracted source and task root: `/tmp/srd-d1-v.SF63Q4/source`; packaging output: `/tmp/srd-d1-v.SF63Q4/packages/`.
- Runtime: Node `v22.23.5`; npm `10.9.9`.
- Reused installed dependencies via read-only symlink to the existing verified `node_modules` tree. Staged `/home/parker/.npm/_cacache` into `/tmp/srd-d1-v.SF63Q4/npm-cache/_cacache`; original cache was not modified.
- Ran `bash scripts/package-for-arm.sh` from the extracted source root with `HOME=/tmp/srd-d1-v.SF63Q4/home`, `TMPDIR=/tmp/srd-d1-v.SF63Q4/tmp`, task-local npm cache, `npm_config_registry=https://registry.npmjs.com/`, `npm_config_offline=true`, `npm_config_ignore_scripts=true`, `npm_config_userconfig=/dev/null`, `VERSION=1.0.0`, and task-local `ARM_PACKAGE_OUTPUT`.
- **Exit code: 0.** The preserved complete output is `/tmp/srd-d1-v.SF63Q4/packaging.log`. Typecheck and fresh build passed. All peer lockfile commands completed offline; no external network fallback occurred.
- Complete sorted ZIP-entry inventory: `/tmp/srd-d1-v.SF63Q4/archive-inventory.txt` (124 lines including archive labels). The old AS ZIP was not overwritten. Its prior checksum remains `3e3f2d2b04226607505fbbe61e33c8c9ea90352436c4e94049a0650fb2130606`; extracted old and new AS archive payloads compare identical. New ZIP bytes have a different checksum, recorded below; no cause for the ZIP-byte difference is inferred.

Exact packaging invocation (pipeline exit status was captured from `bash scripts/package-for-arm.sh`):

```bash
cd /tmp/srd-d1-v.SF63Q4/source
env -i PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin \
  HOME=/tmp/srd-d1-v.SF63Q4/home TMPDIR=/tmp/srd-d1-v.SF63Q4/tmp \
  npm_config_cache=/tmp/srd-d1-v.SF63Q4/npm-cache \
  npm_config_registry=https://registry.npmjs.com/ \
  npm_config_offline=true npm_config_ignore_scripts=true \
  npm_config_userconfig=/dev/null \
  ARM_PACKAGE_OUTPUT=/tmp/srd-d1-v.SF63Q4/packages VERSION=1.0.0 \
  bash scripts/package-for-arm.sh 2>&1 | tee /tmp/srd-d1-v.SF63Q4/packaging.log
```

## Archive verification

Each ZIP passed `unzip -t`. For every package, the manifest application ID and version match the archive name; the runtime entry exists; package-lock v3 root name/version and dependency declarations match `package.json`; required runtime files are present. SQLite package-name scans, native binary scans (`.node`, `.so`, `.dll`, `.dylib`), obsolete SQLite configuration/preflight text scans, and legacy DB/SQLite/WAL/SHM/credential artifact path scans returned no matches.

| Package | Archive path | SHA-256 | ZIP entries / regular files | Manifest identity and entry | Lock records |
|---|---|---|---:|---|---:|
| AS | `/tmp/srd-d1-v.SF63Q4/packages/as-1.0.0.zip` | `701cad1caaf73308f1ce8279ada3ea6c6693ac037a93f95481040459990b984d` | 75 / 54 | `as@1.0.0`, `dist/src/main.js` | 130 |
| CDC | `/tmp/srd-d1-v.SF63Q4/packages/cdc-1.0.0.zip` | `e24fa90e60c814d7a5e15e2631fd007e895b2a496cdbe3c3601dd452708ed01a` | 11 / 10 | `cdc@1.0.0`, `main.js` | 91 |
| EServer 1 | `/tmp/srd-d1-v.SF63Q4/packages/eserver-1-1.0.0.zip` | `7bf853aafad821a16b4f059aba917b91086cc41cfb99128f108dc23d47c013d1` | 11 / 10 | `eserver-1@1.0.0`, `main.js` | 91 |
| EServer 2 | `/tmp/srd-d1-v.SF63Q4/packages/eserver-2-1.0.0.zip` | `5357d65f90e47276d36c11daa5bb948713e250fe610b28edbc6af758595c5b1b` | 11 / 10 | `eserver-2@1.0.0`, `main.js` | 91 |
| SPA | `/tmp/srd-d1-v.SF63Q4/packages/spa-1.0.0.zip` | `d4ac1aaada7f1bb54ba7d4f966f7572a54bdbb6cbaf32a7e02856cac6a39534c` | 11 / 10 | `spa@1.0.0`, `main.js` | 91 |

AS retains `arm.enabled: false`; it was not changed. The AS package carries the accepted dependency cleanup and has no SQLite entries in its lockfile. The peer packages contain their server entry modules and shared fixture modules. None of the ZIP inventories contains runtime data, legacy database artifacts, `.env` files, credential/secret-named files, key/certificate files, or native binaries. These are package-content scans, not runtime file-access observations.

## D.1 gate outcomes

| Gate | Result | Evidence |
|---|---|---|
| D.1.1 Source/toolchain identity | **PASS** | Accepted archive SHA matched; Node/npm pinned versions matched; fresh task-owned source extraction used. |
| D.1.2 Official packaging | **PASS** | Existing `bash scripts/package-for-arm.sh` exited 0 once, with offline registry/cache settings; typecheck/build and peer lock generation completed. |
| D.1.3 Archive integrity/inventory | **PASS** | Five expected ZIPs created; all ZIP tests passed; full entry inventory recorded. |
| D.1.4 Manifests, locks, runtime files, SQLite/native absence | **PASS** | All five identities/versions, lock roots/dependencies and entries matched; required files present; no SQLite dependencies, obsolete configuration/preflight matches or native binaries. |
| D.1.5 Legacy data/credential artifacts | **PASS** | No prohibited DB/WAL/SHM, `.env`, secret/credential/key/certificate paths found in the five archives. |
| D.1.6 ARM compatibility | **PASS — source inspection only** | Confirmed against `base-arm-app` branch `arm-supervisor`, HEAD `4e887715d4576e6fa64644778f0072bc94c018b4`: `arm.enabled:false` is valid and does not gate ordinary install, activation, start, stop, restart or process monitoring. ARM readiness/metrics integration remains `NOT_CONFIGURED`. |
| D.1.7 D.1 handoff readiness | **PASS** | Five verified archives and checksums are available; source-level Supervisor compatibility issue is resolved. This does not claim managed-runtime verification. |

## Limits and stop point

The ARM compatibility finding is based on local source inspection only. No Supervisor or AS process was started; no package was uploaded, installed or activated. Thus no managed process ownership, health, CDC, M12/M13 persistence/recovery, graceful shutdown or runtime legacy-data-access result is claimed here. Those are separate SRD.3.D.2 observations. Accepted SRD.3.A/B/C evidence, including C 18/18 PASS, was reused without rerunning regression suites.

No production source, dependency, manifest or packaging script was modified. No commit or push occurred. Stop at SRD.3.D.1.V; do not infer D.2 execution or feature acceptance.
