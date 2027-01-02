'use strict';
/* Live View for the local monitor: game-tab screenshot + console stream
 * over the monitor's existing CDP connection (port 9222, loopback only).
 *
 * Read-only by construction: the only CDP methods ever sent are
 * Runtime.enable, Log.enable, Page.enable and Page.captureScreenshot.
 * Nothing is evaluated in the page, no input is dispatched, no new port
 * is opened. The session exists only while the panel is open: the client
 * must keep polling, and an idle watchdog closes the socket when polling
 * stops (panel closed / monitor tab hidden for good).
 *
 * Pure helpers (ring buffer, redaction, event formatting, tab picking,
 * capture pacing) are exported for tests; createLiveView takes injected
 * listTabs/WebSocket so the whole session is testable with a fake CDP.
 */

const CONSOLE_MAX = 500;
const LINE_MAX = 1000;
const FRAME_MAX_B64 = 3_500_000; // ~2.6 MB JPEG; bigger frames are dropped, last good frame kept
const CAPTURE_TIMEOUT_MS = 4000;
const IDLE_STOP_MS = 20000;
const INTERVALS_MS = Object.freeze([500, 1000, 2000, 5000]);
const LEVELS = Object.freeze(['log', 'warn', 'error']);
// Screenshot quality tiers. Default "medium" (70) is sharper than the old
// fixed 55 that looked blurry in the live screenshot; fast capture of a
// large frame steps quality down automatically (see effectiveQuality).
const QUALITIES = Object.freeze({ low: 45, medium: 70, high: 85 });
const QUALITY_ORDER = Object.freeze(['low', 'medium', 'high']);
const DEBUG_JPEG_QUALITY = 80; // one-shot debug package frame

