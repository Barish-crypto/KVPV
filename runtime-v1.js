
 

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

  const timerAPI = Object.freeze({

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
      if (typeof callback === 'function' && delay >= 500) {
        let hash = 0; const key = (callback.name || '') + ':' + delay + ':' + (++timerSeq);
        for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) % 900;
        const offset = hash % Math.min(delay, 900);
        if (offset > 40) {
          const handle = { kvpvTimer: timerSeq };
          const entry = { timeout: null, interval: null };
          const meta = {delay, name:callback?.name || 'anonymous', kind:'interval'};
          const wrapped = wrapTimerCallback(callback, meta);
          entry.timeout = W.setTimeout(() => {
            entry.interval = W.setInterval(wrapped, delay, ...args);
          }, offset);
          staggered.set(handle, entry);
          intervals.set(handle, meta);
          return handle;
        }
      }
      const meta = {delay, name:callback?.name || 'anonymous', kind:'interval'};
      const wrapped = typeof callback === 'function' ? wrapTimerCallback(callback, meta) : callback;
      const handle = W.setInterval(wrapped, delay, ...args);
      intervals.set(handle, meta);
      return handle;

    },

    clearInterval(handle) {
      intervals.delete(handle);timeouts.delete(handle);
      const entry = staggered.get(handle);
      if (entry) {
        staggered.delete(handle);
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
      return cleared;
    },

    status() {

      return {intervals:intervals.size,timeouts:timeouts.size,coalescedSkips,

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

