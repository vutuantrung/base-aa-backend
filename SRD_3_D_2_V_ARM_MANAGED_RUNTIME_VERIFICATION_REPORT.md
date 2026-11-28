# SRD.3.D.2.V — ARM Managed Runtime Verification Report

**Final managed-runtime disposition: BLOCKED / VERIFICATION DEFERRED.** Decision SRD.3.D-D02 Option B remains in force; scope is the ARM–AS release deployment and managed process lifecycle boundary. Mandatory deployment/lifecycle gates remain unaccepted. Human Operator cleanup evidence was subsequently accepted for D.2.9 bounded cleanup of recorded processes/listeners. No runtime operation was executed by Codex; prepared commands and stale startup logs are not runtime evidence. Stop before SRD.5 pending Human Reviewer acceptance of SRD.4.

## Accepted evidence and scope

- Reuse SRD.3.A PASS, SRD.3.B PASS, SRD.3.C 18/18 PASS, and SRD.3.D.1 7/7 PASS. None was rerun.
- D-D02 excludes managed M12/M13 business flows and managed business-record recovery. D.2.6 is **SCOPE_EXCLUDED**, not runtime PASS. D.2.7 remains mandatory for ARM-managed restart, AS process replacement, and post-restart health; recovery assertions are **SCOPE_EXCLUDED**. SRD.3.C evidence may be referenced for standalone M12/M13 behavior, not represented as managed-runtime evidence.
- Mandatory D.2 checks: baseline/isolation, Supervisor, upload/offline install, configuration/activation, managed start/health, managed restart/health, managed stop/synthetic legacy safety, and identity-checked cleanup. No packaging or comprehensive regression rerun is authorized or needed.
- Preserve `arm.enabled: false`. Keep local CDC configured and record session registration only if observed. Do not send representative business-flow messages.

## Reconciled state

- Task root: `/home/parker/verification-workspaces/srd-d2-managed.ganYs0`; all work here uses the existing task root. No new cache copy was made.
- Accepted ARM baseline: `base-arm-app`, branch `arm-supervisor`, HEAD `4e887715d4576e6fa64644778f0072bc94c018b4`. Accepted AS archive: `/tmp/srd-d1-v.SF63Q4/packages/as-1.0.0.zip`, SHA-256 `701cad1caaf73308f1ce8279ada3ea6c6693ac037a93f95481040459990b984d`. I rechecked the archive digest; it matches. Accepted toolchain is Node v22.23.5/npm 10.9.9. AS checkout is `main` at `fae1bd275c07336f725d81e1ab27fb7bf5ae621e` with extensive pre-existing staged/unstaged/untracked changes; no source checkout changes were made.
- Task-local cache verification log records 6,521 content entries / 1,918,684,803 bytes and 6,599 index entries. This is cache evidence only; ARM’s install has not been evidenced.
- Both disposable credential files are 65 bytes (64 lowercase hex characters and newline), mode `0600`, owned by the task user. `curl-auth.conf` is mode `0600` and its bearer value matches the management token. Values were not printed or included here.
- Synthetic legacy fixture exists at `$TASK_ROOT/legacy`; the before SHA-256 and stat baselines are present. Read-only reconciliation found current hashes and metadata equal to those baselines. No post-stop snapshots or diff files exist, so this is not a managed-stop safety result and does not establish absence of reads.
- The task root records historical CDC PID `1187083`, URL `http://127.0.0.1:37617`, path `/ws`, and Supervisor PID `1189828`, API port `43300`. The saved Supervisor and malformed CDC identity files remain historical. The accepted later host inspection is retained in `logs/cleanup-host-inspection.log`: `ps` returned no process row for the two PIDs (exit 1 each), and successful `ss` inspections returned empty output for 37617, 43300 and 43873. This supports D.2.9 cleanup for those recorded resources only and does not establish host-wide process absence. No AS PID was recorded.
- No managed upload/install, activation, AS start/health/restart/stop or process replacement is evidenced. Managed AS listener ownership/release during a lifecycle is not evidenced; cleanup inspection later confirmed the intended port empty. No managed lifecycle duration can be calculated. The supervisor log/ready-file mtime separation is about 9.33 seconds, and the CDC REPL transcript spans about 5m15s; these are file/session timing observations, not verified service lifecycle durations.

## Final evidence reconciliation

The operator attempt is not accompanied by the command-block result files specified for deployment/lifecycle. `arm-deployment/`, `m12-tasks/`, and `m13-selections/` are empty. Upload/release, activate, start, restart, stop, pre/post-restart health and post-stop fixture evidence remain absent. The later accepted cleanup-host-inspection log supplies bounded D.2.9 cleanup evidence despite the absence of per-resource result files.

The first unresolved runtime gate is D.2.1: required process/environment reconciliation for commencing the managed lifecycle was not evidenced. There is no retained block output identifying a command-level failure, so a specific runtime behavior failure cannot be established. The supported **BLOCKED** disposition reflects missing deployment/lifecycle evidence, not a verified ARM–AS behavior violation. Cleanup is separately accepted for the two recorded PIDs and three listeners; no cleanup rerun is required for this closure. Codex did not rerun any block.

## Current D.2.1–D.2.9 gate results

| Gate | Result | Evidence / limitation |
|---|---|---|
| D.2.1 Baseline and isolation | **PARTIAL / BLOCKED on live reconciliation** | Accepted source/archive/toolchain, task root, protected credentials, cache, and synthetic baseline are retained. The required current process/environment/listener reconciliation result is absent. |
| D.2.2 Supervisor | **BLOCKED** | Startup log says the API listened and readiness file is `[]`; no current ownership inspection or authenticated management API response is retained. |
| D.2.3 Upload and offline installation | **NOT RUN / no evidence** | No upload receipt, HTTP status, installed release listing, checksum assertion, or offline installation result file. `arm-deployment/` is empty. |
| D.2.4 Configuration and activation | **NOT RUN / no evidence** | Task-owned application config and ordinary activation response are absent. |
| D.2.5 Managed startup and health | **NOT RUN / no evidence** | No ARM RUNNING status, positive AS PID, readiness response, listener owner, HTTP 200 health response, or health duration file. |
| D.2.6 Managed M12/M13 business flows | **SCOPE_EXCLUDED** | Excluded by SRD.3.D-D02 Option B. Do not mark runtime PASS. Reference accepted SRD.3.C 18/18 only for standalone coverage. |
| D.2.7 Managed restart and health | **NOT RUN; recovery SCOPE_EXCLUDED** | No restart response, old/new process identity, termination observation, listener ownership, or post-restart health evidence. Business-record recovery remains excluded. |
| D.2.8 Managed stop and synthetic legacy safety | **NOT RUN** | No managed stop, AS process termination/listener release, or post-stop fixture comparison. Current fixture still matches its baseline, which is not evidence of a managed stop. |
| D.2.9 Resource cleanup | **PASS (recorded task identities/listeners only)** | Human Operator cleanup evidence was reviewed and accepted: `ps` returned no process for CDC PID 1187083 and Supervisor PID 1189828 (exit 1 each); successful `ss` checks (exit 0) returned empty output for ports 37617, 43300 and 43873. Retained at task-root `logs/cleanup-host-inspection.log`. No termination was needed. This does not establish host-wide process absence; no AS PID was recorded. |

## Consolidated Human Operator execution sequence

Run in a host shell with access to the recorded processes and task root. The sequence uses the existing task root and existing management API. It does not enable shell tracing, print credentials, contact external services, or run business flows. Each mutating phase is gated by identity/API/archive assertions. The command blocks launch independent Bash children as simple commands, capture status, restore the parent shell's previous errexit setting, and leave the interactive shell active. Keep the existing CDC REPL active. If any identity check fails, stop and preserve evidence; do not start a duplicate.

### A. Revalidate and repair CDC identity (read only except the guarded identity repair)

