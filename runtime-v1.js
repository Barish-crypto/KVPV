
 

const __KVPV_V1_READY = (() => {

  'use strict';

  const W = window;

  const actor = typeof _Ba === 'undefined' ? '' : String(_Ba?._rJ?._O$?.ins?.actorId ?? '');

  if (!/^[1-9]\d{4,24}$/.test(actor) || typeof _ft === 'undefined' || typeof _Sa === 'undefined') {

    console.error('[KVPV V1] Chọn game-frame và đợi nhân vật tải xong.');

    return;

  }

  if (W.KVPV_V1 || W.KVPV_MAIN_SOLO?.installed || W.KVPV_V881?.installed ||

      W.__KVPV_UNIVERSAL_HALTED || (W.__KVPV_OWN_ACTOR_ID && W.__KVPV_OWN_ACTOR_ID !== actor)) {

    console.error('[KVPV V1] F5 game trước khi nạp lại hoặc đổi nhân vật.');

    return;

  }

  

  const errors = [];

  let errorCount = 0, suppressedCount = 0;

  // Tick-path catches now record here instead of swallowing. A persistent
  // fault would otherwise churn the 100-entry ring every tick (600ms daily,
  // faster in combat) and evict every other error. Same message inside 60s
  // is counted as suppressed, not re-recorded; total keeps counting every
  // record() call, exactly as before. The dedupe map is bounded.
  const lastRecordedAt = new Map();

  // console.warn dedupe: a persistent fault in a 1-2s scan loop warned
  // every tick; with DevTools open that is very expensive. Same message
  // at most once a minute (diagnostics ring already dedupes similarly).
  try{
    const nativeWarn = console.warn.bind(console), warnSeen = new Map();
    console.warn = (...args) => {
      const key = String(args[0] ?? '').slice(0, 200), now = Date.now();
      if (now - (warnSeen.get(key) ?? -Infinity) < 60000) return;
      warnSeen.set(key, now);
      if (warnSeen.size > 128) warnSeen.delete(warnSeen.keys().next().value);
      nativeWarn(...args);
    };
  }catch(_){}
  const diagnostics = Object.freeze({

    record(error) {

      errorCount++;

      const message = String(error?.message ?? error).slice(0,1000), at = Date.now();

      if (at - (lastRecordedAt.get(message) ?? -Infinity) < 60000) { suppressedCount++; return; }

      lastRecordedAt.set(message, at);

      if (lastRecordedAt.size > 128) lastRecordedAt.delete(lastRecordedAt.keys().next().value);

      errors.push({at,message});

      if (errors.length > 100) errors.shift();

    },

    status() { return {total:errorCount,suppressed:suppressedCount,recent:errors.map(item => ({...item}))}; },

    clear() { errors.length=0;errorCount=0;suppressedCount=0;lastRecordedAt.clear(); }

  });

  

  const intervals = new Map(), timeouts = new Map(), staggered = new Map();
  let coalescedSkips = 0, timerSeq = 0;
  // Timer owner attribution (lane11 orchestration round 5): desktop
  // control installs/starts each module inside attribution.with(file),
  // so a timer created there knows its owner. The callback wrapper
  // re-enters that attribution on every tick (native chokepoints can
  // finally name the module) and records lastFire/fires per timer --
  // the heartbeat signal health/rearm needs to tell a dead tick from
  // an enabled-but-idle module. Ownerless timers keep native semantics.
  function wrapTimerCallback(callback, entry) {
    const owner = (() => { try { return W.KVPV_ATTRIBUTION?.current?.()?.module || null; } catch (_) { return null; } })();
    entry.owner = owner; entry.fires = 0; entry.lastFireAt = null;
    if (!owner) return callback;
    return function (...values) {
      entry.fires++; entry.lastFireAt = Date.now();
      const attr = W.KVPV_ATTRIBUTION;
      return attr?.with ? attr.with(owner, 'timer', () => callback.apply(this, values))
        : callback.apply(this, values);
    };
  }

  // ---- Central timer scheduler (2027-01-02, Rivera request) ----
  // Profile from code: combat polls at 1-16ms (09 pollInterval 1/4/10ms,
  // 08 scan ~4-25ms, 71/84 at 16ms), a handful of 100-500ms interactive
  // polls, and ~20 background polls at 1000ms plus 5s/10s/60s scans.
  // The old API only phase-staggered delay>=500ms. Historical note:
  // "No coalescing/blocking guard (removed 2026-12-19)" -- that removal
  // targeted fast timers being floored by the governor, and it still
  // holds here: realtime (<100ms) and interactive (100-499ms) callbacks
  // are NEVER deferred, floored, or coalesced; they only get measured.
  // Admission control applies to the background band (>=500ms) only:
  //   * priority bands by delay, owner rank (KVPV_BOT_MANAGER.rankOf,
  //     lower = higher priority) breaks ties inside the band;
  //   * time-slicing: at most budgetMs of background callback time per
  //     windowMs window; overflow defers to an EDF queue (earliest
  //     deadline = due + aging cap, then rank, then registration order)
  //     drained by a pump macrotask, so a 1s cluster cannot monopolise
  //     a frame or delay realtime timers queued behind it;
  //   * aging: a deferred callback older than its cap (100ms rank<=10,
  //     250ms rank<=35, 400ms otherwise, never more than delay/2) runs
  //     regardless of budget -- deferral is bounded, no starvation;
  //   * coalescing: a background interval that fires again while its
  //     previous tick is still queued (or arrives whole periods late)
  //     runs once, not in a burst; skipped periods count in
  //     coalescedSkips;
  //   * cost EMA: a background callback whose EMA cost exceeds max(8ms,
  //     twice the budget) stretches its effective period by up to 2x (rank<=10
  //     exempt), counted in stretchedSkips;
  //   * backpressure: when 93-freeze-heal reports probe drift EMA
  //     >15ms / >35ms the effective budget tightens to 3ms / 2ms.
  // Kill switch: KVPV_V1.timers.configure({scheduler:false}) (flushes
  // the queue, then pure pass-through) or W.__KVPV_SCHEDULER_OFF=true
  // before load / at runtime. Handles, clearInterval/clearAll, owner
  // attribution, args and `this` keep their previous semantics;
  // setTimeout chains are latency-sensitive retries and pass through.
  const schedCfg = { enabled: W.__KVPV_SCHEDULER_OFF !== true, budgetMs: 4, windowMs: 8, pumpDelayMs: 4, maxDeferMs: null };
  const schedStats = { deferred: 0, agedRuns: 0, overBudget: 0, stretchedSkips: 0, admitted: 0 };
  const bandStats = {
    realtime: { timers: 0, fires: 0 },
    interactive: { timers: 0, fires: 0 },
    background: { timers: 0, fires: 0 }
  };
  const tickSamples = []; // bounded ring of interval callback durations (ms)
  const bgQueue = []; // deferred background recs, EDF order maintained on drain
  let bgWindowStart = -Infinity, bgWindowSpent = 0, pumpTimer = null;
  const schedNow = () => { try { const t = W.performance?.now?.(); return Number.isFinite(t) ? t : Date.now(); } catch (_) { return Date.now(); } };
  const bandOf = (delay) => { const d = Number(delay); return !Number.isFinite(d) || d < 100 ? 'realtime' : d < 500 ? 'interactive' : 'background'; };
  const schedulerOn = () => schedCfg.enabled && W.__KVPV_SCHEDULER_OFF !== true;
  function ownerRank(rec) {
    if (rec.rankResolved) return rec.rank;
    let rank = 50;
    try { const r = W.KVPV_BOT_MANAGER?.rankOf?.(rec.meta.owner); if (Number.isFinite(r)) { rank = r; rec.rankResolved = true; } } catch (_) {}
    rec.rank = rank;
    return rank;
  }
  function effectiveBudgetMs() {
    let budget = schedCfg.budgetMs;
    try {
      const drift = Number(W.__KVPV_PERF_GOVERNOR?.probeDriftEmaMs) || 0;
      if (drift > 35) budget = Math.min(budget, 2);
      else if (drift > 15) budget = Math.min(budget, 3);
    } catch (_) {}
    return budget;
  }
  function deferCapMs(rec) {
    const rank = ownerRank(rec);
    let cap = rank <= 10 ? 100 : rank <= 35 ? 250 : 400;
    if (schedCfg.maxDeferMs !== null) cap = Math.min(cap, schedCfg.maxDeferMs);
    return Math.min(cap, Math.max(50, rec.delay / 2));
  }
  function runMeasured(rec, thisArg, values) {
    const start = schedNow();
    try { return rec.wrapped.apply(thisArg, values); }
    finally {
      const cost = Math.max(0, schedNow() - start);
      rec.lastCostMs = cost;
      rec.costEmaMs = rec.costEmaMs === null ? cost : rec.costEmaMs * 0.7 + cost * 0.3;
      bandStats[rec.band].fires++;
      tickSamples.push(cost);
      if (tickSamples.length > 240) tickSamples.shift();
      const stretchFloorMs = Math.max(8, 2 * schedCfg.budgetMs);
      if (rec.band === 'background' && rec.costEmaMs > stretchFloorMs && ownerRank(rec) > 10) {
        // Expensive background tick: stretch effective period, cap 2x.
        const factor = Math.min(2, rec.costEmaMs / stretchFloorMs);
        rec.stretchUntil = start + rec.delay * factor;
      }
    }
  }
  function schedulePump(delayMs) {
    if (pumpTimer !== null) return;
    pumpTimer = W.setTimeout(() => { pumpTimer = null; drainQueue(); },
      delayMs === undefined ? schedCfg.pumpDelayMs : delayMs);
  }
  function drainQueue() {
    if (!bgQueue.length) return;
    const now = schedNow(), budget = effectiveBudgetMs();
    // EDF: earliest deadline first; owner rank, then registration order.
    bgQueue.sort((a, b) => (a.pendingSince + deferCapMs(a)) - (b.pendingSince + deferCapMs(b))
      || ownerRank(a) - ownerRank(b) || a.seq - b.seq);
    const aged = bgQueue.filter(rec => now - rec.pendingSince >= deferCapMs(rec));
    if (!aged.length && now - bgWindowStart < schedCfg.windowMs && bgWindowSpent >= budget) {
      schedulePump(Math.max(1, schedCfg.windowMs - (now - bgWindowStart)));
      return;
    }
    bgWindowStart = now; bgWindowSpent = 0;
    while (bgQueue.length) {
      const rec = bgQueue[0];
      const isAged = schedNow() - rec.pendingSince >= deferCapMs(rec);
      // Predictive admission: a slice never knowingly exceeds budget by
      // more than its first (unsplittable) callback.
      if (!isAged && bgWindowSpent > 0
        && bgWindowSpent + (rec.costEmaMs ?? 1) > budget) break;
      bgQueue.shift();
      rec.pending = false;
      const thisArg = rec.pendingThis, values = rec.pendingArgs;
      rec.pendingThis = null; rec.pendingArgs = null;
      if (isAged) schedStats.agedRuns++;
      schedStats.admitted++;
      runMeasured(rec, thisArg, values);
      bgWindowSpent += rec.lastCostMs || 0;
      if ((rec.lastCostMs || 0) > budget) schedStats.overBudget++;
    }
    if (bgQueue.length) schedulePump();
  }
  function backgroundFire(rec, thisArg, values) {
    if (rec.cleared) return;
    if (!schedulerOn()) { runMeasured(rec, thisArg, values); return; }
    const now = schedNow();
    if (rec.pending) { coalescedSkips++; return; } // one queued tick is enough
    if (rec.stretchUntil && now < rec.stretchUntil) { schedStats.stretchedSkips++; return; }
    if (rec.nextDue !== null && now - rec.nextDue >= rec.delay) {
      coalescedSkips += Math.floor((now - rec.nextDue) / rec.delay); // whole periods missed
    }
    rec.nextDue = now + rec.delay;
    if (now - bgWindowStart >= schedCfg.windowMs) { bgWindowStart = now; bgWindowSpent = 0; }
    const budget = effectiveBudgetMs();
    if (!bgQueue.length && (bgWindowSpent === 0
      || bgWindowSpent + (rec.costEmaMs ?? 1) <= budget)) {
      schedStats.admitted++;
      runMeasured(rec, thisArg, values);
      bgWindowSpent += rec.lastCostMs || 0;
      if ((rec.lastCostMs || 0) > budget) schedStats.overBudget++;
      return;
    }
    rec.pending = true; rec.pendingSince = now;
    rec.pendingThis = thisArg; rec.pendingArgs = values;
    bgQueue.push(rec);
    schedStats.deferred++;
    schedulePump();
  }
  function schedulerStatus() {
    const sorted = [...tickSamples].sort((a, b) => a - b);
    const pct = (p) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil(p / 100 * sorted.length) - 1)] : 0;
    let probeDriftEmaMs = 0;
    try { probeDriftEmaMs = Number(W.__KVPV_PERF_GOVERNOR?.probeDriftEmaMs) || 0; } catch (_) {}
    return {
      enabled: schedulerOn(), budgetMs: schedCfg.budgetMs,
      effectiveBudgetMs: effectiveBudgetMs(), windowMs: schedCfg.windowMs,
      pumpDelayMs: schedCfg.pumpDelayMs, maxDeferMs: schedCfg.maxDeferMs,
      deferred: schedStats.deferred, agedRuns: schedStats.agedRuns,
      overBudget: schedStats.overBudget, stretchedSkips: schedStats.stretchedSkips,
      admitted: schedStats.admitted, queueDepth: bgQueue.length,
      coalescedSkips, probeDriftEmaMs,
      tickMs: { n: sorted.length, p50: pct(50), p95: pct(95), max: sorted.length ? sorted[sorted.length - 1] : 0 },
      bands: {
        realtime: { ...bandStats.realtime },
        interactive: { ...bandStats.interactive },
        background: { ...bandStats.background }
      }
    };
  }

  const timerAPI = Object.freeze({

    configure(options) {
      const opts = options && typeof options === 'object' ? options : {};
      if (opts.scheduler !== undefined) schedCfg.enabled = !!opts.scheduler;
      if (Number.isFinite(opts.budgetMs)) schedCfg.budgetMs = Math.min(16, Math.max(1, opts.budgetMs));
      if (Number.isFinite(opts.windowMs)) schedCfg.windowMs = Math.min(33, Math.max(4, opts.windowMs));
      if (Number.isFinite(opts.pumpDelayMs)) schedCfg.pumpDelayMs = Math.min(50, Math.max(0, opts.pumpDelayMs));
      if (opts.maxDeferMs === null) schedCfg.maxDeferMs = null;
      else if (Number.isFinite(opts.maxDeferMs)) schedCfg.maxDeferMs = Math.min(5000, Math.max(25, opts.maxDeferMs));
      if (!schedCfg.enabled && bgQueue.length) {
        // Kill switch must not lose a queued tick: flush in EDF order.
        if (pumpTimer !== null) { W.clearTimeout(pumpTimer); pumpTimer = null; }
        const queued = bgQueue.splice(0, bgQueue.length);
        for (const rec of queued) {
          rec.pending = false;
          const thisArg = rec.pendingThis, values = rec.pendingArgs;
          rec.pendingThis = null; rec.pendingArgs = null;
          if (!rec.cleared) runMeasured(rec, thisArg, values);
        }
      }
      return schedulerStatus();
    },

    setInterval(callback, delay, ...args) {

      // Hard frame budget (Abigail freeze 2026-12-17, attach ok then froze
      // minutes later): 80+ modules poll through this API, many at 1-16 ms.
      // Death by a thousand small timers never trips a longtask observer, so
      // when 93-freeze-heal publishes a scan floor, fast interval callbacks
      // are coalesced to that floor centrally instead of each module having
      // to opt in. Slow timers (>=500 ms: watchdog, daily, timed events)
      // are never coalesced; level 0 is a pure pass-through.
      // No coalescing/blocking guard (removed 2026-12-19). Slow timers
      // only get a phase offset so 1s/5s clusters registered together
      // do not all fire in the same macrotask; period is unchanged.
      // Scheduler (2027-01-02, see above): realtime/interactive keep the
      // pass-through above; background additionally goes through budget
      // admission. With the scheduler off this is exactly the old path.
      const band = bandOf(delay);
      const meta = {delay, name:callback?.name || 'anonymous', kind:'interval', band};
      bandStats[band].timers++;
      if (typeof callback !== 'function') {
        const handle = W.setInterval(callback, delay, ...args);
        intervals.set(handle, meta);
        return handle;
      }
      const wrapped = wrapTimerCallback(callback, meta);
      const rec = {
        seq: ++timerSeq, meta, wrapped, band,
        delay: Math.max(1, Number(delay) || 1),
        rank: 50, rankResolved: false, costEmaMs: null, lastCostMs: 0,
        pending: false, pendingSince: 0, pendingThis: null, pendingArgs: null,
        stretchUntil: 0, nextDue: null, cleared: false,
        timeout: null, interval: null
      };
      const on = schedulerOn();
      // Phase stagger: background always (offset 41..min(delay,900)-1, so
      // no background timer keeps the registration phase); interactive
      // gets a small 9..40ms offset when the scheduler is on. Realtime
      // is never offset. Scheduler off = legacy offset rule (>40 only).
      let offset = 0;
      if (delay >= 500) {
        let hash = 0; const key = (callback.name || '') + ':' + delay + ':' + rec.seq;
        for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) % 900;
        const span = Math.min(delay, 900);
        offset = on ? 41 + hash % Math.max(1, span - 41) : hash % span;
        if (!on && offset <= 40) offset = 0;
      } else if (on && band === 'interactive') {
        let hash = 0; const key = (callback.name || '') + ':' + delay + ':' + rec.seq;
        for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) % 41;
        offset = hash > 8 ? hash : 0;
      }
      const fire = band === 'background'
        ? function (...values) { return backgroundFire(rec, this, values); }
        : function (...values) { return runMeasured(rec, this, values); };
      rec.nextDue = schedNow() + offset + rec.delay;
      if (offset > 0 || band === 'background') {
        const handle = { kvpvTimer: rec.seq };
        rec.handle = handle;
        const startNative = () => { rec.interval = W.setInterval(fire, delay, ...args); };
        if (offset > 0) rec.timeout = W.setTimeout(startNative, offset);
        else startNative();
        staggered.set(handle, rec);
        intervals.set(handle, meta);
        return handle;
      }
      const handle = W.setInterval(fire, delay, ...args);
      intervals.set(handle, meta);
      return handle;

    },

    clearInterval(handle) {
      const meta = intervals.get(handle);
      if (meta?.band && bandStats[meta.band]) bandStats[meta.band].timers--;
      intervals.delete(handle);timeouts.delete(handle);
      const entry = staggered.get(handle);
      if (entry) {
        staggered.delete(handle);
        entry.cleared = true;
        if (entry.pending) {
          entry.pending = false; entry.pendingThis = null; entry.pendingArgs = null;
          const at = bgQueue.indexOf(entry);
          if (at >= 0) bgQueue.splice(at, 1);
        }
        if (entry.timeout !== null) W.clearTimeout(entry.timeout);
        if (entry.interval !== null) W.clearInterval(entry.interval);
        return;
      }
      return W.clearInterval(handle);
    },

    setTimeout(callback, delay, ...args) {

      // Native string handlers keep their original semantics.

      if (typeof callback !== 'function') return W.setTimeout(callback, delay, ...args);

      // Lane11 round 16: timeout chains (retry/poll) get the same owner
      // attribution + fire record as intervals; before, only intervals
      // were wrapped and timeout work was native_unknown.
      const meta = {delay, name:callback.name || 'anonymous', kind:'timeout'};
      const wrapped = wrapTimerCallback(callback, meta);
      const handle = W.setTimeout(function (...values) {

        timeouts.delete(handle);

        return wrapped.apply(this, values);

      }, delay, ...args);

      timeouts.set(handle, meta);

      return handle;

    },

    clearTimeout(handle) {

      const meta = intervals.get(handle);
      if (meta?.band && bandStats[meta.band]) bandStats[meta.band].timers--;
      timeouts.delete(handle);intervals.delete(handle);

      return W.clearTimeout(handle);

    },

    // Hot-reload (no F5): a newer bundle injected over this runtime clears
    // every timer registered through this API before its modules init, so
    // old module ticks cannot run beside the new ones. Native timers a
    // module created outside this API are its own prev-stop guard's job.
    clearAll() {
      let cleared = 0;
      for (const handle of [...intervals.keys()]) { timerAPI.clearInterval(handle); cleared++; }
      for (const handle of [...timeouts.keys()]) { timerAPI.clearTimeout(handle); cleared++; }
      if (pumpTimer !== null) { W.clearTimeout(pumpTimer); pumpTimer = null; }
      bgQueue.length = 0;
      return cleared;
    },

    status() {

      const scheduler = schedulerStatus();
      return {intervals:intervals.size,timeouts:timeouts.size,coalescedSkips,
        deferred:scheduler.deferred,overBudget:scheduler.overBudget,scheduler,

        // Lane11 round 21: timeout chains visible too (kind:'timeout');
        // health enrollment must not treat one-shot timeouts as ticks.
        tasks:[...intervals.values(),...timeouts.values()].map(item => ({...item}))};

    }

  });

  W.__KVPV_PERF_GOVERNOR={level:0,scanFloorMs:0,at:Date.now()};
  const build=typeof __KVPV_V1_BUILD==='undefined'?null:__KVPV_V1_BUILD;

  // Lock the observed game actor before any live installer captures ownership.
  if(!Object.getOwnPropertyDescriptor(W,'__KVPV_OWN_ACTOR_ID'))
    Object.defineProperty(W,'__KVPV_OWN_ACTOR_ID',{value:actor,enumerable:false,writable:false,configurable:false});
  W.KVPV_V1 = Object.freeze({version:'1.0.0',build,diagnostics,timers:timerAPI});

  return true;

})();

