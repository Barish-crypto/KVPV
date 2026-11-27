'use strict';

// Standalone KVPV module dashboard. Runs on 127.0.0.1 only; it never talks to
// the browser extension. It reads/writes the same on-disk desktop profile that
// the extension relay already delivers to the game.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { moduleCatalog } = require('../live/runtime-bundles.cjs');
const {
  dashboardState, applyModuleToggle, applyModuleSetAll
} = require('../live/module-dashboard.cjs');

const DEFAULT_ROOT = path.resolve(__dirname, '..');
const STATIC = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']]
]);
const MAX_BODY = 16 * 1024;

function json(res, status, value) {
  const body = Buffer.from(JSON.stringify(value), 'utf8');
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': body.length,
    'cache-control': 'no-store'
  });
  res.end(body);
}

async function body(req) {
  const length = Number(req.headers['content-length'] || 0);
  if (!Number.isFinite(length) || length < 0 || length > MAX_BODY) throw Error('Request too large');
  const parts = [];
  let total = 0;
  for await (const part of req) {
    total += part.length;
    if (total > MAX_BODY) throw Error('Request too large');
    parts.push(part);
  }
  if (!total) return {};
  const parsed = JSON.parse(Buffer.concat(parts).toString('utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error('Invalid request body');
  return parsed;
}

function createDashboardServer(options = {}) {
  const root = options.root || DEFAULT_ROOT;
  const catalog = options.catalog || moduleCatalog(DEFAULT_ROOT);
  const state = () => dashboardState(root, catalog);

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'GET' && url.pathname === '/api/state') return json(res, 200, { ok: true, state: state() });

      if (req.method === 'POST') {
        const input = await body(req);
        if (url.pathname === '/api/toggle') {
          return json(res, 200, { ok: true, state: applyModuleToggle(root, input.actor, input.file, input.enabled, catalog) });
        }
        if (url.pathname === '/api/set-all') {
          return json(res, 200, { ok: true, state: applyModuleSetAll(root, input.actor, input.enabled, catalog) });
        }
      }

      if (req.method === 'GET' && STATIC.has(url.pathname)) {
        const [file, type] = STATIC.get(url.pathname);
        const bytes = fs.readFileSync(path.join(__dirname, file));
        res.writeHead(200, { 'content-type': type, 'content-length': bytes.length, 'cache-control': 'no-store' });
        return res.end(bytes);
      }
      return json(res, 404, { ok: false, error: 'Not found' });
    } catch (error) {
      return json(res, 400, { ok: false, error: String(error?.message || error) });
    }
  });
}

function start() {
  const port = Number(process.argv[2] || process.env.KVPV_DASHBOARD_PORT || 8765);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid dashboard port');
  const server = createDashboardServer();
  server.listen(port, '127.0.0.1', () => {
    console.log('KVPV module dashboard: http://127.0.0.1:' + port);
  });
}

if (require.main === module) start();

module.exports = { createDashboardServer, start };