```bash
D21_RESTORE_E=0; case $- in *e*) D21_RESTORE_E=1; set +e;; esac
bash --noprofile --norc -euo pipefail -s <<'D21_CHILD'
TASK_ROOT=/home/parker/verification-workspaces/srd-d2-managed.ganYs0
ARM_ROOT="$TASK_ROOT/arm-deployment"
ARM_REPO=/home/parker/Working/Local_localProjects/external-git/base-arm-app
CDC_SOURCE=/tmp/srd-d1-v.SF63Q4/source
LOG="$TASK_ROOT/logs"
umask 077

python3 - "$TASK_ROOT" "$ARM_REPO" "$CDC_SOURCE" <<'PY'
import os, pathlib, re, sys
root, arm_repo, cdc_source = map(pathlib.Path, sys.argv[1:])
def inspect(pid, marker, env_key, env_value, cwd, extra={}):
    if not pid.isdigit() or int(pid) <= 0: raise SystemExit('FAIL nonpositive process PID')
    p = pathlib.Path('/proc') / str(pid)
    raw = (p/'stat').read_text(); fields = raw[raw.rfind(')')+2:].split()
    if fields[0] == 'Z': raise SystemExit(f'FAIL pid={pid} is zombie')
    argv = (p/'cmdline').read_bytes().decode(errors='replace').split('\0')
    env = dict(x.split('=',1) for x in (p/'environ').read_bytes().decode(errors='replace').split('\0') if '=' in x)
    actual_cwd = os.path.realpath(os.readlink(p/'cwd'))
    checks = {'marker': marker in '\0'.join(argv), 'environment': env.get(env_key) == str(env_value), 'cwd': actual_cwd == os.path.realpath(cwd)}
    checks.update({key: env.get(key) == value for key, value in extra.items()})
    if not all(checks.values()): raise SystemExit(f'FAIL pid={pid} identity checks={checks}')
    return {'pid':int(pid),'starttime':fields[19],'state':fields[0],'marker':'PASS','environment':'PASS','cwd':'PASS'}

fields=(root/'supervisor.identity').read_text().strip().split('|')
if len(fields) != 6: raise SystemExit('FAIL malformed supervisor.identity')
sup_pid, sup_start, sup_marker, sup_env, sup_value, sup_cwd=fields
if not sup_pid.isdigit() or int(sup_pid) <= 0 or sup_env != 'ARM_DEPLOYMENT_ROOT' or sup_value != str(root/'arm-deployment') or sup_cwd != str(arm_repo):
    raise SystemExit('FAIL supervisor identity file does not match task root')
sup=inspect(sup_pid, 'management-api.ts', 'ARM_DEPLOYMENT_ROOT', root/'arm-deployment', arm_repo, {
    'HOME': str(root/'home'), 'TMPDIR': str(root/'tmp'), 'npm_config_cache': str(root/'npm-cache'),
    'npm_config_offline': 'true', 'npm_config_ignore_scripts': 'true',
    'npm_config_registry': 'https://registry.npmjs.com/', 'npm_config_userconfig': '/dev/null',
    'ARM_MANAGEMENT_TOKEN_FILE': str(root/'arm-management-token'), 'ARM_MANAGEMENT_PORT': '43300',
    'DOTENV_CONFIG_PATH': str(root/'no-dotenv-file')
})
if sup['starttime'] != sup_start:
    raise SystemExit('FAIL supervisor Linux start time changed')
sup_env=dict(x.split('=',1) for x in (pathlib.Path('/proc')/sup_pid/'environ').read_bytes().decode(errors='replace').split('\0') if '=' in x)
if any(k in sup_env for k in ('HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy')):
    raise SystemExit('FAIL proxy variable present in Supervisor environment')

# The previous CDC identity file is malformed. Prepare a candidate only; preserve/replace is deferred until listener checks pass.
cdc_pid=1187083
cdc=inspect(cdc_pid, '--import', 'TASK_ROOT', root, cdc_source, {'HOME': str(root/'home'), 'TMPDIR': str(root/'tmp')})
cdc_start=cdc['starttime']
if not re.fullmatch(r'[0-9]+', str(cdc_pid)): raise SystemExit('FAIL invalid CDC PID')
with (root/'logs'/'cdc-identity.candidate').open('w') as f:
    f.write('|'.join([str(cdc_pid), cdc_start, '--import', 'TASK_ROOT', str(root), str(cdc_source)])+'\n')
os.chmod(root/'logs'/'cdc-identity.candidate', 0o600)
import json
(root/'logs'/'reconcile-processes.json').write_text(json.dumps({'supervisor':sup,'cdc':cdc},indent=2)+'\n')
PY

set -o pipefail
ss -H -ltnp 'sport = :43300' | tee "$LOG/listener-supervisor.txt"
ss -H -ltnp 'sport = :37617' | tee "$LOG/listener-cdc.txt"
ss -H -ltnp 'sport = :43873' | tee "$LOG/listener-as-before.txt"
test "$(wc -l < "$LOG/listener-supervisor.txt")" -eq 1
test "$(wc -l < "$LOG/listener-cdc.txt")" -eq 1
test ! -s "$LOG/listener-as-before.txt" || { echo 'BLOCKED: AS port already has a listener; identify it before continuing'; exit 1; }
grep -F "pid=1189828," "$LOG/listener-supervisor.txt" >/dev/null || { echo 'BLOCKED: Supervisor listener owner mismatch'; exit 1; }
grep -F "pid=1187083," "$LOG/listener-cdc.txt" >/dev/null || { echo 'BLOCKED: CDC listener owner mismatch'; exit 1; }
grep -F '127.0.0.1:43300' "$LOG/listener-supervisor.txt" >/dev/null
grep -F '127.0.0.1:37617' "$LOG/listener-cdc.txt" >/dev/null
IFS='|' read -r SUP_PID SUP_START _ _ _ _ < "$TASK_ROOT/supervisor.identity"
grep -F "pid=$SUP_PID," "$LOG/listener-supervisor.txt" >/dev/null
grep -F "pid=1187083," "$LOG/listener-cdc.txt" >/dev/null
python3 - "$TASK_ROOT" <<'PY'
import os,pathlib,re,sys
root=pathlib.Path(sys.argv[1]); uid=os.getuid()
for name in ('arm-management-token','as-api-key','curl-auth.conf'):
    p=root/name; st=p.stat()
    if st.st_uid!=uid or st.st_mode&0o777!=0o600: raise SystemExit('FAIL protected credential ownership/mode')
token=(root/'arm-management-token').read_bytes(); api=(root/'as-api-key').read_bytes()
if not re.fullmatch(rb'[0-9a-f]{64}\n',token) or not re.fullmatch(rb'[0-9a-f]{64}\n',api): raise SystemExit('FAIL disposable credential format')
if (root/'curl-auth.conf').read_bytes()!=b'header = "Authorization: Bearer '+token.strip()+b'"\n': raise SystemExit('FAIL protected curl auth mismatch')
print('PASS disposable credential format/ownership/mode; values withheld')
PY
code=$(curl --silent --show-error --connect-timeout 2 --max-time 5 --config "$TASK_ROOT/curl-auth.conf" -o "$LOG/arm-reconcile.json" -w '%{http_code}' http://127.0.0.1:43300/applications)
printf '%s\n' "$code" > "$LOG/arm-reconcile.http"
test "$code" = 200
node -e 'const x=JSON.parse(require("node:fs").readFileSync(process.argv[1])); if(!Array.isArray(x))process.exit(1)' "$LOG/arm-reconcile.json"
# Preserve the malformed record byte-for-byte, then install the corrected candidate after every identity/listener/API check passes.
cp --no-clobber --preserve=mode,timestamps "$TASK_ROOT/cdc.identity" "$TASK_ROOT/cdc.identity.malformed.original"
cmp "$TASK_ROOT/cdc.identity" "$TASK_ROOT/cdc.identity.malformed.original"
mv "$LOG/cdc-identity.candidate" "$TASK_ROOT/cdc.identity.new"
chmod 600 "$TASK_ROOT/cdc.identity.new"
mv -f "$TASK_ROOT/cdc.identity.new" "$TASK_ROOT/cdc.identity"
printf 'PASS D.2.1 process/listener/API checks; original malformed CDC identity preserved\n' > "$LOG/reconcile-result.txt"
D21_CHILD
D21_RC=$?
if test "$D21_RESTORE_E" = 1; then set -e; fi
if test "$D21_RC" -ne 0; then printf 'BLOCKED D.2.1 child status=%s; parent shell remains active; do not start or signal processes.\n' "$D21_RC"; else cat /home/parker/verification-workspaces/srd-d2-managed.ganYs0/logs/reconcile-result.txt; fi
```

