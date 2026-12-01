import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io, type Socket } from 'socket.io-client';
import { createApplication, type ApplicationConfig, type ApplicationInstance } from '../src/app/create-app.js';
import { resolveConfiguration } from '../src/config/configuration.js';
import { startApplication } from '../src/app/lifecycle.js';
import type { PeerId } from '../src/modules/peer-messaging/contracts.js';

const sharedKey = 'w04-local-shared-key';
const bcaKey = 'w04-local-bca-key';
const aaKey = 'w04-local-aa-key';
const eserverKey = 'w04-local-eserver-key';
let app: ApplicationInstance | undefined;
let baseUrl = '';
let fixtureDirectory: string | undefined;
let previousTaskDirectory: string | undefined;
let previousSelectionDirectory: string | undefined;

before(async () => {
  fixtureDirectory = await mkdtemp(join(tmpdir(), 'as-bca-production-'));
  previousTaskDirectory = process.env.AS_TASK_STORE_DIR;
  previousSelectionDirectory = process.env.AS_SELECTION_STORE_DIR;
  process.env.AS_TASK_STORE_DIR = join(fixtureDirectory, 'tasks');
  process.env.AS_SELECTION_STORE_DIR = join(fixtureDirectory, 'selections');

  const configuration = resolveConfiguration({
    HOST: '127.0.0.1', PORT: '0', API_KEY: sharedKey,
    ENABLE_PRODUCTION_PEERS: '1', PRODUCTION_PEERS: 'bca,aa,eserver',
    PEER_API_KEY_BCA: bcaKey, PEER_API_KEY_AA: aaKey, PEER_API_KEY_ESERVER: eserverKey
  });
  assert.equal(configuration.enableTestPeers, false);
  app = await startApplication(configuration, { info() {}, error() {} });
  const address = app.httpServer.address();
  assert.ok(address && typeof address === 'object');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await app?.close();
  restoreStoreDirectories();
  if (fixtureDirectory) await rm(fixtureDirectory, { recursive: true, force: true });
});

test('production-only application starts /peers without registering demo transformations', () => {
  assert.ok(app);
  assert.equal(app.cdcConnector, undefined);
  assert.deepEqual(app.transformations.resolve({
    id: 'w04-demo-probe', timestamp: 0, version: '1.0', kind: 'event', from: 'aa', to: 'bca',
    channel: 'worker', event: 'message', payload: { type: 'demo.enrich', version: '1.0', data: {} }
  }), []);
});

test('BCA production authentication rejects wrong, missing, shared and other-peer credentials without reserving identity', async () => {
  assert.equal((await rejectedPeer('bca', 'wrong-key')).message, 'unauthorized');
  assert.equal((await rejectedPeer('bca')).message, 'unauthorized');
  assert.equal((await rejectedPeer('bca', sharedKey)).message, 'unauthorized');
  assert.equal((await rejectedPeer('bca', aaKey)).message, 'unauthorized');

  const bca = await connectPeer('bca', bcaKey);
  try {
    assert.equal(bca.connected, true);
  } finally {
    bca.disconnect();
  }
});

test('BCA is single-instance and can reconnect after its connection is removed', async () => {
  const first = await connectPeer('bca', bcaKey);
  try {
    assert.equal((await rejectedPeer('bca', bcaKey)).message, 'peer already connected');
  } finally {
    first.disconnect();
  }
  const reconnected = await reconnectPeer('bca', bcaKey);
  try {
    assert.equal(reconnected.connected, true);
  } finally {
    reconnected.disconnect();
  }
});

