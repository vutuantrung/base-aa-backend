# SRD.3.C.H Human Runtime Verification Harness

This harness prepares and builds a fresh task-owned source copy, then runs the remaining SRD.3.C process-level checks against that generated entrypoint. It never installs dependencies. It reuses the already verified `node_modules` through a symlink, runs the official `npm run build` command only inside the fresh build root, and leaves the input source, installed dependencies, and any stale input `dist/` untouched.

## Preconditions and safety

- Run only in the previously authorized isolated disposable environment described in the SRD.3.C report.
- Current directory must be the disposable source root with the already verified `node_modules` present. The source root's `dist/` is ignored; it is never launched.
- The normalized source archive must be the accepted snapshot with SHA-256 `43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d`. By default the harness checks `/tmp/srd3b-current-source.tar`; set `SRD3C_SOURCE_ARCHIVE` if the archive is at another verified path.
- Node.js `v22.23.5` and npm `10.9.9` are required. No dependency install/download, external network, deployed config/data, credentials, privilege escalation, network-rule modification, or ARM action is performed.
- AS uses loopback port `43873`; disabled-peer AS uses `43875`. To select another AS port, set `SRD3C_AS_PORT`; the disabled-peer process uses AS+2. Both are checked before bind. The existing `tests/support/mock-cdc.ts` fixture binds its own ephemeral port specifically to `127.0.0.1`; the harness records its returned URL and points AS only to it. If a fixed port is occupied, stop rather than signaling or repurposing another process.
- Output root defaults to a new `.srd3-c-verification/<timestamp>` under the disposable source root. It must not already exist. Set `SRD3C_TASK_ROOT` to another new task-owned location if needed.
- Runtime environment is reconstructed from an allowlist, with isolated HOME/TMPDIR, fresh random API key, literal loopback URLs, and task-owned M12/M13 paths. Logs and reports are mode 0600.

The harness creates synthetic `former-as.sqlite`, `former-as.sqlite-wal`, and `former-as.sqlite-shm` sentinel files only under `<task-root>/legacy/`. These are disposable stand-ins; it does not inspect or access any former or existing database path. The result explicitly says that unchanged hashes do not prove absence of reads. No OS syscall observer is invoked.

## Checks

It validates the accepted archive digest and compares the archive file inventory/content with the executing source tree. Inventory traversal prunes `node_modules` directories at any depth, matching SRD.3.A's `git ls-files` archive selection; it reports excluded dependency file/symlink counts and subdirectory classifications. Files outside those dependency trees remain comparable, so missing, modified, unexpected source files and unexpected source-tree symlinks fail C.1. It copies the verified 130-file source set into a fresh build root, verifies the copied source bytes, links the preverified dependency tree without changing it, and invokes the package's official `npm run build` command with offline npm settings. It records Node/npm/TypeScript identity, build exit status, and each generated artifact's path, size, and SHA-256. Before each AS process start, it rechecks the full artifact inventory and hash set, then launches the exact generated `dist/src/main.js` from the fresh build root. It checks Node/npm versions, loopback port availability, creates/hashes synthetic DB/WAL/SHM fixtures, imports and starts the existing `tests/support/mock-cdc.ts` `/ws` fixture through the existing `tsx` dependency, and starts standalone compiled AS. It checks all eleven removed HTTP route/method combinations for 401/401/404; checks health and `/api/messages`; exercises `/session`, `/worker`, enabled `/peers`, CDC session registration, actual task request/result, resource selection and their M12/M13 files; verifies disabled `/peers` behavior in a separate AS process; gracefully stops process 1; starts process 2 and verifies records through the supported AA task and resource-selection snapshot events; gracefully stops it; compares synthetic fixtures; and writes JSON and Markdown evidence.

AS child logs use a synchronously opened numeric file descriptor for stdout/stderr, closed in the parent immediately after `spawn`. The report records each child's redacted effective environment, including the exact dynamic loopback `CDC_URL`; the disabled-peer child records its intentionally empty CDC URL. A final independent cleanup gate records owned socket, fixture, process and descriptor cleanup outcomes, including startup failures.

Filesystem inventory readers distinguish regular files, directories, symlinks, and other entries. They read file contents only for regular files; symlink targets are recorded without following them. Caught failures include error code, syscall, path, stack, and active verification step in the result evidence.

The JSON gate list is authoritative. Each reached gate is PASS or FAIL; dependent/unreached gates become BLOCKED. Any non-PASS gate returns nonzero. Evidence remains in the task root on failure. The script signals only its spawned Node children and closes only its own sockets/servers.

## Operator command

From the disposable source root, execute this one command:

```sh
SRD3C_SOURCE_ARCHIVE=/tmp/srd3b-current-source.tar ./verification/srd-3-c/run-verification.sh
```

If the accepted archive is elsewhere, replace only that archive path. Do not run this from the original checkout.