If either recorded process is absent, first capture the absence and run successful `ss` inspections showing the listener is released. Do not continue; start a replacement only after confirming old process termination and following the existing runbook startup section. The existing CDC REPL must remain active.

### B. Upload, configure, activate, start, restart, stop, compare and cleanup

Run this block only after section A passes and the existing Supervisor authenticated API responds 200. It logs responses and lifecycle timestamps under the existing `logs/` directory. On failure, the EXIT handler requests managed AS stop only if start was admitted and the Supervisor identity plus loopback listener ownership revalidate; otherwise it records a skipped cleanup without sending a request.

```bash
D2_RESTORE_E=0; case $- in *e*) D2_RESTORE_E=1; set +e;; esac
bash --noprofile --norc -euo pipefail -s <<'D2_CHILD'
TASK_ROOT=/home/parker/verification-workspaces/srd-d2-managed.ganYs0
ARM_ROOT="$TASK_ROOT/arm-deployment"
ARM_REPO=/home/parker/Working/Local_localProjects/external-git/base-arm-app
AS_ZIP=/tmp/srd-d1-v.SF63Q4/packages/as-1.0.0.zip
LOG="$TASK_ROOT/logs"
API=http://127.0.0.1:43300
AS_URL=http://127.0.0.1:43873
SHA=701cad1caaf73308f1ce8279ada3ea6c6693ac037a93f95481040459990b984d
export PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin
export HOME="$TASK_ROOT/home" TMPDIR="$TASK_ROOT/tmp"
export npm_config_cache="$TASK_ROOT/npm-cache" npm_config_registry=https://registry.npmjs.com/
export npm_config_offline=true npm_config_ignore_scripts=true npm_config_userconfig=/dev/null
unset HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy
export NO_PROXY='*' no_proxy='*'
umask 077

proc_start() { python3 - "$1" <<'PY'
import pathlib,sys
raw=pathlib.Path('/proc/'+sys.argv[1]+'/stat').read_text(); print(raw[raw.rfind(')')+2:].split()[19])
PY
}
proc_matches() { python3 - "$@" <<'PY'
import os,pathlib,sys
pid,start,marker,key,value,cwd=sys.argv[1:]; p=pathlib.Path('/proc')/pid
try:
 r=(p/'stat').read_text(); fields=r[r.rfind(')')+2:].split()
 argv=(p/'cmdline').read_bytes().decode(errors='replace'); env=dict(x.split('=',1) for x in (p/'environ').read_bytes().decode(errors='replace').split('\0') if '=' in x)
 actual=os.readlink(p/'cwd')
except OSError: raise SystemExit(1)
if fields[0]=='Z' or fields[19]!=start or marker not in argv or env.get(key)!=value or (cwd and os.path.realpath(actual)!=os.path.realpath(cwd)): raise SystemExit(1)
PY
}
SUP_PID=; SUP_START=; LIFECYCLE_ADMITTED=0
supervisor_identity_ok() {
  IFS='|' read -r SUP_PID SUP_START SUP_MARKER SUP_ENV SUP_VALUE SUP_CWD < "$TASK_ROOT/supervisor.identity" || return 1
  test "$SUP_PID" -gt 0 && test "$SUP_MARKER" = management-api.ts && test "$SUP_ENV" = ARM_DEPLOYMENT_ROOT &&
    test "$SUP_VALUE" = "$TASK_ROOT/arm-deployment" && test "$SUP_CWD" = "$ARM_REPO" || return 1
  proc_matches "$SUP_PID" "$SUP_START" management-api.ts ARM_DEPLOYMENT_ROOT "$TASK_ROOT/arm-deployment" "$ARM_REPO" || return 1
  python3 - "$SUP_PID" "$TASK_ROOT" <<'PY'
import pathlib,sys
pid,root=sys.argv[1:]; items=(pathlib.Path('/proc')/pid/'environ').read_bytes().decode(errors='replace').split('\0'); env=dict(x.split('=',1) for x in items if '=' in x)
expected={'HOME':root+'/home','TMPDIR':root+'/tmp','ARM_MANAGEMENT_TOKEN_FILE':root+'/arm-management-token','ARM_MANAGEMENT_PORT':'43300','DOTENV_CONFIG_PATH':root+'/no-dotenv-file','npm_config_cache':root+'/npm-cache','npm_config_offline':'true','npm_config_ignore_scripts':'true','npm_config_registry':'https://registry.npmjs.com/','npm_config_userconfig':'/dev/null'}
if any(env.get(k)!=v for k,v in expected.items()) or any(k in env for k in ('HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy')): raise SystemExit(1)
PY
}
listener_owned() {
  local port="$1" pid="$2" file
  file="${3:-$LOG/listener-check-$port.txt}"
  ss -H -ltnp "sport = :$port" > "$file" && test "$(wc -l < "$file")" -eq 1 && grep -F "127.0.0.1:$port" "$file" >/dev/null && grep -F "pid=$pid," "$file" >/dev/null
}
listener_empty() {
  local port="$1" file="$2"
  ss -H -ltnp "sport = :$port" > "$file" && test ! -s "$file"
}
task_credentials_ok() {
  python3 - "$TASK_ROOT" <<'PY'
import os,pathlib,re,sys
root=pathlib.Path(sys.argv[1]); uid=os.getuid()
names=('arm-management-token','as-api-key','curl-auth.conf')
for name in names:
    p=root/name; s=p.stat()
    if s.st_uid!=uid or (s.st_mode & 0o777)!=0o600: raise SystemExit(1)
token=(root/'arm-management-token').read_bytes()
api=(root/'as-api-key').read_bytes()
if not re.fullmatch(rb'[0-9a-f]{64}\n',token) or not re.fullmatch(rb'[0-9a-f]{64}\n',api): raise SystemExit(1)
expected=b'header = "Authorization: Bearer '+token.strip()+b'"\n'
if (root/'curl-auth.conf').read_bytes()!=expected: raise SystemExit(1)
PY
}
process_observation() {
  python3 - "$1" "$2" <<'PY'
import pathlib,sys
pid,expected=sys.argv[1:]
try: raw=(pathlib.Path('/proc')/pid/'stat').read_text()
except FileNotFoundError: print('ABSENT'); raise SystemExit(0)
except PermissionError: print('PERMISSION_DENIED'); raise SystemExit(0)
except OSError as e: print(f'ERROR:{e.errno}:{e.strerror}'); raise SystemExit(0)
try: fields=raw[raw.rfind(')')+2:].split(); state=fields[0]; actual=fields[19]
except (ValueError,IndexError): print('ERROR:malformed_stat'); raise SystemExit(0)
if actual!=expected: print('PID_REUSED')
elif state=='Z': print('ZOMBIE')
else: print('LIVE')
PY
}
await_terminated() {
  local pid="$1" start="$2" seconds="$3" observation deadline
  deadline=$((SECONDS+seconds))
  while (( SECONDS < deadline )); do
    observation=$(process_observation "$pid" "$start")
    case "$observation" in
      ABSENT|PID_REUSED) printf '%s\n' "$observation"; return 0;;
      ZOMBIE) printf 'FAIL process remains as zombie pid=%s\n' "$pid" >&2; return 1;;
      LIVE) sleep 1;;
      PERMISSION_DENIED|ERROR:*) printf 'FAIL process inspection result=%s\n' "$observation" >&2; return 1;;
      *) printf 'FAIL unexpected process inspection result=%s\n' "$observation" >&2; return 1;;
    esac
  done
  printf 'FAIL process remains live pid=%s\n' "$pid" >&2; return 1
}
validate_app_json() {
  node - "$1" "$2" "${3:-}" <<'NODE'
const fs=require('node:fs');let x;try{x=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))}catch{process.exit(2)}
const want=process.argv[3], rejectPid=process.argv[4], a=x?.application, p=a?.process;
if(a?.applicationId!=='as'||a?.version!=='1.0.0'||p?.port!==43873||a?.readiness!=='NOT_CONFIGURED')process.exit(3);
if(want==='RUNNING'&&(!Number.isInteger(p.pid)||p.pid<=0||p.status!=='RUNNING'||(rejectPid&&String(p.pid)===rejectPid)))process.exit(4);
if(want==='STOPPED'&&(p.status!=='STOPPED'||(p.pid!==undefined&&(!Number.isInteger(p.pid)||p.pid<=0))))process.exit(5);
process.stdout.write(JSON.stringify({applicationId:a.applicationId,version:a.version,status:p.status,pid:p.pid??null,port:p.port,readiness:a.readiness}));
NODE
}
poll_app() {
  local want="$1" output="$2" httpfile="$3" seconds="$4" reject_pid="${5:-}" code valid=0 deadline
  deadline=$((SECONDS+seconds))
  while (( SECONDS < deadline )); do
    if code=$(curl --silent --show-error --connect-timeout 1 --max-time 2 --config "$TASK_ROOT/curl-auth.conf" -o "$output" -w '%{http_code}' "$API/applications/as" 2>>"$LOG/status-poll.err"); then :; else code=000; fi
    printf '%s\n' "$code" > "$httpfile"
    if test "$code" = 200 && validate_app_json "$output" "$want" "$reject_pid" > "$output.valid.json" 2>>"$LOG/status-poll.err"; then valid=1; break; fi
    sleep 1
  done
  test "$valid" = 1
}
validate_as_process() {
  python3 - "$1" "$TASK_ROOT" <<'PY'
import pathlib,sys
pid,root=sys.argv[1:]
if not pid.isdigit() or int(pid)<=0: raise SystemExit('FAIL AS PID is not positive')
p=pathlib.Path('/proc')/pid; raw=(p/'stat').read_text(); f=raw[raw.rfind(')')+2:].split(); argv=(p/'cmdline').read_bytes().decode(errors='replace'); env=dict(x.split('=',1) for x in (p/'environ').read_bytes().decode(errors='replace').split('\0') if '=' in x)
expected={'AS_TASK_STORE_DIR':root+'/m12-tasks','AS_SELECTION_STORE_DIR':root+'/m13-selections','HOME':root+'/home','TMPDIR':root+'/tmp','npm_config_cache':root+'/npm-cache','npm_config_offline':'true','npm_config_ignore_scripts':'true'}
if f[0]=='Z' or 'dist/src/main.js' not in argv or any(env.get(k)!=v for k,v in expected.items()) or any(k in env for k in ('HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy')): raise SystemExit('FAIL AS process identity/environment mismatch')
print(f[19])
PY
}
wait_health_for() {
  local pid="$1" body="$2" httpfile="$3" elapsedfile="$4" timeout="${5:-30}"
  local tag attempt=0 code valid=0 deadline started_ms ended_ms listener_before listener_after
  tag="${body##*/}"; started_ms=$(date +%s%3N); deadline=$((SECONDS+timeout))
  while (( SECONDS < deadline )); do
    attempt=$((attempt+1))
    listener_before="$LOG/listener-before-$tag-$attempt.txt"
    listener_after="$LOG/listener-after-$tag-$attempt.txt"
    ss -H -ltnp 'sport = :43873' > "$listener_before"
    case "$(wc -l < "$listener_before")" in
      0) sleep 1; continue;;
      1)
        grep -F '127.0.0.1:43873' "$listener_before" >/dev/null || { printf 'FAIL unexpected AS listener address attempt=%s\n' "$attempt" >&2; return 1; }
        grep -F "pid=$pid," "$listener_before" >/dev/null || { printf 'FAIL unexpected AS listener owner attempt=%s\n' "$attempt" >&2; return 1; }
        ;;
      *) printf 'FAIL unexpected multiple AS listeners attempt=%s\n' "$attempt" >&2; return 1;;
    esac
    if code=$(curl --silent --show-error --connect-timeout 1 --max-time 2 -o "$body" -w '%{http_code}' "$AS_URL/health" 2>>"$body.err"); then :; else code=000; fi
    printf '%s\n' "$code" > "$httpfile"
    if test "$code" = 200 && node - "$body" <<'NODE'
const fs=require('node:fs');let x;try{x=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))}catch{process.exit(1)}
if(x?.status!=='ok')process.exit(1)
NODE
    then
      ss -H -ltnp 'sport = :43873' > "$listener_after"
      test "$(wc -l < "$listener_after")" -eq 1 || { printf 'FAIL AS listener disappeared after health response\n' >&2; return 1; }
      grep -F '127.0.0.1:43873' "$listener_after" >/dev/null || { printf 'FAIL unexpected AS listener address after health response\n' >&2; return 1; }
      grep -F "pid=$pid," "$listener_after" >/dev/null || { printf 'FAIL unexpected AS listener owner after health response\n' >&2; return 1; }
      ended_ms=$(date +%s%3N); printf '%s %s %s\n' "$started_ms" "$ended_ms" "$((ended_ms-started_ms))" > "$elapsedfile"
      valid=1; break
    fi
    sleep 1
  done
  test "$valid" = 1 || { printf 'FAIL AS health did not become HTTP 200/status ok within %ss\n' "$timeout" >&2; return 1; }
}
cleanup_failure() {
  rc=$?
  trap - EXIT
  if test "${LIFECYCLE_ADMITTED:-0}" = 1; then
    if supervisor_identity_ok && listener_owned 43300 "$SUP_PID" && supervisor_identity_ok && task_credentials_ok; then
      code=$(curl --silent --show-error --connect-timeout 2 --max-time 30 --config "$TASK_ROOT/curl-auth.conf" -X POST \
        "$API/applications/as/stop" -o "$LOG/failure-stop.json" -w '%{http_code}' 2>"$LOG/failure-stop.err") || code=000
      printf '%s\n' "$code" > "$LOG/failure-stop.http"
      if test "$code" = 200 && node - "$LOG/failure-stop.json" > "$LOG/failure-stop.valid.json" 2>>"$LOG/failure-stop.err" <<'NODE'
const x=JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8')); const a=x?.application;
if(a?.applicationId!=='as'||a?.version!=='1.0.0'||a?.process?.status!=='STOPPED')process.exit(1);
NODE
      then
        if listener_empty 43873 "$LOG/listener-as-failure-stop.txt"; then printf '%s\n' 'STOPPED_AND_LISTENER_RELEASED; inspect recorded process identity before closure' > "$LOG/cleanup-as-failure.result"; else printf '%s\n' 'INCOMPLETE_LISTENER_INSPECTION' > "$LOG/cleanup-as-failure.result"; fi
      else
        printf '%s\n' 'INCOMPLETE_STOP_RESPONSE' > "$LOG/cleanup-as-failure.result"
      fi
    else
      printf '%s\n' 'SKIPPED_IDENTITY_OR_LISTENER_MISMATCH_NO_STOP_REQUEST' > "$LOG/cleanup-as-failure.result"
    fi
  else
    printf '%s\n' 'NOT_ADMITTED_NO_STOP_REQUEST' > "$LOG/cleanup-as-failure.result"
  fi
  printf 'FAIL reduced lifecycle sequence exit=%s; parent shell remains active; evidence retained in %s\n' "$rc" "$LOG" >&2
  exit "$rc"
}
trap cleanup_failure EXIT

test "$(node --version)" = v22.23.5
test "$(npm --version)" = 10.9.9
printf '%s  %s\n' "$SHA" "$AS_ZIP" | sha256sum --check | tee "$LOG/archive-identity.txt"
task_credentials_ok
supervisor_identity_ok
listener_owned 43300 "$SUP_PID"
listener_empty 43873 "$LOG/listener-as-before-upload.txt"

# Verify API and capture authenticated baseline.
code=$(curl --silent --show-error --connect-timeout 2 --max-time 5 --config "$TASK_ROOT/curl-auth.conf" \
  -o "$LOG/arm-before.json" -w '%{http_code}' "$API/applications")
printf '%s\n' "$code" > "$LOG/arm-before.http"
test "$code" = 200
node -e 'const x=JSON.parse(require("fs").readFileSync(process.argv[1])); if(!Array.isArray(x))process.exit(1); console.log("PASS authenticated ARM API; application_count="+x.length)' "$LOG/arm-before.json"

# Upload invokes ARM's normal npm ci under the task-local offline npm environment.
upload_start=$(date +%s)
code=$(curl --silent --show-error --connect-timeout 2 --max-time 180 --config "$TASK_ROOT/curl-auth.conf" \
  -H 'Content-Type: application/zip' --data-binary "@$AS_ZIP" -o "$LOG/upload.json" -w '%{http_code}' "$API/deployments/upload")
upload_end=$(date +%s); printf '%s\n' "$code" > "$LOG/upload.http"; printf '%s %s\n' "$upload_start" "$upload_end" > "$LOG/upload.epoch"
test "$code" = 201
code=$(curl --silent --show-error --connect-timeout 2 --max-time 10 --config "$TASK_ROOT/curl-auth.conf" \
  -o "$LOG/releases.json" -w '%{http_code}' "$API/applications/as/releases")
printf '%s\n' "$code" > "$LOG/releases.http"; test "$code" = 200
node - "$LOG/upload.json" "$LOG/releases.json" <<'NODE'
const fs=require('node:fs'); const rec=JSON.parse(fs.readFileSync(process.argv[2])).release;
const list=JSON.parse(fs.readFileSync(process.argv[3])); const sha='701cad1caaf73308f1ce8279ada3ea6c6693ac037a93f95481040459990b984d';
const envelope=JSON.parse(fs.readFileSync(process.argv[2]));
if (envelope.alreadyInstalled!==false||rec?.applicationId!=='as'||rec.version!=='1.0.0'||rec.sha256!==sha||!Array.isArray(list)||!list.some(x=>x.applicationId==='as'&&x.version==='1.0.0'&&x.sha256===sha)) process.exit(1);
console.log(JSON.stringify({gate:'D.2.3',result:'PASS',applicationId:rec.applicationId,version:rec.version,sha256:rec.sha256,alreadyInstalled:envelope.alreadyInstalled}));
NODE

# Write config before ordinary activation. API key is read from the protected file and never printed.
CDC_URL=$(cat "$TASK_ROOT/cdc-url")
node --input-type=module - "$TASK_ROOT" "$ARM_ROOT" "$CDC_URL" <<'NODE'
import {readFile,writeFile} from 'node:fs/promises'; import {mkdir} from 'node:fs/promises'; import process from 'node:process';
const [root,arm,cdc]=process.argv.slice(2); const key=(await readFile(root+'/as-api-key','utf8')).trim();
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(cdc)||!/^[0-9a-f]{64}$/.test(key)) process.exit(2);
const dir=arm+'/applications/as'; await mkdir(dir,{recursive:true,mode:0o700});
const environment={PORT:'43873',API_KEY:key,ENABLE_TEST_PEERS:'1',CDC_URL:cdc,CDC_SOCKET_PATH:'/ws',SHUTDOWN_TIMEOUT_MS:'15000',SOCKET_CORS_ORIGIN:'*',AS_TASK_STORE_DIR:root+'/m12-tasks',AS_SELECTION_STORE_DIR:root+'/m13-selections'};
await writeFile(dir+'/application-config.json',JSON.stringify({schemaVersion:1,environment},null,2)+'\n',{mode:0o600});
console.log(JSON.stringify({event:'config_written',port:environment.PORT,CDC_URL:cdc,CDC_SOCKET_PATH:'/ws',taskStore:environment.AS_TASK_STORE_DIR,selectionStore:environment.AS_SELECTION_STORE_DIR,apiKeyPresent:true}));
NODE
chmod 600 "$ARM_ROOT/applications/as/application-config.json"
node - "$ARM_ROOT/applications/as/application-config.json" "$TASK_ROOT" <<'NODE'
const fs=require('node:fs'); const p=JSON.parse(fs.readFileSync(process.argv[2])); const e=p.environment, root=process.argv[3];
if(p.schemaVersion!==1||e.HOST!==undefined||e.PORT!=='43873'||e.AS_TASK_STORE_DIR!==root+'/m12-tasks'||e.AS_SELECTION_STORE_DIR!==root+'/m13-selections'||e.AS_TASK_STORE_DIR===e.AS_SELECTION_STORE_DIR) process.exit(1);
console.log('PASS task-owned config paths are distinct; HOST absent; credential redacted');
NODE
code=$(curl --silent --show-error --connect-timeout 2 --max-time 15 --config "$TASK_ROOT/curl-auth.conf" -H 'Content-Type: application/json' \
  -d '{"version":"1.0.0"}' -o "$LOG/activate.json" -w '%{http_code}' "$API/applications/as/activate")
printf '%s\n' "$code" > "$LOG/activate.http"; test "$code" = 200
node - "$LOG/activate.json" <<'NODE'
const x=JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8')), a=x?.application, p=a?.process;
if(a?.applicationId!=='as'||a?.version!=='1.0.0'||p?.status!=='STOPPED'||p?.port!==43873||a?.readiness!=='NOT_CONFIGURED')process.exit(1)
NODE
printf 'PASS D.2.4 ordinary activation HTTP %s\n' "$code"

# Managed start and health.
start_epoch=$(date +%s)
LIFECYCLE_ADMITTED=1
code=$(curl --silent --show-error --connect-timeout 2 --max-time 30 --config "$TASK_ROOT/curl-auth.conf" -X POST \
  -o "$LOG/start.json" -w '%{http_code}' "$API/applications/as/start")
printf '%s\n' "$code" > "$LOG/start.http"; test "$code" = 200
validate_app_json "$LOG/start.json" RUNNING > "$LOG/start.valid.json"
poll_app RUNNING "$LOG/status-start.json" "$LOG/status-start.http" 30
AS_PID=$(node - "$LOG/status-start.json" <<'NODE'
const a=JSON.parse(require('node:fs').readFileSync(process.argv[2])).application;
if(a.applicationId!=='as'||a.version!=='1.0.0'||a.process.status!=='RUNNING'||a.process.port!==43873||a.readiness!=='NOT_CONFIGURED'||!Number.isInteger(a.process.pid)||a.process.pid<=0)process.exit(1); console.log(a.process.pid);
NODE
)
AS_START=$(validate_as_process "$AS_PID")
printf '%s|%s|dist/src/main.js|AS_TASK_STORE_DIR|%s/m12-tasks\n' "$AS_PID" "$AS_START" "$TASK_ROOT" > "$TASK_ROOT/as-start.identity"
printf '%s %s\n' "$start_epoch" "$(date +%s)" > "$LOG/start.epoch"
wait_health_for "$AS_PID" "$LOG/health-before-restart.json" "$LOG/health-before-restart.http" "$LOG/health-before-restart.elapsed" 30
printf 'PASS D.2.5 managed RUNNING pid=%s readiness=NOT_CONFIGURED port=43873\n' "$AS_PID"

# CDC registration is optional observation only; do not pause for REPL interaction or send business flows.
if test ! -s "$LOG/cdc-registration.json"; then printf '%s\n' '{"registration":"NOT_OBSERVED","reason":"no noninteractive registration evidence collected"}' > "$LOG/cdc-registration.json"; chmod 600 "$LOG/cdc-registration.json"; fi

# Managed restart: poll until the full contract is true and the process PID is new.
restart_epoch=$(date +%s)
code=$(curl --silent --show-error --connect-timeout 2 --max-time 45 --config "$TASK_ROOT/curl-auth.conf" -X POST \
  -o "$LOG/restart.json" -w '%{http_code}' "$API/applications/as/restart")
printf '%s\n' "$code" > "$LOG/restart.http"; test "$code" = 200
validate_app_json "$LOG/restart.json" RUNNING "$AS_PID" > "$LOG/restart.valid.json"
poll_app RUNNING "$LOG/status-restart.json" "$LOG/status-restart.http" 30 "$AS_PID"
NEW_PID=$(node -p "JSON.parse(require('node:fs').readFileSync('$LOG/status-restart.json')).application.process.pid")
NEW_START=$(validate_as_process "$NEW_PID")
printf '%s|%s|dist/src/main.js|AS_TASK_STORE_DIR|%s/m12-tasks\n' "$NEW_PID" "$NEW_START" "$TASK_ROOT" > "$TASK_ROOT/as-restart.identity"
old_termination=$(await_terminated "$AS_PID" "$AS_START" 15)
printf '%s\n' "$old_termination" > "$LOG/as-old-process-termination.txt"
listener_owned 43873 "$NEW_PID" "$LOG/listener-owned-restart.txt"
wait_health_for "$NEW_PID" "$LOG/health-after-restart.json" "$LOG/health-after-restart.http" "$LOG/health-after-restart.elapsed" 30
printf '%s %s\n' "$restart_epoch" "$(date +%s)" > "$LOG/restart.epoch"
printf 'PASS D.2.7 old_pid=%s termination=%s new_pid=%s health=200 readiness=NOT_CONFIGURED; business-record recovery excluded\n' "$AS_PID" "$old_termination" "$NEW_PID"

# Managed stop, process termination, port release, and synthetic fixture comparison.
stop_epoch=$(date +%s)
code=$(curl --silent --show-error --connect-timeout 2 --max-time 30 --config "$TASK_ROOT/curl-auth.conf" -X POST \
  -o "$LOG/stop.json" -w '%{http_code}' "$API/applications/as/stop")
printf '%s\n' "$code" > "$LOG/stop.http"; test "$code" = 200
validate_app_json "$LOG/stop.json" STOPPED > "$LOG/stop.valid.json"
poll_app STOPPED "$LOG/status-stop.json" "$LOG/status-stop.http" 15
new_termination=$(await_terminated "$NEW_PID" "$NEW_START" 15)
printf '%s\n' "$new_termination" > "$LOG/as-new-process-termination.txt"
listener_empty 43873 "$LOG/listener-as-after-stop.txt"
(cd "$TASK_ROOT/legacy" && find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$LOG/legacy-after.sha256"
stat -c '%n|%s|%y|%a' "$TASK_ROOT"/legacy/* > "$LOG/legacy-after.stat"
diff -u "$LOG/legacy-before.sha256" "$LOG/legacy-after.sha256" > "$LOG/legacy-hash.diff"
diff -u "$LOG/legacy-before.stat" "$LOG/legacy-after.stat" > "$LOG/legacy-stat.diff"
printf '%s %s\n' "$stop_epoch" "$(date +%s)" > "$LOG/stop.epoch"
printf 'PASS D.2.8 STOPPED process=%s listener_inspection=SUCCESS_EMPTY legacy_hash_metadata=UNCHANGED (does not establish absence of reads)\n' "$new_termination" > "$LOG/cleanup-as.result"
LIFECYCLE_ADMITTED=0

# Keep Supervisor available until AS evidence is complete; close CDC after this block.
trap - EXIT
D2_CHILD
D2_RC=$?
if test "$D2_RESTORE_E" = 1; then set -e; fi
if test "$D2_RC" -ne 0; then printf 'FAIL D.2 child status=%s; parent shell remains active. Inspect cleanup-as-failure.result; do not retry automatically.\n' "$D2_RC"; else cat "$TASK_ROOT/logs/cleanup-as.result"; fi
```

