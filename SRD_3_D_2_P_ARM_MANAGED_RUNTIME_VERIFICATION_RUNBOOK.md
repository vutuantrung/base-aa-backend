# SRD.3.D.2.P — ARM Managed Runtime Verification Runbook

**Status: preparation complete; D.2.V not executed.** This runbook uses the existing ARM management API and accepted AS release. No Supervisor or application was started during preparation.

Accepted SRD.3.C evidence is reused at 18/18 PASS; accepted SRD.3.D.1 evidence is reused at 7/7 PASS. Neither suite is rerun here.

## Verified prerequisites

| Item | Finding |
|---|---|
| AS source snapshot | /tmp/srd3b-current-source.tar, SHA-256 43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d. |
| AS release | /tmp/srd-d1-v.SF63Q4/packages/as-1.0.0.zip, SHA-256 701cad1caaf73308f1ce8279ada3ea6c6693ac037a93f95481040459990b984d; exists and matches. |
| ARM checkout | base-arm-app, arm-supervisor, HEAD 4e887715d4576e6fa64644778f0072bc94c018b4. ARM implementation paths (packages/, examples/, scripts/, package.json) have no local changes; pre-existing docs/AGENTS changes are preserved. |
| AS checkout | main, HEAD fae1bd275c07336f725d81e1ab27fb7bf5ae621e, with accepted SRD.2 feature changes in its worktree. Accepted archive digest, rather than HEAD alone, identifies this checkpoint. |
| Toolchain | Pinned binaries report Node v22.23.5, npm 10.9.9. The current default shell differs; commands pin the accepted binary path. |
| ARM entrypoint | npm run dev:management maps to examples/supervisor/src/management-api.ts; existing tsx, dotenv and ARM dependencies are available. This starts SupervisorHost, not the demo process. |
| Loopback | Management API is loopback-only, default port 3300. AS child launch supplies trusted HOST=127.0.0.1; app config must not set HOST. Existing CDC fixture binds loopback and reports its dynamic URL. |
| Lifecycle and response fields | Authenticated APIs support ZIP upload, release listing, activation, start, inspect, restart and stop. Upload receipt is {release, alreadyInstalled}; release has applicationId, version and sha256. Inspect/start/restart/stop return {application, recovery}; application has applicationId, version, process (status, pid when running, port) and readiness. A stopped process view may omit pid. Use ordinary activation. arm.enabled:false permits ordinary lifecycle/monitoring; expected readiness is NOT_CONFIGURED. |
| Offline installer | ARM invokes npm ci --omit=dev --ignore-scripts --no-audit --no-fund; installer child inherits Supervisor PATH, HOME, TMPDIR and npm config/cache environment. Source mode selects npm from PATH. Installer child stdio is ignored, so detailed npm output is not available through the current API/logs; upload receipt or generic failure is the evidence. Do not set ARM_NODE_EXECUTABLE or ARM_NPM_CLI. |
| Lock/cache | AS lock has 130 records; 90 resolved runtime entries with SRI were checked against cached content, all 90 matched. Seven cache URL indexes used the alternate .org hostname; content-addressed blobs were present. Managed ARM npm-ci has not proven actual offline resolution. |
| Existing fixtures | tests/support/mock-cdc.ts and accepted event envelopes are reusable. The C verifier spawns standalone AS and must not be run for D.2. |

Accepted D.1 reports provide archive and source-inspection evidence, not managed installation/runtime evidence. No deployed state, credentials or existing application data was read.

## Operator setup

Run on the previously authorized disposable environment. Use a fresh task root each run. AS fixture commands use the accepted D.1 extraction at /tmp/srd-d1-v.SF63Q4/source, which came from the accepted source archive.

    set -euo pipefail
    export PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin
    test "$(node --version)" = v22.23.5
    test "$(npm --version)" = 10.9.9
    test "$(git -C /home/parker/Working/Local_localProjects/external-git/base-arm-app branch --show-current)" = arm-supervisor
    test "$(git -C /home/parker/Working/Local_localProjects/external-git/base-arm-app rev-parse HEAD)" = 4e887715d4576e6fa64644778f0072bc94c018b4
    test -z "$(git -C /home/parker/Working/Local_localProjects/external-git/base-arm-app status --short -- packages examples scripts package.json package-lock.json)"
    SOURCE_TAR=/tmp/srd3b-current-source.tar
    printf '%s  %s\n' 43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d "$SOURCE_TAR" | sha256sum --check
    test -f "$SOURCE_TAR"
    cmp <(tar -xOf "$SOURCE_TAR" tests/support/mock-cdc.ts) /tmp/srd-d1-v.SF63Q4/source/tests/support/mock-cdc.ts
    export AS_ZIP=/tmp/srd-d1-v.SF63Q4/packages/as-1.0.0.zip
    test -f "$AS_ZIP"
    printf '%s  %s\n' 701cad1caaf73308f1ce8279ada3ea6c6693ac037a93f95481040459990b984d "$AS_ZIP" | sha256sum --check
    export TASK_ROOT=$(mktemp -d /tmp/srd-d2-managed.XXXXXX)
    chmod 700 "$TASK_ROOT"
    mkdir -m 700 "$TASK_ROOT"/{home,tmp,logs,legacy,m12-tasks,m13-selections,npm-cache}
    printf 'TASK_ROOT=%s\n' "$TASK_ROOT"

Record the printed task path for both terminals. Check candidate loopback ports by bind/release; repeat close to startup if another process could race the check.

    python3 - <<'PY'
    import socket
    for label, port in [('ARM management', 43300), ('AS', 43873)]:
        s = socket.socket()
        try:
            s.bind(('127.0.0.1', port))
            print(f'AVAILABLE {label} 127.0.0.1:{port}')
        except OSError as e:
            raise SystemExit(f'BLOCKED {label} port {port}: {e}')
        finally:
            s.close()
    PY

If unavailable, choose another unused high port and update all references. Never kill a process holding a port. Generate fresh secrets without displaying them:

    umask 077
    openssl rand -hex 32 > "$TASK_ROOT/arm-management-token"
    openssl rand -hex 32 > "$TASK_ROOT/as-api-key"
    printf 'header = "Authorization: Bearer %s"\n' "$(cat "$TASK_ROOT/arm-management-token")" > "$TASK_ROOT/curl-auth.conf"
    chmod 600 "$TASK_ROOT/curl-auth.conf"

