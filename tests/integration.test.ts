import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { createApplication } from '../src/app/create-app.js';
import { HttpMessageClient, SocketMessageClient } from '../src/infrastructure/integration-clients/index.js';

const app = createApplication({ corsOrigin: '*' });
let url: string;
before(async () => { url = `http://127.0.0.1:${await app.listen(0)}`; });
after(async () => { await app.close(); });

test('HTTP-to-Socket forward and Socket-to-Socket fanout', async () => {
  const socket = io(`${url}/session`, { transports: ['websocket'] });
  await new Promise<void>((resolve, reject) => { socket.once('connect', resolve); socket.once('connect_error', reject); });
  try {
    const inbound = new Promise<any>(resolve => socket.once('message', resolve));
    const httpClient = new HttpMessageClient(url);
    const sent = await httpClient.send({ channel: 'session', event: 'test', payload: { x: 1 } });
    assert.equal((await inbound).id, sent.id);
    const socketClient = new SocketMessageClient(url);
    const next = new Promise<any>(resolve => socket.once('message', resolve));
    const second = await socketClient.send({ channel: 'session', event: 'second', payload: 42 });
    assert.equal((await next).id, second.id);
    await socketClient.close();
  } finally { socket.disconnect(); }
});