After this block reaches AS stop, close CDC from the existing Terminal A REPL and then exit it normally. This is a separate cleanup checkpoint; no REPL interaction interrupts the start/restart/stop sequence.

```js
await cdcFixture.close();
console.log('CDC close requested');
```

Verify CDC termination and listener release before Supervisor cleanup. The whole command is an independent child, so inspection failure cannot terminate the parent shell:

```bash
D29_RESTORE_E=0; case $- in *e*) D29_RESTORE_E=1; set +e;; esac
bash --noprofile --norc -euo pipefail -s <<'D29_CHILD'
TASK_ROOT=/home/parker/verification-workspaces/srd-d2-managed.ganYs0
ARM_REPO=/home/parker/Working/Local_localProjects/external-git/base-arm-app
LOG="$TASK_ROOT/logs"
D29_CDC_DONE=0; D29_SUP_DONE=0
process_observation() {
  python3 - "$1" "$2" <<'PY'
import pathlib,sys
pid,expected=sys.argv[1:]
try: raw=(pathlib.Path('/proc')/pid/'stat').read_text()
except FileNotFoundError: print('ABSENT'); raise SystemExit(0)
except PermissionError: print('PERMISSION_DENIED'); raise SystemExit(0)
except OSError as e: print(f'ERROR:{e.errno}:{e.strerror}'); raise SystemExit(0)
try: f=raw[raw.rfind(')')+2:].split(); state=f[0]; actual=f[19]
except (ValueError,IndexError): print('ERROR:malformed_stat'); raise SystemExit(0)
if actual!=expected: print('PID_REUSED')
elif state=='Z': print('ZOMBIE')
else: print('LIVE')
PY
}
await_terminated() {
  local pid="$1" start="$2" label="$3" result deadline
  deadline=$((SECONDS+15))
  while (( SECONDS < deadline )); do
    result=$(process_observation "$pid" "$start")
    case "$result" in
      ABSENT|PID_REUSED) printf '%s\n' "$result" > "$LOG/cleanup-$label-process.txt"; return 0;;
      ZOMBIE) printf '%s\n' "$result" > "$LOG/cleanup-$label-process.txt"; return 1;;
      LIVE) sleep 1;;
      PERMISSION_DENIED|ERROR:*) printf '%s\n' "$result" > "$LOG/cleanup-$label-process.txt"; return 1;;
      *) printf '%s\n' "$result" > "$LOG/cleanup-$label-process.txt"; return 1;;
    esac
  done
  printf '%s\n' TIMEOUT > "$LOG/cleanup-$label-process.txt"; return 1
}
listener_empty() { ss -H -ltnp "sport = :$1" > "$2" && test ! -s "$2"; }
d29_failure() {
  local rc=$?
  trap - EXIT
  if test "$D29_CDC_DONE" = 0; then printf 'INCOMPLETE cleanup child status=%s\n' "$rc" > "$LOG/cleanup-cdc.result"; fi
  if test "$D29_SUP_DONE" = 0; then printf 'INCOMPLETE cleanup child status=%s; no aggregate PASS\n' "$rc" > "$LOG/cleanup-supervisor.result"; fi
  exit "$rc"
}
trap d29_failure EXIT

# CDC was closed in the existing REPL. Never signal it by process name or PID alone.
IFS='|' read -r CDC_PID CDC_START CDC_MARKER CDC_KEY CDC_VALUE CDC_CWD < "$TASK_ROOT/cdc.identity"
test "$CDC_PID" = 1187083; test "$CDC_START" -gt 0; test "$CDC_MARKER" = --import
test "$CDC_KEY" = TASK_ROOT; test "$CDC_VALUE" = "$TASK_ROOT"; test "$CDC_CWD" = /tmp/srd-d1-v.SF63Q4/source
await_terminated "$CDC_PID" "$CDC_START" cdc
CDC_PORT=$(node -p "new URL(require('node:fs').readFileSync('$TASK_ROOT/cdc-url','utf8').trim()).port")
listener_empty "$CDC_PORT" "$LOG/listener-cdc-after-cleanup.txt"
printf '%s\n' 'PASS CDC terminated and listener inspection succeeded/empty' > "$LOG/cleanup-cdc.result"
D29_CDC_DONE=1

# Revalidate all saved/live identity fields and listener owner before SIGTERM.
IFS='|' read -r SUP_PID SUP_START MARKER ENV_KEY ENV_VALUE SUP_CWD < "$TASK_ROOT/supervisor.identity"
python3 - "$SUP_PID" "$SUP_START" "$MARKER" "$ENV_KEY" "$ENV_VALUE" "$SUP_CWD" <<'PY'
import os,pathlib,sys
pid,start,marker,key,value,cwd=sys.argv[1:]; p=pathlib.Path('/proc')/pid
r=(p/'stat').read_text(); f=r[r.rfind(')')+2:].split(); argv=(p/'cmdline').read_bytes().decode(errors='replace'); env=dict(x.split('=',1) for x in (p/'environ').read_bytes().decode(errors='replace').split('\0') if '=' in x)
root='/home/parker/verification-workspaces/srd-d2-managed.ganYs0'; repo='/home/parker/Working/Local_localProjects/external-git/base-arm-app'
expected={'HOME':root+'/home','TMPDIR':root+'/tmp','ARM_MANAGEMENT_TOKEN_FILE':root+'/arm-management-token','ARM_MANAGEMENT_PORT':'43300','DOTENV_CONFIG_PATH':root+'/no-dotenv-file','npm_config_cache':root+'/npm-cache','npm_config_offline':'true','npm_config_ignore_scripts':'true','npm_config_registry':'https://registry.npmjs.com/','npm_config_userconfig':'/dev/null'}
if not pid.isdigit() or int(pid)<=0 or not start.isdigit() or f[0]=='Z' or f[19]!=start or marker!='management-api.ts' or marker not in argv or key!='ARM_DEPLOYMENT_ROOT' or value!=root+'/arm-deployment' or env.get(key)!=value or cwd!=repo or os.path.realpath(os.readlink(p/'cwd'))!=os.path.realpath(cwd) or any(env.get(k)!=v for k,v in expected.items()) or any(k in env for k in ('HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy')): raise SystemExit('FAIL Supervisor identity; no signal sent')
print('PASS Supervisor PID/start/marker/task paths/cwd verified')
PY
ss -H -ltnp 'sport = :43300' > "$LOG/listener-supervisor-before-term.txt"
test "$(wc -l < "$LOG/listener-supervisor-before-term.txt")" -eq 1
grep -F '127.0.0.1:43300' "$LOG/listener-supervisor-before-term.txt" >/dev/null
grep -F "pid=$SUP_PID," "$LOG/listener-supervisor-before-term.txt" >/dev/null
# Recheck immediately before the signal; any mismatch aborts this child before kill runs.
python3 - "$SUP_PID" "$SUP_START" "$MARKER" "$ENV_KEY" "$ENV_VALUE" "$SUP_CWD" <<'PY'
import os,pathlib,sys
pid,start,marker,key,value,cwd=sys.argv[1:]; root='/home/parker/verification-workspaces/srd-d2-managed.ganYs0'
if not pid.isdigit() or int(pid)<=0 or not start.isdigit(): raise SystemExit('FAIL PID/start; no signal')
p=pathlib.Path('/proc')/pid; r=(p/'stat').read_text(); f=r[r.rfind(')')+2:].split(); argv=(p/'cmdline').read_bytes().decode(errors='replace'); env=dict(x.split('=',1) for x in (p/'environ').read_bytes().decode(errors='replace').split('\0') if '=' in x)
expected={'HOME':root+'/home','TMPDIR':root+'/tmp','ARM_MANAGEMENT_TOKEN_FILE':root+'/arm-management-token','ARM_MANAGEMENT_PORT':'43300','DOTENV_CONFIG_PATH':root+'/no-dotenv-file','npm_config_cache':root+'/npm-cache','npm_config_offline':'true','npm_config_ignore_scripts':'true','npm_config_registry':'https://registry.npmjs.com/','npm_config_userconfig':'/dev/null'}
if f[0]=='Z' or f[19]!=start or marker!='management-api.ts' or marker not in argv or key!='ARM_DEPLOYMENT_ROOT' or value!=root+'/arm-deployment' or env.get(key)!=value or cwd!='/home/parker/Working/Local_localProjects/external-git/base-arm-app' or os.path.realpath(os.readlink(p/'cwd'))!=os.path.realpath(cwd) or any(env.get(k)!=v for k,v in expected.items()) or any(k in env for k in ('HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy')): raise SystemExit('FAIL immediate Supervisor identity recheck; no signal')
PY
kill -TERM "$SUP_PID"
await_terminated "$SUP_PID" "$SUP_START" supervisor
listener_empty 43300 "$LOG/listener-supervisor-after-cleanup.txt"
printf '%s\n' 'PASS Supervisor identity-checked termination and listener inspection succeeded/empty' > "$LOG/cleanup-supervisor.result"
D29_SUP_DONE=1
trap - EXIT
D29_CHILD
D29_RC=$?
if test "$D29_RESTORE_E" = 1; then set -e; fi
if test "$D29_RC" -ne 0; then printf 'FAIL cleanup child status=%s; parent shell remains active; no aggregate cleanup PASS.\n' "$D29_RC"; else printf '%s\n' 'PASS D.2.9 independent cleanup outcomes recorded'; fi
```

