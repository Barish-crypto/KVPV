'use strict';
/* Claude-play bridge: the only network path from Muse to the user's game.
 *
 * Safety shape (see docs/CLAUDE_PLAY.md):
 * - Binds loopback by default; a tailnet address (100.64.0.0/10) only when
 *   explicitly configured. Never 0.0.0.0, never a public address.
 * - Bearer token (32 random bytes) stored in .kvpv-live/bridge-token.txt,
 *   timing-safe compare, lockout after repeated failures, rotate supported.
 * - Allowlist only: no route accepts code/eval. Actions are frozen monitor
 *   expressions or CDP Input with validated coordinates.
 * - One session = one actor. Before every action the bridge re-checks the
 *   live actor matches the session and allowKNB is still false; captcha,
 *   actor drift or a spending prompt stops the session.
 * - Raw click/key is OFF unless KVPV_BRIDGE_RAW_INPUT=1.
 * - Watchdog: no heartbeat for 2 minutes -> all_off + bridge locked.
 * - Every command is journaled (scrubbed) and traced state-action-outcome.
 * CDP and dashboard/monitor stay loopback-only; this process is the gate.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const { STATE_EXPR } = require('./state-expr.cjs');
const { createTraceRecorder, createScrubber, loadOrCreateSecret } = require('./trace.cjs');
const { readConsoleEntries } = require('../live/console-log.cjs');

const DEFAULT_PORT = 3940;
const HEARTBEAT_TIMEOUT_MS = 2 * 60 * 1000;
const PRESETS = new Set(['tq_only', 'activities_on', 'all_off', 'all_on', 'daily_only', 'boss_only']);
const SKILL_CODES = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'KeyQ']);
const KEYS = new Set(['Escape', 'Enter', 'Space', 'Tab', 'KeyF', 'KeyE', 'KeyR', 'KeyQ', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']);

// ---------- bind policy ----------
function isLoopback(ip) {
  return ip === '127.0.0.1' || ip === '::1' || ip === 'localhost';
}
function isTailnetIp(ip) {
  const m = /^100\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(ip || ''));
  if (!m) return false;
  const second = Number(m[1]);
  return second >= 64 && second <= 127 && m.slice(2).every(o => Number(o) <= 255);
}
function detectTailnetIp() {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const iface of list || []) {
      if (iface.family === 'IPv4' && isTailnetIp(iface.address)) return iface.address;
    }
  }
  return null;
}
function resolveBind(env = process.env) {
  const explicit = String(env.KVPV_BRIDGE_BIND || '').trim();
  if (explicit) {
    if (!isLoopback(explicit) && !isTailnetIp(explicit)) {
      throw new Error(`KVPV_BRIDGE_BIND=${explicit} bị từ chối: bridge chỉ bind loopback hoặc IP tailnet 100.64.0.0/10, không bao giờ 0.0.0.0/public.`);
    }
    return explicit === 'localhost' ? '127.0.0.1' : explicit;
  }
  if (env.KVPV_BRIDGE_TAILNET === '1') {
    const ip = detectTailnetIp();
    if (!ip) throw new Error('KVPV_BRIDGE_TAILNET=1 nhưng không thấy IP tailnet 100.x nào. Cài/đăng nhập Tailscale trước, hoặc bỏ biến này để chạy loopback.');
    return ip;
  }
  return '127.0.0.1';
}

// ---------- token ----------
function tokenFile(root, name = 'bridge-token.txt') { return path.join(root, '.kvpv-live', name); }
function loadOrCreateToken(root, name = 'bridge-token.txt') {
  const file = tokenFile(root, name);
  try {
    const existing = fs.readFileSync(file, 'utf8').trim();
    if (/^[0-9a-f]{64}$/.test(existing)) return { token: existing, created: false, file };
  } catch (_) {}
  const token = crypto.randomBytes(32).toString('hex');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, token + '\n', { mode: 0o600 });
  return { token, created: true, file };
}
function rotateToken(root, name = 'bridge-token.txt') {
  const file = tokenFile(root, name);
  const token = crypto.randomBytes(32).toString('hex');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, token + '\n', { mode: 0o600 });
  return { token, file };
}
function tokenMatches(presented, expected) {
  const a = Buffer.from(String(presented || ''), 'utf8');
  const b = Buffer.from(String(expected || ''), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- default game deps (monitor reuse + CDP) ----------
function defaultDeps(root) {
  const monitor = require(path.join(root, 'monitor-local.cjs'));
  const { gameURL } = require(path.join(root, 'live', 'core.cjs'));

  async function gamePages() {
    const targets = await monitor.fetchJson(`http://127.0.0.1:${monitor.CDP_PORT}/json/list`);
    return (Array.isArray(targets) ? targets : []).filter(monitor.isCandidatePage).slice(0, 32);
  }

  // One CDP round-trip on the actor's tab: screenshot or raw input.
  async function cdpOnActorTab(actor, fn) {
    const pages = await gamePages();
    for (const page of pages) {
      const info = await monitor.evalExprInTab(page.webSocketDebuggerUrl, STATE_EXPR);
      if (!info || String(info.actor) !== String(actor)) continue;
      return fn(page.webSocketDebuggerUrl);
    }
    return { ok: false, error: 'actor_tab_not_found' };
  }

  function cdpCall(wsUrl, calls) {
    return new Promise((resolve) => {
      let settled = false;
      const done = (v) => { if (!settled) { settled = true; try { ws.close(); } catch (_) {} resolve(v); } };
      const timer = setTimeout(() => done({ ok: false, error: 'cdp_timeout' }), 8000);
      const ws = new WebSocket(wsUrl);
      let seq = 0;
      const pending = new Map();
      const send = (method, params = {}) => new Promise((res, rej) => {
        const id = ++seq;
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, method, params }));
      });
      ws.addEventListener('message', ev => {
        let msg; try { msg = JSON.parse(String(ev.data)); } catch (_) { return; }
        if (msg.id && pending.has(msg.id)) {
          const p = pending.get(msg.id); pending.delete(msg.id);
          if (msg.error) p.rej(new Error(msg.error.message || 'CDP error')); else p.res(msg.result);
        }
      });
      ws.addEventListener('error', () => { clearTimeout(timer); done({ ok: false, error: 'cdp_ws_error' }); });
      ws.addEventListener('open', async () => {
        try {
          const out = await calls(send);
          clearTimeout(timer);
          done(out);
        } catch (e) {
          clearTimeout(timer);
          done({ ok: false, error: String(e && e.message || e) });
        }
      });
    });
  }

  let snapshotInFlight = null;
  return {
    snapshot() {
      if (snapshotInFlight) return snapshotInFlight;
      snapshotInFlight = this.snapshotOnce().finally(() => { snapshotInFlight = null; });
      return snapshotInFlight;
    },
    async snapshotOnce() {
      const base = await (monitor.cachedPollCharacters ? monitor.cachedPollCharacters() : monitor.pollCharacters());
      const rows = [];
      let pages = [];
      try { pages = await gamePages(); } catch (_) {}
      const extras = new Map();
      await Promise.all(pages.map(async p => {
        const extra = await monitor.evalExprInTab(p.webSocketDebuggerUrl, STATE_EXPR);
        if (extra && extra.actor) extras.set(String(extra.actor), extra);
      }));
      for (const row of base.rows || []) {
        rows.push({ ...row, extra: extras.get(String(row.actor)) || null });
      }
      return { ok: base.ok, error: base.error || null, cdpPort: monitor.CDP_PORT, latestBuildId: base.latestBuildId, rows };
    },
    toggleModule: (actor, id, enable) => monitor.toggleModule(actor, id, enable),
    applyPreset: (actor, preset) => monitor.applyPreset(actor, preset),
    pressSkill: (actor, code) => monitor.pressActorSkill(actor, code),
    async allOff(actor) {
      const preset = await monitor.applyPreset(actor, 'all_off');
      const direct = await monitor.runInActorTab(actor, monitor.buildAllOffExpr(actor));
      return { ok: preset.ok !== false && direct.ok !== false, preset, direct };
    },
    screenshot(actor) {
      return cdpOnActorTab(actor, wsUrl => cdpCall(wsUrl, async send => {
        await send('Page.enable');
        const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70, captureBeyondViewport: false });
        if (!shot || !shot.data) return { ok: false, error: 'screenshot_empty' };
        return { ok: true, jpeg: Buffer.from(shot.data, 'base64') };
      }));
    },
    rawClick(actor, x, y) {
      return cdpOnActorTab(actor, wsUrl => cdpCall(wsUrl, async send => {
        const layout = await send('Page.getLayoutMetrics');
        const vp = layout.cssVisualViewport || layout.visualViewport || {};
        const px = Math.round(Number(vp.clientWidth || 1280) * x);
        const py = Math.round(Number(vp.clientHeight || 720) * y);
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'none', buttons: 0 });
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px, y: py, button: 'left', buttons: 1, clickCount: 1 });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: px, y: py, button: 'left', buttons: 0, clickCount: 1 });
        return { ok: true, px, py };
      }));
    },
    rawKey(actor, key) {
      return cdpOnActorTab(actor, wsUrl => cdpCall(wsUrl, async send => {
        await send('Input.dispatchKeyEvent', { type: 'keyDown', code: key, key });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', code: key, key });
        return { ok: true };
      }));
    },
    gameURL
  };
}

// ---------- server ----------
function createBridgeServer(opts = {}) {
  const root = opts.root || ROOT;
  const env = opts.env || process.env;
  const bind = opts.bind || resolveBind(env);
  const port = Number(opts.port ?? env.KVPV_BRIDGE_PORT ?? DEFAULT_PORT);
  const rawInput = opts.rawInput ?? (env.KVPV_BRIDGE_RAW_INPUT === '1');
  // Console relay mode (Abigail refused Tailscale, 2026-12-20): this
  // instance is exposed through an SSH tunnel (localhost.run, built into
  // Windows OpenSSH) so Muse can read the in-game console remotely.
  // It must therefore serve ONLY GET /api/console, with its own relay
  // token (never the control bridge token), so a leaked relay URL/token
  // can read scrubbed console lines and nothing else.
  const consoleOnly = opts.consoleOnly ?? (env.KVPV_BRIDGE_CONSOLE_ONLY === '1');
  const tokenName = consoleOnly ? 'relay-token.txt' : 'bridge-token.txt';
  const deps = opts.deps || defaultDeps(root);
  const now = opts.now || (() => Date.now());
  const heartbeatTimeoutMs = opts.heartbeatTimeoutMs || HEARTBEAT_TIMEOUT_MS;
  let token = opts.token ? opts.token : loadOrCreateToken(root, tokenName).token;
  let tokenMtimeMs = 0;
  // rotate-token writes the file from another process: hot-reload on change
  // so the old token really dies without a bridge restart.
  function currentToken() {
    if (!opts.token) {
      try {
        const st = fs.statSync(tokenFile(root, tokenName));
        if (st.mtimeMs !== tokenMtimeMs) {
          tokenMtimeMs = st.mtimeMs;
          const fresh = fs.readFileSync(tokenFile(root, tokenName), 'utf8').trim();
          if (/^[0-9a-f]{64}$/.test(fresh)) token = fresh;
        }
      } catch (_) {}
    }
    return token;
  }

  const liveDir = path.join(root, '.kvpv-live');
  fs.mkdirSync(liveDir, { recursive: true });
  const secret = loadOrCreateSecret(path.join(liveDir, 'bridge-hmac-secret.txt'));
  const { hashActor, scrub } = createScrubber(secret);

  const sessionId = new Date(now()).toISOString().replace(/[:.]/g, '-') + '-' + crypto.randomBytes(3).toString('hex');
  const trace = opts.trace === false ? null
    : createTraceRecorder({ root, sessionId, capBytes: opts.traceCapBytes, secret });
  const journalFile = path.join(liveDir, 'bridge-sessions', sessionId + '.jsonl');
  fs.mkdirSync(path.dirname(journalFile), { recursive: true });

  const state = {
    startedAt: now(),
    sessionActor: env.KVPV_BRIDGE_ACTOR ? String(env.KVPV_BRIDGE_ACTOR) : null,
    locked: false,
    lockReason: null,
    lastHeartbeatAt: now(),
    authFailures: new Map(), // per-source: one bad source must not lock out the real token
    authLockedUntil: new Map(),
    buckets: new Map()
  };

  function journal(kind, payload, actor) {
    const entry = { t: new Date(now()).toISOString(), kind, actorHash: hashActor(actor), payload: scrub(payload || {}) };
    try { if (fs.existsSync(journalFile) && fs.statSync(journalFile).size > 1048576) fs.renameSync(journalFile, journalFile + '.old');
      fs.appendFileSync(journalFile, JSON.stringify(entry) + '\n'); } catch (_) {}
    return entry;
  }

  function rateOk(bucket, limitPerSec) {
    const t = now();
    const hits = (state.buckets.get(bucket) || []).filter(ts => t - ts < 1000);
    if (hits.length >= limitPerSec) { state.buckets.set(bucket, hits); return false; }
    hits.push(t);
    state.buckets.set(bucket, hits);
    return true;
  }

  async function lockAndAllOff(reason) {
    if (state.locked) return;
    state.locked = true;
    state.lockReason = reason;
    journal('stop', { reason }, state.sessionActor);
    if (trace) trace.record('stop', { reason }, state.sessionActor);
    if (state.sessionActor) {
      try { await deps.allOff(state.sessionActor); } catch (_) {}
    }
  }

  // Watchdog: heartbeat is expected every ~30s from Muse.
  const watchdog = setInterval(() => {
    if (!state.locked && state.sessionActor && now() - state.lastHeartbeatAt > heartbeatTimeoutMs) {
      lockAndAllOff('heartbeat_timeout').catch(() => {});
    }
  }, Math.min(5000, Math.max(250, Math.floor(heartbeatTimeoutMs / 4))));
  if (watchdog.unref) watchdog.unref();

  function publicState(snap) {
    return {
      ok: snap.ok,
      error: snap.error || null,
      at: now(),
      latestBuildId: snap.latestBuildId || '',
      session: {
        actorHash: hashActor(state.sessionActor),
        locked: state.locked,
        lockReason: state.lockReason,
        rawInput
      },
      actors: (snap.rows || []).map(row => scrub({
        actor: row.actor,
        loaded: row.loaded, isDead: row.isDead, hpPct: row.hpPct, targetHpPct: row.targetHpPct,
        map: row.map, dailyJob: row.dailyJob, redDotPending: row.redDotPending,
        eventHold: row.eventHold, buildId: row.buildId, initErrors: row.initErrors,
        activeCount: row.activeCount, total: row.total,
        skillPackage: row.skillPackage, pkgInfo: row.pkgInfo, skill: row.skill,
        modules: (row.modules || []).map(m => ({ id: m.id, on: m.on, canToggle: m.canToggle, reason: m.r })),
        extra: row.extra ? { ...row.extra, actor: undefined } : null
      }))
    };
  }

  async function currentRow() {
    const snap = await deps.snapshot();
    const rows = snap.rows || [];
    if (!rows.length) return { snap, row: null };
    const row = state.sessionActor
      ? rows.find(r => String(r.actor) === String(state.sessionActor)) || null
      : rows[0];
    return { snap, row };
  }

  // Pre-action gate: session bound, actor still matches, allowKNB still
  // false, no captcha. Any failure locks the session.
  async function gate() {
    if (state.locked) return { ok: false, status: 423, error: 'bridge_locked:' + state.lockReason };
    if (!state.sessionActor) return { ok: false, status: 409, error: 'no_session: POST /api/session/start first' };
    const { snap, row } = await currentRow();
    if (!row) {
      // Rows exist but the session actor is gone = actor drift: lock now.
      // No rows at all (slow/frozen poll) must not kill the session.
      if ((snap.rows || []).length) {
        await lockAndAllOff('actor_missing');
        return { ok: false, status: 409, error: 'actor_missing_session_stopped' };
      }
      state.actorMissingStreak = (state.actorMissingStreak || 0) + 1;
      if (state.actorMissingStreak < 3) return { ok: false, status: 503, error: 'actor_temporarily_missing_retry' };
      await lockAndAllOff('actor_missing');
      return { ok: false, status: 409, error: 'actor_missing_session_stopped' };
    }
    state.actorMissingStreak = 0;
    if (!row.extra) return { ok: false, status: 503, error: 'actor_state_unknown_retry' };
    const extra = row.extra;
    if (extra.captcha) {
      await lockAndAllOff('captcha_detected');
      return { ok: false, status: 409, error: 'captcha_detected_session_stopped' };
    }
    if (extra.allowKNB !== false) {
      await lockAndAllOff('allowKNB_not_false');
      return { ok: false, status: 409, error: 'allowKNB_not_false_session_stopped' };
    }
    return { ok: true, row };
  }

  function sendJson(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'", 'Cross-Origin-Resource-Policy': 'same-origin', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(body));
  }

  function readBody(req) {
    return new Promise((resolve, reject) => {
      let body = '';
      req.on('data', chunk => { body += chunk; if (body.length > 16384) req.destroy(new Error('Body too large')); });
      req.on('end', () => { try { resolve(body ? JSON.parse(body) : {}); } catch (e) { reject(e); } });
      req.on('error', reject);
    });
  }

  async function handleAction(req, res, route, body) {
    const reason = String(body.reason || '').slice(0, 200);
    if (!reason) return sendJson(res, 400, { ok: false, error: 'reason_required' });
    if (state.locked) return sendJson(res, 423, { ok: false, error: 'bridge_locked:' + state.lockReason });

    // Validate allowlist/schema before touching the game.
    let run = null;
    let summary = {};
    if (route === '/api/module') {
      const id = String(body.id || '');
      if (!/^(KVPV_[A-Z0-9_]+|nightauto|standoff310|skillauto)$/.test(id)) {
        return sendJson(res, 400, { ok: false, error: 'module_not_allowlisted' });
      }
      if (typeof body.enable !== 'boolean') return sendJson(res, 400, { ok: false, error: 'enable_must_be_boolean' });
      summary = { id, enable: body.enable };
      run = actor => deps.toggleModule(actor, id, body.enable);
    } else if (route === '/api/preset') {
      const preset = String(body.preset || '');
      if (!PRESETS.has(preset)) return sendJson(res, 400, { ok: false, error: 'preset_not_allowlisted' });
      summary = { preset };
      run = async actor => {
        if (preset === 'daily_only') {
          const a = await deps.applyPreset(actor, 'activities_on');
          const b = await deps.toggleModule(actor, 'KVPV_SUMMON_BOSS', false);
          return { ok: a.ok !== false && b.ok !== false, a, b };
        }
        if (preset === 'boss_only') {
          const a = await deps.applyPreset(actor, 'tq_only');
          const b = await deps.toggleModule(actor, 'KVPV_SUMMON_BOSS', true);
          return { ok: a.ok !== false && b.ok !== false, a, b };
        }
        return deps.applyPreset(actor, preset);
      };
    } else if (route === '/api/skill') {
      const code = String(body.code || '');
      if (!SKILL_CODES.has(code)) return sendJson(res, 400, { ok: false, error: 'skill_code_not_allowlisted' });
      summary = { code };
      run = actor => deps.pressSkill(actor, code);
    } else if (route === '/api/click' || route === '/api/key') {
      if (!rawInput) return sendJson(res, 403, { ok: false, error: 'raw_input_disabled: set KVPV_BRIDGE_RAW_INPUT=1 on the user machine to enable' });
      if (route === '/api/click') {
        const x = Number(body.x), y = Number(body.y);
        if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return sendJson(res, 400, { ok: false, error: 'click_coords_must_be_0_to_1' });
        summary = { x, y };
        run = async actor => {
          if (trace) {
            const before = await deps.screenshot(actor).catch(() => null);
            if (before && before.ok) trace.screenshot(before.jpeg, 'before-click', actor);
          }
          const out = await deps.rawClick(actor, x, y);
          if (trace) {
            const after = await deps.screenshot(actor).catch(() => null);
            if (after && after.ok) trace.screenshot(after.jpeg, 'after-click', actor);
          }
          return out;
        };
      } else {
        const key = String(body.key || '');
        if (!KEYS.has(key)) return sendJson(res, 400, { ok: false, error: 'key_not_allowlisted' });
        summary = { key };
        run = actor => deps.rawKey(actor, key);
      }
    } else if (route === '/api/move') {
      // No verified native move API is exposed to modules; ground-clicking is
      // deliberately not a substitute. Codify a named action instead.
      return sendJson(res, 501, { ok: false, error: 'move_not_available: no verified native move API; use module/preset or raw click if enabled' });
    } else {
      return sendJson(res, 404, { ok: false, error: 'route_not_allowlisted' });
    }

    if (!rateOk('action', 1)) return sendJson(res, 429, { ok: false, error: 'rate_limited' });
    const g = await gate();
    if (!g.ok) {
      journal('action_rejected', { route, ...summary, reason, error: g.error }, state.sessionActor);
      return sendJson(res, g.status, { ok: false, error: g.error });
    }
    const before = publicState({ ok: true, rows: [g.row], latestBuildId: '' }).actors[0];
    if (trace) trace.record('action', { route, ...summary, reason, before }, state.sessionActor);
    let out;
    try {
      out = await run(state.sessionActor);
    } catch (e) {
      out = { ok: false, error: String(e && e.message || e) };
    }
    journal('action', { route, ...summary, reason, ok: out && out.ok !== false, error: out && out.error || null }, state.sessionActor);
    if (trace) trace.record('outcome', { route, ...summary, ok: out && out.ok !== false, error: out && out.error || null }, state.sessionActor);
    return sendJson(res, 200, scrub({ ok: out && out.ok !== false, result: out }));
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://bridge');
      const route = url.pathname;

      // Auth on every route, health included. Lockout is per source address
      // and a correct token is never locked out by someone else's failures.
      if (url.searchParams.has('token')) return sendJson(res, 400, { ok: false, error: 'token_in_query_forbidden' });
      const presented = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      const source = String(req.socket?.remoteAddress || 'unknown');
      if (!tokenMatches(presented, currentToken())) {
        if (now() < (state.authLockedUntil.get(source) || 0)) return sendJson(res, 423, { ok: false, error: 'auth_locked' });
        const failures = (state.authFailures.get(source) || []).filter(ts => now() - ts < 5 * 60 * 1000);
        failures.push(now());
        state.authFailures.set(source, failures);
        if (failures.length >= 10) {
          state.authLockedUntil.set(source, now() + 15 * 60 * 1000);
          journal('auth_lockout', { failures: failures.length });
        }
        return sendJson(res, 403, { ok: false, error: 'bad_token' });
      }
      state.authFailures.delete(source);

      if (consoleOnly && !(req.method === 'GET' && route === '/api/console')) {
        return sendJson(res, 403, { ok: false, error: 'console_only_relay' });
      }

      if (req.method === 'GET' && route === '/api/health') {
        if (!rateOk('read', 2)) return sendJson(res, 429, { ok: false, error: 'rate_limited' });
        const snap = await deps.snapshot();
        return sendJson(res, 200, {
          ok: true, bind, port, rawInput,
          locked: state.locked, lockReason: state.lockReason,
          sessionActorHash: hashActor(state.sessionActor),
          actors: (snap.rows || []).map(r => hashActor(r.actor)),
          cdpOk: snap.ok, latestBuildId: snap.latestBuildId || '',
          uptimeMs: now() - state.startedAt
        });
      }
      if (req.method === 'GET' && route === '/api/state') {
        if (!rateOk('read', 2)) return sendJson(res, 429, { ok: false, error: 'rate_limited' });
        const snap = await deps.snapshot();
        const pub = publicState(snap);
        if (trace && state.sessionActor && !state.locked) {
          trace.record('state', pub, state.sessionActor);
        }
        return sendJson(res, 200, pub);
      }
      if (req.method === 'GET' && route === '/api/screenshot') {
        if (!rateOk('screenshot', 1)) return sendJson(res, 429, { ok: false, error: 'rate_limited' });
        if (state.locked) return sendJson(res, 423, { ok: false, error: 'bridge_locked:' + state.lockReason });
        if (!state.sessionActor) return sendJson(res, 409, { ok: false, error: 'no_session' });
        const shot = await deps.screenshot(state.sessionActor);
        if (!shot || !shot.ok) return sendJson(res, 502, { ok: false, error: (shot && shot.error) || 'screenshot_failed' });
        if (trace) trace.screenshot(shot.jpeg, 'manual', state.sessionActor);
        res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store', 'X-KVPV-Contains-Identity': 'true' });
        return res.end(shot.jpeg);
      }
      if (req.method === 'GET' && route === '/api/console') {
        // In-game console captured by the extension (CDP Runtime/Log ->
        // native host -> .kvpv-live/console.jsonl). Read-only, same
        // auth/rate gate as every route; scrubbed on write and on read.
        if (!rateOk('read', 2)) return sendJson(res, 429, { ok: false, error: 'rate_limited' });
        const entries = readConsoleEntries(root, {
          since: Number(url.searchParams.get('since') || 0),
          limit: Number(url.searchParams.get('limit') || 200),
          level: url.searchParams.get('level') || ''
        });
        return sendJson(res, 200, scrub({ ok: true, entries }));
      }
      if (req.method === 'GET' && (route === '/api/logs' || route === '/api/session-log')) {
        if (!rateOk('read', 2)) return sendJson(res, 429, { ok: false, error: 'rate_limited' });
        const since = Number(url.searchParams.get('since') || 0);
        let lines = [];
        try { lines = fs.readFileSync(journalFile, 'utf8').trim().split('\n').filter(Boolean); } catch (_) {}
        const entries = lines.map(l => { try { return JSON.parse(l); } catch (_) { return null; } })
          .filter(e => e && Date.parse(e.t) >= since)
          .slice(-200);
        return sendJson(res, 200, { ok: true, entries });
      }

      if (req.method === 'POST') {
        const body = await readBody(req).catch(e => ({ __error: e.message }));
        if (body.__error) return sendJson(res, 400, { ok: false, error: body.__error });

        if (route === '/api/heartbeat') {
          state.lastHeartbeatAt = now();
          return sendJson(res, 200, { ok: true, locked: state.locked });
        }
        if (route === '/api/session/start') {
          if (state.locked) return sendJson(res, 423, { ok: false, error: 'bridge_locked:' + state.lockReason + ' (restart bridge on user machine)' });
          const { snap, row } = await currentRow();
          if (!row) return sendJson(res, 409, { ok: false, error: 'no_actor_tab: user must log in and enter the game first', cdpOk: snap.ok });
          if (body.actorHash && body.actorHash !== hashActor(row.actor)) {
            return sendJson(res, 409, { ok: false, error: 'actor_mismatch' });
          }
          const extra = row.extra || {};
          if (extra.captcha) return sendJson(res, 409, { ok: false, error: 'captcha_detected' });
          if (extra.allowKNB !== false) return sendJson(res, 409, { ok: false, error: 'allowKNB_not_false' });
          state.sessionActor = String(row.actor);
          state.lastHeartbeatAt = now();
          journal('session_start', { reason: String(body.reason || '').slice(0, 200), buildId: row.buildId || '' }, state.sessionActor);
          if (trace) trace.record('note', { event: 'session_start', reason: String(body.reason || '').slice(0, 200) }, state.sessionActor);
          return sendJson(res, 200, { ok: true, actorHash: hashActor(state.sessionActor), buildId: row.buildId || '', rawInput });
        }
        if (route === '/api/stop-all') {
          const reason = String(body.reason || 'stop_all').slice(0, 200);
          await lockAndAllOff('stop_all:' + reason);
          return sendJson(res, 200, { ok: true, locked: true });
        }
        return handleAction(req, res, route, body);
      }

      return sendJson(res, 404, { ok: false, error: 'route_not_allowlisted' });
    } catch (e) {
      return sendJson(res, 500, { ok: false, error: String(e && e.message || e) });
    }
  });

  return {
    server, state, bind, port, sessionId, journalFile, consoleOnly,
    trace,
    listen: () => new Promise(resolve => server.listen(port, bind, () => resolve(server.address()))),
    close: () => new Promise(resolve => {
      clearInterval(watchdog);
      if (trace) trace.close();
      server.close(() => resolve());
    }),
    _lockAndAllOff: lockAndAllOff
  };
}

if (require.main === module) {
  if (process.argv[2] === 'rotate-token') {
    const { file } = rotateToken(ROOT);
    console.log('Da rotate token bridge. Token moi nam trong ' + file + ' — gui token moi cho Muse, token cu da chet.');
    process.exit(0);
  }
  const env = process.env;
  if (process.argv[2] === 'console-relay') env.KVPV_BRIDGE_CONSOLE_ONLY = '1';
  if (env.KVPV_BRIDGE_CONSOLE_ONLY === '1' && !env.KVPV_BRIDGE_PORT) env.KVPV_BRIDGE_PORT = '3941';
  let bind;
  try { bind = resolveBind(env); } catch (e) { console.error('[KVPV Bridge] ' + e.message); process.exit(1); }
  const consoleOnly = env.KVPV_BRIDGE_CONSOLE_ONLY === '1';
  const { token, created, file } = loadOrCreateToken(ROOT, consoleOnly ? 'relay-token.txt' : 'bridge-token.txt');
  const bridge = createBridgeServer({ bind }); // no fixed token: rotate-token hot-reloads
  bridge.listen().then(addr => {
    console.log(`[KVPV Bridge] http://${addr.address}:${addr.port} (bind ${bind}, raw input ${env.KVPV_BRIDGE_RAW_INPUT === '1' ? 'BAT' : 'TAT'})`);
    if (created) {
      console.log('[KVPV Bridge] Token moi (chi in mot lan, gui cho Muse qua chat): ' + token);
      console.log('[KVPV Bridge] Token luu tai ' + file + ' — khong commit file nay.');
    } else {
      console.log('[KVPV Bridge] Dung token cu trong ' + file + ' (rotate: node bridge/server.cjs rotate-token).');
    }
    if (consoleOnly) {
      console.log('[KVPV Relay] Console-only: chi GET /api/console, token relay rieng o ' + file);
      console.log('[KVPV Relay] Mo tunnel (cua so khac): ssh -o StrictHostKeyChecking=accept-new -R 80:127.0.0.1:' + addr.port + ' nokey@localhost.run');
      console.log('[KVPV Relay] Gui Muse URL https://....lhr.life in ra + token relay. Dong cua so = dung relay.');
    } else {
      console.log('[KVPV Bridge] Dang nhap game truoc, roi bao Muse "vao di". Dong cua so nay = dung bridge.');
    }
  });
  const shutdown = async () => {
    console.log('[KVPV Bridge] Dang dung: all_off truoc khi thoat...');
    try { await bridge._lockAndAllOff('bridge_shutdown'); } catch (_) {}
    await bridge.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = {
  createBridgeServer, resolveBind, tokenFile, isLoopback, isTailnetIp, detectTailnetIp,
  loadOrCreateToken, rotateToken, tokenMatches, DEFAULT_PORT, HEARTBEAT_TIMEOUT_MS
};
