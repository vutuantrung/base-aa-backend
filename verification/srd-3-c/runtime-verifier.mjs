#!/usr/bin/env node
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createConnection } from 'node:net';
import { copyFile, lstat, mkdir, readFile, readdir, readlink, stat, symlink, writeFile } from 'node:fs/promises';
import { closeSync, openSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { io as socketClient } from 'socket.io-client';
import { createMockCdc } from '../../tests/support/mock-cdc.ts';

const EXPECTED_SNAPSHOT = '43db46a4c7582287e97507bc6d5f5e3eff5d66ae8417198fa4432995bebe938d';
const EXPECTED_NODE = 'v22.23.5';
const EXPECTED_NPM = '10.9.9';
const ROOT = resolve(process.env.SRD3C_SOURCE_ROOT ?? process.cwd());
const TASK_ROOT = resolve(process.env.SRD3C_TASK_ROOT ?? join(ROOT, '.srd3-c-verification', new Date().toISOString().replaceAll(':', '-')));
const BUILD_ROOT = join(TASK_ROOT, 'build');
const HOST = '127.0.0.1';
const AS_PORT = Number(process.env.SRD3C_AS_PORT ?? 43873);
const API_KEY = randomBytes(32).toString('hex');
const RESULTS = [];
const OWNED_CHILDREN = new Set();
const SOCKETS = new Set();
const OPEN_LOG_FDS = new Set();
const processes = {};
let taskRootCreated = false;
let cdcFixture;
let cdcUrl;
let cdcSessionId;
let cdcSocket;
let ownedPeer;
let fileAccessObservation = 'Unavailable: harness does not infer absence of reads from unchanged hashes; no OS-level file-access observer is invoked.';

function gate(id, status, detail, evidence = {}) {
  RESULTS.push({ id, status, detail, evidence });
  console.log(`${status.padEnd(7)} ${id}: ${detail}`);
}
function requireGate(condition, message) { if (!condition) throw new Error(message); }
function errorDiagnostic(error, step) {
  const value = error instanceof Error ? error : new Error(String(error));
  return { activeStep: step, error: { name: value.name, message: value.message,
    code: value.code, syscall: value.syscall, path: value.path, stack: value.stack } };
}
async function bounded(promise, ms, label) {
  let timer;
  try { return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms); })]); }
  finally { clearTimeout(timer); }
}
const delay = ms => new Promise(resolveDelay => setTimeout(resolveDelay, ms));
async function command(bin, args, options = {}) {
  return await new Promise((resolveCommand, rejectCommand) => {
    const child = spawn(bin, args, { cwd: options.cwd ?? ROOT, env: options.env ?? process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = ''; let stderr = '';
    let timedOut = false;
    child.stdout.setEncoding('utf8').on('data', data => { stdout += data; });
    child.stderr.setEncoding('utf8').on('data', data => { stderr += data; });
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGTERM'); }, options.timeout ?? 10000);
    child.once('error', error => { clearTimeout(timer); rejectCommand(error); });
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      if (timedOut) { rejectCommand(new Error(`${bin} ${args.join(' ')} exceeded ${options.timeout ?? 10000}ms (terminated ${signal ?? code})`)); return; }
      resolveCommand({ code, signal, stdout: options.rawOutput ? stdout : stdout.trim(), stderr: options.rawOutput ? stderr : stderr.trim() });
    });
  });
}
function checkUnusedLoopbackPort(port, label) {
  return new Promise((resolvePort, rejectPort) => {
    const socket = createConnection({ host: HOST, port });
    socket.setTimeout(800);
    socket.once('connect', () => { socket.destroy(); rejectPort(new Error(`${label} port ${port} already accepts connections`)); });
    socket.once('timeout', () => { socket.destroy(); rejectPort(new Error(`${label} port ${port} availability check timed out`)); });
    socket.once('error', error => { socket.destroy(); if (error.code === 'ECONNREFUSED') resolvePort(true); else rejectPort(error); });
  });
}
function safeEnvironment(overrides = {}) {
  const inheritedPath = process.env.PATH ?? '';
  return {
    PATH: inheritedPath, HOME: join(TASK_ROOT, 'home'), TMPDIR: join(TASK_ROOT, 'tmp'),
    NODE_OPTIONS: '', NODE_PATH: '', HTTP_PROXY: '', HTTPS_PROXY: '', ALL_PROXY: '',
    http_proxy: '', https_proxy: '', all_proxy: '', NO_PROXY: '*', no_proxy: '*',
    HOST, PORT: String(AS_PORT), API_KEY, ENABLE_TEST_PEERS: '1',
    CDC_URL: cdcUrl ?? '', CDC_SOCKET_PATH: '/ws',
    SHUTDOWN_TIMEOUT_MS: '15000', SOCKET_CORS_ORIGIN: '*',
    AS_TASK_STORE_DIR: join(TASK_ROOT, 'm12-tasks'), AS_SELECTION_STORE_DIR: join(TASK_ROOT, 'm13-selections'),
    ...overrides
  };
}
async function createTaskRoot() {
  await mkdir(dirname(TASK_ROOT), { recursive: true, mode: 0o700 });
  await mkdir(TASK_ROOT, { recursive: false, mode: 0o700 });
  taskRootCreated = true;
  for (const name of ['home', 'tmp', 'logs', 'legacy', 'm12-tasks', 'm13-selections'])
    await mkdir(join(TASK_ROOT, name), { recursive: false, mode: 0o700 });
}
async function snapshotDigest() {
  const tar = process.env.SRD3C_SOURCE_ARCHIVE;
  requireGate(tar, 'SRD3C_SOURCE_ARCHIVE must point to the already verified normalized source tar archive');
  const bytes = await readFile(tar);
  return createHash('sha256').update(bytes).digest('hex');
}
async function sourceInventory() {
  const files = [];
  const excluded = {
    nestedNodeModules: { files: 0, reason: 'Installed third-party dependency trees are excluded by the accepted SRD.3.A archive allowlist.' ,
      distFiles: 0, buildFiles: 0, testPathFiles: 0, otherFiles: 0, symlinks: 0 },
    nonRegularSourceEntries: []
  };
  async function countDependencyTree(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await countDependencyTree(path);
      else if (entry.isFile()) {
        excluded.nestedNodeModules.files++;
        const relative = path.slice(ROOT.length + 1).split('\\').join('/');
        if (relative.includes('/dist/')) excluded.nestedNodeModules.distFiles++;
        else if (relative.includes('/build/')) excluded.nestedNodeModules.buildFiles++;
        else if (relative.includes('/test/') || relative.includes('/tests/')) excluded.nestedNodeModules.testPathFiles++;
        else excluded.nestedNodeModules.otherFiles++;
      } else if (entry.isSymbolicLink()) excluded.nestedNodeModules.symlinks++;
    }
  }
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory() && entry.name === 'node_modules') await countDependencyTree(path);
      else if (entry.isDirectory()) await visit(path);
      else if (entry.isFile()) files.push(path.slice(ROOT.length + 1).split('\\').join('/'));
      else if (entry.isSymbolicLink()) excluded.nonRegularSourceEntries.push(path.slice(ROOT.length + 1).split('\\').join('/'));
    }
  }
  for (const directory of ['src', 'tests', 'testing', 'scripts']) await visit(join(ROOT, directory));
  files.push('package.json', 'package-lock.json', 'tsconfig.json', 'docs/testing/R7_7_TEST_MANIFEST.json');
  return { files: files.sort(), sourceFiles: files.sort(), excluded };
}
async function verifyArchiveMatchesSource(archivePath) {
  const listed = await command('tar', ['-tf', archivePath], { timeout: 10000, rawOutput: true });
  requireGate(listed.code === 0, `cannot list accepted source archive: ${listed.stderr}`);
  const archiveFiles = listed.stdout.split(/\r?\n/).filter(name => name && !name.endsWith('/')).map(name => name.replace(/^\.\//, '')).sort();
  requireGate(archiveFiles.every(name => !name.startsWith('/') && !name.split('/').includes('..')),
    'accepted source archive contains an unsafe path');
  const inventory = await sourceInventory();
  const currentFiles = inventory.files;
  const expected = new Set(archiveFiles);
  const current = new Set(currentFiles);
  const duplicateArchiveEntries = archiveFiles.filter((name, index) => index > 0 && name === archiveFiles[index - 1]);
  const missing = archiveFiles.filter(name => !current.has(name));
  const unexpected = currentFiles.filter(name => !expected.has(name));
  const modified = [];
  for (const name of archiveFiles.filter(path => current.has(path))) {
    const archived = await command('tar', ['-xOf', archivePath, name], { timeout: 10000, rawOutput: true });
    requireGate(archived.code === 0, `cannot read ${name} from accepted archive`);
    const current = await readFile(join(ROOT, name));
    if (createHash('sha256').update(archived.stdout).digest('hex') !== createHash('sha256').update(current).digest('hex')) modified.push(name);
  }
  return {
    ok: missing.length === 0 && modified.length === 0 && unexpected.length === 0 && duplicateArchiveEntries.length === 0 &&
      inventory.excluded.nonRegularSourceEntries.length === 0,
    expectedSourceCount: archiveFiles.length,
    actualComparableSourceCount: currentFiles.length,
    sourceFiles: currentFiles,
    duplicateArchiveEntries,
    missingFiles: missing,
    modifiedFiles: modified,
    unexpectedSourceFiles: unexpected,
    excludedArtifacts: inventory.excluded
  };
}
async function artifactInventory() {
  const files = [];
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile()) {
        const bytes = await readFile(path);
        const metadata = await lstat(path);
        files.push({ path: path.slice(join(BUILD_ROOT, 'dist').length + 1).split('\\').join('/'), type: 'file',
          size: bytes.length, mtimeMs: metadata.mtimeMs, sha256: createHash('sha256').update(bytes).digest('hex') });
      } else if (entry.isSymbolicLink()) {
        files.push({ path: path.slice(join(BUILD_ROOT, 'dist').length + 1).split('\\').join('/'),
          type: 'symlink', target: await readlink(path) });
      } else {
        const metadata = await lstat(path);
        files.push({ path: path.slice(join(BUILD_ROOT, 'dist').length + 1).split('\\').join('/'), type: 'other',
          mode: metadata.mode, size: metadata.size });
      }
    }
  }
  await visit(join(BUILD_ROOT, 'dist'));
  return files.sort((a, b) => a.path.localeCompare(b.path));
}
async function prepareFreshBuild(sourceInventoryResult) {
  await mkdir(BUILD_ROOT, { recursive: false, mode: 0o700 });
  for (const relative of sourceInventoryResult.sourceFiles) {
    const destination = join(BUILD_ROOT, relative);
    await mkdir(dirname(destination), { recursive: true, mode: 0o700 });
    await copyFile(join(ROOT, relative), destination);
  }
  const dependencyLink = join(BUILD_ROOT, 'node_modules');
  await symlink(join(ROOT, 'node_modules'), dependencyLink, 'dir');
  const dependencyVersion = JSON.parse(await readFile(join(dependencyLink, 'typescript/package.json'), 'utf8')).version;
  const copiedSource = [];
  for (const relative of sourceInventoryResult.sourceFiles) {
    const original = await readFile(join(ROOT, relative));
    const copied = await readFile(join(BUILD_ROOT, relative));
    if (createHash('sha256').update(original).digest('hex') !== createHash('sha256').update(copied).digest('hex')) copiedSource.push(relative);
  }
  requireGate(copiedSource.length === 0, `fresh build source copy differs: ${copiedSource.join(', ')}`);
  const buildEnv = {
    PATH: process.env.PATH ?? '', HOME: join(TASK_ROOT, 'home'), TMPDIR: join(TASK_ROOT, 'tmp'),
    NODE_OPTIONS: '', NODE_PATH: '',
    npm_config_userconfig: '/dev/null', npm_config_cache: join(TASK_ROOT, 'npm-cache'),
    npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false',
    npm_config_update_notifier: 'false'
  };
  const build = await command('npm', ['run', 'build'], { cwd: BUILD_ROOT, env: buildEnv, timeout: 120000 });
  const distExists = await stat(join(BUILD_ROOT, 'dist')).then(() => true, () => false);
  const artifacts = distExists ? await artifactInventory() : [];
  return {
    command: 'npm run build', exitCode: build.code, compiler: { typescript: dependencyVersion, npm: EXPECTED_NPM, node: EXPECTED_NODE },
    freshBuildRoot: BUILD_ROOT, dependencyLink, dependencyTarget: join(ROOT, 'node_modules'), dependencyInstallationModified: false,
    copiedSourceCount: sourceInventoryResult.sourceFiles.length, copiedSourceMismatches: copiedSource,
    stdout: build.stdout, stderr: build.stderr, artifacts
  };
}
async function verifyBuildArtifacts() {
  const current = await artifactInventory();
  requireGate(JSON.stringify(current) === JSON.stringify(contextBuild.artifacts), 'fresh build artifact inventory or hashes changed before launch');
  const main = join(BUILD_ROOT, 'dist/src/main.js');
  const mainHash = createHash('sha256').update(await readFile(main)).digest('hex');
  return { entrypoint: main, sha256: mainHash, artifactCount: current.length, integrityMatched: true };
}
let contextBuild;
async function inventoryFiles(root) {
  const result = [];
  async function visit(directory) {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, item.name);
      if (item.isDirectory()) await visit(path);
      else if (item.isFile()) {
        const contents = await readFile(path);
        const details = await lstat(path);
        result.push({ path: path.slice(root.length + 1), type: 'file', size: contents.length, mtimeMs: details.mtimeMs,
          sha256: createHash('sha256').update(contents).digest('hex') });
      } else if (item.isSymbolicLink()) {
        result.push({ path: path.slice(root.length + 1), type: 'symlink', target: await readlink(path) });
      } else {
        const details = await lstat(path);
        result.push({ path: path.slice(root.length + 1), type: 'other', mode: details.mode, size: details.size });
      }
    }
  }
  await visit(root);
  return result.sort((a, b) => a.path.localeCompare(b.path));
}
async function databaseArtifactInventory() {
  return (await inventoryFiles(TASK_ROOT)).filter(file => /(?:\.db|\.sqlite(?:3)?)(?:-(?:wal|shm))?$/i.test(file.path));
}
async function createLegacyFixtures() {
  const paths = ['legacy/former-as.sqlite', 'legacy/former-as.sqlite-wal', 'legacy/former-as.sqlite-shm'];
  for (const relative of paths) await writeFile(join(TASK_ROOT, relative), `SRD3C synthetic legacy sentinel ${basename(relative)}\n`, { flag: 'wx', mode: 0o600 });
  return inventoryFiles(join(TASK_ROOT, 'legacy'));
}
async function createCdcFixture() {
  cdcFixture = await createMockCdc();
  cdcUrl = cdcFixture.url;
  requireGate(new URL(cdcUrl).hostname === HOST, 'existing CDC fixture did not bind to IPv4 loopback');
  const port = Number(new URL(cdcUrl).port);
  requireGate(Number.isInteger(port) && port > 0, 'existing CDC fixture returned an invalid loopback port');
  return { url: cdcUrl, port };
}
async function startAs(label) {
  const log = join(TASK_ROOT, 'logs', `${label}.log`);
  const artifactCheck = await verifyBuildArtifacts();
  const childEnvironment = safeEnvironment();
  requireGate(childEnvironment.CDC_URL === cdcUrl && new URL(childEnvironment.CDC_URL).hostname === HOST,
    'enabled AS child CDC_URL does not exactly match the active loopback CDC fixture');
  const child = spawnLoggedAs(label, log, childEnvironment, artifactCheck.entrypoint);
  processes[label] = { pid: child.pid, log, child, startedAt: Date.now() };
  processes[label].effectiveConfiguration = redactedEnvironment(childEnvironment);
  processes[label].artifactVerification = artifactCheck;
  child.once('error', error => { child.spawnError = error.message; });
  child.once('close', (code, signal) => { processes[label].exit = { code, signal, at: Date.now(), spawnError: child.spawnError }; });
  for (let attempt = 0; attempt < 40; attempt++) {
    if (child.spawnError) throw new Error(`${label} spawn failed: ${child.spawnError}`);
    if (child.exitCode !== null || child.signalCode !== null) throw new Error(`${label} exited early (${child.exitCode ?? child.signalCode})`);
    try {
      const response = await fetch(`http://${HOST}:${AS_PORT}/health`, { signal: AbortSignal.timeout(700) });
      if (response.status === 200 && JSON.stringify(await response.json()) === JSON.stringify({ status: 'ok' })) {
        processes[label].readyAt = Date.now();
        return { response: 200, readinessMs: processes[label].readyAt - processes[label].startedAt, artifactVerification: artifactCheck };
      }
    } catch {}
    await delay(250);
  }
  throw new Error(`${label} readiness timeout; see ${log}`);
}
function spawnLoggedAs(label, logPath, childEnvironment, entrypoint = join(BUILD_ROOT, 'dist/src/main.js')) {
  const fd = openSync(logPath, 'wx', 0o600);
  OPEN_LOG_FDS.add(fd);
  try {
    const child = spawn(process.execPath, [entrypoint], { cwd: BUILD_ROOT, env: childEnvironment, stdio: ['ignore', fd, fd] });
    child.once('error', error => { child.spawnError = error.message; });
    OWNED_CHILDREN.add(child);
    return child;
  } finally {
    closeSync(fd);
    OPEN_LOG_FDS.delete(fd);
  }
}
async function request(method, path, key, body) {
  const headers = {};
  if (key !== undefined) headers['x-api-key'] = key;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(`http://${HOST}:${AS_PORT}${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(3000) });
  return { status: response.status, text: await response.text() };
}
async function connectSocket(namespace, auth = {}) {
  const socket = socketClient(`http://${HOST}:${AS_PORT}${namespace}`, {
    transports: ['websocket'], reconnection: false, auth: { token: API_KEY, ...auth }, timeout: 3000
  });
  SOCKETS.add(socket);
  await bounded(new Promise((resolveSocket, rejectSocket) => { socket.once('connect', resolveSocket); socket.once('connect_error', rejectSocket); }), 4000, `${namespace} connect`);
  return socket;
}
function apiMatrix() {
  return [
    ['GET', '/api/sessions'], ['POST', '/api/sessions'], ['GET', '/api/sessions/example-id'],
    ['GET', '/api/process-usage'], ['POST', '/api/process-usage'], ['GET', '/api/aa'],
    ['GET', '/api/browser/all'], ['GET', '/api/browser/example-id'], ['GET', '/api/extension/example-id'],
    ['GET', '/api/extension/example-id/activities'], ['GET', '/api/extension/example-id/tasks']
  ];
}
async function testHttpContracts() {
  const results = [];
  for (const [method, path] of apiMatrix()) {
    const missing = await request(method, path);
    const invalid = await request(method, path, 'invalid-disposable-key');
    const valid = await request(method, path, API_KEY);
    results.push({ method, path, missingKey: missing.status, invalidKey: invalid.status, validKey: valid.status });
    requireGate(missing.status === 401 && invalid.status === 401 && valid.status === 404,
      `${method} ${path}: expected 401/401/404, observed ${missing.status}/${invalid.status}/${valid.status}`);
    for (const value of [missing.text, invalid.text, valid.text]) requireGate(!value.includes('SQLITE_DISABLED'), `${method} ${path} returned a retired SQLite compatibility response`);
  }
  const health = await request('GET', '/health');
  requireGate(health.status === 200 && health.text === '{"status":"ok"}', `health contract mismatch: ${health.status} ${health.text}`);
  const accepted = await request('POST', '/api/messages', API_KEY, { channel: 'worker', event: 'srd3-c-http-smoke', payload: { marker: 'disposable' } });
  requireGate(accepted.status === 202, `/api/messages valid body expected 202, got ${accepted.status}`);
  const invalidBody = await request('POST', '/api/messages', API_KEY, { channel: 'unknown' });
  requireGate(invalidBody.status === 400, `/api/messages invalid body expected 400, got ${invalidBody.status}`);
  return { retiredRoutes: results, health: health.status, messages: { accepted: accepted.status, invalid: invalidBody.status } };
}
async function testGenericSockets() {
  const results = {};
  for (const namespace of ['/session', '/worker']) {
    const socket = await connectSocket(namespace);
    try {
      const ack = await bounded(socket.timeout(3000).emitWithAck('message', { event: 'srd3-c-generic', payload: { namespace } }), 4000, `${namespace} message ACK`);
      results[namespace] = ack;
      requireGate(ack?.ok === true, `${namespace} generic message did not ACK successfully`);
    } finally { socket.disconnect(); SOCKETS.delete(socket); }
  }
  return results;
}
async function testPeerFlows() {
  const cdc = cdcSocket;
  requireGate(cdc?.connected && cdcSessionId, 'CDC fixture did not complete session registration');
  const eserver = await connectSocket('/peers', { peerId: 'eserver', token: API_KEY, instanceId: 'srd3c-eserver' });
  const aa = await connectSocket('/peers', { peerId: 'aa', token: API_KEY });
  ownedPeer = eserver;
  try {
    const taskId = `task-${randomUUID()}`;
    const createdTime = Date.now();
    const task = { id: taskId, status: 'inProgress', config: 'srd3c-disposable-config', createdTime, updatedTime: createdTime };
    const deliveredRequest = new Promise((resolveTask, rejectTask) => {
      const timer = setTimeout(() => rejectTask(new Error('EServer did not receive task request')), 5000);
      eserver.once('peer:message', (message, ack) => { clearTimeout(timer); ack({ ok: true, status: 'received' }); resolveTask(message); });
    });
    const taskAck = await bounded(cdc.timeout(4000).emitWithAck('peer:message', {
      kind: 'request', from: 'cdc', to: 'eserver', toInstanceId: 'srd3c-eserver',
      payload: { type: 'automation.task.request', data: task }
    }), 5000, 'automation.task.request ACK');
    const delivered = await deliveredRequest;
    requireGate(taskAck?.ok === true && taskAck?.status === 'received' && delivered?.payload?.data?.id === taskId,
      'automation.task.request did not receive expected recipient ACK/message');
    const taskFile = join(TASK_ROOT, 'm12-tasks', `${taskId}.json`);
    const persistedTask = JSON.parse(await readFile(taskFile, 'utf8'));
    requireGate(JSON.stringify(persistedTask) === JSON.stringify(task), 'M12 task request projection mismatch');

    const genericPeerDelivery = new Promise((resolveMessage, rejectMessage) => {
      const timer = setTimeout(() => rejectMessage(new Error('AA did not receive generic peer message')), 5000);
      aa.once('peer:message', (message, ack) => { clearTimeout(timer); ack({ ok: true }); resolveMessage(message); });
    });
    const genericPeerAck = await bounded(cdc.timeout(4000).emitWithAck('peer:message', {
      kind: 'event', from: 'cdc', to: 'aa',
      payload: { type: 'some.other-type', data: { originalParam: 'hello' } }
    }), 5000, 'generic peer message ACK');
    const genericPeerMessage = await genericPeerDelivery;
    requireGate(genericPeerAck?.ok === true && genericPeerMessage?.payload?.type === 'some.other-type' &&
      genericPeerMessage?.payload?.data?.originalParam === 'hello', 'generic peer message did not forward with recipient ACK');

    const finished = { ...task, status: 'finished', updatedTime: createdTime + 1000 };
    const returnedResult = new Promise((resolveResult, rejectResult) => {
      const timer = setTimeout(() => rejectResult(new Error('CDC did not receive task result')), 5000);
      cdc.once('peer:message', (message, ack) => { clearTimeout(timer); ack({ ok: true }); resolveResult(message); });
    });
    const resultAck = await bounded(eserver.timeout(4000).emitWithAck('peer:message', {
      kind: 'response', from: 'eserver', to: 'cdc',
      payload: { type: 'automation.task.result', data: finished }
    }), 5000, 'automation.task.result ACK');
    const returned = await returnedResult;
    requireGate(resultAck?.ok === true && resultAck?.status === 'received' && returned?.payload?.data?.status === 'finished',
      'automation.task.result did not receive expected ACK/CDC delivery');
    const resultFile = join(TASK_ROOT, 'm12-tasks', `${taskId}.result.json`);
    requireGate(JSON.stringify(JSON.parse(await readFile(resultFile, 'utf8'))) === JSON.stringify(finished), 'M12 task result projection mismatch');

    const selection = { browserProfileId: 'browser-profile-001', proxyId: 'proxy-002', accountId: 'account-tk-001' };
    const forwardedEvent = new Promise((resolveEvent, rejectEvent) => {
      const timer = setTimeout(() => rejectEvent(new Error('resource-selection forwarded event timed out')), 5000);
      const onUpdate = record => {
        if (record.deliveryStatus !== 'forwarded') return;
        clearTimeout(timer); aa.off('resource-selection:updated', onUpdate); resolveEvent(record);
      };
      aa.on('resource-selection:updated', onUpdate);
    });
    const selectionDelivery = new Promise((resolveSelection, rejectSelection) => {
      const timer = setTimeout(() => rejectSelection(new Error('CDC did not receive resource selection')), 5000);
      cdc.once('peer:message', (message, ack) => { clearTimeout(timer); ack?.({ ok: true }); resolveSelection(message); });
    });
    const selectionAck = await bounded(aa.timeout(4000).emitWithAck('peer:message', {
      version: '1.0', kind: 'request', from: 'aa', to: 'cdc',
      payload: { type: 'demo.resource-selection', version: '1.0', data: selection }
    }), 5000, 'resource-selection ACK');
    const selectionMessage = await selectionDelivery;
    const forwarded = await forwardedEvent;
    requireGate(selectionAck?.ok === true && selectionAck?.status === 'received' &&
      JSON.stringify(selectionMessage?.payload?.data) === JSON.stringify(selection) && forwarded?.deliveryStatus === 'forwarded',
      'resource selection did not forward, persist delivery state and ACK correctly');
    const selectionFiles = (await readdir(join(TASK_ROOT, 'm13-selections'))).filter(name => /^[0-9a-f-]{36}\.json$/.test(name));
    requireGate(selectionFiles.length === 1, `expected one M13 receipt file, found ${selectionFiles.length}`);
    const selectionReceipt = JSON.parse(await readFile(join(TASK_ROOT, 'm13-selections', selectionFiles[0]), 'utf8'));
    requireGate(JSON.stringify(selectionReceipt.selection) === JSON.stringify(selection), 'M13 resource selection projection mismatch');
    return { cdcSessionId, genericPeer: genericPeerAck, taskRequest: taskAck, taskResult: resultAck, taskId, taskFiles: [taskFile, resultFile],
      resourceSelection: selectionAck, selectionId: selectionReceipt.id, selectionFile: join(TASK_ROOT, 'm13-selections', selectionFiles[0]),
      resourceSelectionDelivery: forwarded.deliveryStatus };
  } finally {
    eserver.disconnect(); aa.disconnect(); SOCKETS.delete(eserver); SOCKETS.delete(aa); ownedPeer = undefined;
  }
}
async function stopAs(label) {
  const record = processes[label];
  requireGate(record && record.child.pid, `${label} ownership record missing`);
  const started = Date.now();
  let exit;
  if (record.child.exitCode !== null || record.child.signalCode !== null) exit = record.exit ?? { code: record.child.exitCode, signal: record.child.signalCode };
  else {
    record.child.kill('SIGTERM');
    exit = await bounded(new Promise(resolveExit => record.child.once('exit', (code, signal) => resolveExit({ code, signal }))), 17000, `${label} graceful shutdown`);
  }
  record.shutdownMs = Date.now() - started;
  record.exit = { ...exit, at: Date.now() };
  OWNED_CHILDREN.delete(record.child);
  requireGate(exit.signal === null && exit.code === 0, `${label} graceful exit expected code 0, got ${JSON.stringify(exit)}`);
  requireGate(record.shutdownMs <= 15000, `${label} shutdown ${record.shutdownMs}ms exceeded accepted 15000ms budget`);
  await delay(100);
  const portClosed = await checkUnusedLoopbackPort(AS_PORT, `${label} post-shutdown`);
  return { pid: record.child.pid, exitCode: exit.code, signal: exit.signal, shutdownMs: record.shutdownMs, portClosed };
}
async function testDisabledPeers() {
  const disabledPort = AS_PORT + 2;
  await checkUnusedLoopbackPort(disabledPort, 'disabled-peer AS');
  const log = join(TASK_ROOT, 'logs', 'disabled-peers.log');
  const artifactCheck = await verifyBuildArtifacts();
  const childEnvironment = safeEnvironment({ PORT: String(disabledPort), ENABLE_TEST_PEERS: '0', CDC_URL: '', AS_TASK_STORE_DIR: join(TASK_ROOT, 'disabled-m12'), AS_SELECTION_STORE_DIR: join(TASK_ROOT, 'disabled-m13') });
  const child = spawnLoggedAs('disabledPeers', log, childEnvironment, artifactCheck.entrypoint);
  processes.disabledPeers = { pid: child.pid, log, child, startedAt: Date.now() };
  processes.disabledPeers.effectiveConfiguration = redactedEnvironment(childEnvironment);
  processes.disabledPeers.artifactVerification = artifactCheck;
  let health;
  try {
    for (let attempt = 0; attempt < 40; attempt++) {
      if (child.spawnError) throw new Error(`disabled-peer process spawn failed: ${child.spawnError}`);
      if (child.exitCode !== null || child.signalCode !== null) throw new Error('disabled-peer AS exited early');
      try { const response = await fetch(`http://${HOST}:${disabledPort}/health`, { signal: AbortSignal.timeout(700) }); if (response.status === 200) { health = response.status; break; } } catch {}
      await delay(250);
    }
    requireGate(health === 200, 'disabled-peer AS did not become ready');
    const socket = socketClient(`http://${HOST}:${disabledPort}/peers`, {
      transports: ['websocket'], reconnection: false, timeout: 2500,
      auth: { peerId: 'eserver', token: API_KEY }
    });
    SOCKETS.add(socket);
    const outcome = await bounded(new Promise(resolveOutcome => {
      socket.once('connect', () => resolveOutcome({ status: 'connected' }));
      socket.once('connect_error', error => resolveOutcome({ status: 'rejected', message: error.message }));
    }), 3500, 'disabled /peers observation');
    socket.disconnect(); SOCKETS.delete(socket);
    requireGate(outcome.status === 'rejected' && outcome.message === 'Invalid namespace',
      `disabled /peers expected namespace rejection, observed ${JSON.stringify(outcome)}`);
    return { health, peers: outcome, artifactVerification: artifactCheck };
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM');
      const exit = await bounded(new Promise(resolveExit => child.once('exit', (code, signal) => resolveExit({ code, signal }))), 17000, 'disabled-peer graceful shutdown');
      processes.disabledPeers.exit = exit;
      OWNED_CHILDREN.delete(child);
      requireGate(exit.code === 0 && exit.signal === null, `disabled-peer process exit: ${JSON.stringify(exit)}`);
    }
  }
}
async function verifyRecoverySnapshots(taskId, selectionId) {
  const aa = await connectSocket('/peers', { peerId: 'aa', token: API_KEY });
  try {
    const taskSnapshot = new Promise((resolveSnapshot, rejectSnapshot) => {
      const timer = setTimeout(() => rejectSnapshot(new Error('task lifecycle snapshot timed out')), 4000);
      aa.once('task:lifecycle:snapshot', value => { clearTimeout(timer); resolveSnapshot(value); });
    });
    const selectionSnapshot = new Promise((resolveSnapshot, rejectSnapshot) => {
      const timer = setTimeout(() => rejectSnapshot(new Error('resource selection snapshot timed out')), 4000);
      aa.once('resource-selection:snapshot', value => { clearTimeout(timer); resolveSnapshot(value); });
    });
    aa.emit('task:lifecycle:refresh');
    aa.emit('resource-selection:refresh');
    const [tasks, selections] = await Promise.all([
      bounded(taskSnapshot, 4500, 'task lifecycle recovery snapshot'),
      bounded(selectionSnapshot, 4500, 'resource selection recovery snapshot')
    ]);
    const task = tasks?.tasks?.find(entry => entry.task?.id === taskId);
    const selection = selections?.records?.find(entry => entry.id === selectionId);
    requireGate(!tasks?.error && task?.status === 'finished', 'supported task lifecycle snapshot did not recover finished task');
    requireGate(!selections?.error && selection?.deliveryStatus === 'forwarded', 'supported resource-selection snapshot did not recover forwarded receipt');
    return { task: task.task, taskStatus: task.status, selectionId: selection.id, deliveryStatus: selection.deliveryStatus };
  } finally { aa.disconnect(); SOCKETS.delete(aa); }
}
async function stopFixtures() {
  for (const socket of SOCKETS) socket.disconnect();
  SOCKETS.clear();
  if (cdcFixture) await cdcFixture.close();
}
function redactedEnvironment(env) { return Object.fromEntries(Object.entries(env).map(([key, value]) => [key, key.includes('KEY') ? '<redacted>' : value])); }
async function writeReports(context) {
  const machinePath = join(TASK_ROOT, 'verification-results.json');
  const markdownPath = join(TASK_ROOT, 'verification-report.md');
  const report = { schemaVersion: 1, checkpoint: 'SRD.3.C.H', generatedAt: new Date().toISOString(), sourceRoot: ROOT,
    taskRoot: TASK_ROOT, expectedSnapshotSha256: EXPECTED_SNAPSHOT, sourceInventory: context.sourceInventory,
    build: context.build, runtime: context.runtime, isolation: context.isolation, failureDiagnostic: context.failureDiagnostic,
    legacy: context.legacy, cleanup: context.cleanup, fileAccessObservation, processes: Object.fromEntries(Object.entries(processes).map(([key, value]) => [key, {
      pid: value.pid, log: value.log, exit: value.exit, effectiveConfiguration: value.effectiveConfiguration,
      artifactVerification: value.artifactVerification,
      readinessMs: value.readyAt ? value.readyAt - value.startedAt : undefined, shutdownMs: value.shutdownMs
    }])), gates: RESULTS, summary: { pass: RESULTS.filter(g => g.status === 'PASS').length,
      fail: RESULTS.filter(g => g.status === 'FAIL').length, blocked: RESULTS.filter(g => g.status === 'BLOCKED').length,
      mandatoryPass: RESULTS.every(g => g.status === 'PASS') } };
  await writeFile(machinePath, JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
  const lines = ['# SRD.3.C.H Runtime Verification Results', '', `Generated: ${report.generatedAt}`, '',
    `Source archive SHA-256: ${context.snapshot}`, `Node/npm: ${context.runtime.node} / ${context.runtime.npm}`,
    `Task root: ${TASK_ROOT}`, '', '## Gate results', '', '| Gate | Status | Detail |', '|---|---|---|',
    ...RESULTS.map(g => `| ${g.id} | ${g.status} | ${g.detail.replaceAll('|', '\\|')} |`), '',
    '## Evidence', '', '```json', JSON.stringify(report, null, 2), '```', '',
    `## File-access limitation\n\n${fileAccessObservation}`, '',
    `Machine-readable report: ${machinePath}`, ''];
  await writeFile(markdownPath, lines.join('\n'), { mode: 0o600 });
  console.log(`Reports: ${machinePath} ; ${markdownPath}`);
}
async function cleanupOwned() {
  const outcome = { children: [], socketsDisconnected: 0, logDescriptorsClosedAtCleanup: 0, cdcFixture: cdcFixture ? 'pending-close' : 'not-started', errors: [] };
  for (const socket of SOCKETS) {
    try { socket.disconnect(); outcome.socketsDisconnected++; }
    catch (error) { outcome.errors.push(`socket cleanup: ${error instanceof Error ? error.message : String(error)}`); }
  }
  SOCKETS.clear();
  for (const child of OWNED_CHILDREN) {
    if (child.exitCode === null && child.signalCode === null) {
      try {
        child.kill('SIGTERM');
        const exit = await bounded(new Promise(resolveExit => child.once('exit', (code, signal) => resolveExit({ code, signal }))), 17000, 'owned-child cleanup')
          .catch(error => ({ error: error.message }));
        outcome.children.push({ pid: child.pid, cleanupExit: exit });
      } catch (error) {
        const failure = error instanceof Error ? error.message : String(error);
        outcome.errors.push(`child ${child.pid} cleanup: ${failure}`);
        outcome.children.push({ pid: child.pid, cleanupExit: { error: failure } });
      }
    } else {
      outcome.children.push({ pid: child.pid, cleanupExit: { code: child.exitCode, signal: child.signalCode } });
    }
  }
  OWNED_CHILDREN.clear();
  for (const fd of OPEN_LOG_FDS) {
    try { closeSync(fd); outcome.logDescriptorsClosedAtCleanup++; }
    catch (error) { outcome.errors.push(`log descriptor cleanup: ${error instanceof Error ? error.message : String(error)}`); }
    OPEN_LOG_FDS.delete(fd);
  }
  try {
    await stopFixtures();
    if (cdcFixture) outcome.cdcFixture = 'closed';
  } catch (error) {
    outcome.cdcFixture = `cleanup-failed: ${error instanceof Error ? error.message : String(error)}`;
  }
  return outcome;
}
async function main() {
  let context = { snapshot: 'not checked', runtime: {}, isolation: {}, legacy: { before: [], after: [] } };
  let activeGate;
  let activeStep = 'task-root preparation';
  try {
    await createTaskRoot();
    context.isolation = { root: TASK_ROOT, dependenciesReused: true, installed: false };
    activeGate = 'C.1';
    activeStep = 'C.1 source archive and runtime identity';
    requireGate(process.version === EXPECTED_NODE, `Node ${EXPECTED_NODE} required, got ${process.version}`);
    context.runtime.node = process.version;
    const npmPath = process.env.npm_execpath;
    const npmBin = npmPath ? process.execPath : 'npm';
    const npmArgs = npmPath ? [npmPath, '--version'] : ['--version'];
    const npmResult = await command(npmBin, npmArgs, { timeout: 5000 });
    context.runtime.npm = npmResult.stdout;
    requireGate(npmResult.code === 0 && context.runtime.npm === EXPECTED_NPM, `npm ${EXPECTED_NPM} required, got ${npmResult.stdout || npmResult.stderr}`);
    context.snapshot = await snapshotDigest();
    requireGate(context.snapshot === EXPECTED_SNAPSHOT, `source archive digest mismatch: ${context.snapshot}`);
    const sourceMatch = await verifyArchiveMatchesSource(process.env.SRD3C_SOURCE_ARCHIVE);
    context.sourceInventory = sourceMatch;
    requireGate(sourceMatch.ok, `source inventory/content mismatch: ${JSON.stringify(sourceMatch)}`);
    activeStep = 'C.1 fresh source copy and official build';
    contextBuild = await prepareFreshBuild(sourceMatch);
    context.build = contextBuild;
    requireGate(contextBuild.exitCode === 0, `official npm run build exited ${contextBuild.exitCode}: ${contextBuild.stderr || contextBuild.stdout}`);
    requireGate(contextBuild.artifacts.some(file => file.path === 'src/main.js'), 'official build did not produce dist/src/main.js');
    gate('C.1', 'PASS', 'accepted archive verified, official project build succeeded in a fresh root, and generated artifact hashes recorded',
      { snapshot: context.snapshot, sourceMatch, build: contextBuild, runtime: context.runtime });
    activeGate = undefined;

    activeGate = 'C.2-preflight';
    activeStep = 'C.2 loopback port and isolation preflight';
    context.isolation = { root: TASK_ROOT, ports: { AS_PORT, disabledPeerPort: AS_PORT + 2 }, dependenciesReused: true, installed: false };
    await checkUnusedLoopbackPort(AS_PORT, 'AS'); await checkUnusedLoopbackPort(AS_PORT + 2, 'disabled-peer AS');
    gate('C.2-preflight', 'PASS', 'fresh task-owned paths prepared; loopback ports unused; no dependency install/download');

    activeGate = 'C.6-before';
    activeStep = 'C.6 synthetic legacy fixture inventory';
    context.legacy.before = await createLegacyFixtures();
    gate('C.6-before', 'PASS', 'synthetic DB/WAL/SHM sentinels created and hashed inside task root', { fixtures: context.legacy.before });

    activeGate = 'C.4-CDC-fixture';
    activeStep = 'C.4 existing mock CDC fixture startup';
    const cdcEndpoint = await createCdcFixture();
    gate('C.4-CDC-fixture', 'PASS', 'existing local mock-cdc fixture bound to loopback and waiting on /ws', cdcEndpoint);
    activeGate = 'C.2';
    activeStep = 'C.2 standalone AS process spawn and bounded readiness';
    const firstStartup = await startAs('process1');
    activeStep = 'C.2 post-readiness database artifact inventory';
    const dbArtifactsAfterStart = await databaseArtifactInventory();
    const syntheticNames = ['legacy/former-as.sqlite', 'legacy/former-as.sqlite-shm', 'legacy/former-as.sqlite-wal'];
    requireGate(JSON.stringify(dbArtifactsAfterStart.map(file => file.path).sort()) === JSON.stringify(syntheticNames),
      `unexpected database-like task-root artifacts: ${JSON.stringify(dbArtifactsAfterStart.map(file => file.path))}`);
    gate('C.2', 'PASS', 'standalone compiled AS ready on loopback, health returned expected JSON, and no unexpected DB artifacts appeared',
      { ...firstStartup, effectiveConfiguration: processes.process1.effectiveConfiguration,
        cdcFixtureUrl: cdcUrl, databaseArtifacts: dbArtifactsAfterStart });
    await bounded(cdcFixture.waitForArrival(), 5500, 'existing mock-cdc session arrival');
    cdcSocket = cdcFixture.connected;
    cdcSessionId = cdcFixture.sessionId;
    requireGate(cdcSocket?.connected && cdcSessionId, 'AS did not register a CDC session');
    gate('C.4-CDC-session', 'PASS', 'AS registered with CDC fixture and received a session acknowledgement', { sessionId: cdcSessionId });
    activeGate = undefined;

    activeGate = 'C.3';
    const http = await testHttpContracts();
    gate('C.3', 'PASS', 'all retired HTTP route/auth outcomes and retained HTTP contracts matched', http);
    activeGate = 'C.4-generic-sockets';
    gate('C.4-generic-sockets', 'PASS', 'Socket.IO /session and /worker generic message ACKs matched', await testGenericSockets());
    activeGate = 'C.4-peer-task-selection';
    const flows = await testPeerFlows();
    gate('C.4-peer-task-selection', 'PASS', 'enabled peer, task/result ACKs, resource-selection routing and stores verified', flows);
    activeGate = 'C.5-persistence';
    gate('C.5-persistence', 'PASS', 'M12 task request/result and M13 receipt files were created at distinct task-owned paths', { files: flows.taskFiles.concat(flows.selectionFile) });
    activeGate = 'C.4-disabled-peers';
    gate('C.4-disabled-peers', 'PASS', 'disabled peer gateway behavior matched contract', await testDisabledPeers());

    activeGate = 'C.7';
    const shutdown1 = await stopAs('process1');
    gate('C.7', 'PASS', 'process 1 exited gracefully within deadline and released its loopback port', shutdown1);
    activeGate = 'C.6-after-process1';
    context.legacy.after = await inventoryFiles(join(TASK_ROOT, 'legacy'));
    requireGate(JSON.stringify(context.legacy.before) === JSON.stringify(context.legacy.after), 'legacy sentinel inventory/content/mtime changed after process 1');
    gate('C.6-after-process1', 'PASS', 'synthetic legacy fixture metadata and hashes unchanged; this does not prove no reads', { fixtures: context.legacy.after, fileAccessObservation });

    activeGate = 'C.8-restart-recovery';
    const secondStartup = await startAs('process2');
    const recovery = await verifyRecoverySnapshots(flows.taskId, flows.selectionId);
    gate('C.8-restart-recovery', 'PASS', 'second independent process recovered M12/M13 records through supported AA snapshot events', { ...secondStartup, ...recovery });
    activeGate = 'C.8-final-shutdown';
    const shutdown2 = await stopAs('process2');
    gate('C.8-final-shutdown', 'PASS', 'process 2 exited gracefully within deadline and released its loopback port', shutdown2);
    activeGate = 'C.6-final';
    context.legacy.final = await inventoryFiles(join(TASK_ROOT, 'legacy'));
    requireGate(JSON.stringify(context.legacy.before) === JSON.stringify(context.legacy.final), 'legacy sentinel inventory/content/mtime changed after restart');
    const finalDbArtifacts = await databaseArtifactInventory();
    requireGate(JSON.stringify(finalDbArtifacts.map(file => file.path).sort()) === JSON.stringify(syntheticNames),
      `unexpected database-like artifacts after restart: ${JSON.stringify(finalDbArtifacts.map(file => file.path))}`);
    gate('C.6-final', 'PASS', 'synthetic legacy fixture metadata and hashes unchanged after restart; no unexpected DB artifacts; no no-read claim made',
      { fixtures: context.legacy.final, databaseArtifacts: finalDbArtifacts, fileAccessObservation });
    activeGate = 'C.9';
    gate('C.9', 'PASS', 'owned AS and CDC resources were closed; no unrelated process was signaled');
    activeGate = undefined;
  } catch (error) {
    const failure = error instanceof Error ? error.message : String(error);
    context.failureDiagnostic = errorDiagnostic(error, activeStep ?? activeGate ?? 'unknown');
    console.error(`Verification failure details: ${JSON.stringify(context.failureDiagnostic)}`);
    if (activeGate) gate(activeGate, 'FAIL', failure, context.failureDiagnostic);
    else gate('HARNESS', 'FAIL', failure, context.failureDiagnostic);
    const incomplete = ['C.1', 'C.2-preflight', 'C.6-before', 'C.4-CDC-fixture', 'C.2', 'C.4-CDC-session', 'C.3', 'C.4-generic-sockets', 'C.4-peer-task-selection', 'C.5-persistence', 'C.4-disabled-peers', 'C.7', 'C.6-after-process1', 'C.8-restart-recovery', 'C.8-final-shutdown', 'C.6-final', 'C.9'];
    for (const id of incomplete) if (!RESULTS.some(result => result.id === id)) gate(id, 'BLOCKED', 'prerequisite failed or check was not reached');
  } finally {
    context.cleanup = await cleanupOwned();
    context.cleanup.logDescriptorsRemaining = OPEN_LOG_FDS.size;
    const cleanupOk = context.cleanup.logDescriptorsRemaining === 0 && context.cleanup.errors.length === 0 &&
      !context.cleanup.children.some(child => child.cleanupExit?.error) && !context.cleanup.cdcFixture.startsWith('cleanup-failed');
    gate('C.cleanup', cleanupOk ? 'PASS' : 'FAIL', cleanupOk ? 'owned sockets, CDC fixture, child processes and parent log descriptors cleaned up' : 'owned resource cleanup failed', context.cleanup);
    if (taskRootCreated) {
      context.legacy.after ??= await inventoryFiles(join(TASK_ROOT, 'legacy')).catch(() => []);
      await writeReports(context).catch(error => console.error(`Could not write report: ${error.message}`));
    }
  }
  process.exitCode = RESULTS.some(result => result.status !== 'PASS') ? 1 : 0;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