If the lifecycle child fails, its trap makes a stop request only after lifecycle admission and fresh Supervisor/listener ownership checks. It never prints a cleanup PASS. Preserve all files and inspect `cleanup-as-failure.result`; do not rerun automatically. Process outcomes are distinguished as ABSENT, PID_REUSED, ZOMBIE, LIVE, PERMISSION_DENIED, ERROR, or TIMEOUT. Permission and unexpected errors fail cleanup. Never use process-name/group matching, SIGKILL, `pkill`, `killall`, or sudo. CDC registration is optional and is recorded as NOT_OBSERVED when no noninteractive evidence is available.

## Corrections F01–F13

- **F01:** Replaced conditional `errexit` wrappers with direct, independent `bash -euo pipefail -s` children. The parent temporarily disables/restores its prior `-e` state and captures child status. Failed child assertions stop later mutations and PASS writes.
- **F02:** ARM source (`packages/package-manager/src/deployment-manager.ts`, `packages/adapter-process/src/application-management-api.ts`) and the accepted runbook confirm HTTP 201 returns the `DeploymentReceipt` directly: `{release, alreadyInstalled}`. The assertion checks top-level `alreadyInstalled === false`, nested release identity/version/SHA, and matching installed listing.
- **F03:** Supervisor SIGTERM follows positive PID, saved start time, command marker, task environment, working directory, and listener-owner checks. Identity is checked again immediately before the signal. Any failed check terminates the child before `kill`.
- **F04:** `LIFECYCLE_ADMITTED` stays false until immediately before managed start. Failure cleanup does not stop AS before admission. After admission it revalidates Supervisor identity, loopback listener ownership and protected task credentials before its stop request; otherwise it records a skipped cleanup.
- **F05:** Process termination reports `ABSENT`, `PID_REUSED` (changed start time), `ZOMBIE`, `LIVE`, `PERMISSION_DENIED`, `ERROR`, or `TIMEOUT`. Only `ABSENT` and `PID_REUSED` satisfy original-process termination; zombie, permission, and inspection errors fail.
- **F06:** The malformed CDC identity is copied byte-for-byte to `cdc.identity.malformed.original`. The live process is checked for positive PID, Linux start time, `--import`, task environment and expected cwd; loopback listener ownership is checked separately. Only then is the corrected identity installed.
- **F07:** Bounded polling accepts a state only after HTTP 200 plus valid JSON with `applicationId=as`, version `1.0.0`, port `43873`, readiness `NOT_CONFIGURED`, and the required process state. RUNNING requires a positive PID; STOPPED allows PID omission as documented. Action responses are also validated.
- **F08:** Listener checks require successful `ss`, loopback address and expected AS PID before and after each health request, with a separate retained listener record for each check and the restarted PID after restart. Health requires HTTP 200 and `{status:"ok"}`.
- **F09:** CDC registration is optional. No REPL interaction pauses the lifecycle sequence and no business messages are sent. If no existing noninteractive registration evidence exists, the log records `NOT_OBSERVED`.
- **F10:** AS, CDC and Supervisor cleanup have separate outcome files. Empty listener output counts only after successful `ss`; process identity assertions must succeed before termination is accepted. A failed check cannot write its resource’s cleanup PASS or the aggregate D.2.9 PASS.
- **F11:** Removed the two unintended top-level indentation levels in embedded Python identity-check heredocs.
- **F12:** `validate_app_json()` defaults its optional third PID-rejection argument with `${3:-}`, so two-argument status checks are safe under `set -u`; three-argument restart checks still reject the prior PID.
- **F13:** Health readiness is polled for up to 30 seconds before and after restart. Each attempt requires a successful listener inspection; an empty port is retried, but a listener on the wrong address/PID or multiple listeners fails immediately. Requests are bounded to 1-second connect / 2-second total; only HTTP 200 plus `{status:"ok"}` and a second matching listener check passes. The successful probe writes start/end/elapsed milliseconds to separate `health-before-restart.elapsed` and `health-after-restart.elapsed` files.

