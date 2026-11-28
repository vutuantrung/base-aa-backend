# SRD.3.D.1 — ARM Packaging & Archive Verification Report

**Outcome: PARTIAL; peer package generation is blocked by missing offline npm cache metadata.** The official packaging pipeline was run from an extracted, accepted source snapshot with network access disabled. Typecheck and fresh build succeeded and produced an inspectable AS archive. The script stopped while resolving the first peer package lockfile; the remaining four packages were not produced. No ARM deployment or runtime activation was attempted.

## 1. Source and environment identity

| Item | Evidence |
|---|---|
| Repository branch / HEAD | `main` / `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` (unchanged). The checkout remains dirty from the accepted cumulative SRD.2 changes and prior evidence; those changes were preserved. |
| Accepted source archive | `/tmp/srd3b-current-source.tar`; SHA-256 `43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d` — exact match to the accepted digest. Archive inventory: 130 entries. Packaging ran from a fresh extraction of this archive, not from the live checkout. |
| Runtime | Node `v22.23.5`; npm `10.9.9`. |
| Dependencies | Reused the existing `node_modules` tree through a symlink; no dependency installation occurred. The official script’s peer lockfile generation was constrained with `npm_config_offline=true` and `npm_config_ignore_scripts=true`. |
| Isolation | Fresh task-owned path `/tmp/srd-d1-package.ycmimX/`; source extraction, build output, package output and packaging log are under that path (the script’s temporary build directory was cleaned by its own exit trap). No existing runtime data, deployed configuration or credentials were copied or accessed. |

The accepted source archive checksum establishes the source used for this package attempt. The fresh build was performed from that extracted snapshot. Prior accepted SRD.3.A/B/C verification evidence is reused and not repeated.

## 2. Official pipeline and execution result

Official command: `bash scripts/package-for-arm.sh`. It runs `npm run typecheck`, `npm run build -- --outDir <temporary build>/build`, stages AS with `dist/src/`, the root `package.json` and `package-lock.json`, writes `app.manifest.json`, and zips it. It then generates CDC, two EServer and SPA peer packages, each with a peer `package-lock.json` created by `npm install --package-lock-only --ignore-scripts`.

Execution used the accepted archive extraction, pinned Node/npm, a fresh empty `ARM_PACKAGE_OUTPUT`, and offline npm configuration. The command returned exit code **1**. Evidence in `/tmp/srd-d1-package.ycmimX/packaging.log`:

- `npm run typecheck`: passed.
- Fresh `npm run build`: passed.
- AS archive: created.
- First peer lockfile generation (CDC): failed with `ENOTCACHED`, requesting the `express` registry metadata while npm was in `only-if-cached` mode. No network fallback occurred. npm reported it could not write its own log under the default user log directory; the full script output was preserved in the task-owned packaging log.
- No package command retry was made. No script/configuration was changed to bypass the offline restriction.

## 3. Produced archive inspection

Only `as-1.0.0.zip` was generated. It is **71,761 bytes**, SHA-256 `3e3f2d2b04226607505fbbe61e33c8c9ea90352436c4e94049a0650fb2130606`.

| Check | Result |
|---|---|
| ZIP integrity | PASS — `unzip -t` reports no compressed-data errors. |
| Inventory | PASS for this archive — 75 ZIP entries, 54 regular files. Includes `app.manifest.json`, `package.json`, `package-lock.json`, and compiled `dist/src/main.js` plus its runtime modules. |
| Runtime entrypoint | PASS — manifest entry is `dist/src/main.js`; the file is present. |
| Manifest / package identity | PASS — manifest `applicationId: as`, version `1.0.0`, Node runtime `>=22`, `npm-ci`, `buildRequired: false`; package identity is `base-aa-backend@0.1.0`, matching the source package. |
| Manifest / lock consistency | PASS — lockfile v3 root dependencies and devDependencies match the packaged `package.json`; 130 lock package records. |
| SQLite dependency/binary scan | PASS for this archive — no SQLite-named lock entries, SQLite paths, or `.node` native binaries. |
| Legacy data/configuration and secrets scan | PASS for this archive — no DB, SQLite, WAL, SHM, `.env`, credential/secret-named files were found in its inventory. This is archive inventory evidence only; it does not claim runtime file-access observation. |
| ARM declaration | **Finding** — the packaged manifest currently sets `arm.enabled` to `false`. This value is emitted by the existing packaging script. The D.2 operator must resolve whether the target Supervisor treats this as a compatibility gate before installation; this checkpoint did not alter the manifest or infer that ARM activation will accept it. |

These checks apply only to the AS archive. No checksums or content claims are made for the four peer archives because they were not generated.

## 4. ARM compatibility and D.2 prerequisites

