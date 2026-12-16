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
const WAIT_MS = Number(process.env.KVPV_TRACE_WAIT_MS || 90000);
const OUT = path.join(ROOT, '.kvpv-live', 'diagnostics');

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

function open(ws) {
  return new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
}

let nextId = 1;
function evaluate(ws, expression, contextId) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { cleanup(); reject(new Error('CDP evaluate timeout ' + id)); }, 20000);
    const onMessage = event => {
      const message = JSON.parse(event.data);
      if (message.id !== id) return;
      cleanup();
      if (message.error) return reject(new Error(message.error.message || 'CDP error'));
      if (message.result?.exceptionDetails) {
        const detail = message.result.exceptionDetails;
        return reject(new Error(detail.exception?.description || detail.text || 'evaluate exception'));
      }
      resolve(message.result?.result?.value);
    };
    function cleanup() { clearTimeout(timer); ws.removeEventListener('message', onMessage); }
    ws.addEventListener('message', onMessage);
    const params = { expression, returnByValue: true, awaitPromise: false };
    if (Number.isInteger(contextId)) params.contextId = contextId;
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params }));
  });
}

async function findGameContext(ws) {
  const contexts = [];
  const onMessage = event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.executionContextCreated') contexts.push(message.params.context);
  };
  ws.addEventListener('message', onMessage);
  ws.send(JSON.stringify({ id: nextId++, method: 'Runtime.enable', params: {} }));
  await new Promise(resolve => setTimeout(resolve, 1200));
  for (const context of contexts) {
    try {
      const state = await evaluate(ws,
        'JSON.stringify({actor:String(window.__KVPV_OWN_ACTOR_ID||""),combat:!!window.KVPV?.core?.scene?.combat})',
        context.id);
      const parsed = JSON.parse(state || '{}');
      if (parsed.actor && parsed.combat) {
        ws.removeEventListener('message', onMessage);
        return { contextId: context.id, actor: parsed.actor };
      }
    } catch (_) {}
  }
  ws.removeEventListener('message', onMessage);
  return null;
}