## Static verification

- `bash -n`: all 3 fenced Bash command blocks PASS. All embedded Python heredocs compile independently; all embedded JavaScript heredocs and fenced JavaScript snippets pass Node syntax checks.
- `validate_app_json()` passes its two-argument invocation under `set -u`; the three-argument path accepts a different PID and rejects the previous PID.
- Synthetic, non-network health polling: delayed listener/health readiness reaches HTTP 200 and `{status:"ok"}` with expected listener ownership; unexpected listener ownership fails before a health request. The elapsed-duration file is populated.
- Fail-fast, identity-before-signal, malformed API response, non-200 status, parent-shell survival and credential-redaction static checks PASS. No real runtime operation, network request or process signal was executed for these checks.

## Evidence records and post-run acceptance criteria

Inspect task-owned files directly after the host sequence. Required evidence is upload/release JSON+HTTP status and elapsed time; redacted config assertion; activate/start/restart/stop responses and status HTTP codes; AS identities with old/new PID and Linux start times; health bodies/statuses and bounded probe start/end/elapsed milliseconds before and after restart; CDC registration status; listener ownership/release records; legacy before/after hash+stat diffs; and independent `cleanup-as.result` (or `cleanup-as-failure.result`), `cleanup-cdc.result`, and `cleanup-supervisor.result`. The reduced gates pass only where those files and identity checks support PASS. Record lifecycle durations from the corresponding `.epoch` pairs. Never infer success from commands being present or run, and do not include credential contents.