The package declares Node `>=22`; the accepted toolchain was Node 22.23.5. The packaged entrypoint and `npm-ci` install strategy align with the existing manifest contract. The project’s ARM deployment documentation describes immutable `(applicationId, version)` releases, checksum verification, install before activation, coordinated activation, configuration injection, and process/port verification. The pipeline output is not an ARM install/activation result.

For any separately authorized D.2 work, prepare an isolated Supervisor environment and a fresh task-owned storage root. Preserve existing Supervisor state and do not inspect deployed application data or credentials. Confirm the target ARM/Supervisor version and repository baseline, application registrations/configuration provider, release-version availability, upload/checksum process, and whether `arm.enabled: false` is accepted. Configure current AS paths as fresh, distinct absolute `AS_TASK_STORE_DIR` and `AS_SELECTION_STORE_DIR` locations. Current documented ports are AS 3000, CDC 3001, EServer 3002 and 3012, SPA 3003, and standalone AA 3004; use a local CDC fixture and verify actual listeners. The AS managed entrypoint is `dist/src/main.js`. Do not reuse legacy SQLite settings from the historical deployment runbook.

No Supervisor version/repository baseline or isolated Supervisor access was established here. No release was uploaded, installed, activated or started.

## 5. D.1 gate results

| Gate | Result | Basis |
|---|---|---|
| D.1.1 Source and toolchain identity | **PASS** | Accepted archive digest matched; packaging used its fresh extraction; Node/npm versions matched. |
| D.1.2 Official packaging execution | **FAIL** | Official command exited 1 when peer lockfile generation hit offline `ENOTCACHED`; only AS was emitted. |
| D.1.3 Archive integrity and inventory | **BLOCKED** | AS archive integrity and full inventory checks passed. Four expected peer archives are absent, so package-set verification is blocked. |
| D.1.4 Dependencies, manifests and SQLite absence | **BLOCKED** | Packaged AS manifest/lock consistency and SQLite/native-binary absence passed. Peer packages could not be inspected; full release-set gate remains blocked. |
| D.1.5 Legacy data/configuration and credentials absence | **BLOCKED** | No such artifacts were found in the AS archive. The four peer archives do not exist; full package-set gate remains blocked. |
| D.1.6 ARM compatibility readiness | **BLOCKED** | `arm.enabled` is false in the emitted AS manifest; compatibility with the target Supervisor is unresolved, and no target version/repository was established. |
| D.1.7 Readiness for D.2 | **BLOCKED** | Complete five-package archive set and its checksums are unavailable; ARM manifest compatibility remains unresolved. No deployment is authorized by this checkpoint. |

## 6. Exact operator rerun command

The following runs the existing official packager from the accepted archive in a new disposable directory. It makes npm offline and preserves a log. Run only in the previously authorized disposable environment with Node/npm pinned and a locally staged npm cache containing all peer lock-resolution metadata. If the cache is incomplete, the command must fail offline; do not enable network access or retry online.

```bash
set -euo pipefail
ARCHIVE=/tmp/srd3b-current-source.tar
EXPECTED=43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d
ACTUAL="$(sha256sum "$ARCHIVE" | cut -d ' ' -f1)"
test "$ACTUAL" = "$EXPECTED"
TASK_ROOT="$(mktemp -d /tmp/srd-d1-rerun.XXXXXX)"
mkdir -p "$TASK_ROOT/source" "$TASK_ROOT/packages"
tar -xf "$ARCHIVE" -C "$TASK_ROOT/source"
ln -s /home/parker/Working/Local_localProjects/external-git/base-aa-backend/node_modules "$TASK_ROOT/source/node_modules"
cd "$TASK_ROOT/source"
export PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:$PATH
export npm_config_offline=true npm_config_ignore_scripts=true npm_config_userconfig=/dev/null
export ARM_PACKAGE_OUTPUT="$TASK_ROOT/packages" VERSION=1.0.0
bash scripts/package-for-arm.sh 2>&1 | tee "$TASK_ROOT/packaging.log"
```

Before treating the rerun as D.1 completion, inspect every ZIP independently, record each SHA-256, and verify the five-package set, manifests/locks, peer contents and SQLite/legacy-data/credential scans using the checks in this report. A successful script exit alone is insufficient.

## 7. Readiness assessment

**Not ready to advance to SRD.3.D.2.** The accepted source and toolchain are verified, and the AS archive is valid with the expected entrypoint and dependency cleanup. The offline peer metadata cache miss prevented creation and inspection of CDC, EServer 1, EServer 2 and SPA archives. Resolve that prerequisite using an already available, approved offline cache, rerun only the official packaging command in a fresh disposable output path, then inspect all five archives. Separately establish the target Supervisor’s treatment of `arm.enabled: false` before considering any later managed-runtime task. No deployment or feature acceptance was performed.
