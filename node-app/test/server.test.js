import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startServer } from '../src/server.js';

let server;
let baseUrl;

before(async () => {
  server = await startServer(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET / returns default Hello World greeting', async () => {
  const res = await fetch(`${baseUrl}/`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') ?? '', /application\/json/);
  const body = await res.json();
  assert.equal(body.message, 'Hello, World!');
  assert.equal(body.service, 'hello-world-node-api');
  assert.equal(body.status, 'ok');
});

test('GET /hello?name=Jenkins returns personalized greeting', async () => {
  const res = await fetch(`${baseUrl}/hello?name=Jenkins`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.message, 'Hello, Jenkins!');
});

test('GET /health returns UP', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body, { status: 'UP' });
});

test('GET /unknown returns 404', async () => {
  const res = await fetch(`${baseUrl}/unknown`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.deepEqual(body, { error: 'Not found' });
});

test('POST / returns 405 Method not allowed', async () => {
  const res = await fetch(`${baseUrl}/`, { method: 'POST' });
  assert.equal(res.status, 405);
  const body = await res.json();
  assert.deepEqual(body, { error: 'Method not allowed' });
});
