import http from 'node:http';
import { pathToFileURL } from 'node:url';

const DEFAULT_PORT = 8082;

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

export function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const path = url.pathname;

    if (path === '/health') {
      if (req.method !== 'GET') {
        sendJson(res, 405, { error: 'Method not allowed' });
        return;
      }
      sendJson(res, 200, { status: 'UP' });
      return;
    }

    if (path === '/' || path === '/hello') {
      if (req.method !== 'GET') {
        sendJson(res, 405, { error: 'Method not allowed' });
        return;
      }
      const rawName = url.searchParams.get('name');
      const name = rawName && rawName.trim() ? rawName.trim() : 'World';
      sendJson(res, 200, {
        message: `Hello, ${name}!`,
        service: 'hello-world-node-api',
        status: 'ok',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    sendJson(res, 404, { error: 'Not found' });
  });
}

export function startServer(port = DEFAULT_PORT) {
  const server = createServer();
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', () => {
      server.removeListener('error', reject);
      resolve(server);
    });
  });
}

function resolvePort() {
  const arg = process.argv[2];
  if (arg !== undefined) {
    return Number.parseInt(arg, 10);
  }
  if (process.env.PORT) {
    return Number.parseInt(process.env.PORT, 10);
  }
  return DEFAULT_PORT;
}

const isEntryPoint =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;

if (isEntryPoint) {
  const server = await startServer(resolvePort());
  const address = server.address();
  console.log(`hello-world-node-api listening on http://0.0.0.0:${address.port}`);

  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
