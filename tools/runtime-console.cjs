'use strict';
/*
 * Controlled runtime harness for the generated KVPV bundle.
 *
 * Boots KVPV_V1_FULL.js in a Node vm with a deterministic fake game world:
 * actor/scene/panel/socket/Laya/storage/document, a virtual clock and timer
 * queue, bounded console/native-call capture, and callback/frame metrics.
 * No live game, browser, network or native RPC is touched; every "native"
 * call below is recorded in memory only.
 *
 * Compatibility: makeHarness/boot/advance/invoke/driveFarRing/report keep
 * their original shapes for tools/module-scenarios.cjs. QA additions are
 * advanceExact/advanceFrames/advanceAsync, setWorld/mutate, snapshot and
 * metrics in report().
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_BUNDLE = 'KVPV_V1_FULL.js';
const FRAME_MS = 1000 / 60;

function boundedLimit(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function pushBounded(list, item, limit) {
  list.push(item);
  if (limit === 0) list.length = 0;
  else if (list.length > limit) list.splice(0, list.length - limit);
  return item;
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[index];
}

function summarizeDurations(values) {
  if (!values.length) return { count: 0, totalMs: 0, meanMs: 0, p50Ms: 0, p95Ms: 0, p99Ms: 0, maxMs: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const total = sorted.reduce((sum, value) => sum + value, 0);
  return {
    count: sorted.length,
    totalMs: total,
    meanMs: total / sorted.length,
    p50Ms: percentile(sorted, 0.5),
    p95Ms: percentile(sorted, 0.95),
    p99Ms: percentile(sorted, 0.99),
    maxMs: sorted.at(-1)
  };
}

function makeStorage(seed = {}, faults = {}) {
  const data = new Map(Object.entries(seed).map(([key, value]) => [String(key), String(value)]));
  return {
    getItem: key => (data.has(String(key)) ? data.get(String(key)) : null),
    setItem: (key, value) => {
      if (faults.quota) throw Object.assign(Error('storage quota exceeded (harness)'), { name: 'QuotaExceededError' });
      data.set(String(key), String(value));
    },
    removeItem: key => { data.delete(String(key)); },
    clear: () => { data.clear(); },
    key: index => Array.from(data.keys())[Number(index)] ?? null,
    get length() { return data.size; },
    dump: () => Object.fromEntries(data)
  };
}

function makeEventTarget() {
  const listeners = new Map(); // type -> Map<caller, Map<method, once>>
  return {
    on(type, caller, method, once = false) {
      if (typeof method !== 'function') return this;
      const byCaller = listeners.get(type) || new Map();
      listeners.set(type, byCaller);
      const byMethod = byCaller.get(caller) || new Map();
      byCaller.set(caller, byMethod);
      byMethod.set(method, once === true);
      return this;
    },
    once(type, caller, method) { return this.on(type, caller, method, true); },
    off(type, caller, method) {
      const byCaller = listeners.get(type);
      if (!byCaller) return this;
      if (caller === undefined) listeners.delete(type);
      else if (method === undefined) byCaller.delete(caller);
      else byCaller.get(caller)?.delete(method);
      return this;
    },
    offAll(caller) {
      for (const byCaller of listeners.values()) byCaller.delete(caller);
      return this;
    },
    hasListener(type) {
      const byCaller = listeners.get(type);
      return !!byCaller && [...byCaller.values()].some(byMethod => byMethod.size > 0);
    },
    event(type, data) {
      const byCaller = listeners.get(type);
      if (!byCaller) return false;
      let fired = false;
      for (const [caller, byMethod] of [...byCaller.entries()]) {
        for (const [method, once] of [...byMethod.entries()]) {
          if (once) byMethod.delete(method);
          method.call(caller, data);
          fired = true;
        }
      }
      return fired;
    },
    listenerCount() {
      let total = 0;
      for (const byCaller of listeners.values())
        for (const byMethod of byCaller.values()) total += byMethod.size;
      return total;
    }
  };
}

function makeIndexedDB(seed = {}, faults = {}) {
  const databases = new Map();
  const later = fn => queueMicrotask(() => { try { fn(); } catch (_) {} });
  function storeApi(db, name) {
    const store = db.stores.get(name);
    if (!store) throw Error('object store missing: ' + name);
    return {
      put(value, key) {
        const actualKey = key ?? value?.[store.keyPath];
        const req = { result: actualKey, error: null };
        if (faults.quota) {
          req.error = Object.assign(Error('quota exceeded (harness)'), { name: 'QuotaExceededError' });
          later(() => req.onerror?.());
          return req;
        }
        store.rows.set(String(actualKey), value);
        later(() => req.onsuccess?.());
        return req;
      },
      add(value, key) {
        const actualKey = key ?? value?.[store.keyPath];
        const req = { result: actualKey, error: null };
        if (store.rows.has(String(actualKey))) {
          req.error = Object.assign(Error('key already exists'), { name: 'ConstraintError' });
          later(() => req.onerror?.());
          return req;
        }
        store.rows.set(String(actualKey), value);
        later(() => req.onsuccess?.());
        return req;
      },
      getAll() {
        const req = { result: [...store.rows.values()], error: null };
        later(() => req.onsuccess?.());
        return req;
      },
      count() {
        const req = { result: store.rows.size, error: null };
        later(() => req.onsuccess?.());
        return req;
      },
      clear() {
        store.rows.clear();
        const req = { result: undefined, error: null };
        later(() => req.onsuccess?.());
        return req;
      },
      get(key) {
        const req = { result: store.rows.get(String(key)) ?? null, error: null };
        later(() => req.onsuccess?.());
        return req;
      },
      delete(key) {
        store.rows.delete(String(key));
        const req = { result: undefined, error: null };
        later(() => req.onsuccess?.());
        return req;
      },
      openCursor(range, direction) {
        const rows = [...store.rows.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
        if (direction === 'prev') rows.reverse();
        let index = 0;
        const req = { result: null, error: null };
        const step = () => {
          if (index >= rows.length) req.result = null;
          else {
            const [key, value] = rows[index++];
            req.result = { key, value, continue: () => later(step) };
          }
          req.onsuccess?.();
        };
        later(step);
        return req;
      }
    };
  }
  function dbApi(db) {
    return {
      objectStoreNames: { contains: name => db.stores.has(name) },
      createObjectStore(name, options = {}) {
        if (!db.stores.has(name))
          db.stores.set(name, { keyPath: options.keyPath || null, rows: new Map() });
        return storeApi(db, name);
      },
      transaction(name) {
        const tx = {
          objectStore: storeName => storeApi(db, storeName || name),
          oncomplete: null, onabort: null, onerror: null, aborted: false,
          abort() { tx.aborted = true; later(() => tx.onabort?.()); }
        };
        later(() => { if (!tx.aborted) tx.oncomplete?.(); });
        return tx;
      },
      get version() { return db.version || 1; },
      close() { db.closed = true; }
    };
  }
  for (const [dbName, stores] of Object.entries(seed)) {
    const db = { stores: new Map(), version: 1 };
    for (const [storeName, rows] of Object.entries(stores || {})) {
      const keyPath = storeName === 'answers' ? 'questionKey' : null;
      db.stores.set(storeName, {
        keyPath,
        rows: new Map((rows || []).map(row => [String(row?.[keyPath] ?? row?.key ?? ''), row]))
      });
    }
    databases.set(dbName, db);
  }
  return {
    open(name, version) {
      if (!databases.has(name)) databases.set(name, { stores: new Map(), version: 0 });
      const db = databases.get(name);
      const req = { result: dbApi(db), error: null, onblocked: null };
      later(() => {
        if (faults.blocked) { req.onblocked?.(); return; }
        const wanted = Number(version) || db.version || 1;
        if (wanted > (db.version || 0) || !db.stores.size) {
          const oldVersion = db.version || 0;
          db.version = wanted;
          req.onupgradeneeded?.({ oldVersion, newVersion: wanted, target: req });
        }
        req.onsuccess?.();
      });
      return req;
    },
    deleteDatabase(name) {
      databases.delete(name);
      const req = { result: undefined, error: null };
      later(() => req.onsuccess?.());
      return req;
    }
  };
}

function makeHarness(options = {}) {
  const bundlePath = path.resolve(ROOT, options.bundle || DEFAULT_BUNDLE);
  const source = fs.readFileSync(bundlePath, 'utf8');
  const actor = String(options.actor || '10228867268946');
  const startMs = Number(options.startMs || 1_700_000_000_000);
  let now = startMs;
  let nextHandle = 1;
  let booted = false;
  const jobs = new Map();

  // Deterministic RNG (mulberry32). Math.random in the bundle is seeded so a
  // fuzz seed reproduces the same run on every machine.
  let rngState = (Number(options.seed ?? 12) >>> 0) || 1;
  const random = () => {
    rngState = (rngState + 0x6D2B79F5) >>> 0;
    let t = rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const consoleLimit = boundedLimit(options.consoleLimit, 2000);
  const errorLimit = boundedLimit(options.errorLimit, 500);
  const nativeLimit = boundedLimit(options.nativeLimit, 2000);
  const consoleRecords = [];
  const consoleErrorRecords = [];
  const consoleCounts = {};
  const uncaught = [];
  let uncaughtCount = 0;
  const native = {
    casts: [], moves: [], selects: [], sceneCalls: [], socketSends: [],
    panelCalls: [], reconnects: []
  };
  const nativeCounts = Object.fromEntries(Object.keys(native).map(key => [key, 0]));
  // Violation counters are exact even after bounded record arrays evict old
  // entries during a compressed day.
  const violations = { castWhileDead: 0, castWhileOffline: 0, moveWhileDead: 0, noTouchSceneCalls: 0 };
  const NO_TOUCH_MAPS = new Set([2301, 2311, 2321, 2331, 2721, 2081, 2071]);
  const recordNative = (kind, item) => {
    nativeCounts[kind]++;
    if (kind === 'casts' && item?.dead) violations.castWhileDead++;
    if (kind === 'casts' && item?.socket !== 1) violations.castWhileOffline++;
    if (kind === 'moves' && item?.dead) violations.moveWhileDead++;
    if (kind === 'sceneCalls' && NO_TOUCH_MAPS.has(Number(item?.[0]))) violations.noTouchSceneCalls++;
    return pushBounded(native[kind], item, nativeLimit);
  };

  const metrics = {
    bootMs: 0,
    callbacks: 0,
    callbackErrors: 0,
    durations: [],
    batches: [],
    lateness: [],
    frames: 0,
    frameOverruns: 0,
    maxActiveJobs: 0,
    heapStart: process.memoryUsage().heapUsed
  };
  const recordSample = (list, value) => {
    // Reservoir cap: long-day runs must not grow metric arrays without bound.
    if (list.length < 20000) list.push(value);
    else if (random() < 20000 / Math.max(1, metrics.callbacks))
      list[Math.floor(random() * list.length)] = value;
  };

  const capture = level => (...args) => {
    consoleCounts[level] = (consoleCounts[level] || 0) + 1;
    const message = args.map(arg => {
      try { return typeof arg === 'string' ? arg : JSON.stringify(arg); }
      catch (_) { return String(arg); }
    }).join(' ');
    const record = { level, message, at: now };
    if (level === 'error' && typeof sandbox !== 'undefined') {
      record.deps = {
        actor: sandbox.__KVPV_OWN_ACTOR_ID,
        daily: typeof sandbox.KVPV_DAILY?.quickState,
        v8: typeof sandbox.KVPV_V8?.toggle,
        events13: typeof sandbox.KVPV_EVENTS13?.status,
        events24: typeof sandbox.KVPV_EVENTS24?.status,
        events25: typeof sandbox.KVPV_EVENTS25?.status
      };
    }
    pushBounded(consoleRecords, record, consoleLimit);
    if (level === 'error') pushBounded(consoleErrorRecords, record, errorLimit);
  };
  const consoleStub = {
    log: capture('log'), info: capture('info'), warn: capture('warn'),
    error: capture('error'), debug: capture('debug'), table: capture('table'),
    trace: capture('trace'), dir: capture('dir'), group: capture('group'),
    groupEnd: capture('groupEnd'), clear: capture('clear'), assert: capture('assert'),
    count: capture('count'), time: capture('time'), timeEnd: capture('timeEnd')
  };
  const recordUncaught = (sourceName, error) => {
    uncaughtCount++;
    pushBounded(uncaught, { source: sourceName, message: String(error?.stack || error), at: now }, errorLimit);
  };

  const scenario = String(options.scenario || '').toUpperCase();
  const linhLong = scenario === 'LINH_LUNG';
  const thienQuan = scenario === 'THIEN_QUAN';
  const phuVan = scenario === 'PHU_VAN';
  const mission = options.inMission === true || linhLong || thienQuan || phuVan;
  const farScene = linhLong ? 7301 : thienQuan ? 2995 : phuVan ? 2201 : 1;
  const farFloor = 139;

  const world = {
    actorId: actor,
    dead: false,
    hp: 100,
    maxHp: 100,
    level: 100,
    position: { x: 0, y: 0 },
    mapId: mission ? farScene : 1,
    sceneType: thienQuan ? 35 : 1,
    commonScene: !mission,
    inMission: mission,
    monsters: [],
    socketReadyState: options.socketReadyState ?? 1,
    socketAutoRecover: options.socketAutoRecover !== false,
    socketSendThrows: false,
    reconnectMs: Number(options.reconnectMs ?? 1000),
    sceneAck: options.sceneAck !== false,
    sceneAckMs: Number(options.sceneAckMs ?? 0),
    hidden: false,
    focused: true,
    online: true,
    layaScale: 1, clockSkewMs: 0, fps: 60, money: 0, fight: 0, level: 1, exp: 0, contri: 0, era: 0, zq: 0, honor: 0, xj: 0,
    target: scenario ? 'boss' : null,
    boss: { id: '9900001', occ: 99, hp: 1000, maxHp: 1000, x: scenario ? 307 : 10, y: 0 },
    skillRows: options.stallSkill ? [] : [[8005, 0, 0]],
    moveRunning: false,
    moveGoal: null,
    panels: new Map(),
    reloads: 0,
    fetches: 0
  };

  const storageFaults = {};
  const localStorageStub = makeStorage(options.localStorage, storageFaults);
  const sessionStorageStub = makeStorage(options.sessionStorage, storageFaults);
  const windowListeners = makeEventTarget();
  const documentListeners = makeEventTarget();

  function makeElement(tag = 'div') {
    const listeners = makeEventTarget();
    return {
      tagName: String(tag).toUpperCase(),
      style: {}, dataset: {}, children: [], files: [],
      textContent: '', innerHTML: '', value: '', disabled: false,
      setAttribute(name, value) { this[name] = value; },
      getAttribute(name) { return this[name] ?? null; },
      appendChild(child) { this.children.push(child); return child; },
      removeChild(child) { this.children = this.children.filter(item => item !== child); return child; },
      remove() {},
      click() { listeners.event('click', { target: this }); },
      addEventListener: (type, fn) => listeners.on(type, null, fn),
      removeEventListener: (type, fn) => listeners.off(type, null, fn),
      querySelector: () => null,
      querySelectorAll: () => []
    };
  }
  const documentStub = {
    get hidden() { return world.hidden; },
    get visibilityState() { return world.hidden ? 'hidden' : 'visible'; },
    hasFocus: () => world.focused && !world.hidden,
    addEventListener: (type, fn) => documentListeners.on(type, null, fn),
    removeEventListener: (type, fn) => documentListeners.off(type, null, fn),
    dispatchEvent: event => documentListeners.event(event?.type, event),
    querySelector: () => null, querySelectorAll: () => [],
    getElementById: () => null,
    createElement: tag => makeElement(tag),
    body: makeElement('body'),
    documentElement: makeElement('html')
  };

  // Exact advance uses a lazy binary heap. Entries carry the job version so
  // clears/reschedules made by callbacks (or by coarse/frame advance) are
  // skipped instead of firing a stale due time.
  let exactHeap = null;
  const heapLess = (a, b) => a.next < b.next || (a.next === b.next && a.handle < b.handle);
  function heapPush(entry) {
    const heap = exactHeap;
    heap.push(entry);
    let index = heap.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (!heapLess(heap[index], heap[parent])) break;
      [heap[index], heap[parent]] = [heap[parent], heap[index]];
      index = parent;
    }
  }
  function heapPop() {
    const heap = exactHeap;
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let index = 0;
      while (true) {
        const left = index * 2 + 1, right = left + 1;
        let smallest = index;
        if (left < heap.length && heapLess(heap[left], heap[smallest])) smallest = left;
        if (right < heap.length && heapLess(heap[right], heap[smallest])) smallest = right;
        if (smallest === index) break;
        [heap[index], heap[smallest]] = [heap[smallest], heap[index]];
        index = smallest;
      }
    }
    return top;
  }
  function queueExact(job) {
    if (exactHeap) heapPush({ next: job.next, handle: job.handle, version: job.version });
  }
  function timerSource() {
    if (options.traceTimers === false) return '';
    const bundleName = path.basename(bundlePath);
    return String(new Error().stack || '').split('\n')
      .map(line => line.trim().replace(/^at\s+/, ''))
      .filter(line => line.includes(bundleName))
      .slice(0, 3)
      .map(line => line.replace(bundlePath, bundleName))
      .join(' <- ');
  }
  function schedule(kind, fn, delay, args = [], extra = {}) {
    const handle = nextHandle++;
    const delayMs = Math.max(0, Number(delay) || 0);
    const job = {
      handle, kind, fn, delay: delayMs, args,
      next: now + delayMs, version: 0,
      label: extra.label || fn?.name || 'anonymous',
      source: extra.source || timerSource(),
      caller: extra.caller, method: extra.method,
      createdAt: now, fires: 0, totalMs: 0, maxMs: 0,
      lastDurationMs: 0, lastLatenessMs: 0, totalLatenessMs: 0
    };
    jobs.set(handle, job);
    queueExact(job);
    metrics.maxActiveJobs = Math.max(metrics.maxActiveJobs, jobs.size);
    return handle;
  }
  const setTimeoutStub = (fn, delay, ...args) =>
    typeof fn === 'function' ? schedule('timeout', fn, delay, args) : schedule('timeout', () => {}, delay, args);
  const setIntervalStub = (fn, delay, ...args) =>
    typeof fn === 'function' ? schedule('interval', fn, delay, args) : schedule('interval', () => {}, delay, args);
  const clearTimerStub = handle => {
    const job = jobs.get(handle);
    if (job) job.version++;
    jobs.delete(handle);
  };

  // Laya.timer: identity is caller+method; loop/once are ms, frameLoop/
  // frameOnce are frames. scale<=0 freezes native timers while bot timers
  // keep running — the exact split the live client has.
  // Laya engine _update: scale<=0 freezes currTimer/currFrame and refreshes
  // _lastTimer, so resuming does NOT burst catch-up periods; scale>0
  // multiplies delta and currFrame advance. Model that clock explicitly.
  const layaClock = { time: 0, frame: 0, since: startMs, frozenSince: null };
  function setLayaScale(value) {
    const nextScale = Number(value);
    const oldScale = world.layaScale;
    if (nextScale === oldScale) return;
    const elapsed = now - layaClock.since;
    if (oldScale > 0) {
      layaClock.time += elapsed * oldScale;
      layaClock.frame += (elapsed / FRAME_MS) * oldScale;
    }
    layaClock.since = now;
    if (oldScale <= 0 && nextScale > 0 && layaClock.frozenSince !== null) {
      const frozenFor = now - layaClock.frozenSince;
      for (const job of jobs.values())
        if (job.kind.startsWith('laya-')) { job.next += frozenFor; job.version++; }
      layaClock.frozenSince = null;
    } else if (oldScale > 0 && nextScale <= 0) {
      layaClock.frozenSince = now;
    } else if (oldScale > 0 && nextScale > 0) {
      const ratio = oldScale / nextScale;
      for (const job of jobs.values())
        if (job.kind.startsWith('laya-')) {
          job.next = now + (job.next - now) * ratio;
          job.delay *= ratio;
          job.version++;
        }
    }
    world.layaScale = nextScale;
  }
  const layaEffectiveDelay = delay =>
    world.layaScale > 0 ? Math.max(0, Number(delay) || 0) / world.layaScale : Math.max(0, Number(delay) || 0);
  const layaTimer = {
    get currTimer() {
      return layaClock.time + (world.layaScale > 0 ? (now - layaClock.since) * world.layaScale : 0);
    },
    get currFrame() {
      return layaClock.frame + (world.layaScale > 0 ? ((now - layaClock.since) / FRAME_MS) * world.layaScale : 0);
    },
    get delta() { return FRAME_MS * Math.max(0, world.layaScale); },
    get scale() { return world.layaScale; },
    set scale(value) { setLayaScale(value); },
    loop(delay, caller, method, args = []) {
      this.clear(caller, method);
      return schedule('laya-loop', (...values) => method.call(caller, ...values), layaEffectiveDelay(delay), args,
        { caller, method, label: 'laya:' + (method?.name || 'anonymous') });
    },
    once(delay, caller, method, args = []) {
      this.clear(caller, method);
      return schedule('laya-once', (...values) => method.call(caller, ...values), layaEffectiveDelay(delay), args,
        { caller, method, label: 'laya:' + (method?.name || 'anonymous') });
    },
    frameLoop(frames, caller, method, args = []) {
      return this.loop(Math.max(1, Number(frames) || 1) * FRAME_MS, caller, method, args);
    },
    frameOnce(frames, caller, method, args = []) {
      return this.once(Math.max(1, Number(frames) || 1) * FRAME_MS, caller, method, args);
    },
    clear(caller, method) {
      for (const [handle, job] of jobs)
        if (job.caller === caller && job.method === method) { job.version++; jobs.delete(handle); }
    },
    clearAll(caller) {
      for (const [handle, job] of jobs)
        if (job.caller === caller) { job.version++; jobs.delete(handle); }
    }
  };

  const socket = {
    get readyState() { return world.socketReadyState; },
    set readyState(value) { socket._setReadyState(value); },
    onopen: null, onclose: null, onerror: null, onmessage: null,
    _setReadyState(value) {
      const nextState = Number(value);
      if (nextState === world.socketReadyState) return;
      world.socketReadyState = nextState;
      try {
        if (nextState === 1) socket.onopen?.({ type: 'open' });
        else if (nextState === 3) socket.onclose?.({ type: 'close' });
      } catch (error) { recordUncaught('socket-handler', error); }
    },
    queue: [],
    handlers: new Map(),
    stats: { queued: 0, flushed: 0, maxQueue: 0, received: 0, unhandled: 0 },
    // Client socket: send() only enqueues {opcode,tuple} into _r; a frame
    // flush (_N) drains it with a time budget tiered by queue length
    // (<40:8ms <100:16 <400:32 <600:64 else 1000) and recordError past 600.
    // A queued send is therefore NOT a server ACK.
    send(opcode, tuple) {
      if (world.socketSendThrows) throw Error('socket send failed (harness)');
      const item = { opcode: String(opcode), tuple, at: now, readyState: world.socketReadyState };
      recordNative('socketSends', item);
      socket.queue.push(item);
      socket.stats.queued++;
      socket.stats.maxQueue = Math.max(socket.stats.maxQueue, socket.queue.length);
      if (!socket._flushScheduled) {
        socket._flushScheduled = true;
        setTimeoutStub(() => { socket._flushScheduled = false; socket.flush(); }, 0);
      }
      return true;
    },
    flush() {
      if (world.socketReadyState !== 1) return 0;
      const count = socket.queue.length;
      socket.queue.length = 0;
      socket.stats.flushed += count;
      return count;
    },
    register(opcode, caller, handler) {
      // Client register() throws on a duplicate opcode listener.
      if (socket.handlers.has(String(opcode)))
        throw Error('duplicate opcode listener: ' + opcode);
      socket.handlers.set(String(opcode), handler.bind(caller));
      return socket;
    },
    receive(opcode, tuple) {
      socket.stats.received++;
      const handler = socket.handlers.get(String(opcode));
      if (!handler) { socket.stats.unhandled++; return false; }
      try { handler(tuple); } catch (error) { recordUncaught('socket-receive:' + opcode, error); }
      return true;
    },
    reconnect() {
      recordNative('reconnects', { at: now, kind: 'reconnect' });
      socket._setReadyState(0);
      if (world.socketAutoRecover) {
        setTimeoutStub(() => {
          socket._setReadyState(1);
          socket.flush();
        }, world.reconnectMs);
      }
      return true;
    },
    relogin() {
      recordNative('reconnects', { at: now, kind: 'relogin' });
      socket.queue.length = 0;
      socket._setReadyState(0);
      if (world.socketAutoRecover)
        setTimeoutStub(() => { socket._setReadyState(1); }, world.reconnectMs);
      return true;
    },
    close() { socket._setReadyState(3); }
  };

  const panelManager = {
    openTable: {},
    isOpened: id => world.panels.has(Number(id)),
    getPanelById: id => world.panels.get(Number(id)) ?? panelManager.openTable[Number(id)] ?? null,
    getDialogById: id => world.panels.get(Number(id)) ?? null,
    open(id, ...args) {
      const panel = makePanel(Number(id));
      world.panels.set(Number(id), panel);
      panelManager.openTable[Number(id)] = panel;
      recordNative('panelCalls', { action: 'open', id: Number(id), args, at: now });
      return panel;
    },
    openByActionId(id, ...args) { return panelManager.open(id, ...args); },
    close(id) {
      const panelId = Number(id?.id ?? id);
      const panel = world.panels.get(panelId);
      if (panel) panel.visible = false;
      world.panels.delete(panelId);
      // Client openTable (_H$t) retains the closed panel; isOpened() is the
      // authority, not openTable membership.
      recordNative('panelCalls', { action: 'close', id: panelId, at: now });
      return true;
    }
  };
  // Native battle-result panel classes (client _Ba._sst): 22 win _EVn,
  // 23 lose _Rzn, 49/50/2013 mode results. 22-confirm-popups only treats a
  // panel as a result when it is an instance whose close is the class close,
  // so the fake world must reproduce that identity, not just the panel id.
  class ResultPanel {
    close() { panelManager.close(this.id); }
  }
  const panelClasses = {
    _EVn: class extends ResultPanel {},
    _Rzn: class extends ResultPanel {},
    _qqn: class extends ResultPanel {},
    _Kqn: class extends ResultPanel {},
    _Xqn: class extends ResultPanel {}
  };
  const resultPanelClassById = {
    22: panelClasses._EVn, 23: panelClasses._Rzn,
    49: panelClasses._qqn, 50: panelClasses._Kqn, 2013: panelClasses._Xqn
  };
  function makePanel(id) {
    const PanelClass = resultPanelClassById[id];
    const panel = PanelClass ? new PanelClass() : makeElement('panel');
    Object.assign(panel, {
      id, visible: true, destroyed: false, parent: {},
      title: id === 23 ? 'Thất bại' : id === 22 ? 'Chiến thắng' : '',
      contentTxt: { text: id === 23 ? 'Khiêu chiến thất bại' : '' },
      okBtn: { label: 'Đồng ý', visible: true, event() {} }
    });
    if (!PanelClass) panel.close = () => panelManager.close(id);
    return panel;
  }

  const bossTarget = Object.assign(makeEventTarget(), {
    isValid: true,
    get id() { return world.boss.id; },
    name: 'Boss',
    property: {
      get: key => ({
        type: 1,
        occ: world.boss.occ,
        hp: [world.boss.hp, world.boss.maxHp],
        id: world.boss.id,
        name: 'Boss',
        position: { x: world.boss.x, y: world.boss.y }
      }[key] ?? null)
    }
  });
  const role = Object.assign(makeEventTarget(), {
    get id() { return world.actorId; },
    get actorId() { return world.actorId; },
    property: {
      get: key => ({
        position: { ...world.position },
        hp: [world.hp, world.maxHp]
      }[key] ?? null)
    },
    getComponent(key) {
      if (key === sandbox._d?._Yct?._Het) return sandbox.__KVPV_HARNESS_COMBAT;
      if (key === sandbox._d?._Yct?._zet) return sandbox.__KVPV_HARNESS_MOVER;
      if (key === sandbox._d?._Yct?._Eet) return sandbox.__KVPV_HARNESS_SKILL;
      return null;
    }
  });

  const user = {
    get actorId() { return world.actorId; },
    set actorId(value) { world.actorId = String(value); },
    get isDead() { return world.dead; },
    set isDead(value) { world.dead = value === true; },
    get hp() { return world.hp; },
    set hp(value) { world.hp = Number(value); },
    get maxHp() { return world.maxHp; },
    level: world.level,
    selectTar(type, mode) {
      recordNative('selects', { type, mode, at: now });
      if (Number(type) >= 0) world.target = 'boss';
      return true;
    }
  };
  const sceneModel = {
    get intoSce() { return [world.mapId]; },
    set intoSce(value) { if (Array.isArray(value) && value.length) world.mapId = Number(value[0]); },
    get isInMission() { return world.inMission; },
    set isInMission(value) { world.inMission = value === true; },
    get monsters() { return world.monsters; },
    set monsters(value) { world.monsters = value; }
  };

  const mathStub = Object.create(Math);
  mathStub.random = random;
  const cryptoStub = {
    getRandomValues(array) {
      for (let i = 0; i < array.length; i++) array[i] = Math.floor(random() * 256);
      return array;
    },
    randomUUID() {
      const hex = n => Math.floor(random() * 16 ** n).toString(16).padStart(n, '0');
      return `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;
    }
  };

  const notifyTarget = makeEventTarget();
  const stageTarget = makeEventTarget();
  Object.defineProperties(stageTarget, {
    _isVisibility: { get: () => !world.hidden },
    isVisibility: { get: () => !world.hidden },
    frameRate: { get: () => world.fps },
    _isFocused: { get: () => world.focused },
    width: { value: 1280 }, height: { value: 720 }
  });

  const sandbox = {
    console: consoleStub,
    localStorage: localStorageStub,
    sessionStorage: sessionStorageStub,
    indexedDB: makeIndexedDB(options.indexedDB, options.indexedDBFaults),
    document: documentStub,
    addEventListener: (type, fn) => windowListeners.on(type, null, fn),
    removeEventListener: (type, fn) => windowListeners.off(type, null, fn),
    dispatchEvent: event => windowListeners.event(event?.type, event),
    postMessage() {},
    navigator: {
      userAgent: 'kvpv-runtime-harness', language: 'vi-VN',
      get onLine() { return world.online; }
    },
    location: {
      href: 'about:blank', hostname: 'localhost',
      reload() { world.reloads++; }
    },
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: () => ({}),
    performance: { now: () => now - startMs },
    Math: mathStub,
    crypto: cryptoStub,
    WebAssembly,
    Blob: class Blob { constructor(parts = [], opts = {}) { this.parts = parts; this.type = opts.type || ''; this.size = parts.join('').length; } },
    atob: input => Buffer.from(String(input), 'base64').toString('binary'),
    btoa: input => Buffer.from(String(input), 'binary').toString('base64'),
    TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, DataView,
    URL: Object.assign(class HarnessURL extends URL {}, {
      createObjectURL: () => 'blob:harness/' + Math.floor(random() * 1e9),
      revokeObjectURL() {}
    }),
    URLSearchParams, AbortController, AbortSignal, Event, CustomEvent,
    MutationObserver: class MutationObserver { observe() {} disconnect() {} takeRecords() { return []; } },
    ResizeObserver: class ResizeObserver { observe() {} unobserve() {} disconnect() {} },
    fetch: () => { world.fetches++; return Promise.reject(new Error('network disabled in runtime harness')); },
    queueMicrotask: fn => { try { fn(); } catch (error) { recordUncaught('microtask', error); } },
    setInterval: setIntervalStub,
    setTimeout: setTimeoutStub,
    clearInterval: clearTimerStub,
    clearTimeout: clearTimerStub,
    requestAnimationFrame: fn => schedule('raf', () => fn(now - startMs), FRAME_MS),
    cancelAnimationFrame: clearTimerStub,
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    },
    Laya: {
      timer: layaTimer,
      stage: stageTarget,
      Event: { CLICK: 'click' },
      Point: class Point { constructor(x = 0, y = 0) { this.x = x; this.y = y; } }
    },
    _v: { ins: socket },
    _Ba: {
      _sst: {
        ...panelClasses,
        ...(options.sceneRpc ? { _Cht: { inst: {
          rqEtScene(...args) {
            recordNative('sceneCalls', args);
            if (world.sceneAck) {
              setTimeoutStub(() => {
                const target = Number(args[0]);
                if (target > 0) {
                  world.mapId = target;
                  world.inMission = true;
                  world.commonScene = false;
                } else {
                  world.mapId = 1;
                  world.inMission = false;
                  world.commonScene = true;
                }
              }, world.sceneAckMs);
            }
            return true;
          },
          checkEnterScene() { return true; }
        } } } : {})
      },
      _rJ: { _O$: { ins: user } },
      _$a: {
        _yo: { ins: sceneModel },
        SceneUtil: {
          get isCommonScene() { return world.commonScene; },
          set isCommonScene(value) { world.commonScene = value === true; },
          get curScene() { return world.mapId; },
          set curScene(value) { world.mapId = Number(value); }
        }
      },
      _tQ: { _$Y: { ins: { finishLevel: farFloor - 1 } } },
      ...(phuVan ? { _IH: { _ZY: { inst: { currLv: farFloor, finishLv: farFloor - 1 } } } } : {}),
      _Co: { _Mo: { ins: {
        curLv: farFloor,
        get curScene() { return world.mapId; },
        get scene() { return world.mapId; },
        auto: false
      } } }
    },
    _C: {
      _Mn: { _Cn: {
        get currentID() { return world.mapId; },
        set currentID(value) { world.mapId = Number(value); }
      } },
      _Ba: { instance: { getRole: () => role } }
    },
    _d: {
      _Yct: {
        _Het: class CombatComponent {
          isValidRange() { return true; }
          cast() {}
          getAction() { return null; }
        },
        _Eet: class SkillComponent {},
        _zet: class MoveComponent {
          stop() {}
          moveTo() {}
          getMovePoint() { return null; }
        },
        _uft: { isFlying: () => false }
      }
    },
    _ot: { ins: { tick: () => 0, actorId: actor } },
    _et: { ins: { tick: () => 0, getList: () => [] } },
    _ft: {
      GlbData: { notify: notifyTarget },
      _Y4n: { ins: panelManager },
      _u$: {
        ins: {
          getCfgByLv: n => [scenario === 'LINH_LUNG' ? farScene : n],
          maxLv: 500,
          getMapId: () => world.mapId,
          getSceneId: () => world.mapId
        }
      },
      _tY: { ins: { isBoss: () => true } },
      _wZ: { ins: { getCfgByLv: n => [n] } },
      _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, world.sceneType] } },
      _h$: { ins: { getCfgByLv: () => [1], occ: () => 99 } },
      getRole: () => role,
      getMapInfo: () => ({ id: world.mapId })
    },
    _Sa: { svrTime: () => now + world.clockSkewMs, svrTimeMs: () => now + world.clockSkewMs, time: () => now + world.clockSkewMs, notify: notifyTarget },
    __KVPV_HARNESS: true
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.top = sandbox;
  sandbox.parent = sandbox;

  sandbox.__KVPV_HARNESS_COMBAT = {
    get target() { return world.target === 'boss' ? bossTarget : null; },
    set target(value) { world.target = value ? 'boss' : null; },
    property: { get: () => null },
    isValidTarget: () => world.target === 'boss' && world.boss.hp > 0,
    combat(skill) { recordNative('casts', { skill, at: now, dead: world.dead, socket: world.socketReadyState }); },
    _fut: 0
  };
  sandbox.__KVPV_HARNESS_CASTS = native.casts;
  sandbox.__KVPV_HARNESS_MOVES = native.moves;
  sandbox.__KVPV_HARNESS_SELECTS = native.selects;
  sandbox.__KVPV_HARNESS_SCENE_CALLS = native.sceneCalls;
  sandbox.__KVPV_HARNESS_ROLE = role;
  sandbox.__KVPV_HARNESS_BOSS = bossTarget;
  sandbox.__KVPV_HARNESS_MOVER = {
    stop() { world.moveRunning = false; world.moveGoal = null; },
    moveTo(x, y) {
      recordNative('moves', { x, y, at: now, dead: world.dead, socket: world.socketReadyState });
      world.moveRunning = true;
      world.moveGoal = { x, y };
      setTimeoutStub(() => {
        world.position = { x, y };
        world.moveRunning = false;
      }, Number(options.moveMs ?? 500));
    },
    getMovePoint: () => world.moveGoal,
    running: () => world.moveRunning,
    _fut: 0
  };
  sandbox.__KVPV_HARNESS_SKILL = {
    addSkill() {}, useSkill() {},
    get _rtt() { return world.skillRows; },
    set _rtt(value) { world.skillRows = value; },
    get _wet() { return world.skillRows; },
    set _wet(value) { world.skillRows = value; },
    _f7t(active) {
      if (!world.skillRows.length && !sandbox.__KVPV_HARNESS_SKILL_READY) return -1;
      return Number((Array.isArray(active) && active[0]?.[0]) || -1);
    }
  };

  const context = vm.createContext(sandbox, {
    name: 'kvpv-runtime-console',
    codeGeneration: { strings: false, wasm: true }
  });

  function boot() {
    if (booted) return report();
    booted = true;
    const started = performance.now();
    try {
      vm.runInContext(source, context, { filename: bundlePath, timeout: 30_000 });
    } catch (error) {
      recordUncaught('boot', error);
    }
    metrics.bootMs = performance.now() - started;
    return report();
  }

  function invoke(label, fn) {
    try {
      const value = fn();
      return { label, ok: true, value: value && typeof value === 'object' ? JSON.parse(JSON.stringify(value)) : value };
    } catch (error) {
      recordUncaught('invoke:' + label, error);
      return { label, ok: false, error: String(error?.stack || error) };
    }
  }

  function driveFarRing() {
    const calls = [];
    calls.push(invoke('farScope.status', () => sandbox.KVPV_FAR_SCOPE?.status?.()));
    calls.push(invoke('mode.start', () => sandbox.KVPV_MODE?.start?.('BOSS_SKILL_SCAN')));
    if (thienQuan) calls.push(invoke('tq.arm', () => sandbox.KVPV_TQ_AUTO_CONTROL?.start?.()));
    calls.push(invoke('linhLung.arm', () => sandbox.KVPV_LINHLUNG_TH?.request?.() ?? sandbox.KVPV_LINHLUNG_TH?.start?.()));
    calls.push(invoke('skillPackage.status', () => sandbox.KVPV_SKILL_PACKAGE_PLAYER?.status?.(false)));
    calls.push(invoke('hitrun.status', () => sandbox.KVPV_HITRUN_AUTO?.status?.()));
    calls.push(invoke('mode.status', () => sandbox.KVPV_MODE?.status?.()));
    return calls;
  }

  function fireJob(job) {
    const dueAt = job.next;
    const lateness = Math.max(0, now - dueAt);
    const started = performance.now();
    try {
      job.fn(...job.args);
    } catch (error) {
      metrics.callbackErrors++;
      recordUncaught(job.label || 'timer', error);
    }
    const duration = performance.now() - started;
    job.fires++;
    job.totalMs += duration;
    job.maxMs = Math.max(job.maxMs, duration);
    job.lastDurationMs = duration;
    job.lastLatenessMs = lateness;
    job.totalLatenessMs += lateness;
    metrics.callbacks++;
    recordSample(metrics.durations, duration);
    recordSample(metrics.lateness, lateness);
    return duration;
  }

  function isPaused(job) {
    if (job.kind.startsWith('laya-') && world.layaScale <= 0) return true;
    if (job.kind === 'raf' && world.hidden) return true;
    return false;
  }

  /*
   * Coarse advance (original semantics): jump in stepMs increments and fire
   * each due timer once per step. Sub-step periods are coalesced, which is
   * what makes a compressed 24h run feasible; it does not prove ordering
   * inside a step.
   */
  function advance(stepMs = 100, maxSteps = 100) {
    let fired = 0;
    for (let step = 0; step < maxSteps; step++) {
      now += stepMs;
      const due = Array.from(jobs.values())
        .filter(job => job.next <= now && !isPaused(job))
        .sort((a, b) => a.next - b.next || a.handle - b.handle);
      const batchStarted = performance.now();
      for (const job of due) {
        if (!jobs.has(job.handle)) continue;
        if (job.kind === 'interval' || job.kind === 'laya-loop') {
          job.next = now + Math.max(1, job.delay);
          job.version++;
        } else { job.version++; jobs.delete(job.handle); }
        fireJob(job);
        fired++;
        if (fired > 2_000_000) return { fired, truncated: true, mode: 'coarse', now };
      }
      recordSample(metrics.batches, performance.now() - batchStarted);
    }
    return { fired, truncated: false, mode: 'coarse', now };
  }

  /*
   * Exact advance: chronological event queue. Every timer period fires, in
   * due-time/handle order, including timers registered by callbacks.
   */
  function advanceExact(durationMs, opts = {}) {
    const target = now + Math.max(0, Number(durationMs) || 0);
    const maxEvents = boundedLimit(opts.maxEvents, 2_000_000);
    let fired = 0;
    const paused = [];
    exactHeap = [];
    for (const job of jobs.values()) queueExact(job);
    try {
      while (exactHeap.length) {
        const entry = heapPop();
        const job = jobs.get(entry.handle);
        if (!job || job.version !== entry.version || job.next !== entry.next) continue;
        if (entry.next > target) { heapPush(entry); break; }
        if (isPaused(job)) { paused.push(entry); continue; }
        now = Math.max(now, job.next);
        if (job.kind === 'interval' || job.kind === 'laya-loop') {
          job.next += Math.max(1, job.delay);
          job.version++;
          queueExact(job);
        } else { job.version++; jobs.delete(job.handle); }
        fireJob(job);
        fired++;
        if (fired >= maxEvents) return { fired, truncated: true, mode: 'exact', now };
      }
      now = target;
      return { fired, truncated: false, mode: 'exact', now };
    } finally {
      exactHeap = null;
    }
  }

  /*
   * Frame advance: one batch per frame; timers due inside the frame fire
   * once at frame end (browser-like coalescing). Batch duration over the
   * frame budget is an overrun — the lag signal a player would feel.
   */
  function advanceFrames(durationMs, opts = {}) {
    const frameMs = Math.max(1, Number(opts.frameMs ?? FRAME_MS));
    const steps = Math.ceil(Math.max(0, Number(durationMs) || 0) / frameMs);
    let fired = 0;
    for (let step = 0; step < steps; step++) {
      now += frameMs;
      metrics.frames++;
      const due = Array.from(jobs.values())
        .filter(job => job.next <= now && !isPaused(job))
        .sort((a, b) => a.next - b.next || a.handle - b.handle);
      const batchStarted = performance.now();
      for (const job of due) {
        if (!jobs.has(job.handle)) continue;
        if (job.kind === 'interval' || job.kind === 'laya-loop') {
          job.next = now + Math.max(1, job.delay);
          job.version++;
        } else { job.version++; jobs.delete(job.handle); }
        fireJob(job);
        fired++;
        if (fired > 2_000_000) return { fired, truncated: true, mode: 'frame', now };
      }
      const batchMs = performance.now() - batchStarted;
      recordSample(metrics.batches, batchMs);
      if (batchMs > frameMs) metrics.frameOverruns++;
    }
    return { fired, truncated: false, mode: 'frame', now };
  }

  async function advanceAsync(durationMs, opts = {}) {
    const mode = opts.mode || 'coarse';
    const stepMs = Math.max(1, Number(opts.stepMs ?? 1000));
    // Chunk must not shrink a coarse day step: chunking a 60s step into 5s
    // pieces would fire every timer 12x more often and defeat compression.
    const chunkMs = Math.max(1, Number(opts.chunkMs ??
      (mode === 'exact' ? 1000 : mode === 'frame' ? 5000 : Math.max(5000, stepMs))));
    let remaining = Math.max(0, Number(durationMs) || 0);
    let fired = 0;
    while (remaining > 0) {
      const chunk = Math.min(chunkMs, remaining);
      let result;
      if (mode === 'exact') result = advanceExact(chunk, opts);
      else if (mode === 'frame') result = advanceFrames(chunk, opts);
      else {
        const steps = Math.floor(chunk / stepMs);
        result = steps ? advance(stepMs, steps) : { fired: 0, truncated: false };
        const remainder = chunk - steps * stepMs;
        if (remainder > 0) {
          const tail = advance(remainder, 1);
          result = { fired: result.fired + tail.fired, truncated: result.truncated || tail.truncated };
        }
      }
      fired += result.fired;
      remaining -= chunk;
      // Flush native promise microtasks (IndexedDB, async module work).
      await new Promise(resolve => setImmediate(resolve));
      if (result.truncated) return { fired, truncated: true, mode, now };
    }
    await new Promise(resolve => setImmediate(resolve));
    return { fired, truncated: false, mode, now };
  }

  function setWorld(patch = {}) {
    Object.assign(world, patch);
    if (patch.position) world.position = { ...patch.position };
    if (patch.boss) world.boss = { ...world.boss, ...patch.boss };
    return { ...world, panels: [...world.panels.keys()], svrTime: (now + (world.clockSkewMs || 0)) / 1000 };
  }

  function mutate(event, value) {
    switch (event) {
      case 'dead': world.dead = true; world.hp = 0; break;
      case 'alive': world.dead = false; world.hp = world.maxHp; break;
      case 'hp': world.hp = Number(value); world.dead = world.hp <= 0; break;
      case 'map': {
        world.mapId = Number(value?.mapId ?? value);
        world.inMission = value?.inMission === true;
        world.commonScene = value?.commonScene ?? !world.inMission;
        if (value?.sceneType !== undefined) world.sceneType = Number(value.sceneType);
        break;
      }
      case 'socket': socket._setReadyState(value); break;
      case 'socket-auto-recover': world.socketAutoRecover = value === true; break;
      case 'socket-send-throws': world.socketSendThrows = value === true; break;
      case 'actor': world.actorId = String(value); break;
      case 'actor-restore': world.actorId = actor; break;
      case 'hidden': {
        world.hidden = value === true;
        documentListeners.event('visibilitychange', { type: 'visibilitychange' });
        windowListeners.event('visibilitychange', { type: 'visibilitychange' });
        stageTarget.event('visibilitychange', { type: 'visibilitychange' });
        notifyTarget.event(5016, !world.hidden);
        break;
      }
      case 'focus': {
        world.focused = value === true;
        const type = world.focused ? 'focus' : 'blur';
        windowListeners.event(type, { type });
        stageTarget.event(type, { type });
        stageTarget.event('focuschange', { type: 'focuschange' });
        break;
      }
      case 'online': {
        world.online = value === true;
        const type = world.online ? 'online' : 'offline';
        windowListeners.event(type, { type });
        break;
      }
      case 'laya-scale': setLayaScale(value); break;
      case 'error': {
        const event = { type: 'error', message: String(value || 'harness error') };
        if (typeof sandbox.onerror === 'function') sandbox.onerror(event.message, '', 0, 0, new Error(event.message));
        windowListeners.event('error', event);
        break;
      }
      case 'unhandledrejection': {
        windowListeners.event('unhandledrejection', { type: 'unhandledrejection', reason: new Error(String(value || 'harness rejection')) });
        break;
      }
      case 'halt': sandbox.__KVPV_UNIVERSAL_HALTED = value === true; break;
      case 'user-ui': sandbox.__KVPV_USER_UI_UNTIL = value ? now + Number(value) : 0; break;
      case 'target': world.target = value || null; break;
      case 'boss-hp': world.boss.hp = Number(value); break;
      case 'boss-distance': world.boss.x = Number(value); break;
      case 'skill-rows': world.skillRows = Array.isArray(value) ? value : []; break;
      case 'panel-open': panelManager.open(Number(value)); break;
      case 'panel-close': panelManager.close(Number(value)); break;
      case 'scene-ack': world.sceneAck = value === true; break;
      case 'notify': {
        const id = Array.isArray(value) ? value[0] : value?.id;
        const data = Array.isArray(value) ? value[1] : value?.data;
        notifyTarget.event(Number(id), data);
        break;
      }
      case 'server-message': {
        const opcode = Array.isArray(value) ? value[0] : value?.opcode;
        const tuple = Array.isArray(value) ? value[1] : value?.tuple;
        socket.receive(opcode, tuple);
        break;
      }
      case 'socket-flush': socket.flush(); break;
      case 'storage-quota': storageFaults.quota = value === true; break;
      case 'clock-skew': world.clockSkewMs = Number(value) || 0; break;
      case 'fps': world.fps = Number(value) || 0; notifyTarget.event(5858, world.fps); break;
      case 'money': world.money = Number(value) || 0; notifyTarget.event(5049, world.money); break;
      case 'fight': world.fight = Number(value) || 0; notifyTarget.event(5054, world.fight); break;
      case 'level': world.level = Number(value) || 1; notifyTarget.event(5046, world.level); break;
      case 'exp': world.exp = Number(value) || 0; notifyTarget.event(5047, world.exp); break;
      case 'contri': world.contri = Number(value) || 0; notifyTarget.event(5048, world.contri); break;
      case 'era': world.era = Number(value) || 0; notifyTarget.event(5060, world.era); break;
      case 'zq': world.zq = Number(value) || 0; notifyTarget.event(5051, world.zq); break;
      case 'honor': world.honor = Number(value) || 0; notifyTarget.event(5053, world.honor); break;
      case 'xj': world.xj = Number(value) || 0; notifyTarget.event(5645, world.xj); break;
      case 'max-hp': world.maxHp = Number(value) || world.maxHp; notifyTarget.event(5063, world.maxHp); break;
      case 'hp-notify': world.hp = Number(value) || 0; world.dead = world.hp <= 0; notifyTarget.event(5061, world.hp); break;
      case 'dead-notify': world.dead = value === true; if (world.dead) world.hp = 0; notifyTarget.event(5062, world.dead); break;
      case 'bag-ack': notifyTarget.event(5078, value ?? []); break;
      case 'compose-ack': notifyTarget.event(5225, value ?? []); break;
      case 'xianfu-ack': notifyTarget.event(5410, value ?? []); break;
      case 'xianfu-ack2': notifyTarget.event(5411, value ?? []); break;
      case 'quiz-notify': notifyTarget.event(6513, value ?? []); break;
      case 'arena-notify': notifyTarget.event(6212, value ?? []); break;
      case 'mail-notify': notifyTarget.event(5088, value ?? []); break;
      case 'smelt-ack': notifyTarget.event(5081, value ?? []); break;
      case 'smelt-ack2': notifyTarget.event(5765, value ?? []); break;
      case 'smelt-ack3': notifyTarget.event(6297, value ?? []); break;
      case 'quiz-notify2': notifyTarget.event(6514, value ?? []); break;
      case 'arena-notify2': notifyTarget.event(6213, value ?? []); break;
      case 'quiz-choice': notifyTarget.event(6522, value ?? []); break;
      case 'quiz-result': notifyTarget.event(6525, value ?? []); break;
      case 'entity-dead': notifyTarget.event(1001, value ?? []); break;
      case 'entity-leave': notifyTarget.event(1002, value ?? []); break;
      case 'notify-top': notifyTarget.event(5136, value ?? []); break;
      case 'autoevent-top': notifyTarget.event(5733, value ?? []); break;
      case 'autoevent-5001': notifyTarget.event(5001, value ?? []); break;
      case 'hidden-notify': notifyTarget.event(5016, value ?? []); break;
      case 'reddot-arena': notifyTarget.event(433, value ?? []); break;
      case 'reddot-arena2': notifyTarget.event(434, value ?? []); break;
      case 'reddot-equip': notifyTarget.event(119, value ?? []); break;
      case 'reddot-holy': notifyTarget.event(195, value ?? []); break;
      case 'reddot-pet': notifyTarget.event(850, value ?? []); break;
      case 'fps-notify': notifyTarget.event(5858, value ?? []); break;
      case 'adventure-ack': notifyTarget.event(5475, value ?? []); break;
      case 'reddot-sprint': notifyTarget.event(133, value ?? []); break;
      case 'reddot-51': notifyTarget.event(51, value ?? []); break;
      case 'reddot-54': notifyTarget.event(54, value ?? []); break;
      case 'bag-init': notifyTarget.event(5074, value ?? []); break;
      case 'bag-new-item': notifyTarget.event(5079, value ?? []); break;
      case 'fusion-info': notifyTarget.event(5080, value ?? []); break;
      case 'cobao-notify': notifyTarget.event(5601, value ?? []); break;
      case 'cobao-notify2': notifyTarget.event(5600, value ?? []); break;
      case 'reddot-cobao': notifyTarget.event(159, value ?? []); break;
      case 'reddot-19': notifyTarget.event(19, value ?? []); break;
      case 'reddot-435': notifyTarget.event(435, value ?? []); break;
      case 'reddot-476': notifyTarget.event(476, value ?? []); break;
      case 'reddot-compose': notifyTarget.event(173, value ?? []); break;
      case 'reddot-tienvi': notifyTarget.event(21, value ?? []); break;
      case 'reddot-compose-nav': notifyTarget.event(249, value ?? []); break;
      case 'reddot-marry': notifyTarget.event(65, value ?? []); break;
      case 'reddot-48': notifyTarget.event(48, value ?? []); break;
      case 'reddot-49': notifyTarget.event(49, value ?? []); break;
      case 'panel-battle': notifyTarget.event(22, value ?? []); break;
      case 'panel-battle2': notifyTarget.event(23, value ?? []); break;
      case 'panel-battle3': notifyTarget.event(49, value ?? []); break;
      case 'panel-battle4': notifyTarget.event(50, value ?? []); break;
      case 'panel-battle5': notifyTarget.event(2013, value ?? []); break;
      case 'scene-2301': notifyTarget.event(2301, value ?? []); break;
      case 'scene-2311': notifyTarget.event(2311, value ?? []); break;
      case 'scene-2321': notifyTarget.event(2321, value ?? []); break;
      case 'scene-2331': notifyTarget.event(2331, value ?? []); break;
      case 'scene-2721': notifyTarget.event(2721, value ?? []); break;
      case 'scene-2081': notifyTarget.event(2081, value ?? []); break;
      case 'scene-2071': notifyTarget.event(2071, value ?? []); break;
      case 'scene-3001': notifyTarget.event(3001, value ?? []); break;
      case 'scene-3002': notifyTarget.event(3002, value ?? []); break;
      case 'scene-306': notifyTarget.event(306, value ?? []); break;
      case 'keeper-305': notifyTarget.event(305, value ?? []); break;
      case 'ride-row': notifyTarget.event(3614, value ?? []); break;
      case 'thanthu-7701': notifyTarget.event(7701, value ?? []); break;
      case 'thanthu-7702': notifyTarget.event(7702, value ?? []); break;
      case 'thanthu-7703': notifyTarget.event(7703, value ?? []); break;
      case 'thanthu-7708': notifyTarget.event(7708, value ?? []); break;
      case 'ride-3801': notifyTarget.event(3801, value ?? []); break;
      case 'ride-3874': notifyTarget.event(3874, value ?? []); break;
      case 'quiz-bank': notifyTarget.event(321, value ?? []); break;
      case 'ride-54xx': notifyTarget.event(5400, value ?? []); break;
      case 'farm-stall-30': notifyTarget.event(30, value ?? []); break;
      case 'native-leave': notifyTarget.event(1031, value ?? []); break;
      case 'native-role': notifyTarget.event(1036, value ?? []); break;
      case 'native-component': notifyTarget.event(1023, value ?? []); break;
      case 'map-1005': notifyTarget.event(1005, value ?? []); break;
      case 'map-1006': notifyTarget.event(1006, value ?? []); break;
      case 'cast-band-low': notifyTarget.event(304, value ?? []); break;
      case 'cast-band-high': notifyTarget.event(312, value ?? []); break;
      case 'native-owner': notifyTarget.event(1045, value ?? []); break;
      case 'native-sprite': notifyTarget.event(1041, value ?? []); break;
      case 'native-sprite2': notifyTarget.event(1042, value ?? []); break;
      case 'integration-tests': notifyTarget.event(1779, value ?? []); break;
      case 'native-particle': notifyTarget.event(1026, value ?? []); break;
      case 'native-hud': notifyTarget.event(1020, value ?? []); break;
      case 'native-hooks': notifyTarget.event(334, value ?? []); break;
      case 'native-refs': notifyTarget.event(3134, value ?? []); break;
      case 'laya-timer': notifyTarget.event(3963, value ?? []); break;
      case 'frameloop': notifyTarget.event(163, value ?? []); break;
      case 'frameonce': notifyTarget.event(139, value ?? []); break;
      case 'select-tar': notifyTarget.event(341, value ?? []); break;
      case 'is-dead': notifyTarget.event(203, value ?? []); break;
      case 'is-opened': notifyTarget.event(218, value ?? []); break;
      case 'open-action': notifyTarget.event(100, value ?? []); break;
      case 'rq-scene': notifyTarget.event(159, value ?? []); break;
      case 'opcode-sites': notifyTarget.event(1544, value ?? []); break;
      case 'opcode-ids': notifyTarget.event(1412, value ?? []); break;
      case 'notify-sites': notifyTarget.event(2660, value ?? []); break;
      case 'notify-ids': notifyTarget.event(1807, value ?? []); break;
      case 'autoevent-sites': notifyTarget.event(4137, value ?? []); break;
      case 'autoevent-ids': notifyTarget.event(1586, value ?? []); break;
      case 'add-autoevt': notifyTarget.event(4565, value ?? []); break;
      case 'c2s-sites': notifyTarget.event(423, value ?? []); break;
      case 'svr-time': notifyTarget.event(990, value ?? []); break;
      case 'frame-rate': notifyTarget.event(58, value ?? []); break;
      case 'actor-id': notifyTarget.event(811, value ?? []); break;
      case 'fight-count': notifyTarget.event(757, value ?? []); break;
      case 'activity-count': notifyTarget.event(443, value ?? []); break;
      case 'quest-count': notifyTarget.event(197, value ?? []); break;
      case 'task-info': notifyTarget.event(64, value ?? []); break;
      case 'cfg-lookup': notifyTarget.event(3556, value ?? []); break;
      case 'planner-ev': notifyTarget.event(21, value ?? []); break;
      case 'planner-samples': notifyTarget.event(20, value ?? []); break;
      case 'planner-mae-samples': notifyTarget.event(10, value ?? []); break;
      case 'planner-mae': notifyTarget.event(5, value ?? []); break;
      case 'planner-delta': notifyTarget.event(19, value ?? []); break;
      case 'planner-live': notifyTarget.event(1023, value ?? []); break;
      case 'planner-rank': notifyTarget.event(30, value ?? []); break;
      case 'planner-rank2': notifyTarget.event(35, value ?? []); break;
      case 'beast-cooldown': notifyTarget.event(6304, value ?? []); break;
      case 'beast-cooldown2': notifyTarget.event(6305, value ?? []); break;
      case 'beast-cooldown3': notifyTarget.event(6306, value ?? []); break;
      case 'stage-notify': notifyTarget.event(5098, value ?? []); break;
      case 'stage-notify2': notifyTarget.event(5101, value ?? []); break;
      case 'select-notify': notifyTarget.event(5066, value ?? []); break;
      case 'wear-notify': notifyTarget.event(5057, value ?? []); break;
      case 'wear-notify2': notifyTarget.event(5058, value ?? []); break;
      case 'pk-mode': notifyTarget.event(5065, value ?? []); break;
      case 'occ-notify': notifyTarget.event(5064, value ?? []); break;
      case 'contri-count': notifyTarget.event(40, value ?? []); break;
      case 'occ-count': notifyTarget.event(102, value ?? []); break;
      case 'cast-silent': notifyTarget.event(1039, value ?? []); break;
      case 'hitrun-phase': notifyTarget.event(1012, value ?? []); break;
      case 'idle-pick': notifyTarget.event(15, value ?? []); break;
      case 'farm-stall-live': notifyTarget.event(30, value ?? []); break;
      case 'panel-flood': {
        const count = Math.max(0, Number(value) || 0);
        for (let i = 0; i < count; i++) panelManager.open(9000 + i);
        break;
      }
      case 'timer-leak': {
        const count = Math.max(0, Number(value) || 0);
        for (let i = 0; i < count; i++) setIntervalStub(() => {}, 1000);
        break;
      }
      case 'native-notify-missing':
        if (value === true) { sandbox._Sa._notifyBackup = sandbox._Sa.notify; sandbox._Sa.notify = undefined; }
        else if (sandbox._Sa._notifyBackup) { sandbox._Sa.notify = sandbox._Sa._notifyBackup; delete sandbox._Sa._notifyBackup; }
        break;
      default: throw Error('unknown harness mutation: ' + event);
    }
    return { event, value, at: now, world: setWorld({}) };
  }

  function timerSummary(limit = 20) {
    const rows = [...jobs.values()].map(job => ({
      handle: job.handle, kind: job.kind, label: job.label, source: job.source, delay: job.delay,
      nextInMs: Math.max(0, job.next - now), fires: job.fires,
      totalMs: job.totalMs, maxMs: job.maxMs, lastLatenessMs: job.lastLatenessMs
    }));
    const byDelay = {};
    for (const row of rows) {
      const bucket = row.delay < 50 ? '<50' : row.delay < 250 ? '50-249'
        : row.delay < 1000 ? '250-999' : row.delay < 5000 ? '1-5s' : '>=5s';
      byDelay[bucket] = (byDelay[bucket] || 0) + 1;
    }
    return {
      active: rows.length,
      byDelay,
      hottest: rows.sort((a, b) => b.totalMs - a.totalMs).slice(0, limit)
    };
  }

  function moduleSnapshot() {
    const schema = sandbox.__KVPV_CONTROL_SCHEMA || {};
    const modules = [];
    for (const [file, names] of Object.entries(schema)) {
      const apis = (Array.isArray(names) ? names : [names]).map(name => {
        const api = sandbox[name];
        let status = null, statusError = '';
        try { status = api?.statusLite?.() ?? api?.status?.(false) ?? null; }
        catch (error) { statusError = String(error?.message || error); }
        return {
          name,
          exists: !!api,
          start: typeof api?.start,
          stop: typeof api?.stop,
          enabled: status?.enabled ?? null,
          running: status?.running ?? null,
          timerActive: status?.timerActive ?? status?.timer ?? null,
          reason: status?.reason ?? status?.lastReason ?? status?.state ?? status?.job ?? null,
          error: statusError || status?.lastError || status?.error || null
        };
      });
      modules.push({ file, apis });
    }
    return modules;
  }

  function snapshot() {
    const desktop = (() => {
      try { return sandbox.KVPV_DESKTOP_CONTROL?.status?.() ?? null; }
      catch (error) { return { error: String(error?.message || error) }; }
    })();
    const botManager = (() => {
      try {
        const status = sandbox.KVPV_BOT_MANAGER?.status?.();
        if (!status) return null;
        let planner = null;
        try {
          planner = sandbox.KVPV_BOT_MANAGER?.plannerLiveStatus?.() ?? null;
          const log = sandbox.KVPV_BOT_MANAGER?.plannerDecisionLog?.();
          if (planner && Array.isArray(log))
            planner = { ...planner, history: log.filter(item => item && 'signal' in item && 'action' in item) };
        } catch (_) {}
        return {
          leases: status.leases, health: status.health, net: status.net,
          activeTasks: status.activeTasks, counters: status.counters, planner
        };
      } catch (error) { return { error: String(error?.message || error) }; }
    })();
    const pick = (api, fields) => {
      try {
        const status = api?.statusLite?.() ?? api?.status?.(false) ?? api?.quickState?.();
        if (!status || typeof status !== 'object') return null;
        return Object.fromEntries(fields.filter(field => field in status).map(field => [field, status[field]]));
      } catch (error) { return { error: String(error?.message || error) }; }
    };
    return {
      at: now,
      vnTime: new Date(now + 7 * 3600_000).toISOString().slice(11, 19),
      world: setWorld({}),
      desktop: desktop && {
        reason: desktop.reason, pendingModules: desktop.pendingModules,
        startErrors: desktop.startErrors, applied: desktop.applied,
        requested: desktop.requested, reloadRequired: desktop.reloadRequired,
        questFirstDeferred: desktop.questFirstDeferred,
        questFirstReason: desktop.questFirstReason
      },
      modules: moduleSnapshot(),
      botManager,
      freeze: pick(sandbox.KVPV_FREEZE_HEAL,
        ['enabled', 'running', 'state', 'reason', 'classification', 'idleMs', 'perf', 'lastError']),
      daily: pick(sandbox.KVPV_DAILY, ['running', 'job', 'step', 'reason', 'lastError']),
      dailyWork: (() => {
        try {
          const work = sandbox.KVPV_DAILY?.remainingWork?.();
          if (!work || !Array.isArray(work.items)) return null;
          return { quality: work.quality ?? null, items: work.items.slice(0, 64).map(item => ({
            id: item.id, state: item.state, reason: item.reason, rank: item.rank ?? null,
            slackMs: item.slackMs ?? null, feasible: item.feasible ?? null, nextAt: item.nextAt ?? null,
            releaseAt: item.releaseAt ?? null, deadlineAt: item.deadlineAt ?? null,
            durationMs: item.durationMs ?? null, ev: item.ev ?? null,
            attempts: item.attempts ?? null, confirmed: item.confirmed ?? null
          })) };
        } catch (error) { return { error: String(error?.message || error) }; }
      })(),
      dailyClock: (() => {
        try { return sandbox.KVPV_DAILY_CLOCK?.status?.() ?? null; }
        catch (error) { return { error: String(error?.message || error) }; }
      })(),
      redDot: pick(sandbox.KVPV_RED_DOT_MODULE,
        ['enabled', 'running', 'reason', 'pending', 'lastError', 'sent', 'confirmed', 'smelt']),
      context: pick(sandbox.KVPV_CONTEXT_BRAIN, ['reason', 'lastError']),
      team: pick(sandbox.KVPV_TEAM_COORDINATOR,
        ['enabled', 'reason', 'session', 'accounts', 'self']),
      combat: pick(sandbox.KVPV_SKILL_PACKAGE_PLAYER,
        ['running', 'lastReason', 'castBlock', 'blockedBy', 'fastCasts', 'stallWatchdog']),
      timers: timerSummary(),
      nativeCounts: { ...nativeCounts },
      consoleCounts: { ...consoleCounts },
      errors: report().errors
    };
  }

  function metricsSummary() {
    return {
      bootMs: metrics.bootMs,
      callbacks: metrics.callbacks,
      callbackErrors: metrics.callbackErrors,
      callbackDuration: summarizeDurations(metrics.durations),
      batchDuration: summarizeDurations(metrics.batches),
      lateness: summarizeDurations(metrics.lateness),
      frames: metrics.frames,
      frameOverruns: metrics.frameOverruns,
      maxActiveJobs: metrics.maxActiveJobs,
      heapDeltaBytes: process.memoryUsage().heapUsed - metrics.heapStart
    };
  }

  function report() {
    const initErrors = sandbox.KVPV_INIT_ERRORS || {};
    return {
      build: sandbox.__KVPV_BUNDLE_BUILD || sandbox.__KVPV_LIVE_BUILD?.id || null,
      runtimeReady: sandbox.KVPV_V1?.version || null,
      moduleSet: Array.isArray(sandbox.__KVPV_RUNTIME_MODULE_SET) ? sandbox.__KVPV_RUNTIME_MODULE_SET.length : 0,
      now,
      virtualMs: now - startMs,
      initErrors: { ...initErrors },
      uncaught: uncaught.slice(),
      uncaughtCount,
      console: consoleRecords.slice(),
      consoleErrors: consoleErrorRecords.slice(),
      consoleCounts: { ...consoleCounts },
      activeJobs: jobs.size,
      casts: native.casts.slice(),
      moves: native.moves.slice(),
      selects: native.selects.slice(),
      sceneCalls: native.sceneCalls.slice(),
      socketSends: native.socketSends.slice(),
      panelCalls: native.panelCalls.slice(),
      reconnects: native.reconnects.slice(),
      nativeCounts: { ...nativeCounts },
      violations: { ...violations },
      socketStats: { ...socket.stats, queueLength: socket.queue.length, handlers: [...socket.handlers.keys()] },
      world: setWorld({}),
      metrics: metricsSummary(),
      errors: [
        ...Object.entries(initErrors).map(([module, message]) => ({ source: 'init:' + module, message })),
        ...uncaught.map(item => ({ source: item.source, message: item.message })),
        ...consoleErrorRecords
          .map(record => ({ source: 'console.error', message: record.message }))
      ]
    };
  }

  function setBossDistance(distance) {
    world.boss.x = Number(distance);
    world.boss.hp = world.boss.maxHp;
  }
  function setBossHp(current, max) {
    world.boss.hp = Number(current);
    if (max !== undefined) world.boss.maxHp = Number(max);
  }
  function setBossGeneration(id, occ = 99) {
    world.boss.id = String(id);
    world.boss.occ = Number(occ);
  }
  function injectSkills() {
    sandbox.__KVPV_HARNESS_SKILL_READY = true;
    world.skillRows = [[8005, 0, 0]];
  }

  return {
    sandbox, context, boot, advance, advanceExact, advanceFrames, advanceAsync,
    invoke, driveFarRing, injectSkills, setBossHp, setBossDistance,
    setBossGeneration, setWorld, mutate, snapshot, timerSummary, report,
    now: () => now,
    random
  };
}

function run(options = {}) {
  const harness = makeHarness(options);
  const bootReport = harness.boot();
  const calls = options.scenario ? harness.driveFarRing() : [];
  const drive = harness.advance(options.stepMs ?? 100, options.steps ?? 100);
  const report = harness.report();
  return { ...report, calls, drive, bootBuild: bootReport.build, bootErrors: bootReport.errors.length };
}

module.exports = { makeHarness, run, summarizeDurations };

if (require.main === module) {
  const result = run({ steps: Number(process.argv[2] || 100), stepMs: Number(process.argv[3] || 100) });
  console.log(JSON.stringify({
    build: result.build, runtimeReady: result.runtimeReady, moduleSet: result.moduleSet,
    calls: result.calls, drive: result.drive, initErrors: result.initErrors,
    uncaught: result.uncaught, errorCount: result.errors.length,
    errors: result.errors.slice(0, 40),
    consoleTail: result.console.slice(-20)
  }, null, 2));
  process.exitCode = result.errors.length ? 1 : 0;
}
