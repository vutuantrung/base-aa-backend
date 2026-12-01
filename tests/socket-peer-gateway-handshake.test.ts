import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { Server } from 'socket.io';
import { Server as SocketIoServer } from 'socket.io';
import { io as createSocketClient } from 'socket.io-client';
import { test } from 'node:test';
import { createSocketPeerGateway } from '../src/infrastructure/socket/socket-peer-gateway.js';
import { PeerDirectory } from '../src/modules/peer-messaging/peer-directory.js';
import type { PeerApiKeys, PeerGatewayAdmission } from '../src/modules/peer-messaging/contracts.js';

function runPeerHandshake(auth: unknown, options: {
  apiKey?: string;
  peerApiKeys?: PeerApiKeys;
  peerAdmission?: PeerGatewayAdmission;
  isAccepting?: () => boolean;
  directory?: PeerDirectory;
} = {}) {
  type FakeSocket = { id: string; handshake: { auth: unknown } };
  type Middleware = (socket: FakeSocket, next: (error?: Error) => void) => void;
  const middlewares: Middleware[] = [];
  const fakeNamespace = { sockets: new Map(), use(middleware: Middleware) { middlewares.push(middleware); }, on() {} };
  const fakeIo = { of: () => fakeNamespace } as unknown as Server;
  const directory = options.directory ?? new PeerDirectory();
  createSocketPeerGateway(fakeIo, options.apiKey, directory, options.isAccepting ?? (() => true),
    options.peerApiKeys, options.peerAdmission);
  let middlewareError: Error | undefined;
  middlewares[0]?.({ id: 'fake-peer-socket', handshake: { auth } }, error => { middlewareError = error; });
  return { middlewareError, directory };
}

test('isolated middleware-gap simulation leaves the registered identity when connection callback never runs', () => {
  type FakeSocket = { id: string; handshake: { auth: unknown } };
  type Middleware = (socket: FakeSocket, next: (error?: Error) => void) => void;
  const middlewares: Middleware[] = [];
  const fakeNamespace = {
    sockets: new Map(),
    use(middleware: Middleware) { middlewares.push(middleware); },
    on() {}
  };
  const fakeIo = { of: () => fakeNamespace } as unknown as Server;
  const directory = new PeerDirectory();
  createSocketPeerGateway(fakeIo, 'local-key', directory);

  let middlewareError: Error | undefined;
  middlewares[0]?.({ id: 'fake-aa-socket', handshake: { auth: { peerId: 'aa', token: 'local-key' } } }, error => {
    middlewareError = error;
  });

  assert.equal(middlewareError, undefined);
  assert.equal(directory.lookup('aa')?.connectionId, 'fake-aa-socket');
  // Deliberately do not invoke the namespace connection handler. This models a sequence only;
  // it does not establish that Socket.IO can reach or retain this state on a real handshake.
});

test('legacy handshake rejects BCA before registration even with the shared API key', () => {
  type FakeSocket = { id: string; handshake: { auth: unknown } };
  type Middleware = (socket: FakeSocket, next: (error?: Error) => void) => void;
  const middlewares: Middleware[] = [];
  const fakeNamespace = { sockets: new Map(), use(middleware: Middleware) { middlewares.push(middleware); }, on() {} };
  const fakeIo = { of: () => fakeNamespace } as unknown as Server;
  const directory = new PeerDirectory();
  createSocketPeerGateway(fakeIo, 'local-key', directory);
  let middlewareError: Error | undefined;
  middlewares[0]?.({ id: 'fake-bca-socket', handshake: { auth: { peerId: 'bca', token: 'local-key' } } }, error => {
    middlewareError = error;
  });
  assert.equal(middlewareError?.message, 'unauthorized');
  assert.equal(directory.lookup('bca'), undefined);
});

test('peer-specific credentials take precedence over the shared key before directory registration', () => {
  const accepted = runPeerHandshake({ peerId: 'spa', token: 'spa-secret' }, {
    apiKey: 'shared-secret', peerApiKeys: { spa: 'spa-secret', aa: 'aa-secret' }
  });
  assert.equal(accepted.middlewareError, undefined);
  assert.equal(accepted.directory.lookup('spa')?.connectionId, 'fake-peer-socket');

  for (const token of ['wrong-secret', 'shared-secret', 'aa-secret', undefined]) {
    const rejected = runPeerHandshake({ peerId: 'spa', ...(token === undefined ? {} : { token }) }, {
      apiKey: 'shared-secret', peerApiKeys: { spa: 'spa-secret', aa: 'aa-secret' }
    });
    assert.equal(rejected.middlewareError?.message, 'unauthorized');
    assert.equal(rejected.directory.lookup('spa'), undefined);
  }
});