| Gate | Current result | Post-run acceptance requirement |
|---|---|---|
| D.2.1 | **PARTIAL** | Host confirms current owned listeners and environment; accepted archive digest, toolchain and protected task data remain valid. |
| D.2.2 | **BLOCKED** | Valid current Supervisor identity/listener and authenticated API 200. |
| D.2.3 | **NOT RUN** | Upload/release assertions establish `as@1.0.0`, exact SHA and offline install success. |
| D.2.4 | **NOT RUN** | Config is task-owned, protected, loopback CDC URL, distinct absolute storage paths; ordinary activation succeeds. |
| D.2.5 | **NOT RUN** | ARM reports RUNNING on 43873, readiness `NOT_CONFIGURED`; `/health` returns 200 `{status:"ok"}`. CDC registration is recorded only if observed. |
| D.2.6 | **SCOPE_EXCLUDED** | No managed business-flow execution. Reference SRD.3.C only for standalone flows. |
| D.2.7 | **NOT RUN; recovery SCOPE_EXCLUDED** | ARM restart succeeds; old process terminates, new PID/start identity differs, readiness remains `NOT_CONFIGURED`, health returns 200. No snapshot/business-record recovery claim. |
| D.2.8 | **NOT RUN** | ARM stop reports STOPPED; child and port terminate/release; fixture hashes and metadata compare equal. This does not prove no reads. |
| D.2.9 | **PASS (bounded)** | Accepted host inspection verified the recorded CDC/Supervisor PIDs absent and successful empty listener results on all three task ports. No host-wide absence is claimed. |