test('generic peer messages flow both ways with v1.0 envelopes and trusted identity checks', async () => {
  const bca = await connectPeer('bca', bcaKey);
  const aa = await connectPeer('aa', aaKey);
  const eserver = await connectPeer('eserver', eserverKey, 'worker-w04');
  try {
    const receivedByAa: unknown[] = [];
    const receivedByBca: unknown[] = [];
    aa.on('peer:message', (message, acknowledge) => {
      receivedByAa.push(message);
      acknowledge({ ok: true });
    });
    bca.on('peer:message', (message, acknowledge) => {
      receivedByBca.push(message);
      acknowledge({ ok: true });
    });

    for (const kind of ['request', 'response', 'event'] as const) {
      const acknowledgement = await send(bca, makeEnvelope('bca', 'aa', kind));
      assert.equal(acknowledgement.ok, true);
      assert.equal(acknowledgement.data.version, '1.0');
    }
    assert.deepEqual(receivedByAa.map(readEnvelopeVersion), ['1.0', '1.0', '1.0']);

    const returnAcknowledgement = await send(aa, makeEnvelope('aa', 'bca', 'response'));
    assert.equal(returnAcknowledgement.ok, true);
    assert.equal(returnAcknowledgement.data.version, '1.0');
    assert.equal(readEnvelopeVersion(receivedByBca[0]), '1.0');

    const senderMismatch = await send(bca, makeEnvelope('aa', 'as', 'event'));
    assert.deepEqual({ ok: senderMismatch.ok, code: senderMismatch.code }, { ok: false, code: 'SENDER_MISMATCH' });

    const forgedMetadata = await send(bca, { ...makeEnvelope('bca', 'as', 'event'), sourceInstanceId: 'forged' });
    assert.deepEqual({ ok: forgedMetadata.ok, code: forgedMetadata.code }, { ok: false, code: 'INVALID_MESSAGE' });

    const eserverAcknowledgement = await send(eserver, makeEnvelope('eserver', 'aa', 'event'));
    assert.equal(eserverAcknowledgement.ok, true);
    assert.equal(readSourceInstanceId(receivedByAa[3]), 'worker-w04');

    const instanceTargeting = await send(bca, { ...makeEnvelope('bca', 'aa', 'event'), toInstanceId: 'bca-one' });
    assert.deepEqual({ ok: instanceTargeting.ok, code: instanceTargeting.code }, { ok: false, code: 'INVALID_MESSAGE' });
  } finally {
    bca.disconnect();
    aa.disconnect();
    eserver.disconnect();
  }
});

test('offline BCA and rejected or unacknowledged destination delivery retain existing failures', async () => {
  const aa = await connectPeer('aa', aaKey);
  try {
    const offline = await send(aa, makeEnvelope('aa', 'bca', 'event'));
    assert.deepEqual({ ok: offline.ok, code: offline.code }, { ok: false, code: 'DESTINATION_OFFLINE' });

    const bca = await connectPeer('bca', bcaKey);
    const rejectMessage = (_message: unknown, acknowledge: (value: { ok: boolean }) => void) => acknowledge({ ok: false });
    bca.on('peer:message', rejectMessage);
    const rejected = await send(aa, makeEnvelope('aa', 'bca', 'event'));
    assert.deepEqual({ ok: rejected.ok, code: rejected.code }, { ok: false, code: 'DELIVERY_FAILED' });

    bca.off('peer:message', rejectMessage);
    const timedOut = await send(aa, makeEnvelope('aa', 'bca', 'event'));
    assert.deepEqual({ ok: timedOut.ok, code: timedOut.code }, { ok: false, code: 'DELIVERY_FAILED' });
    bca.disconnect();
  } finally {
    aa.disconnect();
  }
});

test('production-disabled, legacy-only and mixed admission modes keep their boundaries', async () => {
  await withApplication({ corsOrigin: '*', apiKey: sharedKey, peerApiKeys: { bca: bcaKey } }, async url => {
    await assert.rejects(connectTo(url, 'bca', bcaKey));
  });

  await withApplication({ corsOrigin: '*', apiKey: sharedKey, enableTestPeers: true,
    peerApiKeys: { bca: bcaKey } }, async url => {
    const legacyAa = await connectPeerAt(url, 'aa', sharedKey);
    try { assert.equal(legacyAa.connected, true); }
    finally { legacyAa.disconnect(); }
    await assert.rejects(connectTo(url, 'bca', bcaKey));
  });

  await withApplication({ corsOrigin: '*', apiKey: sharedKey, enableTestPeers: true,
    enableProductionPeers: true, productionPeers: ['bca'], peerApiKeys: { bca: bcaKey } }, async url => {
    const legacyAa = await connectPeerAt(url, 'aa', sharedKey);
    try { assert.equal(legacyAa.connected, true); }
    finally { legacyAa.disconnect(); }
    await assert.rejects(connectTo(url, 'bca', sharedKey));
    const productionBca = await connectPeerAt(url, 'bca', bcaKey);
    productionBca.disconnect();
  });

  await withApplication({ corsOrigin: '*', enableProductionPeers: true, productionPeers: ['aa'],
    peerApiKeys: { aa: aaKey, bca: bcaKey } }, async url => {
    await assert.rejects(connectTo(url, 'bca', bcaKey));
  });
});