test('legacy peers keep shared-key and unauthenticated behavior when no shared key is configured', () => {
  const shared = runPeerHandshake({ peerId: 'aa', token: 'local-key' }, { apiKey: 'local-key' });
  assert.equal(shared.middlewareError, undefined);
  assert.equal(shared.directory.lookup('aa')?.connectionId, 'fake-peer-socket');
  const unauthenticated = runPeerHandshake({ peerId: 'spa' });
  assert.equal(unauthenticated.middlewareError, undefined);
  assert.equal(unauthenticated.directory.lookup('spa')?.connectionId, 'fake-peer-socket');
});

test('BCA stays outside handshake admission with either shared or BCA-specific credentials', () => {
  for (const options of [
    { apiKey: 'shared-secret', peerApiKeys: { bca: 'bca-secret' } },
    { apiKey: undefined, peerApiKeys: { bca: 'bca-secret' } }
  ]) {
    const result = runPeerHandshake({ peerId: 'bca', token: options.apiKey ? options.apiKey : 'bca-secret' }, options);
    assert.equal(result.middlewareError?.message, 'unauthorized');
    assert.equal(result.directory.lookup('bca'), undefined);
  }
});

test('production-only admission accepts only configured identities with their specific credentials', () => {
  const productionAdmission: PeerGatewayAdmission = {
    enableTestPeers: false, enableProductionPeers: true, productionPeers: ['bca']
  };
  const accepted = runPeerHandshake({ peerId: 'bca', token: 'bca-secret' }, {
    apiKey: 'shared-secret', peerApiKeys: { bca: 'bca-secret' }, peerAdmission: productionAdmission
  });
  assert.equal(accepted.middlewareError, undefined);
  assert.equal(accepted.directory.lookup('bca')?.connectionId, 'fake-peer-socket');

  const notAllowlisted = runPeerHandshake({ peerId: 'aa', token: 'aa-secret' }, {
    peerApiKeys: { aa: 'aa-secret' }, peerAdmission: productionAdmission
  });
  assert.equal(notAllowlisted.middlewareError?.message, 'unauthorized');
  assert.equal(notAllowlisted.directory.lookup('aa'), undefined);
});

test('production admission requires its specific credential and never accepts the shared key', () => {
  const peerAdmission: PeerGatewayAdmission = {
    enableTestPeers: true, enableProductionPeers: true, productionPeers: ['spa']
  };
  for (const options of [
    { apiKey: 'shared-secret', peerApiKeys: { spa: 'spa-secret' }, token: 'shared-secret' },
    { apiKey: 'shared-secret', token: 'shared-secret' },
    { apiKey: 'shared-secret', peerApiKeys: { spa: 'spa-secret' }, token: undefined }
  ]) {
    const result = runPeerHandshake({ peerId: 'spa', ...(options.token ? { token: options.token } : {}) }, {
      apiKey: options.apiKey, peerApiKeys: options.peerApiKeys, peerAdmission
    });
    assert.equal(result.middlewareError?.message, 'unauthorized');
    assert.equal(result.directory.lookup('spa'), undefined);
  }
});

test('mixed admission preserves legacy peers while BCA requires explicit production admission', () => {
  const peerAdmission: PeerGatewayAdmission = {
    enableTestPeers: true, enableProductionPeers: true, productionPeers: ['bca', 'spa']
  };
  const legacyPeer = runPeerHandshake({ peerId: 'aa', token: 'legacy-key' }, {
    apiKey: 'legacy-key', peerAdmission
  });
  assert.equal(legacyPeer.middlewareError, undefined);
  const protectedProductionPeer = runPeerHandshake({ peerId: 'spa', token: 'legacy-key' }, {
    apiKey: 'legacy-key', peerApiKeys: { spa: 'spa-key', bca: 'bca-key' }, peerAdmission
  });
  assert.equal(protectedProductionPeer.middlewareError?.message, 'unauthorized');
  const bcaWithoutAllowlist = runPeerHandshake({ peerId: 'bca', token: 'bca-key' }, {
    peerApiKeys: { bca: 'bca-key' },
    peerAdmission: { ...peerAdmission, productionPeers: ['spa'] }
  });
  assert.equal(bcaWithoutAllowlist.middlewareError?.message, 'unauthorized');
  assert.equal(bcaWithoutAllowlist.directory.lookup('bca'), undefined);
});