## Limitations and stop point

- No host-only deployment/lifecycle operations were executed by Codex. No install, activation, managed start/restart/stop, or synthetic after-comparison is claimed. Cleanup for the bounded recorded resources is accepted from Human Operator evidence.
- Current process state beyond the two historical PIDs and three inspected ports, listener ownership during a managed lifecycle, HTTP response timing, CDC registration, lifecycle durations, and AS process identities remain unverified.
- M12/M13 managed business flows and business-record recovery are explicitly excluded by SRD.3.D-D02 Option B. They are not PASS gates in this reduced verification.
- No external network, network rules, privilege elevation, production code, deployed state, or persistent application data was accessed or changed. No credentials were disclosed. SRD.3 closure is complete with limitations; stop before SRD.5 pending Human Reviewer acceptance of SRD.4.

## SRD.3.D-D03 closure ledger update

Decision SRD.3.D-D03 Option B is accepted: defer the remaining ARM-managed runtime gates to the independent [ARM-managed AS Deployment Verification backlog item](docs/upcomming-features/ARM_MANAGED_AS_DEPLOYMENT_VERIFICATION.md). It preserves D-D02 and does not convert any runtime result.

Human Operator cleanup evidence is accepted for the recorded resources. CDC PID 1187083 and Supervisor PID 1189828 each returned no process row (`ps` exit 1); successful listener inspection (`ss` exit 0) returned empty output for ports 37617, 43300 and 43873. The exact retained evidence is `logs/cleanup-host-inspection.log` under the current task root. Outcomes: **CDC CLEAN for recorded PID/listener**, **Supervisor CLEAN for recorded PID/listener**, **AS listener released for intended port; no AS PID was recorded**. The malformed CDC identity record remains historical evidence and was not used for signaling or repaired; no termination was needed. These checks do not establish host-wide process absence. D.2.9 is **PASS for bounded resource cleanup**. All other D.2 gate outcomes remain unchanged. SRD.3.D.2 is CLOSED WITH LIMITATIONS / VERIFICATION DEFERRED; SRD.3 is COMPLETED WITH LIMITATIONS. Production readiness remains NOT ESTABLISHED.

This report's gate table is the current SRD.3.D.2 verification ledger; there is no separately named SRD verification-ledger file in the repository. Historical gate outcomes above are preserved. The task-level closure report records the same bounded cleanup result and conditional next steps.