Stage the approved local cache by copy; do not modify the original:

    cp -a /home/parker/.npm/_cacache "$TASK_ROOT/npm-cache/_cacache"
    export HOME="$TASK_ROOT/home" TMPDIR="$TASK_ROOT/tmp"
    export npm_config_cache="$TASK_ROOT/npm-cache"
    export npm_config_registry=https://registry.npmjs.com/
    export npm_config_offline=true npm_config_ignore_scripts=true npm_config_userconfig=/dev/null
    timeout 120s npm cache verify --cache "$npm_config_cache" > "$TASK_ROOT/logs/npm-cache-verify.log" 2>&1

ARM performs its normal locked install on upload. Do not run npm ci manually. Stop on any failed upload/install response, preserve evidence, and do not retry online. The installer discards npm stdout/stderr, so the exact npm cache error may not be observable; do not invent a more specific failure cause from a generic nonzero exit.

Create synthetic sentinels under this fresh root, outside M12/M13 paths:

    printf 'SRD-D2 synthetic legacy DB sentinel\n' > "$TASK_ROOT/legacy/legacy.sqlite"
    printf 'SRD-D2 synthetic legacy WAL sentinel\n' > "$TASK_ROOT/legacy/legacy.sqlite-wal"
    printf 'SRD-D2 synthetic legacy SHM sentinel\n' > "$TASK_ROOT/legacy/legacy.sqlite-shm"
    chmod 600 "$TASK_ROOT"/legacy/*
    (cd "$TASK_ROOT/legacy" && find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$TASK_ROOT/logs/legacy-before.sha256"
    stat -c '%n|%s|%y|%a' "$TASK_ROOT"/legacy/* > "$TASK_ROOT/logs/legacy-before.stat"

## Start the local CDC fixture

Terminal A, from the accepted AS source root. Keep the REPL open throughout; do not run the C verifier because it starts standalone AS.

    cd /tmp/srd-d1-v.SF63Q4/source
    export TASK_ROOT=/tmp/srd-d2-managed.REPLACE_WITH_PRINTED_SUFFIX
    export PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin
    env -i PATH="$PATH" HOME="$TASK_ROOT/home" TMPDIR="$TASK_ROOT/tmp" \
      TASK_ROOT="$TASK_ROOT" DOTENV_CONFIG_PATH="$TASK_ROOT/no-dotenv-file" \
      NODE_OPTIONS= NODE_PATH= NO_PROXY='*' no_proxy='*' \
      script -q -f -c 'node --import tsx' "$TASK_ROOT/logs/cdc-repl.log"

At the Node prompt:

    const { createMockCdc } = await import('./tests/support/mock-cdc.ts');
    const { readFile, writeFile } = await import('node:fs/promises');
    const cdcFixture = await createMockCdc();
    const selfStat = await readFile('/proc/self/stat', 'utf8');
    const cdcStart = selfStat.slice(selfStat.lastIndexOf(')') + 2).trim().split(/\s+/)[19];
    await writeFile(process.env.TASK_ROOT + '/cdc.identity',
      [process.pid, cdcStart, '--import', 'TASK_ROOT', process.env.TASK_ROOT,
        '/tmp/srd-d1-v.SF63Q4/source'].join('|') + '\n', { mode: 0o600 });
    await writeFile(process.env.TASK_ROOT + '/cdc-url', cdcFixture.url + '\n', { mode: 0o600 });
    console.log(JSON.stringify({ pid: process.pid, url: cdcFixture.url }));

Record its dynamic base URL as CDC_URL; require hostname 127.0.0.1. The base URL has no path; AS config separately sets CDC_SOCKET_PATH=/ws. Record the REPL PID. Fixture authenticates AS peerId 'as', handles session registration and receives peer messages. Stop before ARM if it fails to bind or report loopback.

## Start Supervisor and install

Terminal B: replace the suffix with the exact task root printed during setup and set AS_ZIP as below. Run only this management entrypoint. A task-local nonexistent dotenv path prevents reading the ARM repository .env.

    set -euo pipefail
    export TASK_ROOT=/tmp/srd-d2-managed.REPLACE_WITH_PRINTED_SUFFIX
    export AS_ZIP=/tmp/srd-d1-v.SF63Q4/packages/as-1.0.0.zip
    export PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin
    unset HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy
    export NO_PROXY='*' no_proxy='*'
    export HOME="$TASK_ROOT/home" TMPDIR="$TASK_ROOT/tmp"
    export npm_config_cache="$TASK_ROOT/npm-cache" npm_config_registry=https://registry.npmjs.com/
    export npm_config_offline=true npm_config_ignore_scripts=true npm_config_userconfig=/dev/null
    export ARM_DEPLOYMENT_ROOT="$TASK_ROOT/arm-deployment"
    export ARM_MANAGEMENT_PORT=43300 DOTENV_CONFIG_PATH="$TASK_ROOT/no-dotenv-file"
    mkdir -m 700 -p "$ARM_DEPLOYMENT_ROOT"
    proc_starttime() {
      python3 - "$1" <<'PY'
    import pathlib, sys
    raw = pathlib.Path(f'/proc/{sys.argv[1]}/stat').read_text()
    print(raw[raw.rfind(')') + 2:].split()[19])
    PY
    }
    proc_state() {
      python3 - "$1" <<'PY'
    import pathlib, sys
    raw = pathlib.Path(f'/proc/{sys.argv[1]}/stat').read_text()
    print(raw[raw.rfind(')') + 2:].split()[0])
    PY
    }
    proc_matches() {
      python3 - "$@" <<'PY'
    import os, pathlib, sys
    pid, expected_start, marker, env_key, env_value, expected_cwd = sys.argv[1:]
    root = pathlib.Path('/proc') / pid
    try:
        raw = (root / 'stat').read_text()
        stat_fields = raw[raw.rfind(')') + 2:].split()
        if stat_fields[0] == 'Z':
            raise SystemExit(1)
        actual_start = stat_fields[19]
        argv = (root / 'cmdline').read_bytes().decode().split('\0')
        env = dict(item.split('=', 1) for item in (root / 'environ').read_bytes().decode().split('\0') if '=' in item)
        cwd = os.readlink(root / 'cwd')
    except (OSError, ValueError):
        raise SystemExit(1)
    if actual_start != expected_start or marker not in '\0'.join(argv) or env.get(env_key) != env_value:
        raise SystemExit(1)
    if expected_cwd and os.path.realpath(cwd) != os.path.realpath(expected_cwd):
        raise SystemExit(1)
    PY
    }
    cd /home/parker/Working/Local_localProjects/external-git/base-arm-app
    env -i PATH="$PATH" HOME="$HOME" TMPDIR="$TMPDIR" NODE_OPTIONS= NODE_PATH= \
      NO_PROXY='*' no_proxy='*' ARM_DEPLOYMENT_ROOT="$ARM_DEPLOYMENT_ROOT" \
      ARM_MANAGEMENT_TOKEN_FILE="$TASK_ROOT/arm-management-token" ARM_MANAGEMENT_PORT="$ARM_MANAGEMENT_PORT" \
      DOTENV_CONFIG_PATH="$DOTENV_CONFIG_PATH" npm_config_cache="$npm_config_cache" \
      npm_config_registry="$npm_config_registry" npm_config_offline=true \
      npm_config_ignore_scripts=true npm_config_userconfig=/dev/null \
      node --import tsx --input-type=module -e 'import { readFile } from "node:fs/promises"; process.env.ARM_MANAGEMENT_TOKEN = (await readFile(process.env.ARM_MANAGEMENT_TOKEN_FILE, "utf8")).trim(); await import("/home/parker/Working/Local_localProjects/external-git/base-arm-app/examples/supervisor/src/management-api.ts");' > "$TASK_ROOT/logs/supervisor.log" 2>&1 &
    SUPERVISOR_PID=$!
    printf '%s\n' "$SUPERVISOR_PID" > "$TASK_ROOT/supervisor.pid"
    SUPERVISOR_START=$(proc_starttime "$SUPERVISOR_PID")
    printf '%s|%s|management-api.ts|ARM_DEPLOYMENT_ROOT|%s|%s\n' \
      "$SUPERVISOR_PID" "$SUPERVISOR_START" "$ARM_DEPLOYMENT_ROOT" \
      /home/parker/Working/Local_localProjects/external-git/base-arm-app > "$TASK_ROOT/supervisor.identity"
    proc_matches "$SUPERVISOR_PID" "$SUPERVISOR_START" management-api.ts ARM_DEPLOYMENT_ROOT \
      "$ARM_DEPLOYMENT_ROOT" /home/parker/Working/Local_localProjects/external-git/base-arm-app
    API=http://127.0.0.1:43300
    ready_deadline=$((SECONDS + 30))
    code=000
    while (( SECONDS < ready_deadline )); do
      code=$(curl --silent --show-error --connect-timeout 1 --max-time 2 --config "$TASK_ROOT/curl-auth.conf" --output "$TASK_ROOT/logs/arm-ready.json" --write-out '%{http_code}' "$API/applications" || true)
      test "$code" = 200 && break
      kill -0 "$SUPERVISOR_PID" || { cat "$TASK_ROOT/logs/supervisor.log"; exit 1; }
      sleep 1
    done
    test "$code" = 200
    ps -p "$SUPERVISOR_PID" -o pid=,args= > "$TASK_ROOT/logs/supervisor-process.txt"

Require authenticated GET /applications => 200 within 30 seconds. API is 127.0.0.1:43300. Do not proceed if PID/API identity is uncertain.

Upload the accepted ZIP (ARM normal installer runs offline npm ci):

    curl --fail --silent --show-error --connect-timeout 2 --max-time 180 --config "$TASK_ROOT/curl-auth.conf" -H 'Content-Type: application/zip' \
      --data-binary "@$AS_ZIP" "$API/deployments/upload" > "$TASK_ROOT/logs/upload.json"
    curl --fail --silent --show-error --connect-timeout 2 --max-time 10 --config "$TASK_ROOT/curl-auth.conf" \
      "$API/applications/as/releases" > "$TASK_ROOT/logs/releases.json"

Require release identity as@1.0.0 and checksum 701cad1caaf73308f1ce8279ada3ea6c6693ac037a93f95481040459990b984d in upload/release evidence. The receipt exposes release.sha256; check it directly:

    test "$(node -p "JSON.parse(require('fs').readFileSync('$TASK_ROOT/logs/upload.json','utf8')).release.sha256")" = 701cad1caaf73308f1ce8279ada3ea6c6693ac037a93f95481040459990b984d

Assert the inspected response fields directly:

    node - "$TASK_ROOT/logs/upload.json" "$TASK_ROOT/logs/releases.json" <<'NODE'
    const fs = require('node:fs');
    const receipt = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).release;
    const releases = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
    const sha = '701cad1caaf73308f1ce8279ada3ea6c6693ac037a93f95481040459990b984d';
    if (receipt.applicationId !== 'as' || receipt.version !== '1.0.0' || receipt.sha256 !== sha ||
        !releases.some(r => r.applicationId === 'as' && r.version === '1.0.0' && r.sha256 === sha)) process.exit(1);
    NODE

HTTP 201 alone is insufficient. If fields differ, preserve and inspect responses; stop on identity mismatch, install failure, ENOTCACHED or integrity error. Do not activate a different version.

## Configure, activate and start

After CDC reports its URL, set it explicitly. Write config before activation. ARM supplies trusted HOST=127.0.0.1; HOST is forbidden in app config. Export TASK_ROOT in this terminal.

    export TASK_ROOT CDC_URL='http://127.0.0.1:REPLACE_WITH_FIXTURE_PORT'
    export AS_API_KEY="$(cat "$TASK_ROOT/as-api-key")"
    mkdir -m 700 -p "$ARM_DEPLOYMENT_ROOT/applications/as"
    node --input-type=module -e '
      import { writeFile } from "node:fs/promises";
      const env = {
        PORT: "43873", API_KEY: process.env.AS_API_KEY, ENABLE_TEST_PEERS: "1",
        CDC_URL: process.env.CDC_URL, CDC_SOCKET_PATH: "/ws",
        SHUTDOWN_TIMEOUT_MS: "15000", SOCKET_CORS_ORIGIN: "*",
        AS_TASK_STORE_DIR: process.env.TASK_ROOT + "/m12-tasks",
        AS_SELECTION_STORE_DIR: process.env.TASK_ROOT + "/m13-selections"
      };
      if (!env.API_KEY || !env.CDC_URL.startsWith("http://127.0.0.1:")) process.exit(2);
      await writeFile(process.env.ARM_DEPLOYMENT_ROOT + "/applications/as/application-config.json",
        JSON.stringify({ schemaVersion: 1, environment: env }, null, 2) + "\n", { mode: 0o600 });
    '
    node --input-type=module -e '
      import { readFile } from "node:fs/promises";
      const p = JSON.parse(await readFile(process.env.ARM_DEPLOYMENT_ROOT + "/applications/as/application-config.json", "utf8"));
      const e = p.environment;
      if (p.schemaVersion !== 1 || e.PORT !== "43873" || e.CDC_URL !== process.env.CDC_URL ||
          e.AS_TASK_STORE_DIR !== process.env.TASK_ROOT + "/m12-tasks" ||
          e.AS_SELECTION_STORE_DIR !== process.env.TASK_ROOT + "/m13-selections" || !e.API_KEY) process.exit(1);
      console.log(JSON.stringify({ schemaVersion: p.schemaVersion, port: e.PORT, CDC_URL: e.CDC_URL,
        taskStore: e.AS_TASK_STORE_DIR, selectionStore: e.AS_SELECTION_STORE_DIR, apiKeyPresent: true }));
    '
    curl --fail --silent --show-error --connect-timeout 2 --max-time 15 --config "$TASK_ROOT/curl-auth.conf" -H 'Content-Type: application/json' \
      -d '{"version":"1.0.0"}' "$API/applications/as/activate" > "$TASK_ROOT/logs/activate.json"
    curl --fail --silent --show-error --connect-timeout 2 --max-time 30 --config "$TASK_ROOT/curl-auth.conf" -X POST \
      "$API/applications/as/start" > "$TASK_ROOT/logs/start.json"
    curl --fail --silent --show-error --connect-timeout 2 --max-time 10 --config "$TASK_ROOT/curl-auth.conf" \
      "$API/applications/as" > "$TASK_ROOT/logs/status-start.json"
    node -e 'const a=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).application; if (a.applicationId !== "as" || a.version !== "1.0.0" || a.process.status !== "RUNNING" || a.process.port !== 43873 || a.readiness !== "NOT_CONFIGURED") process.exit(1)' "$TASK_ROOT/logs/status-start.json"
    AS_PID=$(node -p "JSON.parse(require('fs').readFileSync('$TASK_ROOT/logs/status-start.json','utf8')).application.process.pid")
    [[ "$AS_PID" =~ ^[0-9]+$ ]]
    AS_START=$(proc_starttime "$AS_PID")
    printf '%s|%s|dist/src/main.js|AS_TASK_STORE_DIR|%s/m12-tasks\n' \
      "$AS_PID" "$AS_START" "$TASK_ROOT" > "$TASK_ROOT/as-start.identity"
    proc_matches "$AS_PID" "$AS_START" dist/src/main.js AS_TASK_STORE_DIR "$TASK_ROOT/m12-tasks" ''
    ps -p "$AS_PID" -o pid=,args= > "$TASK_ROOT/logs/as-start-process.txt"

Require version 1.0.0, process RUNNING, nonzero PID and port 43873. Readiness NOT_CONFIGURED is expected. Independently poll health for <=30s:

    health_deadline=$((SECONDS + 30))
    code=000
    while (( SECONDS < health_deadline )); do
      code=$(curl --silent --show-error --connect-timeout 1 --max-time 2 --output "$TASK_ROOT/logs/health.json" --write-out '%{http_code}' http://127.0.0.1:43873/health || true)
      test "$code" = 200 && break
      sleep 1
    done
    test "$code" = 200
    node -e 'if (JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).status !== "ok") process.exit(1)' "$TASK_ROOT/logs/health.json"

In CDC REPL require await cdcFixture.waitForArrival(10000) and nonempty cdcFixture.sessionId. Arrival is resolved only after the fixture acknowledges automation_vm:session:connect. Confirm process ownership with ARM status PID and Supervisor PID/log. Redact API_KEY from config evidence.

## Representative managed M12/M13 flows

Use existing Socket.IO client in the CDC REPL. Authenticate every client. These options/envelopes are from the accepted C verifier. Connect/ACK/receive deadlines: 4–5 seconds. AS namespace path is /socket.io; CDC fixture path is /ws.

    const { io } = await import('socket.io-client');
    const { readdir } = await import('node:fs/promises');
    const { randomUUID } = await import('node:crypto');
    const apiKey = (await readFile(process.env.TASK_ROOT + '/as-api-key', 'utf8')).trim();
    const ownedSockets = new Set();
    const closeOwnedSockets = () => { for (const socket of ownedSockets) socket.disconnect(); };
    process.once('exit', closeOwnedSockets);
    const connectPeer = auth => {
      const socket = io('http://127.0.0.1:43873/peers', {
        path: '/socket.io', transports: ['websocket'], reconnection: false,
        autoConnect: false, auth
      });
      ownedSockets.add(socket);
      return new Promise((ok, no) => {
        const timer = setTimeout(() => { socket.disconnect(); no(Error('connect timeout')); }, 5000);
        socket.once('connect', () => { clearTimeout(timer); ok(socket); });
        socket.once('connect_error', error => { clearTimeout(timer); no(error); });
        socket.connect();
      });
    };
    let es, aa, aa2;
    try {
      es = await connectPeer({ peerId: 'eserver', token: apiKey, instanceId: 'srd3d2-eserver' });
      aa = await connectPeer({ peerId: 'aa', token: apiKey });
    } catch (error) {
      closeOwnedSockets();
      throw error;
    }

Use cdcFixture.connected. Send the accepted task request; require recipient ACK/matching task ID at EServer and exact request file projection at $TASK_ROOT/m12-tasks/$taskId.json:

    const taskId = 'task-' + randomUUID(), createdTime = Date.now();
    const task = { id: taskId, status: 'inProgress', config: 'srd3d2-disposable-config', createdTime, updatedTime: createdTime };
    const receivedTask = new Promise((ok, no) => {
      const t = setTimeout(() => no(Error('task delivery timeout')), 5000);
      es.once('peer:message', (message, ack) => { clearTimeout(t); ack({ ok: true, status: 'received' }); ok(message); });
    });
    const requestAck = await cdcFixture.connected.timeout(4000).emitWithAck('peer:message', {
      kind: 'request', from: 'cdc', to: 'eserver', toInstanceId: 'srd3d2-eserver',
      payload: { type: 'automation.task.request', data: task }
    });
    const deliveredTask = await receivedTask;

    const taskDisk = JSON.parse(await readFile(process.env.TASK_ROOT + '/m12-tasks/' + taskId + '.json', 'utf8'));
    if (requestAck?.ok !== true || requestAck?.status !== 'received' || deliveredTask?.payload?.data?.id !== taskId ||
        JSON.stringify(taskDisk) !== JSON.stringify(task)) throw Error('M12 task request evidence mismatch');

Require requestAck {ok:true,status:'received'}. Send result; require CDC delivery/ACK and exact $taskId.result.json projection:

    const finished = { ...task, status: 'finished', updatedTime: createdTime + 1000 };
    const returnedResult = new Promise((ok, no) => {
      const t = setTimeout(() => no(Error('result timeout')), 5000);
      cdcFixture.connected.once('peer:message', (message, ack) => { clearTimeout(t); ack({ ok: true }); ok(message); });
    });
    const resultAck = await es.timeout(4000).emitWithAck('peer:message', {
      kind: 'response', from: 'eserver', to: 'cdc',
      payload: { type: 'automation.task.result', data: finished }
    });
    const deliveredResult = await returnedResult;

    const resultDisk = JSON.parse(await readFile(process.env.TASK_ROOT + '/m12-tasks/' + taskId + '.result.json', 'utf8'));
    if (resultAck?.ok !== true || resultAck?.status !== 'received' || deliveredResult?.payload?.data?.status !== 'finished' ||
        JSON.stringify(resultDisk) !== JSON.stringify(finished)) throw Error('M12 task result evidence mismatch');

For M13, listen for AA event resource-selection:updated with deliveryStatus forwarded and CDC peer-message delivery, then emit:

    const selection = { browserProfileId: 'browser-profile-001', proxyId: 'proxy-002', accountId: 'account-tk-001' };
    const forwardedUpdate = new Promise((ok, no) => {
      const t = setTimeout(() => no(Error('resource selection update timeout')), 5000);
      aa.once('resource-selection:updated', record => { clearTimeout(t); ok(record); });
    });
    const selectionAtCdc = new Promise((ok, no) => {
      const t = setTimeout(() => no(Error('CDC selection delivery timeout')), 5000);
      cdcFixture.connected.once('peer:message', (message, ack) => { clearTimeout(t); ack?.({ ok: true }); ok(message); });
    });
    const selectionAck = await aa.timeout(4000).emitWithAck('peer:message', {
      version: '1.0', kind: 'request', from: 'aa', to: 'cdc',
      payload: { type: 'demo.resource-selection', version: '1.0', data: selection }
    });
    const [update, atCdc] = await Promise.all([forwardedUpdate, selectionAtCdc]);
    const selectionFiles = (await readdir(process.env.TASK_ROOT + '/m13-selections')).filter(name => /^[0-9a-f-]{36}\.json$/.test(name));
    if (selectionAck?.ok !== true || selectionAck?.status !== 'received' || update?.deliveryStatus !== 'forwarded' ||
        JSON.stringify(atCdc?.payload?.data) !== JSON.stringify(selection) || selectionFiles.length !== 1) {
      throw Error('M13 resource selection evidence mismatch');
    }
    const selectionId = selectionFiles[0].slice(0, -5);
    const selectionDisk = JSON.parse(await readFile(process.env.TASK_ROOT + '/m13-selections/' + selectionFiles[0], 'utf8'));
    if (JSON.stringify(selectionDisk.selection) !== JSON.stringify(selection)) throw Error('M13 persisted selection mismatch');

Require ACK {ok:true,status:'received'}, identical selection at CDC, forwarded update at AA and exactly one UUID JSON receipt with matching selection. Save receipt ID; record IDs/ACKs and redacted file evidence only.

## Restart, recovery, stop and sentinels

Use AS_PID/AS_START and as-start.identity as the initial process identity. In the REPL save the CDC socket/session and disconnect old peers: `const cdcSocketBeforeRestart = cdcFixture.connected; const oldSessionId = cdcFixture.sessionId; es.disconnect(); aa.disconnect();`. Restart via ARM. The POST response is the restart-time status; it should expose application.process.pid. Then poll inspect until the new PID is visible, requiring a different nonzero PID, RUNNING, health 200 and CDC session recovery within 30s.

    curl --fail --silent --show-error --connect-timeout 2 --max-time 45 --config "$TASK_ROOT/curl-auth.conf" -X POST \
      "$API/applications/as/restart" > "$TASK_ROOT/logs/restart.json"
    restart_deadline=$((SECONDS + 30))
    RESTART_PID=
    while (( SECONDS < restart_deadline )); do
      code=$(curl --silent --show-error --connect-timeout 1 --max-time 2 --config "$TASK_ROOT/curl-auth.conf" --output "$TASK_ROOT/logs/status-restart.json" --write-out '%{http_code}' "$API/applications/as" || true)
      if [[ "$code" = 200 ]]; then
        candidate=$(node -p "(s=>s.application?.process?.status === 'RUNNING' ? (s.application.process.pid || '') : '')(JSON.parse(require('fs').readFileSync('$TASK_ROOT/logs/status-restart.json','utf8')))")
        if [[ "$candidate" =~ ^[0-9]+$ ]] && [[ "$candidate" != "$AS_PID" ]]; then RESTART_PID=$candidate; break; fi
      fi
      sleep 1
    done
    [[ "$RESTART_PID" =~ ^[0-9]+$ ]]
    RESTART_START=$(proc_starttime "$RESTART_PID")
    printf '%s|%s|dist/src/main.js|AS_TASK_STORE_DIR|%s/m12-tasks\n' \
      "$RESTART_PID" "$RESTART_START" "$TASK_ROOT" > "$TASK_ROOT/as-restart.identity"
    proc_matches "$RESTART_PID" "$RESTART_START" dist/src/main.js AS_TASK_STORE_DIR "$TASK_ROOT/m12-tasks" ''
    ps -p "$RESTART_PID" -o pid=,args= > "$TASK_ROOT/logs/as-restart-process.txt"

The status loop above uses a 30-second elapsed deadline and each curl is bounded to 2 seconds. Repeat health with this new 30-second elapsed deadline:

    restart_health_deadline=$((SECONDS + 30))
    health_code=000
    while (( SECONDS < restart_health_deadline )); do
      health_code=$(curl --silent --show-error --connect-timeout 1 --max-time 2 --output "$TASK_ROOT/logs/health-restart.json" --write-out '%{http_code}' http://127.0.0.1:43873/health || true)
      test "$health_code" = 200 && break
      sleep 1
    done
    test "$health_code" = 200

In the REPL, poll CDC reconnection using an elapsed deadline:

    const cdcDeadline = Date.now() + 30000;
    while (Date.now() < cdcDeadline &&
           (!cdcFixture.connected?.connected || cdcFixture.connected === cdcSocketBeforeRestart)) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (!cdcFixture.connected?.connected || cdcFixture.connected === cdcSocketBeforeRestart ||
        cdcFixture.sessionId !== oldSessionId) throw Error('CDC did not recover the existing session');

Require application.process.pid differs from the initial AS_PID and readiness NOT_CONFIGURED. The shell has saved RESTART_PID/RESTART_START and checks its process identity. Do not take a PID from a later STOPPED response.

Reconnect authenticated AA using the same connectPeer helper. It registers its event listeners before invoking socket.connect(), and adds each socket to ownedSockets before connecting, so a timeout or connect_error remains cleanup tracked:

    aa2 = await connectPeer({ peerId: 'aa', token: apiKey });

Use only supported snapshots:

    const taskSnapshotWait = new Promise((ok, no) => {
      const t = setTimeout(() => no(Error('task snapshot timeout')), 4000);
      aa2.once('task:lifecycle:snapshot', value => { clearTimeout(t); ok(value); });
    });
    const selectionSnapshotWait = new Promise((ok, no) => {
      const t = setTimeout(() => no(Error('selection snapshot timeout')), 4000);
      aa2.once('resource-selection:snapshot', value => { clearTimeout(t); ok(value); });
    });
    aa2.emit('task:lifecycle:refresh');
    aa2.emit('resource-selection:refresh');
    const [taskSnapshot, selectionSnapshot] = await Promise.all([taskSnapshotWait, selectionSnapshotWait]);
    const recoveredTask = taskSnapshot.tasks.find(x => x.task?.id === taskId);
    const recoveredSelection = selectionSnapshot.records.find(x => x.id === selectionId);
    if (taskSnapshot.error || recoveredTask?.status !== 'finished' || selectionSnapshot.error ||
        recoveredSelection?.deliveryStatus !== 'forwarded') throw Error('M12/M13 snapshot recovery mismatch');

Do not substitute internal files for snapshot recovery.

Stop via ARM, require STOPPED, child PID exit and port release; compare sentinels:

    curl --fail --silent --show-error --connect-timeout 2 --max-time 30 --config "$TASK_ROOT/curl-auth.conf" -X POST \
      "$API/applications/as/stop" > "$TASK_ROOT/logs/stop.json"
    curl --fail --silent --show-error --connect-timeout 2 --max-time 10 --config "$TASK_ROOT/curl-auth.conf" \
      "$API/applications/as" > "$TASK_ROOT/logs/status-stop.json"
    node -e 'const s=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); if (s.application.process.status !== "STOPPED") process.exit(1)' "$TASK_ROOT/logs/status-stop.json"
    (cd "$TASK_ROOT/legacy" && find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$TASK_ROOT/logs/legacy-after.sha256"
    stat -c '%n|%s|%y|%a' "$TASK_ROOT"/legacy/* > "$TASK_ROOT/logs/legacy-after.stat"
    diff -u "$TASK_ROOT/logs/legacy-before.sha256" "$TASK_ROOT/logs/legacy-after.sha256"
    diff -u "$TASK_ROOT/logs/legacy-before.stat" "$TASK_ROOT/logs/legacy-after.stat"

Unchanged hashes/size/mtime show no observed content/metadata change, not absence of reads; no OS-level access observer is provided. Verify termination using the saved RESTART_PID and RESTART_START; the stopped response may omit pid:

    current_start=$(proc_starttime "$RESTART_PID" 2>/dev/null || true)
    current_state=$(proc_state "$RESTART_PID" 2>/dev/null || true)
    if [[ "$current_start" = "$RESTART_START" && "$current_state" != Z ]]; then
      echo 'The recorded restarted AS process identity is still live.' >&2; exit 1
    fi
    test -z "$(ss -H -ltn 'sport = :43873')"

## Cleanup

After AS stop, disconnect every initialized peer socket (including aa2 or a socket whose connect failed) and close CDC in its REPL:

    closeOwnedSockets();
    await Promise.race([cdcFixture.close(), new Promise((_, reject) => setTimeout(() => reject(Error('CDC close timeout')), 5000))]);

If any REPL operation throws or times out, first run closeOwnedSockets() in the still-open REPL before diagnosing. This set-based cleanup handles es, aa, aa2 and partially connected clients. If the REPL itself is gone, use the independent process cleanup below.

Then exit the CDC REPL with Ctrl-D and confirm its saved PID/start identity no longer matches, and that the dynamic CDC listener is gone:

    IFS='|' read -r CDC_PID CDC_START CDC_MARKER CDC_ENV_KEY CDC_ENV_VALUE CDC_CWD < "$TASK_ROOT/cdc.identity"
    current_start=$(proc_starttime "$CDC_PID" 2>/dev/null || true)
    current_state=$(proc_state "$CDC_PID" 2>/dev/null || true)
    if [[ "$current_start" = "$CDC_START" && "$current_state" != Z ]]; then
      echo 'The recorded CDC fixture process identity is still live.' >&2; exit 1
    fi
    CDC_PORT=$(node -p "new URL(require('fs').readFileSync('$TASK_ROOT/cdc-url','utf8').trim()).port")
    test -z "$(ss -H -ltn "sport = :$CDC_PORT")"

Before signalling the Supervisor, validate its saved PID, Linux start time, command line, task deployment root and working directory. The process matcher defined in the Supervisor startup block performs these checks:

    IFS='|' read -r SUPERVISOR_PID SUPERVISOR_START MARKER ENV_KEY ENV_VALUE EXPECTED_CWD < "$TASK_ROOT/supervisor.identity"
    current_start=$(proc_starttime "$SUPERVISOR_PID" 2>/dev/null || true)
    if [[ "$current_start" = "$SUPERVISOR_START" ]]; then
      proc_matches "$SUPERVISOR_PID" "$SUPERVISOR_START" "$MARKER" "$ENV_KEY" "$ENV_VALUE" "$EXPECTED_CWD" || {
        echo 'Supervisor PID identity mismatch; do not signal it.' >&2; exit 1;
      }
      kill -TERM "$SUPERVISOR_PID"
      stop_deadline=$((SECONDS + 15))
      while (( SECONDS < stop_deadline )) && proc_matches "$SUPERVISOR_PID" "$SUPERVISOR_START" "$MARKER" "$ENV_KEY" "$ENV_VALUE" "$EXPECTED_CWD"; do sleep 1; done
      if proc_matches "$SUPERVISOR_PID" "$SUPERVISOR_START" "$MARKER" "$ENV_KEY" "$ENV_VALUE" "$EXPECTED_CWD"; then
        echo 'Owned Supervisor remains after 15 seconds; preserve evidence.' >&2; exit 1
      fi
      current_start=$(proc_starttime "$SUPERVISOR_PID" 2>/dev/null || true)
      current_state=$(proc_state "$SUPERVISOR_PID" 2>/dev/null || true)
      if [[ "$current_start" = "$SUPERVISOR_START" && "$current_state" != Z ]]; then
        echo 'Supervisor process identity remains live; preserve evidence.' >&2; exit 1
      fi
      wait "$SUPERVISOR_PID" 2>/dev/null || true
    elif [[ -n "$current_start" ]]; then
      echo 'Recorded Supervisor PID now belongs to another process; do not signal it.' >&2; exit 1
    fi
    test -z "$(ss -H -ltn 'sport = :43300')"

Confirm AS listener release independently with ss, as above, and check CDC listener release using the port in cdc-url. Keep evidence. Cleanup failures are separate gate results. Never use process-name matching, process-group signals, pkill, killall or sudo.

### Independent failure-path cleanup

Use this block from a fresh shell if Terminal B exits, the REPL fails, or normal cleanup cannot complete. Replace TASK_ROOT with the printed task-owned path. The block relies only on task-owned identity/token files, the loopback Supervisor API and /proc identity data; it does not require variables or helpers from the failed shells. It logs outcomes without printing tokens and never signals when any identity field mismatches. Do not enable shell tracing.

    set +e
    export PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin
    TASK_ROOT=/tmp/srd-d2-managed.REPLACE_WITH_PRINTED_SUFFIX
    LOG="$TASK_ROOT/logs/failure-cleanup.log"
    exec >> "$LOG" 2>&1
    test -d "$TASK_ROOT" || { echo 'Task root missing; no cleanup attempted.'; exit 1; }
    identity_matches() {
      python3 - "$@" <<'PY'
    import os, pathlib, sys
    pid, expected_start, marker, env_key, env_value, expected_cwd = sys.argv[1:]
    root = pathlib.Path('/proc') / pid
    try:
        raw = (root / 'stat').read_text()
        stat_fields = raw[raw.rfind(')') + 2:].split()
        if stat_fields[0] == 'Z':
            raise SystemExit(1)
        actual_start = stat_fields[19]
        argv = (root / 'cmdline').read_bytes().decode().split('\0')
        env = dict(item.split('=', 1) for item in (root / 'environ').read_bytes().decode().split('\0') if '=' in item)
        cwd = os.readlink(root / 'cwd')
    except (OSError, ValueError):
        raise SystemExit(1)
    if actual_start != expected_start or marker not in '\0'.join(argv) or env.get(env_key) != env_value:
        raise SystemExit(1)
    if expected_cwd and os.path.realpath(cwd) != os.path.realpath(expected_cwd):
        raise SystemExit(1)
    PY
    }
    stop_owned_file() {
      file=$1
      test -f "$file" || return 0
      IFS='|' read -r pid start marker env_key env_value expected_cwd < "$file"
      test -n "$pid" && test -n "$start" || { echo "Invalid ownership record: $file"; return 1; }
      if identity_matches "$pid" "$start" "$marker" "$env_key" "$env_value" "${expected_cwd:-}"; then
        echo "TERM owned process pid=$pid marker=$marker"
        kill -TERM "$pid" || return 1
        deadline=$((SECONDS + 15))
        while (( SECONDS < deadline )) && identity_matches "$pid" "$start" "$marker" "$env_key" "$env_value" "${expected_cwd:-}"; do sleep 1; done
        if identity_matches "$pid" "$start" "$marker" "$env_key" "$env_value" "${expected_cwd:-}"; then
          echo "Owned process did not exit within 15s: $pid"; return 1
        fi
      else
        current=$(python3 - "$pid" <<'PY'
    import pathlib, sys
    try:
        raw = pathlib.Path(f'/proc/{sys.argv[1]}/stat').read_text()
        fields = raw[raw.rfind(')') + 2:].split()
        print(fields[19] + '|' + fields[0])
    except OSError:
        print('')
    PY
        )
        if test -n "$current" && test "${current%%|*}" = "$start" && test "${current#*|}" != Z; then
          echo "Identity mismatch for live recorded PID $pid; not signaling."; return 1
        fi
        echo "Owned process already exited: $pid"
      fi
    }
    IFS='|' read -r sup_pid sup_start sup_marker sup_env_key sup_env_value sup_cwd < "$TASK_ROOT/supervisor.identity"
    if test -s "$TASK_ROOT/curl-auth.conf" && identity_matches "$sup_pid" "$sup_start" "$sup_marker" "$sup_env_key" "$sup_env_value" "$sup_cwd"; then
      curl --silent --show-error --connect-timeout 1 --max-time 5 --config "$TASK_ROOT/curl-auth.conf" \
        -X POST http://127.0.0.1:43300/applications/as/stop > "$TASK_ROOT/logs/failure-stop.json"
    else
      echo 'Supervisor API identity is absent or mismatched; skipped HTTP cleanup request.'
    fi
    CLEANUP_FAILED=0
    stop_owned_file "$TASK_ROOT/as-restart.identity" || CLEANUP_FAILED=1
    stop_owned_file "$TASK_ROOT/as-start.identity" || CLEANUP_FAILED=1
    stop_owned_file "$TASK_ROOT/cdc.identity" || CLEANUP_FAILED=1
    stop_owned_file "$TASK_ROOT/supervisor.identity" || CLEANUP_FAILED=1
    if test -n "$(ss -H -ltn 'sport = :43873')"; then echo 'AS listener remains; inspect owner, do not signal an unidentified PID.'; CLEANUP_FAILED=1; fi
    if test -n "$(ss -H -ltn 'sport = :43300')"; then echo 'Supervisor listener remains; inspect owner, do not signal an unidentified PID.'; CLEANUP_FAILED=1; fi
    CDC_PORT=$(node -p "new URL(require('fs').readFileSync('$TASK_ROOT/cdc-url','utf8').trim()).port" 2>/dev/null)
    if test -f "$TASK_ROOT/cdc.identity" && test -z "$CDC_PORT"; then echo 'CDC listener port evidence missing.'; CLEANUP_FAILED=1; fi
    if test -n "$CDC_PORT" && test -n "$(ss -H -ltn "sport = :$CDC_PORT")"; then echo 'CDC listener remains; inspect owner, do not signal an unidentified PID.'; CLEANUP_FAILED=1; fi
    if test "$CLEANUP_FAILED" -ne 0; then echo 'Failure cleanup incomplete; preserve root and investigate.'; exit 1; fi
    echo 'Failure cleanup finished; task evidence preserved.'

This fallback uses SIGTERM only after confirming the recorded PID, start time, expected executable argument, task-owned environment path and (for fixture/Supervisor) working directory. It first requests ARM stop, then uses direct SIGTERM only for an exact still-owned AS child if the API could not stop it. No SIGKILL is used. Review failure-cleanup.log and preserve all task files.

## D.2.1–D.2.9 evidence map

Record each gate independently as PASS/FAIL/BLOCKED with timestamps, redacted responses and log paths. Failures block dependent gates; never infer PASS.

| Gate | PASS evidence | Bound / expected |
|---|---|---|
| D.2.1 Baseline/isolation | Digests, ARM branch/HEAD, toolchain, fresh root, cache verify, free loopback ports, protected credentials/config, sentinel inventory. | Exact identities; no external endpoints. |
| D.2.2 Supervisor | Owned PID/log and authenticated GET /applications. | 200 <=30s; loopback only. |
| D.2.3 Upload/install | Upload receipt, release list, Supervisor log/error response; as@1.0.0 and exact SHA. npm child output is suppressed by ARM. | <=180s; offline only. |
| D.2.4 Config/activation | Redacted config, distinct paths, active version. | Config before ordinary activation; 1.0.0. |
| D.2.5 Managed start | ARM status, PID/port, readiness, AS health, CDC session. | <=30s; RUNNING, NOT_CONFIGURED, health 200, CDC ACK <=10s. |
| D.2.6 M12/M13 flows | Authenticated request/result, peer/selection forwarding and file projections. | Connect <=5s; ACK/delivery <=5s; finished/forwarded. |
| D.2.7 Restart/recovery | Changed PID, health/CDC recovery and supported snapshots. | Restart <=45s; snapshots <=4s with exact records. |
| D.2.8 Stop/data safety | ARM stop/status, child exit, port release, sentinel comparison and read limitation. | <=30s; metadata/hashes unchanged. |
| D.2.9 Cleanup | Fixture close, owned Supervisor exit, no owned process/listener, token scan and evidence retained. | <=15s; cleanup result independent. |

Before sharing logs, scan only the task log directory for either disposable token. This prints filenames, never token values. Never share the token files or application-config.json. If any log is flagged, redact a copy before sharing and preserve the original privately.

    python3 - "$TASK_ROOT" <<'PY'
    import pathlib, sys
    root = pathlib.Path(sys.argv[1])
    secrets = [(root / name).read_bytes() for name in ('arm-management-token', 'as-api-key') if (root / name).is_file()]
    if len(secrets) != 2:
        raise SystemExit('BLOCKED: token source file missing; do not share logs')
    flagged = []
    for path in (root / 'logs').rglob('*'):
        if path.is_file():
            data = path.read_bytes()
            if any(secret and secret in data for secret in secrets): flagged.append(path.relative_to(root))
    if flagged:
        print('REDACTION_REQUIRED ' + ', '.join(map(str, flagged)))
        raise SystemExit(1)
    print('PASS: disposable tokens absent from task logs')
    PY

## Stop conditions and limitations

- Stop before install if identity, ports, offline setup, loopback or task paths differ.
- Stop and preserve evidence on offline install failure; no online retry/manual installation.
- Stop on unexpected release identity, process ownership/status, health, CDC, ACK, persistence, recovery or shutdown.
- Do not modify arm.enabled:false, source, manifests, dependencies, network rules or deployed state.
- Reuse accepted C 18/18 PASS for standalone contracts; only representative managed M12/M13 persistence and recovery are checked here.
- Cache SRI/content and environment propagation are established by inspection; only managed install proves actual offline resolution.
- Existing C verifier is coupled to standalone startup. Reuse mock CDC fixture and accepted envelopes directly; do not claim it drives managed AS.
- No host firewall or network namespace changes are part of this plan. The chosen endpoints are loopback, npm is offline, and proxy variables are cleared; this does not claim system-level outbound blocking. Stop if the authorized disposable environment requires a system-level egress barrier that is not already in place.
- Checksums cannot establish absence of reads. No access tracing is claimed.
- Preparation only: do not execute D.2.V or proceed to SRD.4 before review.