test('duplicate BCA registration and lifecycle rejection do not reserve an identity', () => {
  const peerAdmission: PeerGatewayAdmission = {
    enableTestPeers: false, enableProductionPeers: true, productionPeers: ['bca']
  };
  const directory = new PeerDirectory();
  const options = { peerApiKeys: { bca: 'bca-key' }, peerAdmission, directory };
  const first = runPeerHandshake({ peerId: 'bca', token: 'bca-key' }, options);
  assert.equal(first.middlewareError, undefined);
  const duplicate = runPeerHandshake({ peerId: 'bca', token: 'bca-key' }, options);
  assert.equal(duplicate.middlewareError?.message, 'peer already connected');

  const drainingDirectory = new PeerDirectory();
  const draining = runPeerHandshake({ peerId: 'bca', token: 'bca-key' }, {
    ...options, directory: drainingDirectory, isAccepting: () => false
  });
  assert.equal(draining.middlewareError?.message, 'APPLICATION_DRAINING');
  assert.equal(draining.directory.lookup('bca'), undefined);
});

test('downstream namespace rejection retains identity and blocks retry', async () => {
  const httpServer = createServer();
  const ioServer = new SocketIoServer(httpServer, { serveClient: false });
  const directory = new PeerDirectory();
  createSocketPeerGateway(ioServer, 'local-key', directory);
  ioServer.of('/session').on('connection', () => {});

  // Socket.IO runs namespace middleware in registration order. This controlled later middleware
  // rejects after createSocketPeerGateway has registered M06 identity, before `connection` fires.
  let socketDisconnectFired = false;
  let transportCloseFired = false;
  ioServer.of('/peers').use((socket, next) => {
    socket.once('disconnect', () => { socketDisconnectFired = true; });
    socket.once('disconnecting', () => { socketDisconnectFired = true; });
    socket.client.conn.once('close', () => { transportCloseFired = true; });
    next(new Error('controlled downstream rejection'));
  });

  try {
    await new Promise<void>((resolve, reject) => {
      httpServer.once('error', reject);
      httpServer.listen(0, '127.0.0.1', () => {
        httpServer.off('error', reject);
        resolve();
      });
    });
    const address = httpServer.address();
    assert.ok(address && typeof address === 'object');
    const sessionClient = createSocketClient(`http://127.0.0.1:${address.port}/session`, {
      transports: ['websocket'], reconnection: false
    });
    await new Promise<void>((resolve, reject) => {
      sessionClient.once('connect', resolve);
      sessionClient.once('connect_error', reject);
    });
    const client = createSocketClient(`http://127.0.0.1:${address.port}/peers`, {
      transports: ['websocket'], reconnection: false,
      auth: { peerId: 'aa', token: 'local-key' }
    });
    try {
      assert.equal(client.io, sessionClient.io);
      const connectionError = await new Promise<Error>(resolve => client.once('connect_error', resolve));
      assert.equal(connectionError.message, 'controlled downstream rejection');
      assert.equal(client.io.engine.readyState, 'open');
      assert.equal(sessionClient.connected, true);
      assert.equal(socketDisconnectFired, false);
      assert.equal(transportCloseFired, false);
      const rejectedIdentity = directory.lookup('aa');
      assert.ok(rejectedIdentity);
      assert.equal(rejectedIdentity.peerId, 'aa');
      assert.ok(rejectedIdentity.connectionId.length > 0);
      assert.notEqual(rejectedIdentity.connectionId, 'retry-aa-socket');
      assert.throws(() => directory.register('aa', 'retry-aa-socket'), { message: 'peer already connected' });
    } finally {
      client.disconnect();
      sessionClient.disconnect();
    }
  } finally {
    await new Promise<void>(resolve => ioServer.close(() => resolve()));
    if (httpServer.listening) await new Promise<void>(resolve => httpServer.close(() => resolve()));
  }
});
