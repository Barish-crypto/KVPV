import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Behavioural tests for the central timer scheduler in runtime-v1.js.
// The runtime is loaded in a vm with a virtual clock: callbacks "cost"
// time by advancing the clock, timers fire in due order, and a freeze
// is modelled by jumping the clock without firing (wake-up cluster).
const runtimeSrc = fs.readFileSync(new URL('../../runtime-v1.js', import.meta.url), 'utf8');

function makeWorld({ schedulerOff = false, ranks = {} } = {}) {
  const clock = {
    now: 0, seq: 0, timers: new Map(), macrotasks: [],
    setTimeout(cb, delay, ...args) { return this.add(cb, delay, 0, args); },
    setInterval(cb, delay, ...args) { return this.add(cb, delay, Math.max(1, Number(delay) || 1), args); },
    add(cb, delay, period, args) {
      const id = ++this.seq;
      this.timers.set(id, { id, due: this.now + Math.max(0, Number(delay) || 0), cb, args, period });
      return id;
    },
    clear(id) { this.timers.delete(id); },
    advance(ms) { this.now += ms; }, // busy cost inside a callback
    freeze(ms) { this.now += ms; }, // main thread blocked: nothing fires
    run(until) {
      for (;;) {
        let next = null;
        for (const t of this.timers.values()) {
          if (!next || t.due < next.due || (t.due === next.due && t.id < next.id)) next = t;
        }
        if (!next || next.due > until) break;
        this.now = Math.max(this.now, next.due);
        const start = this.now;
        if (next.period) { while (next.due <= start) next.due += next.period; } // missed periods coalesce, next anchor in future
        else this.timers.delete(next.id);
        next.cb.apply(world.window, next.args);
        this.macrotasks.push({ start, dur: this.now - start });
      }
      this.now = Math.max(this.now, until);
    }
  };
  let currentOwner = null;
  const world = { clock, setOwner(name) { currentOwner = name; } };
  world.window = {
    setTimeout: clock.setTimeout.bind(clock),
    setInterval: clock.setInterval.bind(clock),
    clearTimeout: clock.clear.bind(clock),
    clearInterval: clock.clear.bind(clock),
    performance: { now: () => clock.now },
    KVPV_ATTRIBUTION: {
      current: () => (currentOwner ? { module: currentOwner } : null),
      with: (owner, kind, fn) => fn()
    },
    KVPV_BOT_MANAGER: { rankOf: (file) => (file in ranks ? ranks[file] : 50) }
  };
  if (schedulerOff) world.window.__KVPV_SCHEDULER_OFF = true;
  const sandbox = {
    window: world.window,
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456' } } } },
    _ft: {}, _Sa: {},
    console: { warn() {}, error() {}, log() {} }
  };
  vm.runInNewContext(runtimeSrc, sandbox, { filename: 'runtime-v1.js' });
  world.timers = world.window.KVPV_V1.timers;
  assert.ok(world.timers, 'timer API installed');
  return world;
}

function firstTicks(fired, n) {
  const seen = new Set(), out = [];
  for (const f of fired) if (!seen.has(f.idx)) { seen.add(f.idx); out.push(f); if (out.length === n) break; }
  return out;
}

// Background cluster: register n 1000ms timers, let them start, freeze
// the main thread so every phase is overdue, then wake.
function bgCluster(world, n, cost, owners = []) {
  const fired = [];
  for (let i = 0; i < n; i++) {
    if (owners[i]) world.setOwner(owners[i]);
    const idx = i;
    world.timers.setInterval(function tick() {
      fired.push({ idx, at: world.clock.now, owner: owners[idx] || null });
      world.clock.advance(cost);
    }, 1000);
    world.setOwner(null);
  }
  world.clock.run(2500); // all started, first ticks done
  for (let i = 0; i < 200 && world.timers.status().scheduler.queueDepth > 0; i++) {
    world.clock.run(world.clock.now + 50); // drain any queue from the start phase
  }
  fired.length = 0;
  world.clock.macrotasks.length = 0;
  world.clock.freeze(2000); // wake-up cluster: all overdue at once
  return fired;
}

