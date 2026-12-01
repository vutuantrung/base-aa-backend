import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DuplicatePeerIdentityError, PeerDirectory } from '../src/modules/peer-messaging/peer-directory.js';
import { incomingPeerMessageSchema } from '../src/modules/peer-messaging/contracts.js';

test('peer message schema accepts BCA as source and destination with the existing envelope', () => {
  const base = {
    version: '1.0', kind: 'event',
    payload: { type: 'browser.task', version: '1.0', data: {} }
  };
  assert.equal(incomingPeerMessageSchema.parse({ ...base, from: 'bca', to: 'aa' }).from, 'bca');
  assert.equal(incomingPeerMessageSchema.parse({ ...base, from: 'aa', to: 'bca' }).to, 'bca');
});

test('directory registers multiple EServer instances and keeps the default identity', () => {
  const directory = new PeerDirectory();
  const defaultInstance = directory.register('eserver', 'socket-default');
  const secondInstance = directory.register('eserver', 'socket-two', 'worker-two');
  assert.equal(defaultInstance.instanceId, 'default');
  assert.equal(directory.lookup('eserver', 'default')?.connectionId, 'socket-default');
  assert.equal(directory.lookup('eserver', 'worker-two'), secondInstance);
  assert.equal(directory.lookup('eserver'), undefined);
  assert.equal(directory.listInstances('eserver').length, 2);
});

test('directory rejects duplicate EServer instances and duplicate Spa/Aa identities', () => {
  const directory = new PeerDirectory();
  directory.register('eserver', 'first', 'same');
  directory.register('spa', 'status-one');
  directory.register('aa', 'ui-one');
  assert.throws(() => directory.register('eserver', 'second', 'same'), DuplicatePeerIdentityError);
  assert.throws(() => directory.register('spa', 'status-two'), { message: 'peer already connected' });
  assert.throws(() => directory.register('aa', 'ui-two'), { message: 'peer already connected' });
});

test('directory lookup, presence and removal follow the current connection identity', () => {
  const directory = new PeerDirectory();
  const first = directory.register('eserver', 'socket-1', 'worker-1');
  directory.register('eserver', 'socket-2', 'worker-2');
  assert.equal(directory.lookupConnection('socket-1'), first);
  assert.equal(directory.has('eserver'), true);
  assert.equal(directory.has('eserver', 'missing'), false);
  const snapshot = directory.presenceSnapshot();
  assert.deepEqual(snapshot.instances.map(instance => [instance.instanceId, instance.socketId, instance.status]), [
    ['worker-1', 'socket-1', 'online'], ['worker-2', 'socket-2', 'online']
  ]);

  assert.equal(directory.remove({ ...first, connectionId: 'replaced-socket' }), false);
  assert.equal(directory.lookup('eserver', 'worker-1')?.connectionId, 'socket-1');
  assert.equal(directory.remove(first), true);
  assert.equal(directory.lookup('eserver', 'worker-1'), undefined);
});

test('directory enforces single-peer registration and removal without Socket.IO state', () => {
  const first = new PeerDirectory();
  const second = new PeerDirectory();
  const identity = first.register('aa', 'ui-connection');
  first.register('spa', 'status-connection');
  assert.equal(first.lookup('aa'), identity);
  assert.equal(first.lookup('spa')?.connectionId, 'status-connection');
  assert.equal(second.lookup('aa'), undefined);
  assert.equal(second.lookup('spa'), undefined);
  assert.equal(first.remove(identity), true);
  assert.equal(first.lookup('aa'), undefined);
});

test('directory registers BCA as a single-instance peer with owned removal and reconnect', () => {
  const directory = new PeerDirectory();
  const identity = directory.register('bca', 'bca-connection');
  assert.equal(directory.lookup('bca'), identity);
  assert.equal(directory.lookupConnection('bca-connection'), identity);
  assert.throws(() => directory.register('bca', 'duplicate-bca'), DuplicatePeerIdentityError);
  assert.equal(directory.remove({ ...identity, connectionId: 'other-connection' }), false);
  assert.equal(directory.lookup('bca'), identity);
  assert.equal(directory.remove(identity), true);
  assert.equal(directory.lookup('bca'), undefined);
  assert.equal(directory.register('bca', 'reconnected-bca').connectionId, 'reconnected-bca');
});