// Console text can carry the game URL (gg_id), bearer tokens, cookies or
// session ids when the game logs them. Same scrub family as trace
// redaction in monitor-local, applied to every line before it is stored.
function redactLogText(value) {
  return String(value ?? '')
    .replace(/([?&](?:gg_?id|token|access_token|session|auth|password)=)[^&\s"']+/gi, '$1[đã ẩn]')
    .replace(/\bBearer\s+[A-Za-z0-9._-]+/g, 'Bearer [đã ẩn]')
    .replace(/\b(gg_?id|token|access_token|session|cookie|password|passwd|secret|api[_-]?key)\s*[:=]\s*[^\s,;}"']+/gi, '$1=[đã ẩn]')
    // Analytics identity fields (live screenshot: "#account_id",
    // "#device_id", "#distinct_id" printed verbatim) and any other *_id
    // carrying a long UUID/number value. Short ids stay readable.
    .replace(/(["']?#?[\w-]*_id["']?\s*[:=]\s*["']?)[A-Za-z0-9][A-Za-z0-9_-]{7,}/gi, '$1[đã ẩn]')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(-\d+)*\b/gi, '[đã ẩn]')
    .replace(/\b[0-9a-f]{64}\b/gi, '[đã ẩn]')
    .slice(0, LINE_MAX);
}

// Game analytics (ThinkingData-style) dumps a JSON blob per page event and
// drowns the KVPV lines Rivera actually debugs with. Mark those entries so
// the panel hides them by default; warn/error and KVPV lines are never
// treated as noise, and a "hiện log game" toggle brings them back.
const ANALYTICS_MARKERS = /#event_name|#distinct_id|#account_id|#device_id|#lib_version|ta_page_|ta_app_/i;
function isAnalyticsNoise(text, level) {
  if (level && level !== 'log') return false;
  const s = String(text || '');
  if (/KVPV/i.test(s)) return false;
  return ANALYTICS_MARKERS.test(s);
}

function createRingBuffer(max = CONSOLE_MAX) {
  const cap = Math.max(1, Math.min(5000, Math.floor(max) || CONSOLE_MAX));
  let items = [];
  let seq = 0;
  return {
    push(entry) {
      seq += 1;
      const stored = { seq, ...entry };
      items.push(stored);
      if (items.length > cap) items = items.slice(items.length - cap);
      return stored;
    },
    since(afterSeq) {
      const after = Number.isFinite(afterSeq) ? afterSeq : 0;
      return items.filter(item => item.seq > after);
    },
    list() { return items.slice(); },
    clear() { items = []; },
    get size() { return items.length; },
    get latestSeq() { return seq; },
    get cap() { return cap; },
  };
}

function formatRemoteObject(arg) {
  if (!arg || typeof arg !== 'object') return '';
  if (arg.type === 'string') return String(arg.value ?? '');
  if (arg.type === 'number' || arg.type === 'boolean' || arg.type === 'bigint') return String(arg.value);
  if (arg.type === 'undefined') return 'undefined';
  if (arg.subtype === 'null') return 'null';
  if (arg.type === 'function') return '[function]';
  if (arg.type === 'symbol') return String(arg.description || '[symbol]');
  // Objects/errors: description carries "Error: msg" or "Object"/"Array(n)";
  // preview properties add a bounded, flat hint without deep inspection.
  const head = String(arg.description || arg.className || '[object]').split('\n')[0];
  const props = arg.preview && Array.isArray(arg.preview.properties) ? arg.preview.properties : [];
  if (!props.length) return head;
  const shown = props.slice(0, 8).map(p => {
    const v = p.value !== undefined ? String(p.value) : String(p.type || '');
    return `${p.name}: ${v.slice(0, 80)}`;
  });
  return `${head} { ${shown.join(', ')}${props.length > 8 ? ', …' : ''} }`;
}

const CONSOLE_TYPE_LEVEL = {
  log: 'log', info: 'log', debug: 'log', trace: 'log', dir: 'log',
  table: 'log', count: 'log', timeEnd: 'log', warning: 'warn',
  error: 'error', assert: 'error',
};
const LOG_LEVEL = { verbose: 'log', info: 'log', warning: 'warn', error: 'error' };

// One CDP event -> one console entry {at, level, text, source} or null.
function consoleEventToEntry(method, params, now = Date.now()) {
  if (!params || typeof params !== 'object') return null;
  if (method === 'Runtime.consoleAPICalled') {
    const level = CONSOLE_TYPE_LEVEL[params.type] || 'log';
    const text = (Array.isArray(params.args) ? params.args : [])
      .map(formatRemoteObject).filter(Boolean).join(' ');
    if (!text) return null;
    const entry = { at: now, level, text: redactLogText(text), source: 'console' };
    if (isAnalyticsNoise(text, level)) entry.noise = true;
    return entry;
  }
  if (method === 'Log.entryAdded' && params.entry) {
    const entry = params.entry;
    const text = String(entry.text || '').trim();
    if (!text) return null;
    const out = {
      at: Number.isFinite(entry.timestamp) ? entry.timestamp : now,
      level: LOG_LEVEL[entry.level] || 'log',
      text: redactLogText(text),
      source: String(entry.source || 'log'),
    };
    if (isAnalyticsNoise(text, out.level)) out.noise = true;
    return out;
  }
  if (method === 'Runtime.exceptionThrown' && params.exceptionDetails) {
    const d = params.exceptionDetails;
    const parts = [String(d.text || 'Uncaught')];
    const desc = d.exception && d.exception.description
      ? String(d.exception.description).split('\n').slice(0, 3).join(' · ')
      : '';
    if (desc && !parts[0].includes(desc)) parts.push(desc);
    return { at: now, level: 'error', text: redactLogText(parts.join(' ')), source: 'exception' };
  }
  return null;
}

function filterEntries(entries, { levels, keyword, showGame } = {}) {
  const wanted = Array.isArray(levels) && levels.length
    ? new Set(levels.filter(l => LEVELS.includes(l)))
    : null;
  const kw = String(keyword || '').trim().toLowerCase();
  return (Array.isArray(entries) ? entries : []).filter(entry => {
    // Analytics noise hidden by default; showGame brings it back. Entries
    // captured before the noise flag existed are re-checked by markers.
    if (showGame !== true && (entry.noise === true || isAnalyticsNoise(entry.text, entry.level))) return false;
    if (wanted && wanted.size && !wanted.has(entry.level)) return false;
    if (kw && !String(entry.text || '').toLowerCase().includes(kw)) return false;
    return true;
  });
}

// Tabs come from /json/list candidate game pages: {id, title, wsUrl}.
// Never expose the tab URL (it carries gg_id); title + short id only.
function publicTab(tab) {
  return { id: String(tab.id), title: redactLogText(String(tab.title || 'Tab game')).slice(0, 120) };
}
function pickTab(tabs, wantedId) {
  const list = Array.isArray(tabs) ? tabs.filter(t => t && t.id && t.wsUrl) : [];
  if (!list.length) return null;
  const wanted = String(wantedId || '');
  return list.find(t => String(t.id) === wanted) || list[0];
}

function normalizeIntervalMs(value) {
  const n = Number(value);
  return INTERVALS_MS.includes(n) ? n : 1000;
}

// Capture pacing / backpressure, shared by server enforcement and tests.
// A frame is only taken when the panel is watching, not paused, the
// monitor tab is visible, no earlier capture is still in flight, and the
// chosen interval has elapsed since the last capture started.
function shouldCapture({ watching, paused, hidden, inFlight, lastCaptureAt, now, intervalMs }) {
  if (!watching) return { ok: false, reason: 'not_watching' };
  if (paused) return { ok: false, reason: 'paused' };
  if (hidden) return { ok: false, reason: 'hidden' };
  if (inFlight) return { ok: false, reason: 'busy' };
  const interval = normalizeIntervalMs(intervalMs);
  const last = Number.isFinite(lastCaptureAt) ? lastCaptureAt : 0;
  if (now - last < interval) return { ok: false, reason: 'throttled', retryInMs: interval - (now - last) };
  return { ok: true, reason: 'due' };
}

function frameAgeMs(frame, now = Date.now()) {
  return frame && Number.isFinite(frame.at) ? Math.max(0, now - frame.at) : null;
}

function normalizeQuality(value) {
  const q = String(value || '').toLowerCase();
  return QUALITY_ORDER.includes(q) ? q : 'medium';
}

// Fast cadence + a large previous frame means the renderer/pipe is the
// bottleneck: step quality down instead of queueing bigger JPEGs.
function effectiveQuality(quality, intervalMs, lastFrameBytes) {
  let idx = QUALITY_ORDER.indexOf(normalizeQuality(quality));
  const bytes = Number.isFinite(lastFrameBytes) ? lastFrameBytes : 0;
  if (normalizeIntervalMs(intervalMs) <= 500 && bytes > 600_000) idx -= 1;
  if (normalizeIntervalMs(intervalMs) <= 500 && bytes > 1_200_000) idx -= 1;
  idx = Math.max(0, idx);
  const key = QUALITY_ORDER[idx];
  return { quality: key, jpegQuality: QUALITIES[key], downgraded: key !== normalizeQuality(quality) };
}

function screenshotParams(quality, intervalMs, lastFrameBytes) {
  // JPEG, current viewport only (no beyond-viewport stitching): bounded
  // cost on the game renderer, no layout forcing.
  const eff = effectiveQuality(quality, intervalMs, lastFrameBytes);
  return { format: 'jpeg', quality: eff.jpegQuality, fromSurface: true, captureBeyondViewport: false };
}

// Short paste-into-chat summary: current incidents + the newest KVPV /
// warn / error console lines (analytics noise excluded, already redacted
// at capture time; redact again so hand-built entries cannot leak ids).
function debugSummaryText({ at, tabTitle, build, commit, incidents, entries } = {}) {
  const when = Number.isFinite(at) ? new Date(at).toISOString() : new Date().toISOString();
  const lines = ['[KVPV debug] ' + when + (tabTitle ? ' · tab: ' + redactLogText(tabTitle).slice(0, 80) : '')];
  if (build || commit) lines.push('build: ' + (build || 'chưa có') + ' · commit: ' + (commit || 'chưa có'));
  const inc = Array.isArray(incidents) ? incidents : [];
  const rawTotal = inc.reduce((n, i) => n + (Number.isFinite(i && i.count) ? i.count : 1), 0);
  lines.push('Sự cố: ' + rawTotal + ' (' + inc.length + ' nhóm)');
  for (const i of inc.slice(0, 15)) {
    if (!i || typeof i !== 'object') continue;
    const count = Number.isFinite(i.count) && i.count > 1 ? ' ×' + i.count : '';
    const mods = Array.isArray(i.modules) && i.modules.length ? ' [' + i.modules.slice(0, 8).join(', ') + ']' : '';
    lines.push('- ' + String(i.severity || 'info') + ' · ' + String(i.reasonVi || i.reason || 'unknown') + count + mods);
  }
  const relevant = filterEntries(entries, { showGame: false })
    .filter(e => e.level !== 'log' || /KVPV/i.test(String(e.text || '')))
    .slice(-30);
  lines.push('Console KVPV/error gần nhất (' + relevant.length + '):');
  for (const e of relevant) {
    const t = Number.isFinite(e.at) ? new Date(e.at).toISOString().slice(11, 19) : '--:--:--';
    lines.push('[' + t + '] ' + String(e.level || 'log').toUpperCase() + ' ' + redactLogText(e.text));
  }
  return lines.join('\n').slice(0, 8000);
}

function createLiveView(deps = {}) {
  const listTabs = deps.listTabs;
  const WebSocketImpl = deps.WebSocketImpl || globalThis.WebSocket;
  const now = typeof deps.now === 'function' ? deps.now : Date.now;
  const idleStopMs = Number.isFinite(deps.idleStopMs) ? deps.idleStopMs : IDLE_STOP_MS;

  const consoleBuffer = createRingBuffer(CONSOLE_MAX);
  let ws = null;
  let tab = null; // {id, title, wsUrl}
  let connected = false;
  let connecting = null; // promise while a start() is in flight
  let lastError = '';
  let frame = null; // {data, at, bytes}
  let frameInFlight = false;
  let lastCaptureAt = 0;
  let lastSeenAt = 0; // last client poll; idle watchdog stops the session
  let seq = 0;
  const pending = new Map();

  function state(extra = {}) {
    return {
      ok: true,
      connected,
      tabId: tab ? String(tab.id) : '',
      tabTitle: tab ? publicTab(tab).title : '',
      error: lastError,
      frameAt: frame ? frame.at : null,
      frameAgeMs: frameAgeMs(frame, now()),
      consoleSize: consoleBuffer.size,
      latestSeq: consoleBuffer.latestSeq,
      ...extra,
    };
  }

  function closeSocket(reason) {
    const sock = ws;
    ws = null;
    connected = false;
    for (const p of pending.values()) p.rej(new Error('cdp_closed'));
    pending.clear();
    if (sock) { try { sock.close(); } catch (_) {} }
    if (reason) lastError = reason;
  }

  function send(method, params = {}, timeoutMs = CAPTURE_TIMEOUT_MS) {
    return new Promise((resolve, reject) => {
      if (!ws || !connected) { reject(new Error('not_connected')); return; }
      const id = ++seq;
      const timer = setTimeout(() => {
        if (pending.delete(id)) reject(new Error('cdp_timeout'));
      }, timeoutMs);
      if (timer.unref) timer.unref();
      pending.set(id, {
        res: v => { clearTimeout(timer); resolve(v); },
        rej: e => { clearTimeout(timer); reject(e); },
      });
      try { ws.send(JSON.stringify({ id, method, params })); }
      catch (e) { pending.delete(id); clearTimeout(timer); reject(e); }
    });
  }

  async function tabs() {
    lastSeenAt = now();
    let list;
    try {
      list = await listTabs();
    } catch (e) {
      lastError = String((e && e.message) || e);
      return state({ ok: false, tabs: [], error: lastError });
    }
    const picked = (Array.isArray(list) ? list : []).filter(t => t && t.id && t.wsUrl);
    if (!picked.length && !connected) {
      lastError = 'Chưa thấy tab game nào trên cổng CDP. Mở game bằng MO_CHROME_CHONG_THROTTLE.bat (Chrome) hoặc MO_EDGE_CHONG_THROTTLE.bat (Edge) rồi thử lại.';
    } else if (picked.length && !connected) {
      lastError = '';
    }
    return state({ tabs: picked.map(publicTab) });
  }

  async function start(wantedTabId) {
    lastSeenAt = now();
    if (connecting) return connecting;
    connecting = (async () => {
      let list;
      try {
        list = await listTabs();
      } catch (e) {
        lastError = String((e && e.message) || e);
        return state({ ok: false, error: lastError });
      }
      const picked = pickTab(list, wantedTabId);
      if (!picked) {
        lastError = 'Chưa thấy tab game nào trên cổng CDP. Mở game bằng MO_CHROME_CHONG_THROTTLE.bat (Chrome) hoặc MO_EDGE_CHONG_THROTTLE.bat (Edge) rồi thử lại.';
        return state({ ok: false, error: lastError });
      }
      if (connected && tab && String(tab.id) === String(picked.id)) return state();
      // Switching tabs: fresh console + frame so lines never mix accounts.
      closeSocket('');
      consoleBuffer.clear();
      frame = null;
      lastCaptureAt = 0;
      tab = picked;
      lastError = '';
      const sock = new WebSocketImpl(picked.wsUrl);
      ws = sock;
      const opened = await new Promise(resolve => {
        let done = false;
        const finish = ok => { if (!done) { done = true; resolve(ok); } };
        sock.addEventListener('open', () => finish(true));
        sock.addEventListener('error', () => finish(false));
        setTimeout(() => finish(false), CAPTURE_TIMEOUT_MS).unref?.();
      });
      if (!opened || ws !== sock) {
        if (ws === sock) closeSocket('Không nối được tới tab game qua CDP (tab có thể đã đóng).');
        return state({ ok: false });
      }
      connected = true;
      sock.addEventListener('message', ev => {
        if (ws !== sock) return;
        let msg;
        try { msg = JSON.parse(String(ev.data)); } catch (_) { return; }
        if (msg.id && pending.has(msg.id)) {
          const p = pending.get(msg.id);
          pending.delete(msg.id);
          if (msg.error) p.rej(new Error(msg.error.message || 'CDP error'));
          else p.res(msg.result);
          return;
        }
        const entry = consoleEventToEntry(msg.method, msg.params, now());
        if (entry) consoleBuffer.push(entry);
      });
      sock.addEventListener('close', () => {
        if (ws !== sock) return;
        closeSocket('Tab game đã đóng hoặc mất kết nối CDP. Ảnh cuối và log vẫn giữ ở dưới.');
      });
      sock.addEventListener('error', () => {
        if (ws !== sock) return;
        lastError = 'Kết nối CDP tới tab game gặp lỗi.';
      });
      try {
        // Read-only domains only. Runtime/Log feed the console stream,
        // Page is required before captureScreenshot on some builds.
        await send('Runtime.enable');
        await send('Log.enable');
        await send('Page.enable');
      } catch (_) {
        // Screenshot may still work without one domain; surface, don't die.
        lastError = 'Bật luồng console chưa trọn vẹn, ảnh màn hình vẫn thử chụp được.';
      }
      return state();
    })();
    try { return await connecting; } finally { connecting = null; }
  }

  async function captureFrame({ intervalMs, paused, hidden, quality } = {}) {
    lastSeenAt = now();
    const gate = shouldCapture({
      watching: connected, paused: paused === true, hidden: hidden === true,
      inFlight: frameInFlight, lastCaptureAt, now: now(), intervalMs,
    });
    if (!gate.ok) {
      return state({
        captured: false, reason: gate.reason,
        retryInMs: gate.retryInMs || 0,
        frame: frame ? frame.data : null,
      });
    }
    frameInFlight = true;
    lastCaptureAt = now();
    try {
      const eff = effectiveQuality(quality, intervalMs, frame ? frame.bytes : 0);
      const result = await send('Page.captureScreenshot', screenshotParams(quality, intervalMs, frame ? frame.bytes : 0));
      const data = result && typeof result.data === 'string' ? result.data : '';
      if (!data) throw new Error('empty_frame');
      if (data.length > FRAME_MAX_B64) {
        lastError = 'Ảnh chụp quá lớn nên đã bỏ qua frame này, giữ ảnh trước.';
        return state({ captured: false, reason: 'frame_too_large', frame: frame ? frame.data : null });
      }
      frame = { data, at: now(), bytes: Math.floor(data.length * 3 / 4), quality: eff.quality, jpegQuality: eff.jpegQuality };
      lastError = '';
      return state({ captured: true, reason: 'ok', frame: frame.data, frameBytes: frame.bytes, quality: eff.quality, jpegQuality: eff.jpegQuality, qualityDowngraded: eff.downgraded });
    } catch (e) {
      const msg = String((e && e.message) || e);
      lastError = msg === 'cdp_timeout'
        ? 'Chụp màn hình quá lâu (tab game có thể đang treo), giữ ảnh cuối.'
        : msg === 'not_connected' || msg === 'cdp_closed'
          ? 'Tab game đã đóng hoặc mất kết nối CDP. Ảnh cuối và log vẫn giữ ở dưới.'
          : 'Chụp màn hình lỗi: ' + msg;
      return state({ captured: false, reason: 'capture_error', frame: frame ? frame.data : null });
    } finally {
      frameInFlight = false;
    }
  }

  // One-shot sharper frame for the debug package (JPEG q80). Respects an
  // in-flight capture instead of stacking a second screenshot; when the
  // tab is gone the last frame is returned with its age, never a fake.
  async function captureDebugFrame() {
    lastSeenAt = now();
    if (!connected || frameInFlight) {
      return state({
        captured: false,
        reason: frameInFlight ? 'busy' : 'not_watching',
        frame: frame ? frame.data : null,
        frameBytes: frame ? frame.bytes : null,
        quality: frame ? frame.quality || null : null,
        jpegQuality: frame ? frame.jpegQuality || null : null,
      });
    }
    frameInFlight = true;
    lastCaptureAt = now();
    try {
      const result = await send('Page.captureScreenshot', {
        format: 'jpeg', quality: DEBUG_JPEG_QUALITY, fromSurface: true, captureBeyondViewport: false,
      });
      const data = result && typeof result.data === 'string' ? result.data : '';
      if (!data) throw new Error('empty_frame');
      if (data.length > FRAME_MAX_B64) {
        return state({ captured: false, reason: 'frame_too_large', frame: frame ? frame.data : null });
      }
      frame = { data, at: now(), bytes: Math.floor(data.length * 3 / 4), quality: 'debug', jpegQuality: DEBUG_JPEG_QUALITY };
      lastError = '';
      return state({ captured: true, reason: 'ok', frame: frame.data, frameBytes: frame.bytes, quality: 'debug', jpegQuality: DEBUG_JPEG_QUALITY });
    } catch (e) {
      const msg = String((e && e.message) || e);
      lastError = 'Chụp ảnh debug lỗi: ' + msg + ' (giữ ảnh cuối).';
      return state({ captured: false, reason: 'capture_error', frame: frame ? frame.data : null });
    } finally {
      frameInFlight = false;
    }
  }

  // Everything the debug package needs from this session, already
  // redacted at capture time. Screenshot data rides separately so the
  // caller's redactor never truncates the base64.
  function debugSnapshot() {
    lastSeenAt = now();
    return {
      connected,
      tabId: tab ? String(tab.id) : '',
      tabTitle: tab ? publicTab(tab).title : '',
      error: lastError,
      frame: frame ? { data: frame.data, at: frame.at, bytes: frame.bytes, quality: frame.quality || null, jpegQuality: frame.jpegQuality || null } : null,
      frameAgeMs: frameAgeMs(frame, now()),
      entries: consoleBuffer.list(),
    };
  }

  function consoleSince(afterSeq) {
    lastSeenAt = now();
    return state({ entries: consoleBuffer.since(afterSeq) });
  }

  function stop() {
    closeSocket('');
    tab = null;
    return state();
  }

  // Panel closed => polls stop => socket closes itself. No screenshot or
  // console cost while nobody is watching.
  const watchdog = setInterval(() => {
    if (connected && lastSeenAt && now() - lastSeenAt > idleStopMs) {
      closeSocket('Live View tự tắt vì panel không còn được xem.');
      tab = null;
    }
  }, 5000);
  if (watchdog.unref) watchdog.unref();

  return {
    tabs, start, captureFrame, captureDebugFrame, debugSnapshot, consoleSince, stop, state,
    _internals: () => ({ connected, frameInFlight, consoleSize: consoleBuffer.size, hasFrame: !!frame }),
  };
}

module.exports = {
  CONSOLE_MAX, FRAME_MAX_B64, INTERVALS_MS, LEVELS, QUALITIES, DEBUG_JPEG_QUALITY,
  redactLogText, isAnalyticsNoise, createRingBuffer, formatRemoteObject, consoleEventToEntry,
  filterEntries, publicTab, pickTab, normalizeIntervalMs, normalizeQuality, effectiveQuality,
  shouldCapture, frameAgeMs, screenshotParams, debugSummaryText, createLiveView,
};
