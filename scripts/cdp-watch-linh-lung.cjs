'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const CDP = process.env.KVPV_CDP || 'http://127.0.0.1:9222';

// Never trust webSocketDebuggerUrl from /json/list blindly (port squatting).
function isLocalCdpWs(u){try{const x=new URL(u);const port=Number(new URL(CDP).port||9222);
  return x.protocol==='ws:'&&(x.hostname==='127.0.0.1'||x.hostname==='localhost')&&Number(x.port)===port&&x.pathname.startsWith('/devtools/page/');}catch(_){return false;}}
const { gameURL } = require('../live/core.cjs');
const DURATION_MS = Number(process.env.KVPV_WATCH_MS || 300000);
const INTERVAL_MS = Number(process.env.KVPV_WATCH_INTERVAL_MS || 500);
const OUT = path.join(ROOT, '.kvpv-live', 'diagnostics', 'linh-lung-watch-auto.json');

const SNAPSHOT = `(() => {
  const W = window, A = String(W.__KVPV_OWN_ACTOR_ID || '');
  const role = W._C?._Ba?.instance?.getRole?.(Number(A));
  const combat = role?.getComponent?.(W._d?._Yct?._Het);
  const target = combat?.target, hp = target?.property?.get?.('hp');
  const th = W.KVPV_TH300?.status?.(false) || {}, fs = W.KVPV_FAR_SCOPE?.status?.(false) || {};
  return JSON.stringify({
    ts: Date.now(), actor: A, build: String(W.__KVPV_LIVE_BUILD || ''),
    hidden: W.document.hidden, kind: fs.kind, inside: fs.inside, target: !!target,
    hp: hp ? String(hp[0]) : null, d: th.currentDistance, goal: th.goalDistance,
    client: th.clientRangeLimit, validT: combat?.isValidTarget?.(),
    validR: combat?.isValidRange?.(), reason: th.lastReason,
    fast: th.fastCasts, confirmed: th.confirmedCastHitPairs, ring: th.ringRecovery
  });
})()`;

function getJSON(url) {
  return new Promise((resolve, reject) => {
    http.get(url, res => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(body)); }
        catch (error) { reject(new Error('CDP JSON: ' + error.message)); }
      });
    }).on('error', reject);
  });
}

let nextId = 1;
function evaluate(ws, expression, contextId) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { cleanup(); reject(new Error('CDP evaluate timeout')); }, 15000);
    const onMessage = event => {
      const message = JSON.parse(event.data);
      if (message.id !== id) return;
      cleanup();
      if (message.error) return reject(new Error(message.error.message || 'CDP error'));
      if (message.result?.exceptionDetails) return reject(new Error(message.result.exceptionDetails.text || 'evaluate exception'));
      resolve(message.result?.result?.value);
    };
    function cleanup() { clearTimeout(timer); ws.removeEventListener('message', onMessage); }
    ws.addEventListener('message', onMessage);
    const params = { expression, returnByValue: true, awaitPromise: false };
    if (Number.isInteger(contextId)) params.contextId = contextId;
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params }));
  });
}

async function openGameContexts() {
  const targets = await getJSON(CDP + '/json/list');
  const tabs = targets.filter(t => t.type === 'page' && gameURL(t.url) && isLocalCdpWs(t.webSocketDebuggerUrl));
  const sessions = [];
  for (const tab of tabs) {
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });
    const contexts = [];
    const onMessage = event => {
      const message = JSON.parse(event.data);
      if (message.method === 'Runtime.executionContextCreated') contexts.push(message.params.context);
    };
    ws.addEventListener('message', onMessage);
    ws.send(JSON.stringify({ id: nextId++, method: 'Runtime.enable', params: {} }));
    await new Promise(resolve => setTimeout(resolve, 1000));
    for (const context of contexts) {
      const state = await evaluate(ws,
        'JSON.stringify({a:String(window.__KVPV_OWN_ACTOR_ID||""),ok:!!window.KVPV?.core?.scene?.combat})',
        context.id).catch(() => '{}');
      if (String(state).includes('"ok":true')) {
        sessions.push({ ws, contextId: context.id, actor: String(JSON.parse(state).a || '') });
        break;
      }
    }
    ws.removeEventListener('message', onMessage);
  }
  return sessions;
}

(async () => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const sessions = await openGameContexts();
  if (!sessions.length) throw new Error('No game execution context found');
  console.error('WATCH sessions=' + sessions.length + ' durationMs=' + DURATION_MS);

  const rows = [];
  const endAt = Date.now() + DURATION_MS;
  while (Date.now() < endAt) {
    for (const session of sessions) {
      try {
        const row = JSON.parse(await evaluate(session.ws, SNAPSHOT, session.contextId));
        rows.push(row);
        if (row.kind === 'LINH_LUNG' && row.target && row.fast !== null) {
          console.error('LINH_LUNG actor=' + row.actor + ' d=' + row.d + ' goal=' + row.goal +
            ' validR=' + row.validR + ' fast=' + row.fast + ' reason=' + row.reason);
        }
      } catch (_) {}
    }
    await new Promise(resolve => setTimeout(resolve, INTERVAL_MS));
  }

  fs.writeFileSync(OUT, JSON.stringify(rows, null, 2), 'utf8');
  console.error('SAVED ' + OUT + ' rows=' + rows.length);
  for (const session of sessions) session.ws.close();
})().catch(error => { console.error('FATAL ' + error.message); process.exitCode = 1; });