const collector = `(() => {
  const W = window;
  try { W.__KVPV_TRACE?.stop?.(); } catch (_) {}
  const rows = [], MAX = 256; let seq = 0;
  const actor = String(W.__KVPV_OWN_ACTOR_ID ?? '');
  const combat = W.KVPV?.core?.scene?.combat;
  const role = W._C?._Ba?.instance?.getRole?.(Number(actor));
  const moverKey = W._d?._Yct?._zet;
  const mover = moverKey ? role?.getComponent?.(moverKey) : null;
  if (!combat || !mover || typeof mover.moveTo !== 'function')
    return { started: false, actor, combat: !!combat, role: !!role, key: !!moverKey, mover: !!mover };
  const rec = (module, action, result, extra = {}) => {
    rows.push({ ts: Date.now(), seq: ++seq, module, action, result, ...extra });
    if (rows.length > MAX) rows.shift();
  };
  const hadOwn = Object.prototype.hasOwnProperty.call(mover, 'moveTo');
  const ownDesc = Object.getOwnPropertyDescriptor(mover, 'moveTo');
  const nativeMoveTo = mover.moveTo;
  const hadOwnStop = Object.prototype.hasOwnProperty.call(mover, 'stop');
  const ownStopDesc = Object.getOwnPropertyDescriptor(mover, 'stop');
  const nativeStop = mover.stop;
  if (typeof nativeStop === 'function') Object.defineProperty(mover, 'stop', {
    configurable: true, writable: true, enumerable: !!ownStopDesc?.enumerable,
    value: function (...args) {
      rec('move', 'stop', 'call', { running: typeof mover.running === 'function' ? mover.running() : null,
        stack: String(new Error().stack || '').split('\\n').slice(2, 5).join(' | ').slice(0, 320) });
      return nativeStop.apply(this, args);
    }
  });
  Object.defineProperty(mover, 'moveTo', {
    configurable: true, writable: true, enumerable: !!ownDesc?.enumerable,
    value: function (...args) {
      const running = typeof mover.running === 'function' ? mover.running() : null;
      let lane = null;
      try { lane = combat.status()?.lanes?.movement?.owner ?? null; } catch (_) {}
      rec('move', 'moveTo', running === true ? 'conflict_candidate' : 'ok',
        { running, lane, args: args.map(n => Number(n)).filter(Number.isFinite),
          stack: String(new Error().stack || '').split('\\n').slice(2, 5).join(' | ').slice(0, 320) });
      return nativeMoveTo.apply(this, args);
    }
  });
  const notify = W._Sa?.notify, map = new WeakMap(), origOn = notify?.on, origOff = notify?.off;
  if (notify && typeof origOn === 'function' && typeof origOff === 'function') {
    notify.on = function (event, owner, cb) {
      if ((event === 5081 || event === 6365) && typeof cb === 'function') {
        const wrapped = function (payload) {
          rec('ack', 'notify', 'ack', { event, payload: JSON.stringify(payload ?? null).slice(0, 240) });
          return cb.call(this, payload);
        };
        map.set(cb, wrapped);
        return origOn.call(this, event, owner, wrapped);
      }
      return origOn.apply(this, arguments);
    };
    notify.off = function (event, owner, cb) { return origOff.call(this, event, owner, map.get(cb) || cb); };
  }
  const onError = e => rec('global', 'error', String(e?.message || 'error'));
  const onReject = e => rec('global', 'unhandledrejection', String(e?.reason?.message || e?.reason || 'rejection'));
  W.addEventListener('error', onError);
  W.addEventListener('unhandledrejection', onReject);
  const timer = W.setInterval(() => {
    try {
      const status = combat.status();
      const sched = W.KVPV_UNIFIED29?.status?.(false);
      rec('sample', 'state', 'ok', {
        lane: status?.lanes?.movement?.owner ?? null,
        context: status?.context ?? null,
        running: typeof mover.running === 'function' ? mover.running() : null,
        th: W.KVPV_TH300_RUNNING === true,
        mode: W.KVPV_MODE?.status?.(false)?.mode ?? null,
        sched: sched ? { fired: sched.fired, slow: sched.slow, errors: sched.errors } : null
      });
    } catch (e) { rec('sample', 'error', String(e?.message || e)); }
  }, 1000);
  W.__KVPV_TRACE = {
    rows,
    status: () => ({ enabled: true, seq, rows: rows.length }),
    export: () => JSON.stringify(rows, null, 2),
    stop() {
      W.clearInterval(timer);
      W.removeEventListener('error', onError);
      W.removeEventListener('unhandledrejection', onReject);
      try { if (hadOwn) Object.defineProperty(mover, 'moveTo', ownDesc); else delete mover.moveTo; } catch (_) {}
      try { if (typeof nativeStop === 'function') { if (hadOwnStop) Object.defineProperty(mover, 'stop', ownStopDesc); else delete mover.stop; } } catch (_) {}
      try { if (notify && origOn) notify.on = origOn; } catch (_) {}
      try { if (notify && origOff) notify.off = origOff; } catch (_) {}
      W.__KVPV_TRACE = { enabled: false, status: () => ({ enabled: false, rows: rows.length }), export: () => '' };
    }
  };
  return { started: true, actor, rows: 0 };
})()`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const targets = await getJSON(CDP + '/json/list');
  const tabs = targets.filter(t => t.type === 'page' && gameURL(t.url) && isLocalCdpWs(t.webSocketDebuggerUrl));
  if (!tabs.length) throw new Error('No game tab on ' + CDP);

  const sessions = [];
  for (const tab of tabs) {
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await open(ws);
    const game = await findGameContext(ws);
    if (!game) {
      console.error('SKIP', tab.id, 'no game execution context');
      ws.close();
      continue;
    }
    const started = await evaluate(ws, collector, game.contextId);
    console.error('START', tab.id, game.actor, JSON.stringify(started));
    sessions.push({ tab, ws, started, contextId: game.contextId, actor: game.actor });
  }

  console.error('WAIT', WAIT_MS, 'ms');
  await new Promise(resolve => setTimeout(resolve, WAIT_MS));

  for (const session of sessions) {
    const actor = String(session.actor || session.started?.actor || session.tab.id).replace(/[^a-zA-Z0-9_-]/g, '');
    const trace = await evaluate(session.ws, 'window.__KVPV_TRACE?.export?.() || "[]"', session.contextId);
    const out = path.join(OUT, 'cdp-trace-' + actor + '-' + Date.now() + '.json');
    fs.writeFileSync(out, trace, 'utf8');
    console.error('SAVED', out, trace.length);
    await evaluate(session.ws, 'window.__KVPV_TRACE?.stop?.(); true', session.contextId);
    session.ws.close();
  }
})().catch(error => { console.error('FATAL', error.message); process.exitCode = 1; });