test('production application closes with its admitted peer connections', async () => {
  const bca = await connectPeer('bca', bcaKey);
  const disconnected = waitForDisconnect(bca);
  try {
    assert.ok(app);
    await app.close();
    await disconnected;
    assert.equal(bca.connected, false);
  } finally {
    bca.disconnect();
  }
});

async function withApplication(config: ApplicationConfig, operation: (url: string) => Promise<void>): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), 'as-bca-mode-'));
  const oldTaskDirectory = process.env.AS_TASK_STORE_DIR;
  const oldSelectionDirectory = process.env.AS_SELECTION_STORE_DIR;
  process.env.AS_TASK_STORE_DIR = join(directory, 'tasks');
  process.env.AS_SELECTION_STORE_DIR = join(directory, 'selections');
  const instance = createApplication(config);
  try {
    const port = await instance.listen(0, '127.0.0.1');
    await operation(`http://127.0.0.1:${port}`);
  } finally {
    await instance.close();
    restoreStoreDirectories(oldTaskDirectory, oldSelectionDirectory);
    await rm(directory, { recursive: true, force: true });
  }
}

async function connectPeer(peerId: PeerId, token?: string, instanceId?: string): Promise<Socket> {
  return connectPeerAt(baseUrl, peerId, token, instanceId);
}

async function connectPeerAt(url: string, peerId: string, token?: string, instanceId?: string): Promise<Socket> {
  const socket = io(`${url}/peers`, {
    transports: ['websocket'], reconnection: false,
    auth: { peerId, ...(token === undefined ? {} : { token }), ...(instanceId === undefined ? {} : { instanceId }) }
  });
  try {
    await waitForConnect(socket);
    return socket;
  } catch (error) {
    socket.disconnect();
    throw error;
  }
}

async function connectTo(url: string, peerId: string, token?: string): Promise<Socket> {
  return connectPeerAt(url, peerId, token);
}

async function rejectedPeer(peerId: string, token?: string): Promise<Error> {
  const socket = io(`${baseUrl}/peers`, {
    transports: ['websocket'], reconnection: false,
    auth: { peerId, ...(token === undefined ? {} : { token }) }
  });
  try {
    return await new Promise<Error>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('peer handshake timed out')), 3000);
      socket.once('connect', () => {
        clearTimeout(timeout);
        reject(new Error('peer unexpectedly connected'));
      });
      socket.once('connect_error', error => {
        clearTimeout(timeout);
        resolve(error);
      });
    });
  } finally {
    socket.disconnect();
  }
}

async function reconnectPeer(peerId: PeerId, token: string): Promise<Socket> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try { return await connectPeer(peerId, token); }
    catch (error) {
      lastError = error;
      if (!(error instanceof Error) || !error.message.includes('already connected')) throw error;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
  }
  throw lastError instanceof Error ? lastError : new Error('BCA did not reconnect after disconnect');
}

async function waitForConnect(socket: Socket): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('peer connection timed out')), 3000);
    socket.once('connect', () => { clearTimeout(timeout); resolve(); });
    socket.once('connect_error', error => { clearTimeout(timeout); reject(error); });
  });
}

function waitForDisconnect(socket: Socket): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error('peer disconnect timed out after application close'));
    }, 3000);
    const onDisconnect = () => {
      cleanup();
      resolve();
    };
    const cleanup = () => {
      clearTimeout(timeout);
      socket.off('disconnect', onDisconnect);
    };
    socket.once('disconnect', onDisconnect);
  });
}

function makeEnvelope(from: PeerId, to: PeerId, kind: 'request' | 'response' | 'event') {
  return { version: '1.0', kind, from, to, payload: { type: 'w04.generic', version: '1.0', data: { ok: true } } };
}

function send(socket: Socket, message: object) {
  return socket.timeout(7500).emitWithAck('peer:message', message);
}

function readEnvelopeVersion(value: unknown): unknown {
  return value && typeof value === 'object' ? Reflect.get(value, 'version') : undefined;
}

function readSourceInstanceId(value: unknown): unknown {
  return value && typeof value === 'object' ? Reflect.get(value, 'sourceInstanceId') : undefined;
}

function restoreStoreDirectories(taskDirectory = previousTaskDirectory,
  selectionDirectory = previousSelectionDirectory): void {
  if (taskDirectory === undefined) delete process.env.AS_TASK_STORE_DIR;
  else process.env.AS_TASK_STORE_DIR = taskDirectory;
  if (selectionDirectory === undefined) delete process.env.AS_SELECTION_STORE_DIR;
  else process.env.AS_SELECTION_STORE_DIR = selectionDirectory;
}