test('realtime timers are never deferred by a background cluster', () => {
  const w = makeWorld();
  const rtFires = [];
  let rtDue = 16;
  w.timers.setInterval(() => {
    rtFires.push({ at: w.clock.now, late: w.clock.now - rtDue });
    rtDue = (Math.floor(w.clock.now / 16) + 1) * 16; // realign after a freeze
    w.clock.advance(0.3);
  }, 16);
  const bg = bgCluster(w, 20, 4);
  const wake = w.clock.now;
  w.clock.run(wake + 3000);
  assert.equal(firstTicks(bg, 20).length, 20, 'every background tick eventually runs');
  const maxLate = Math.max(...rtFires.filter(f => f.at > wake + 50).map(f => f.late));
  assert.ok(maxLate <= 12, `realtime max lateness ${maxLate}ms bounded by one bg slice, not the 80ms cluster`);
  const st = w.timers.status();
  assert.ok(st.scheduler.deferred > 0, 'cluster overflow was deferred');
  assert.equal(st.scheduler.bands.realtime.timers, 1);
  assert.equal(st.scheduler.bands.background.timers, 20);
});

test('background budget time-slices a wake-up cluster', () => {
  const w = makeWorld();
  const bg = bgCluster(w, 20, 4); // 80ms of background work at wake
  const wake = w.clock.now;
  w.clock.run(wake + 3000);
  assert.equal(firstTicks(bg, 20).length, 20);
  const slices = w.clock.macrotasks.filter(m => m.dur > 0);
  const maxSlice = Math.max(...slices.map(m => m.dur));
  assert.ok(maxSlice <= 12, `max macrotask ${maxSlice}ms (budget 4 + one 4ms callback, pump slices)`);
  const spread = Math.max(...firstTicks(bg, 20).map(f => f.at)) - wake;
  assert.ok(spread > 40, `cluster spread over ${spread}ms instead of one 80ms block`);
  const st = w.timers.status();
  assert.ok(st.deferred > 0 && st.scheduler.queueDepth === 0);
});

test('aging cap: deferred background runs by its cap regardless of budget', () => {
  const w = makeWorld();
  w.timers.configure({ budgetMs: 1, windowMs: 33, pumpDelayMs: 20 });
  const bg = bgCluster(w, 20, 10); // 200ms work, 1ms budget: tail hits the aging cap
  const wake = w.clock.now;
  w.clock.run(wake + 5000);
  assert.equal(firstTicks(bg, 20).length, 20, 'no starvation');
  const maxWait = Math.max(...firstTicks(bg, 20).map(f => f.at)) - wake;
  assert.ok(maxWait <= 400 + 200, `last tick waited ${maxWait}ms (cap 400 + aged slice work)`);
  assert.ok(w.timers.status().scheduler.agedRuns > 0, 'aging path exercised');
});

test('stagger: background first fires are phase-spread, realtime is not offset', () => {
  const w = makeWorld();
  const firsts = [];
  for (let i = 0; i < 20; i++) {
    let seen = false;
    w.timers.setInterval(() => { if (!seen) { seen = true; firsts.push(w.clock.now); } }, 1000);
  }
  let rtFirst = null;
  w.timers.setInterval(() => { if (rtFirst === null) rtFirst = w.clock.now; }, 16);
  w.clock.run(2000);
  assert.equal(rtFirst, 16, 'realtime first fire exactly at period');
  assert.equal(firsts.length, 20);
  assert.ok(Math.min(...firsts) >= 41, 'no background timer keeps registration phase');
  assert.ok(new Set(firsts).size >= 15, `phases spread (${new Set(firsts).size} distinct)`);
});

test('coalescing: many missed periods run once, skips are counted', () => {
  const w = makeWorld();
  let fires = 0;
  w.timers.setInterval(() => { fires++; }, 500);
  w.clock.run(1200);
  const before = fires;
  w.clock.freeze(10000); // ~20 periods missed
  w.clock.run(w.clock.now + 10);
  assert.equal(fires - before, 1, 'one catch-up tick, no burst');
  assert.ok(w.timers.status().coalescedSkips >= 10,
    `coalescedSkips=${w.timers.status().coalescedSkips} counts missed periods`);
});

test('coalescing: refire while queued does not queue a second tick', () => {
  const w = makeWorld();
  w.timers.configure({ budgetMs: 1, windowMs: 33, pumpDelayMs: 20 });
  const bg = bgCluster(w, 6, 10);
  const wake = w.clock.now;
  w.clock.run(wake + 30); // some admitted, rest queued
  const queued = w.timers.status().scheduler.queueDepth;
  assert.ok(queued > 0, 'queue formed');
  w.clock.freeze(3000); // queued timers refire while still pending
  w.clock.run(w.clock.now + 1500);
  const perTimer = new Map();
  for (const f of bg) perTimer.set(f.idx, (perTimer.get(f.idx) || 0) + 1);
  for (const [idx, count] of perTimer) {
    assert.ok(count <= 3, `timer ${idx} fired ${count}x (wake tick + later periods, no burst)`);
  }
  assert.ok(w.timers.status().coalescedSkips > 0);
});

test('kill switch: configure({scheduler:false}) flushes queue and passes through', () => {
  const w = makeWorld();
  w.timers.configure({ budgetMs: 1, windowMs: 33, pumpDelayMs: 20 });
  const bg = bgCluster(w, 8, 5);
  const wake = w.clock.now;
  w.clock.run(wake + 10);
  assert.ok(w.timers.status().scheduler.queueDepth > 0, 'queue formed before kill switch');
  const st = w.timers.configure({ scheduler: false });
  assert.equal(st.enabled, false);
  assert.equal(st.queueDepth, 0, 'queue flushed, no tick lost');
  assert.equal(firstTicks(bg, 8).length, 8, 'all queued ticks ran on flush');
  // Pass-through: next cluster is not deferred at all.
  const deferredBefore = w.timers.status().deferred;
  w.clock.freeze(2000);
  w.clock.run(w.clock.now + 3000);
  assert.equal(w.timers.status().deferred, deferredBefore, 'no deferral while off');
  // Re-enable resumes admission control.
  w.timers.configure({ scheduler: true, budgetMs: 1 });
  w.clock.freeze(2000);
  w.clock.run(w.clock.now + 3000);
  assert.ok(w.timers.status().deferred > deferredBefore, 'deferral resumes when re-enabled');
});

test('window flag __KVPV_SCHEDULER_OFF disables at load', () => {
  const w = makeWorld({ schedulerOff: true });
  assert.equal(w.timers.status().scheduler.enabled, false);
  const bg = bgCluster(w, 10, 4);
  w.clock.run(w.clock.now + 3000);
  assert.equal(firstTicks(bg, 10).length, 10);
  assert.equal(w.timers.status().deferred, 0);
});

test('clearInterval drops a queued tick; clearAll clears everything', () => {
  const w = makeWorld();
  w.timers.configure({ budgetMs: 1, windowMs: 33, pumpDelayMs: 20 });
  let a = 0, b = 0, rt = 0;
  const ha = w.timers.setInterval(() => { a++; w.clock.advance(10); }, 1000);
  const hb = w.timers.setInterval(() => { b++; w.clock.advance(10); }, 1000);
  w.timers.setInterval(() => { rt++; }, 16);
  w.clock.run(1500);
  a = 0; b = 0;
  w.clock.freeze(2000);
  w.clock.run(w.clock.now + 5); // first admitted, second queued (or vice versa)
  w.timers.clearInterval(ha);
  w.timers.clearInterval(hb);
  const aAfter = a, bAfter = b;
  w.clock.run(w.clock.now + 3000);
  assert.equal(a, aAfter, 'cleared timer never fires again, queued tick dropped');
  assert.equal(b, bAfter);
  assert.equal(w.timers.status().scheduler.bands.background.timers, 0);
  const cleared = w.timers.clearAll();
  assert.ok(cleared >= 1);
  const rtAfter = rt;
  w.clock.run(w.clock.now + 1000);
  assert.equal(rt, rtAfter, 'realtime cleared by clearAll');
  assert.equal(w.timers.status().intervals, 0);
});

test('status exposes tick percentiles, bands, overBudget; args/this/owner preserved', () => {
  const w = makeWorld({ ranks: { '01-red-dot-module.js': 35 } });
  w.setOwner('01-red-dot-module.js');
  const seen = [];
  w.timers.setInterval(function tick(x, y) {
    seen.push({ x, y, self: this, at: w.clock.now });
    w.clock.advance(10); // over the 4ms budget
  }, 1000, 'a', 7);
  w.setOwner(null);
  w.clock.run(3500);
  assert.ok(seen.length >= 2);
  assert.equal(seen[0].x, 'a'); assert.equal(seen[0].y, 7);
  assert.equal(seen[0].self, w.window, 'this preserved');
  const st = w.timers.status();
  assert.ok(st.overBudget >= 1, 'single callback over budget counted');
  assert.ok(st.scheduler.tickMs.n >= 2 && st.scheduler.tickMs.p50 >= 10);
  assert.ok(st.scheduler.tickMs.p95 >= st.scheduler.tickMs.p50);
  assert.equal(st.scheduler.bands.background.fires, seen.length);
  const task = st.tasks.find(t => t.kind === 'interval');
  assert.equal(task.owner, '01-red-dot-module.js', 'owner attribution intact');
  assert.equal(task.band, 'background');
  assert.ok(task.fires >= 2 && task.lastFireAt !== null, 'heartbeat fields intact');
});

test('EMA stretch: expensive background period stretches up to 2x, rank<=10 exempt', () => {
  const w = makeWorld({ ranks: { '62-event-priority.js': 5 } });
  let slow = 0, exempt = 0;
  w.timers.setInterval(() => { slow++; w.clock.advance(20); }, 500);
  w.setOwner('62-event-priority.js');
  w.timers.setInterval(() => { exempt++; w.clock.advance(20); }, 500);
  w.setOwner(null);
  w.clock.run(4000);
  const st = w.timers.status();
  assert.ok(st.scheduler.stretchedSkips > 0, 'expensive tick stretched');
  assert.ok(exempt > slow, `rank-5 exempt (${exempt}) runs more often than stretched (${slow})`);
});

test('backpressure: probe drift tightens the effective budget', () => {
  const w = makeWorld();
  assert.equal(w.timers.status().scheduler.effectiveBudgetMs, 4);
  w.window.__KVPV_PERF_GOVERNOR = { level: 0, scanFloorMs: 0, probeDriftEmaMs: 20 };
  assert.equal(w.timers.status().scheduler.effectiveBudgetMs, 3);
  w.window.__KVPV_PERF_GOVERNOR = { level: 0, scanFloorMs: 0, probeDriftEmaMs: 50 };
  const st = w.timers.status();
  assert.equal(st.scheduler.effectiveBudgetMs, 2);
  assert.equal(st.scheduler.probeDriftEmaMs, 50);
});

test('EDF queue drains higher owner rank first among deferred', () => {
  const ranks = { '03-daily-core.js': 30, '01-red-dot-module.js': 35, '12-basic-outside.js': 40 };
  const w = makeWorld({ ranks });
  w.timers.configure({ budgetMs: 1, windowMs: 33, pumpDelayMs: 5 });
  const owners = ['12-basic-outside.js', '01-red-dot-module.js', '03-daily-core.js',
    '12-basic-outside.js', '03-daily-core.js', '01-red-dot-module.js'];
  const bg = bgCluster(w, owners.length, 6, owners);
  w.clock.run(w.clock.now + 3000);
  assert.equal(firstTicks(bg, owners.length).length, owners.length);
  const deferredOrder = firstTicks(bg, owners.length).slice(1).map(f => ranks[f.owner]);
  const sorted = [...deferredOrder].sort((x, y) => x - y);
  assert.deepEqual(deferredOrder, sorted, `deferred drain by rank: ${deferredOrder}`);
});

test('setTimeout chains pass through with attribution, clearTimeout works', () => {
  const w = makeWorld();
  w.setOwner('03-daily-core.js');
  let fired = 0;
  const h = w.timers.setTimeout(() => { fired++; }, 100);
  const h2 = w.timers.setTimeout(() => { fired += 10; }, 100);
  w.setOwner(null);
  w.timers.clearTimeout(h2);
  w.clock.run(500);
  assert.equal(fired, 1);
  assert.equal(w.timers.status().timeouts, 0);
  assert.ok(h !== h2);
});
