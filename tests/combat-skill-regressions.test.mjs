import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { initialize as initCombatStall } from '../esm/modules/32-combat-stall.mjs';
import { initialize as initMaThan } from '../esm/modules/09-tq-ma-than.mjs';
import { initialize as initMathanRage } from '../esm/modules/79-mathan-rage.mjs';
import { initialize as initSkillObserver } from '../esm/modules/00-skill-async-observer.mjs';
import { initialize as initModes } from '../esm/modules/09-modes.mjs';
import { initialize as initTqAuto } from '../esm/modules/11-auto-tianquan.mjs';

function installCombatStallGlobals() {
  const target = {
    property: {
      get(key) {
        if (key === 'type') return 1;
        if (key === 'hp') return [1000, 1000];
        return null;
      }
    }
  };
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } }, _$a: { _yo: { ins: { intoSce: null } } } },
    _C: {
      _Mn: { _Cn: { currentID: 1 } },
      _Ba: { instance: { getRole: () => ({
        getComponent(key) {
          if (key === 'combat') return { target, combat() {}, isCooldown: () => false };
          if (key === 'skill') return { _f7t() {} };
          return null;
        }
      }) } }
    },
    _d: { _Yct: { _Het: 'combat', _Eet: 'skill' } }
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value: w });
  globalThis.KVPV_COMBAT_ENGINE = { enabled: true, status: () => ({ enabled: true, reason: 'armed' }) };
  delete globalThis.KVPV_BASIC310_UNIVERSAL;
  delete globalThis.KVPV_COMPANION_COMBAT;
  delete globalThis.KVPV_RANGE_KEEP310;
  delete globalThis.KVPV_MODE;
  delete globalThis.KVPV_TH300;
  delete globalThis.KVPV_HITRUN1;
  delete globalThis.KVPV_BASIC10;
  delete globalThis.KVPV_THAC_AN_CD0;
  delete globalThis.KVPV_XA_MENH_LV2;
  return w;
}

test('combat stall snapshot survives a live target and active controller', () => {
  const w = installCombatStallGlobals();
  initCombatStall();
  const snap = w.KVPV_COMBAT_STALL.snapshot();
  assert.equal(snap.progress.state, 'observing');
  assert.equal(snap.progress.reason, 'collecting_samples');
  assert.ok(snap.progress.samples >= 1);
  assert.equal(snap.diagnosis.code, 'no_known_blocker');
});

function installGlobals(values) {
  const saved = [];
  for (const [key, value] of Object.entries(values)) {
    saved.push([key, Object.getOwnPropertyDescriptor(globalThis, key)]);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  return () => {
    for (const [key, descriptor] of saved.reverse()) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  };
}

function maThanFixture() {
  let manual = false, hold = false, transformCalls = 0;
  const model = { sendTrans: true, curStrength: 100, curShowId: 0, isTransforming: () => false };
  const target = { property: { get: key => key === 'type' ? 1 : null } };
  const combat = {
    target,
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => false
  };
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    __KVPV_USER_UI_UNTIL: 0,
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
      _s3: { _ZJ: { ins: model }, _Kyt: { ins: { Transforming() { transformCalls++; model.sendTrans = true; } } } },
      _Do: { _Ho: { inst: { getFcIsOpen: () => true } } }
    },
    _C: { _Ba: { instance: { getRole: () => ({ getComponent: key => key === 'combat' ? combat : null }) } } },
    _d: { _Yct: { _Het: 'combat' } },
    _ft: { _gY: { ins: { getCfgById: () => [0, 0, [100]] } } },
    setInterval() { return null; },
    clearInterval() {},
    setTimeout
  };
  const restore = installGlobals({
    window: w,
    KVPV_ENTRY_POLICY: { get manual() { return manual; } },
    KVPV_EVENT_PRIORITY: { hold: () => hold },
    KVPV_TQ_MA_THAN: undefined,
    KVPV_V1: undefined
  });
  return { w, model, restore, setManual: value => { manual = value; }, setHold: value => { hold = value; }, getTransformCalls: () => transformCalls };
}

test('direct native selector callers and dungeon finish reserve the shared ask gate correctly', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const read = name => fs.readFileSync(path.join(root, 'esm', 'modules', name), 'utf8');
  const tula = read('78-tula-pvp.mjs');
  const kiemKhieu = read('71-kiem-khieu-basic.mjs');
  const range = read('08-range-evidence.mjs');
  assert.match(tula, /KVPV_PLAYER_ASK_AT=Date\.now\(\);\s*const skill=Number\(selector\._f7t/);
  assert.match(kiemKhieu, /KVPV_PLAYER_ASK_AT=Date\.now\(\);\s*const ranked=rankAdaptive/);
  const finish = range.slice(range.indexOf('function dungeonFinishBasic'), range.indexOf('function onHit'));
  assert.ok(finish.indexOf('combat.claim') < finish.indexOf('KVPV_PLAYER_ASK_AT=Date.now()'),
    'claim must happen before stamping the shared ask clock');
});

test('skill emission verification matches exact 1039 id and reports misses honestly', async () => {
  let castListener = null, damageListener = null;
  const target = {
    property: { get: key => key === 'id' ? '9001' : null },
    on(event, owner, cb) { if (event === 1012) damageListener = cb; },
    off() {}
  };
  const selector = { _rtt: [], _wet: [] };
  let emitted = null;
  const combat = {
    target,
    combat(id) { emitted = id; castListener?.('9001', id); }
  };
  const role = {
    on(event, owner, cb) { if (event === 1039) castListener = cb; },
    off() {},
    getComponent(key) { return key === 'selector' ? selector : key === 'combat' ? combat : null; }
  };
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456' } } } },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'selector', _Het: 'combat' } },
    setInterval() { return null; },
    clearInterval() {}
  };
  const restore = installGlobals({
    window: w,
    KVPV_SKILL_ASYNC_OBSERVER: undefined,
    KVPV_SKILL_CAST_VERIFY: undefined,
    KVPV_V1: undefined
  });
  const realNow = Date.now;
  let clock = 1000;
  Date.now = () => clock;
  try {
    initSkillObserver();
    await Promise.resolve();
    const verify = w.KVPV_SKILL_CAST_VERIFY;
    assert.ok(verify, 'verification API must be installed');
    assert.equal(typeof castListener, 'function');
    let castCalls = 0, dodgeCalls = 0;
    w.KVPV_MOVE_ATTACK = { recordCast() { castCalls++; }, recordDodge() { dodgeCalls++; } };

    verify.expect(8005, target);
    castListener('9001', 8005);
    assert.equal(verify.status().confirmed, 1);

    verify.expect(8004, target);
    castListener('9001', 1001);
    assert.equal(verify.status().mismatch, 1, 'a different skill id must not be counted as correct');

    assert.equal(typeof damageListener, 'function', 'server damage listener must attach to live target');
    verify.cast(1008, target, combat, 'test');
    assert.equal(emitted, 1008);
    assert.equal(verify.status().confirmed, 2);
    assert.equal(verify.status().emissionAccuracyPct, 66.67);
    assert.equal(castCalls, 3, 'every emitted cast feeds dodge-pressure cast count');

    damageListener('123456', 1008 * 10000, 2500, 0, target);
    assert.equal(verify.status().serverDamageConfirmed, 1, 'unique server damage marker must confirm the cast');
    assert.equal(verify.status().serverDamageRatePct, 50);
    assert.equal(verify.status().unverifiedByServer, 1);
    damageListener('123456', 1008 * 10000, 2500, 4, target);
    assert.equal(verify.status().serverFilteredHits, 1, 'auxiliary damage flags must be filtered');
    damageListener('123456', 1008 * 10000, 0, 8, target);
    assert.equal(verify.status().serverDodges, 1, 'flag 8 is a server dodge verdict');
    assert.equal(dodgeCalls, 1, 'dodge pressure must reach the movement controller');

    verify.expect(8001, target);
    verify.expect(8001, target);
    damageListener('123456', 8001 * 10000, 1000, 0, target);
    assert.equal(verify.status().serverAmbiguous, 1, 'overlapping same-id casts must not be uniquely confirmed');
    assert.equal(verify.status().serverDamageConfirmed, 1);

    verify.expect(8002, target);
    clock += 2000;
    await w.KVPV_SKILL_ASYNC_OBSERVER.scan();
    assert.ok(verify.status().expired >= 1, 'missing cast event must be counted as unverified');
    assert.equal(verify.status().emissionAccuracyPct, Math.round(2 / (2 + 1 + verify.status().expired) * 10000) / 100);
  } finally {
    Date.now = realNow;
    w.KVPV_SKILL_ASYNC_OBSERVER.stop();
    restore();
  }
});

test('strict chain waits for unique server damage, then times out and falls back honestly', async () => {
  let castListener = null, damageListener = null;
  const target = { property: { get: key => key === 'id' ? '9001' : null }, on(event, owner, cb) { if (event === 1012) damageListener = cb; }, off() {} };
  let emitted = null;
  const combat = { target, combat(id) { emitted = id; castListener?.('9001', id); } };
  const role = {
    on(event, owner, cb) { if (event === 1039) castListener = cb; },
    off() {},
    getComponent(key) { return key === 'combat' ? combat : null; }
  };
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456' } } } },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'selector', _Het: 'combat' } },
    setInterval() { return null; },
    clearInterval() {}
  };
  const restore = installGlobals({
    window: w,
    KVPV_SKILL_ASYNC_OBSERVER: undefined,
    KVPV_SKILL_CAST_VERIFY: undefined,
    KVPV_V1: undefined
  });
  const realNow = Date.now;
  let clock = 5000;
  Date.now = () => clock;
  try {
    initSkillObserver();
    await Promise.resolve();
    const verify = w.KVPV_SKILL_CAST_VERIFY;
    assert.ok(verify, 'verification API must be installed');
    assert.throws(() => verify.configureChain({ chainTimeoutMs: 50 }), /Invalid strict chain configuration/);
    verify.configureChain({ strictChain: true, chainTimeoutMs: 200, chainMaxMisses: 2, chainBackoffMs: 150 });
    assert.equal(verify.chainGate(), false, 'strict chain starts open');

    assert.equal(verify.chainArm(8005), true, 'direct PvP cast must arm the chain');
    assert.equal(verify.chainStatus().pending.id, 8005);
    assert.equal(verify.chainArm(8004), false, 'a second direct cast cannot overwrite the armed token');
    assert.equal(verify.chainStatus().pending.id, 8005);
    assert.equal(verify.chainGate(), true, 'sweep and direct callers must wait while a cast is unconfirmed');
    verify.cast(8005, target, combat, 'strict-test');
    assert.equal(emitted, 8005);
    assert.equal(verify.chainStatus().pending.bound, true, 'the armed token must be reused by the cast');
    castListener('9001', 8005);
    damageListener('123456', 8005 * 10000, 2500, 0, target);
    assert.equal(verify.chainGate(), false, 'unique matching server damage releases the chain');
    assert.equal(verify.chainStatus().confirmed, 1);

    verify.chainBegin(8004);
    verify.cast(8004, target, combat, 'strict-test');
    clock += 250;
    assert.equal(verify.chainGate(), true, 'missing server proof must block the next cast');
    let chain = verify.chainStatus();
    assert.equal(chain.holding, true);
    assert.equal(chain.misses, 1);
    assert.equal(chain.lastReason, 'confirm_timeout');

    clock += 150;
    assert.equal(verify.chainGate(), false, 'backoff must expire instead of stalling forever');
    verify.chainBegin(8003);
    verify.cast(8003, target, combat, 'strict-test');
    clock += 250;
    assert.equal(verify.chainGate(), true);
    chain = verify.chainStatus();
    assert.equal(chain.fallback, true, 'repeated misses degrade to normal cadence');
    assert.equal(chain.misses, 2);
    clock += 150;
    assert.equal(verify.chainGate(), false, 'fallback window also expires');
  } finally {
    w.KVPV_SKILL_CAST_VERIFY?.configureChain?.({ strictChain: false });
    Date.now = realNow;
    w.KVPV_SKILL_ASYNC_OBSERVER?.stop();
    restore();
  }
});

test('strict chain is wired into the shared sweep and control profile', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const read = name => fs.readFileSync(path.join(root, name), 'utf8');
  const sweep = read('esm/modules/08-range-evidence.mjs');
  assert.match(sweep, /strictChain:false,chainTimeoutMs:500,chainMaxMisses:2,chainBackoffMs:1500/);
  assert.match(sweep, /KVPV_SKILL_CAST_VERIFY\?\.chainGate\?\.\(\)===true\)return -1;/);
  assert.doesNotMatch(sweep, /KVPV_SKILL_CAST_VERIFY\?\.chainBegin\?\.\(Number\(id\)\)/);
  assert.match(sweep, /chainPendingId=Number\(W\.KVPV_SKILL_CAST_VERIFY\?\.chainStatus\?\.\(\)\.pending\?\.id\|\|0\)/);
  assert.match(sweep, /!catalogBasicId\(chainPendingId\)/);
  assert.match(sweep, /W\.KVPV_SKILL_CAST_VERIFY\?\.resetChain\?\.\(\);/);
  assert.match(sweep, /configureChain\?\.\(strict\)/);

  for (const name of ['76-trutien-pvp', '77-strongest-team-pvp', '78-tula-pvp', '80-tienma-quyetchien-pvp', '81-tranh-ba-tu-phuong-pvp']) {
    const pvp = read(`esm/modules/${name}.mjs`);
    assert.match(pvp, /KVPV_SKILL_CAST_VERIFY\?\.chainArm\?\./, `${name} must arm strict chain before a direct cast`);
  }
  const strongest = read('esm/modules/77-strongest-team-pvp.mjs');
  assert.match(strongest, /KVPV_SKILL_CAST_VERIFY\?\.cast/, 'PvP 77 basics must use cast verification');

  const controls = read('live/desktop-controls.cjs');
  const desktop = read('esm/modules/72-desktop-control.mjs');
  const build = read('build.cjs');
  assert.match(controls, /'source','strictChain','chainTimeoutMs','chainMaxMisses','chainBackoffMs','holyProcTag'/);
  assert.match(controls, /!\['native','custom'\]\.includes\(value\.source\)/);
  assert.match(controls, /validHolyProcTagControls/);
  assert.match(controls, /validComboPolicyControls/);
  assert.match(desktop, /api\.configure\(comboConfig\)/);
  assert.match(desktop, /api\.configureHolyProcTag\(tagConfig\)/);
  assert.match(desktop, /api\.requestHolyProcTag\(\)/);
  assert.match(controls, /validSelfInvincibilityControls/);
  assert.match(desktop, /api\.configure\(\{...desired\.selfInvincibility\}\)/);
  assert.match(build, /__KVPV_CONTROL_PROFILE_VERSION='\+CONTROL_PROFILE_VERSION\+';/);
});

test('Ma Than ACK timeout clears a stuck latch and backs off instead of blocking forever', () => {
  const f = maThanFixture();
  const realNow = Date.now;
  let clock = 1000;
  Date.now = () => clock;
  try {
    initMaThan();
    const api = f.w.KVPV_TQ_MA_THAN;
    api.tick();
    assert.equal(api.status().reason, 'awaiting_native_ack');
    assert.ok(api.status().pending?.sent);

    clock = 17000;
    api.tick();
    const status = api.status();
    assert.equal(status.reason, 'native_ack_timeout_retry_after_backoff');
    assert.equal(status.pending, null);
    assert.equal(status.ackTimeouts, 1);
    assert.equal(f.getTransformCalls(), 0);
  } finally {
    Date.now = realNow;
    f.w.KVPV_TQ_MA_THAN.stop();
    f.restore();
  }
});

test('Ma Than yields while the player is using the UI', () => {
  const f = maThanFixture();
  try {
    initMaThan();
    f.w.__KVPV_USER_UI_UNTIL = Date.now() + 5000;
    f.w.KVPV_TQ_MA_THAN.tick();
    assert.equal(f.w.KVPV_TQ_MA_THAN.status().reason, 'user_ui');
    assert.equal(f.getTransformCalls(), 0);
  } finally {
    f.w.KVPV_TQ_MA_THAN.stop();
    f.restore();
  }
});

test('Ma Than summon yields to manual mode and event priority', async () => {
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } }, _u3: { _YQ: { ins: {} } } },
    _C: { _Ba: { instance: { getRole: () => ({ property: { get: () => null } }) } } },
    _Sa: { svrTime: 1000, notify: { on() {}, off() {} } },
    setInterval() { return null; },
    clearInterval() {},
    setTimeout,
    clearTimeout
  };
  const restore = installGlobals({
    window: w,
    KVPV_ENTRY_POLICY: { manual: true },
    KVPV_EVENT_PRIORITY: { hold: () => true },
    KVPV_MATHAN_RAGE: undefined,
    KVPV_V1: undefined
  });
  try {
    initMathanRage();
    await w.KVPV_MATHAN_RAGE.sync();
    assert.equal(w.KVPV_MATHAN_RAGE.status().reason, 'manual_combat');
    assert.equal(w.KVPV_MATHAN_RAGE.status().requests, 0);
  } finally {
    w.KVPV_MATHAN_RAGE.stop();
    restore();
  }
});

test('moveTo hook replacements name the owner instead of a generic external hook', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const read = name => fs.readFileSync(path.join(root, name), 'utf8');
  const sweep = read('esm/modules/08-range-evidence.mjs');
  assert.ok(sweep.includes("'Hook replaced by '+owner+': '+k"), 'restore must name the replacing hook owner');
  assert.match(sweep, /__KVPV_HOOK_OWNER',\{value:'KVPV_TH300'\}/);
  assert.match(read('esm/modules/09-modes.mjs'), /__KVPV_HOOK_OWNER',\{value:'KVPV_MODES'\}/);
  assert.match(read('esm/modules/09-range-keeper310.mjs'), /__KVPV_HOOK_OWNER',\{value:'KVPV_RANGE_KEEP310'\}/);
  const engine = read('esm/modules/04-engine.mjs');
  assert.equal((engine.match(/__KVPV_HOOK_OWNER',\{value:'KVPV_HITRUN'\}/g) || []).length, 2,
    'HitRun must tag both movement and stop wrappers');
});

test('Ma Than keeps charging while the orbit keeps the native mover busy', () => {
  const f = maThanFixture();
  const realNow = Date.now;
  let clock = 1000;
  Date.now = () => clock;
  try {
    f.model.sendTrans = false;
    const combat = { target: { property: { get: () => 1 } }, isValidTarget: () => true, isValidRange: () => true, isCooldown: () => false };
    const mover = { running: () => true };
    f.w._d._Yct._oft = 'mover';
    f.w._C._Ba.instance.getRole = () => ({ getComponent: key => key === 'combat' ? combat : key === 'mover' ? mover : null });
    initMaThan();
    const api = f.w.KVPV_TQ_MA_THAN;
    api.tick();
    assert.equal(api.status().reason, 'waiting_native_movement');
    assert.equal(f.getTransformCalls(), 0);
    // A permanent orbit never yields a still frame. After the bounded wait the
    // module must attempt anyway instead of stalling the charge forever.
    clock += 1600;
    api.tick();
    assert.equal(f.getTransformCalls(), 1, 'bounded movement wait lets the charge through');
    assert.equal(api.status().reason, 'native_transform_requested');
  } finally {
    Date.now = realNow;
    f.w.KVPV_TQ_MA_THAN?.stop();
    f.restore();
  }
});

test('Ma Than escapes a permanently stuck sendTrans flag instead of waiting forever', () => {
  const f = maThanFixture();
  const realNow = Date.now;
  let clock = 1000;
  Date.now = () => clock;
  try {
    initMaThan();
    const api = f.w.KVPV_TQ_MA_THAN;
    api.tick();
    assert.equal(api.status().reason, 'awaiting_native_ack');
    clock = 8000;
    api.tick();
    assert.equal(api.status().reason, 'native_ack_timeout_retry_after_backoff');
    clock = 20000;
    api.tick();
    assert.equal(api.status().ackTimeouts, 1, 'the timeout is counted, never latched');
    assert.equal(api.status().reason, 'awaiting_native_ack');
    // sendTrans has now been true for 19s with no form active. Past the stale
    // window the module must try a real request rather than sit on the flag.
    clock = 30001;
    api.tick();
    assert.equal(api.status().staleResets, 1);
    assert.equal(f.getTransformCalls(), 1, 'stale native flag is bypassed with one real attempt');
  } finally {
    Date.now = realNow;
    f.w.KVPV_TQ_MA_THAN?.stop();
    f.restore();
  }
});

test('Ma Than summon still fires when the client has no notify bus', async () => {
  const model = { endTimer: 0, callEndTimer: 0, msShowid: 5 };
  let calls = 0;
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } }, _u3: { _YQ: { ins: model }, _ern: { ins: { CallBackSpiritEquipShow() { calls++; } } } } },
    _C: { _Ba: { instance: { getRole: () => ({ property: { get: () => [0] } }) } } },
    _Sa: { svrTime: 1000 }, // no notify: the event bus is optional in some builds
    setInterval() { return null; },
    clearInterval() {},
    setTimeout,
    clearTimeout
  };
  const restore = installGlobals({
    window: w,
    KVPV_ENTRY_POLICY: { manual: false },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_MATHAN_RAGE: undefined,
    KVPV_V1: undefined
  });
  const realNow = Date.now;
  let clock = 1000;
  Date.now = () => clock;
  const warn = console.warn;
  console.warn = () => {};
  try {
    initMathanRage();
    const api = w.KVPV_MATHAN_RAGE;
    for (let i = 0; i < 3; i++) {
      await api.sync();
      await api.sync();
      const status = api.status();
      assert.equal(status.halted, false, `attempt ${status.attemptsThisCycle} must not latch a permanent halt`);
      clock += 60000;
    }
    const status = api.status();
    // The summon must actually reach the native handler: a missing event bus is
    // not a reason to stop trying. This was the "nút triệu hồi chưa khả dụng" bug.
    assert.ok(calls >= 3, `native CallBackSpiritEquipShow must be called, got ${calls}`);
    assert.equal(status.ackNote, 'notify_unavailable');
    assert.equal(status.halted, false);
    assert.match(status.reason, /thử lại/);
    assert.ok(status.attemptsThisCycle <= status.maxAttemptsPerCycle);
    assert.ok(status.requests >= 3);
  } finally {
    Date.now = realNow;
    console.warn = warn;
    w.KVPV_MATHAN_RAGE?.stop();
    restore();
  }
});

// `stop()` used to `delete window.KVPV_MATHAN_RAGE` and `window.KVPV_MATHAN_SUMMON`.
// Because `initialize()` hands off by calling the previous instance's `stop()`,
// every re-inject erased the public API; when anything later in the load chain
// failed, the console then threw
// "Uncaught ReferenceError: KVPV_MATHAN_RAGE is not defined". No other module in
// this project unregisters its own global, so this pins the convention.
test('Ma Than never unregisters KVPV_MATHAN_RAGE, not even on stop or handoff', async () => {
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } }, _u3: { _YQ: { ins: {} } } },
    _C: { _Ba: { instance: { getRole: () => ({ property: { get: () => null } }) } } },
    _Sa: { svrTime: 1000 },
    setInterval() { return null; },
    clearInterval() {},
    setTimeout,
    clearTimeout
  };
  const restore = installGlobals({
    window: w,
    KVPV_ENTRY_POLICY: { manual: true },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_MATHAN_RAGE: undefined,
    KVPV_V1: undefined
  });
  try {
    initMathanRage();
    const first = w.KVPV_MATHAN_RAGE;
    assert.equal(typeof first, 'object', 'initialize must publish the API');
    assert.equal(typeof first.status, 'function');

    const stopped = first.stop();
    assert.equal(stopped.running, false);
    assert.equal(w.KVPV_MATHAN_RAGE, first, 'stop must not unregister the API');
    assert.equal(w.KVPV_MATHAN_SUMMON, first, 'stop must not unregister KVPV_MATHAN_SUMMON either');
    assert.equal(first.status().published, true);
    assert.match(first.status().diagnosis, /đã tắt/, 'a stopped module must say so instead of blaming the actor');

    // Re-inject: the new instance stops the old one during the handoff and must
    // leave a working global behind, not a hole.
    initMathanRage();
    assert.equal(typeof w.KVPV_MATHAN_RAGE, 'object', 'a handoff must not leave the global undefined');
    assert.notEqual(w.KVPV_MATHAN_RAGE, first, 'the handoff must install the new instance');
    assert.equal(w.KVPV_MATHAN_RAGE.status().published, true);

    // Anything that removes the global behind our back is repaired on the next poll.
    delete w.KVPV_MATHAN_RAGE;
    await w.KVPV_MATHAN_SUMMON.sync();
    assert.equal(typeof w.KVPV_MATHAN_RAGE, 'object', 'the poll must re-register the API');
  } finally {
    w.KVPV_MATHAN_RAGE?.stop();
    restore();
  }
});

test('far-ring caster re-arms after internal mode stops, not after manual stops', () => {
  const keys = ['window', 'KVPV_TQ_AUTO_CONTROL', 'KVPV_TQ_POSITION_ONLY', 'KVPV_TQ_SINGLE_STRONGEST_TH',
    'KVPV_MODE', 'KVPV_TH300', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_EVENT_PRIORITY'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const realNow = Date.now;
  let timeOffset = 0;
  Date.now = () => realNow() + timeOffset;
  let timerFn = null;
  let armCalls = 0;
  let hold = null;
  let stopDetail = '';
  let scopeState = { kind: 'THIEN' + '_QUAN', inside: true };
  let modeState = { mode: 'OFF', actorValid: true, pendingTianQuanMode: null, autoMaintain: false,
    history: [{ event: 'STOP', detail: 'yield_to_scheduled_event_hong_hoang' }] };
  const th300 = {
    setTianQuanFiveBasics: () => ({ available: true }),
    setTianQuanMpackExtras() {}, setTianQuanTuyetHoc() {}, setBasicAnimationSpeed() {},
    setScanInterval() {}, setInterleaved() {}, setBurst() {}
  };
  const mode = {
    armTianQuan() { armCalls++; modeState = { ...modeState, mode: 'BOSS_TH300_SCAN', history: [] }; },
    stop(reason) {
      stopDetail = String(reason);
      modeState = { ...modeState, mode: 'OFF', history: [{ event: 'STOP', detail: stopDetail }] };
      return { mode: 'OFF' };
    },
    status: () => modeState
  };
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    __KVPV_USER_UI_UNTIL: 0,
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } } },
    clearInterval() {},
    KVPV_TH300: th300,
    KVPV_FAR_SCOPE: { status: () => scopeState },
    KVPV_EVENT_PRIORITY: { hold: () => hold },
    KVPV_V1: { timers: { setInterval: (fn) => { timerFn = fn; return {}; } }, diagnostics: { record() {} } }
  };
  const stop = (detail, scope = { kind: 'THIEN' + '_QUAN', inside: true }) => {
    scopeState = scope;
    modeState = { ...modeState, mode: 'OFF', actorValid: true, pendingTianQuanMode: null,
      autoMaintain: false, history: [{ event: 'STOP', detail }] };
    timeOffset += 3000;
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: w },
    KVPV_MODE: { configurable: true, writable: true, value: mode },
    KVPV_TH300: { configurable: true, writable: true, value: th300 },
    KVPV_V1: { configurable: true, writable: true, value: w.KVPV_V1 },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: w.KVPV_FAR_SCOPE },
    KVPV_EVENT_PRIORITY: { configurable: true, writable: true, value: w.KVPV_EVENT_PRIORITY }
  });

  try {
    initTqAuto();
    const control = w.KVPV_TQ_AUTO_CONTROL;
    assert.equal(typeof timerFn, 'function', 'module 11 must keep a low-frequency re-arm poll');
    control.start();
    assert.equal(armCalls, 1);
    assert.equal(w.KVPV_TQ_POSITION_ONLY.enabled, true);

    hold = { key: 'hong_hoang', requiresManualEntry: true };
    stop('yield_to_scheduled_event_hong_hoang');
    timerFn();
    assert.equal(armCalls, 1, 'an active event hold must keep the caster disarmed');
    hold = null;
    timerFn();
    assert.equal(armCalls, 2, 'the ring caster must be re-armed once the event hold clears');

    control.stop();
    assert.equal(stopDetail, 'desktop_control_disabled');
    timerFn();
    assert.equal(armCalls, 2, 'an explicit desktop-control stop must stay stopped');

    control.start();
    assert.equal(armCalls, 3);
    stop('Actor/session changed');
    timerFn();
    assert.equal(armCalls, 4, 'a session change after relogin must re-arm the watcher');

    stop('Đổi phạm vi/map/tầng', { kind: 'LINH' + '_LUNG', inside: true });
    timerFn();
    assert.equal(armCalls, 5, 'Linh Lung tower must re-arm after a floor change');

    stop('Chết: chờ hồi sinh, giữ chế độ tự động', { kind: 'PHU' + '_VAN', inside: true });
    timerFn();
    assert.equal(armCalls, 6, 'Phu Van tower must re-arm after the death hold');

    stop('Người dùng dừng combat mode');
    timerFn();
    assert.equal(armCalls, 6, 'a manual KVPV_MODE.stop() must stay stopped');

    stop('yield_to_scheduled_event_hong_hoang', { kind: 'OUTSIDE', inside: false });
    timerFn();
    assert.equal(armCalls, 6, 'no re-arm outside a far-ring scope');

    const source = fs.readFileSync(new URL('../esm/modules/11-auto-tianquan.mjs', import.meta.url), 'utf8');
    assert.match(source, /yield_to_scheduled_event_/);
    assert.ok(source.includes('Actor\\/session changed'));
    assert.match(source, /REARM_SCOPES/);
    assert.match(source, /KVPV_EVENT_PRIORITY\?\.hold\?\.\(\)/);
  } finally {
    Date.now = realNow;
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('KVPV_MODE.stop does not recurse when TH300 releases its guarded hook', () => {
  const keys = ['window', 'KVPV_MODE', 'KVPV_TH300', 'KVPV_V1', 'KVPV_HITRUN_AUTO', 'KVPV_RANGE281', 'KVPV_TQ_SCOPE'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let th300Stops = 0;
  let nested = null;
  const th300 = {
    stop() {
      th300Stops++;
      if (th300Stops < 5) nested = globalThis.KVPV_MODE?.stop?.('nested hook release');
    }
  };
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } } },
    _C: { _Ba: { instance: { getRole: () => null } } },
    _d: { _Yct: { _Het: 'combat', _zet: 'mover' } },
    setInterval: () => ({}),
    clearInterval() {},
    KVPV_TH300: th300
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: w },
    KVPV_TH300: { configurable: true, writable: true, value: th300 },
    KVPV_MODE: { configurable: true, writable: true, value: null },
    KVPV_V1: { configurable: true, writable: true, value: { timers: { setInterval: w.setInterval, clearInterval: w.clearInterval } } }
  });

  try {
    initModes();
    globalThis.KVPV_MODE = w.KVPV_MODE;
    const beforeStop = th300Stops;
    const stopped = w.KVPV_MODE.stop('regression');
    assert.equal(th300Stops, beforeStop + 1, 'TH300.stop must run once, not once per nested mode stop');
    assert.equal(nested?.nestedStop, true, 'the nested call must be latched out');
    assert.equal(stopped.mode, 'OFF');
    assert.ok((stopped.switched ?? stopped.switches) >= 1);

    const modeSource = fs.readFileSync(new URL('../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
    const thSource = fs.readFileSync(new URL('../esm/modules/08-range-evidence.mjs', import.meta.url), 'utf8');
    assert.match(modeSource, /if\(modeStopping\)\{/);
    assert.match(modeSource, /nestedStop:true/);
    assert.match(thSource, /if\(thStopping\)return \{running:false/);
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('mode adopts a relogged owned actor without losing the STOP detail', () => {
  const keys = ['window', 'KVPV_MODE', 'KVPV_TH300', 'KVPV_V1', 'KVPV_FAR_SCOPE',
    'KVPV_EVENT_PRIORITY', 'KVPV_TQ_AUTO_CONTROL', 'KVPV_TQ_POSITION_ONLY', 'KVPV_TQ_SINGLE_STRONGEST_TH'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let rearmTimer = null;
  const th300 = {
    start() {}, stop() {},
    setTianQuanFiveBasics: () => ({ enabled: true }),
    setTianQuanMpackExtras() {}, setTianQuanTuyetHoc() {}, setTianQuanTuyetHocVisualSpeed() {},
    setTianQuanBasicVisualSpeed() {}, setBasicAnimationSpeed() {}, setScanInterval() {},
    setInterleaved() {}, setBurst() {}, setTuyetHocPriority() {}
  };
  const w = {
    __KVPV_OWN_ACTOR_ID: 'A',
    __KVPV_USER_UI_UNTIL: 0,
    __KVPV_FAR_MODE_REARM_AT: 0,
    _Ba: { _rJ: { _O$: { ins: { actorId: 'A', isDead: false } } } },
    _C: { _Ba: { instance: { getRole: () => null } } },
    _d: { _Yct: { _Het: 'combat', _zet: 'mover' } },
    setInterval: () => ({}),
    clearInterval() {},
    KVPV: { combat: { config: {} } },
    KVPV_TH300: th300,
    KVPV_FAR_SCOPE: { status: () => ({ kind: 'THIEN' + '_QUAN', inside: true }),
      eligible: () => false, inside: () => true },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_V1: { timers: {
      setInterval(fn) { rearmTimer = fn; return {}; }, clearInterval() {}
    }, diagnostics: { record() {} } }
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: w },
    KVPV_MODE: { configurable: true, writable: true, value: null },
    KVPV_TH300: { configurable: true, writable: true, value: th300 },
    KVPV_V1: { configurable: true, writable: true, value: w.KVPV_V1 },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: w.KVPV_FAR_SCOPE },
    KVPV_EVENT_PRIORITY: { configurable: true, writable: true, value: w.KVPV_EVENT_PRIORITY },
    KVPV_TQ_AUTO_CONTROL: { configurable: true, writable: true, value: null },
    KVPV_TQ_POSITION_ONLY: { configurable: true, writable: true, value: null },
    KVPV_TQ_SINGLE_STRONGEST_TH: { configurable: true, writable: true, value: null }
  });

  try {
    initModes();
    globalThis.KVPV_MODE = w.KVPV_MODE;
    const mode = w.KVPV_MODE;
    assert.equal(mode.status(false).actorId, 'A');
    assert.equal(mode.status(false).actorValid, true);

    // Arm while actor A owns the tab.
    mode.armTianQuan();
    assert.equal(mode.status(false).mode, 'BOSS_TH300_SCAN');

    // Relogin to B (both the session actor and the bound actor) and let the
    // map poll observe the change while the mode is still active.
    w._Ba._rJ._O$.ins.actorId = 'B';
    w.__KVPV_OWN_ACTOR_ID = 'B';
    mode.syncMap();
    const after = mode.status(false);
    assert.equal(after.mode, 'OFF');
    assert.equal(after.actorId, 'B', 'initialActor must be refreshed on the internal STOP');
    assert.equal(after.actorValid, true, '11/72 must no longer see actorValid:false');
    assert.equal(mode.history().filter(e => e.event === 'STOP' &&
      e.detail === 'Actor/session changed').length, 1, 'exactly one original STOP detail survives');
    const refreshEvent = mode.history().find(e => e.event === 'ACTOR_REFRESH');
    assert.ok(refreshEvent, 'refresh writes its own event');
    assert.equal(refreshEvent.detail, 'Actor/session changed',
      'the original STOP reason is passed through, not replaced by a new STOP');

    // 11 re-arm is no longer blocked by actorValid:false. Its timer sees the
    // real 09 mode with mode OFF and the internal STOP in history.
    initTqAuto();
    assert.equal(typeof rearmTimer, 'function');
    const tqTimer = rearmTimer; // mode.watchMap reuses the same scheduler slot
    w.KVPV_TQ_AUTO_CONTROL.start();
    assert.equal(mode.status(false).mode, 'BOSS_TH300_SCAN');
    w.KVPV_MODE.stop('Actor/session changed');
    assert.equal(mode.status(false).actorValid, true, 'a second session change stays valid');
    tqTimer();
    assert.equal(mode.status(false).mode, 'BOSS_TH300_SCAN', 'actorValid must not block re-arm');

    // A manual stop stays stopped even though the actor is now valid.
    w.KVPV_MODE.stop('Người dùng dừng combat mode');
    rearmTimer();
    assert.equal(mode.status(false).mode, 'OFF', 'manual stop must never re-arm');

    // A foreign actor (not owned by this tab) must not refresh the lock.
    w._Ba._rJ._O$.ins.actorId = 'C';
    mode.syncMap();
    assert.equal(mode.status(false).actorId, 'B', 'a foreign actor cannot adopt the lock');
    assert.equal(mode.status(false).actorValid, false);

    // A halted session must not refresh even with an otherwise owned actor.
    w.__KVPV_OWN_ACTOR_ID = 'C';
    w.__KVPV_UNIVERSAL_HALTED = true;
    mode.syncMap();
    assert.equal(mode.status(false).actorId, 'B', 'a halted session cannot adopt the lock');
    w.__KVPV_UNIVERSAL_HALTED = false;
    mode.syncMap();
    assert.equal(mode.status(false).actorId, 'C', 'the owned actor is adopted once unhalted');
    assert.equal(mode.status(false).actorValid, true);

    const source = fs.readFileSync(new URL('../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
    assert.match(source, /let initialActor=/);
    assert.match(source, /function refreshActor\(reason=''\)\{/);
    assert.match(source, /if\(S\.mode===MODE\.OFF&&String\(reason\|\|''\)\.startsWith\('Actor\/session changed'\)\)refreshActor\(reason\)/);
    assert.match(source, /if\(S\.mode===MODE\.OFF\)refreshActor\('syncMap'\)/);
    assert.doesNotMatch(source, /log\('STOP',reason\+.*ACTOR_REFRESH/);
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('tower native moveTo never chases inward while ring recovery is armed', () => {
  const keys = ['window', 'KVPV_MODE', 'KVPV_TH300', 'KVPV_V1', 'KVPV_FAR_SCOPE',
    'KVPV_FAR_STANDOFF', 'KVPV_MOVE_ATTACK', 'KVPV_TQ_POSITION_ONLY', 'KVPV_HITRUN1',
    'KVPV_HITRUN_AUTO', 'KVPV_RANGE281', 'KVPV_TH_FAR', 'KVPV_TQ_SCOPE',
    'KVPV_BASIC10', 'KVPV_EXPERIMENTAL_BOOST'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const nativeMoves = [];
  let targetX = 307;
  const target = {
    property: {
      get(key) {
        if (key === 'type') return 1;
        if (key === 'hp') return [1000, 1000];
        if (key === 'id') return 'boss1';
        if (key === 'position') return { x: targetX, y: 0 };
        return undefined;
      }
    }
  };
  const mover = { moveTo(x, y) { nativeMoves.push({ x, y }); } };
  const role = {
    property: { get: key => key === 'position' ? { x: 0, y: 0 } : key === 'hp' ? [1000, 1000] : undefined },
    getComponent: key => key === 'combat' ? { target } : key === 'mover' ? mover : null
  };
  const scope = { kind: 'LINH' + '_LUNG', inside: true, current: 1, floor: 1 };
  const farScope = {
    status: () => scope,
    inside: () => true,
    eligible: () => true,
    goalFor: kind => kind === 'THIEN' + '_QUAN' ? 306 : 307
  };
  const th300 = {
    start() {}, stop() {}, sync() {},
    status: () => ({ running: true, confirmedSkills: [] })
  };
  const w = {
    __KVPV_OWN_ACTOR_ID: '123456',
    __KVPV_USER_UI_UNTIL: 0,
    __KVPV_UNIVERSAL_HALTED: false,
    _Ba: { _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } } },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Het: 'combat', _zet: 'mover' } },
    console: { info() {}, warn() {}, error() {}, table() {} },
    setInterval: () => ({}),
    clearInterval() {},
    KVPV_FAR_SCOPE: farScope,
    KVPV_FAR_STANDOFF: { goalFor: kind => farScope.goalFor(kind) },
    KVPV_MOVE_ATTACK: {
      standStill: () => true,
      ringRecovery: () => true,
      owning: () => false,
      allow: () => false
    },
    KVPV_TQ_POSITION_ONLY: { enabled: true, distance: 307 },
    KVPV_TH300: th300,
    KVPV_V1: { timers: { setInterval: () => ({}), clearInterval() {} }, diagnostics: { record() {} } }
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: w },
    KVPV_MODE: { configurable: true, writable: true, value: null },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: farScope },
    KVPV_FAR_STANDOFF: { configurable: true, writable: true, value: w.KVPV_FAR_STANDOFF },
    KVPV_MOVE_ATTACK: { configurable: true, writable: true, value: w.KVPV_MOVE_ATTACK },
    KVPV_TQ_POSITION_ONLY: { configurable: true, writable: true, value: w.KVPV_TQ_POSITION_ONLY },
    KVPV_TH300: { configurable: true, writable: true, value: th300 },
    KVPV_V1: { configurable: true, writable: true, value: w.KVPV_V1 },
    KVPV_HITRUN1: { configurable: true, writable: true, value: { status: () => ({ running: true }), stop() {} } },
    KVPV_HITRUN_AUTO: { configurable: true, writable: true, value: { status: () => ({ enabled: true }), rearm() {} } }
  });

  try {
    initModes();
    const mode = w.KVPV_MODE;
    assert.equal(mode.start('BOSS_TH300_SCAN').mode, 'BOSS_TH300_SCAN');
    mode.syncMap();
    assert.equal(mover.moveTo.__KVPV_HOOK_OWNER, 'KVPV_MODES');

    // Boss sits at x=307, actor at the origin. A waypoint at x=1 is radius
    // 306 from the boss: a one-unit inward chase. The later ENTRY-310 guard
    // alone would allow it, so this must be stopped by the standstill guard.
    mover.moveTo(1, 0);
    assert.equal(nativeMoves.length, 0, 'a native chase must not pull the actor off 307');

    // A waypoint at the actor's own position keeps radius 307 and must pass.
    mover.moveTo(0, 0);
    assert.deepEqual(nativeMoves.at(-1), { x: 0, y: 0 }, 'an on-ring waypoint must pass');

    // Boss moved out to x=320: radius 307 from the boss is x=13. Radial
    // recovery back to the exact goal must still be allowed.
    targetX = 320;
    mover.moveTo(13, 0);
    assert.deepEqual(nativeMoves.at(-1), { x: 13, y: 0 }, 'radial recovery to goal must pass');

    targetX = 307;
    mover.moveTo(-3, 0);
    assert.deepEqual(nativeMoves.at(-1), { x: -3, y: 0 }, 'outward correction must pass');

    const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),
      '../esm/modules/09-modes.mjs'), 'utf8');
    assert.match(source, /W\.KVPV_FAR_STANDOFF\?\.goalFor\?\.\(\)/);
    assert.match(source, /dWay<dNow-0\.5&&\(onBand\|\|Math\.abs\(dWay-goal\)>1\)/);
    assert.match(source, /function start\(modeName,verbose=false\)/);
    assert.match(source, /th300Target&&!tqNoHeal\(\)&&!\(z\.boss\?\.running===true&&z\.boss\?\.phase==='FIGHT'\)/);
    assert.match(source, /try\{return status\(verbose===true\);\}catch\(reportError\)/);
    assert.match(source, /if\(th300Target&&!tqNoHeal\(\)&&__getKVPV4\(\)\)\{\s*try\{__callKVPV11\(\);\}/);
    assert.match(source, /if\(W\.KVPV\?\.combat\?\.config\)W\.KVPV\.combat\.config\.autoArm=!tqNoHeal\(\);/);
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('all three far rings re-acquire a lost native boss target instead of idling', () => {
  const keys = ['window', 'KVPV_MODE', 'KVPV_TH300', 'KVPV_V1', 'KVPV_FAR_SCOPE',
    'KVPV_FAR_STANDOFF', 'KVPV_MOVE_ATTACK', 'KVPV_TQ_POSITION_ONLY', 'KVPV_HITRUN1',
    'KVPV_HITRUN_AUTO', 'KVPV_RANGE281', 'KVPV_TH_FAR', 'KVPV_TQ_SCOPE',
    'KVPV_BASIC10', 'KVPV_EXPERIMENTAL_BOOST'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  try {
    for (const kind of ['THIEN' + '_QUAN', 'LINH' + '_LUNG', 'PHU' + '_VAN']) {
      for (const key of keys) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: null });
      const searches = [];
      // A previous-wave boss can still be a live monster (type 1, hp > 0)
      // while no longer matching the active wave's scope eligibility.
      let eligibleTarget = false,targetType = 1;
      const target = {
        property: {
          get(key) {
            if (key === 'type') return targetType;
            if (key === 'hp') return [1000, 1000];
            if (key === 'id') return 'boss1';
            if (key === 'occ') return 100;
            if (key === 'position') return { x: 307, y: 0 };
            return undefined;
          }
        }
      };
      const role = {
        property: { get: key => key === 'position' ? { x: 0, y: 0 } : key === 'hp' ? [1000, 1000] : undefined },
        getComponent: key => key === 'combat' ? { target, combat() {} } : key === 'mover' ? { moveTo() {}, stop() {} } : null
      };
      const scope = { kind, inside: true, current: 1, floor: 1 };
      const farScope = {
        status: () => scope,
        inside: () => true,
        eligible: candidate => eligibleTarget && candidate === target,
        goalFor: candidateKind => candidateKind === 'THIEN' + '_QUAN' ? 306 : 307
      };
      const th300 = { start() {}, stop() {}, sync() {}, status: () => ({ running: true, confirmedSkills: [] }) };
      const w = {
        __KVPV_OWN_ACTOR_ID: '123456',
        __KVPV_USER_UI_UNTIL: 0,
        __KVPV_UNIVERSAL_HALTED: false,
        _Ba: { _rJ: { _O$: { ins: { actorId: '123456', isDead: false, selectTar(type, id) { searches.push([type, id]); } } } } },
        _C: { _Ba: { instance: { getRole: () => role } } },
        _d: { _Yct: { _Het: 'combat', _zet: 'mover' } },
        console: { info() {}, warn() {}, error() {}, table() {} },
        setInterval: () => ({}),
        clearInterval() {},
        KVPV_FAR_SCOPE: farScope,
        KVPV_FAR_STANDOFF: { goalFor: candidateKind => farScope.goalFor(candidateKind) },
        KVPV_MOVE_ATTACK: { standStill: () => true, ringRecovery: () => true, owning: () => false, allow: () => false },
        KVPV_TQ_POSITION_ONLY: { enabled: true, distance: kind === 'THIEN' + '_QUAN' ? 306 : 307 },
        KVPV_TH300: th300,
        KVPV_RANGE281: { setTrialRange() {}, enable() {} },
        KVPV_V1: { timers: { setInterval: () => ({}), clearInterval() {} }, diagnostics: { record() {} } }
      };
      Object.defineProperties(globalThis, {
        window: { configurable: true, writable: true, value: w },
        KVPV_MODE: { configurable: true, writable: true, value: null },
        KVPV_FAR_SCOPE: { configurable: true, writable: true, value: farScope },
        KVPV_FAR_STANDOFF: { configurable: true, writable: true, value: w.KVPV_FAR_STANDOFF },
        KVPV_MOVE_ATTACK: { configurable: true, writable: true, value: w.KVPV_MOVE_ATTACK },
        KVPV_TQ_POSITION_ONLY: { configurable: true, writable: true, value: w.KVPV_TQ_POSITION_ONLY },
        KVPV_TH300: { configurable: true, writable: true, value: th300 },
        KVPV_V1: { configurable: true, writable: true, value: w.KVPV_V1 },
        KVPV_HITRUN1: { configurable: true, writable: true,
          value: { start() {}, stop() {}, status: () => ({ running: true, phase: 'FIGHT' }) } },
        KVPV_HITRUN_AUTO: { configurable: true, writable: true,
          value: { rearm() {}, stop() {}, repairPolling() {}, status: () => ({ enabled: true, lastMode: 'session-unavailable' }) } }
      });

      initModes();
      const mode = w.KVPV_MODE;
      assert.equal(mode.start('BOSS_TH300_SCAN').mode, 'BOSS_TH300_SCAN', kind);
      mode.syncMap();
      assert.deepEqual(searches, [[1, -1]], kind + ' must re-select a lost boss via native selectTar');
      assert.equal(mode.status(false).farTargetSearches, 1, kind + ' must expose the recovery count');
      mode.syncMap();
      assert.equal(searches.length, 1, kind + ' recovery stays bounded to once per second');
      targetType = 1;
      eligibleTarget = true;
      mode.syncMap();
      assert.equal(searches.length, 1, kind + ' must not steal a valid boss target');
    }
    const source = fs.readFileSync(new URL('../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
    assert.match(source, /FAR_RING_KINDS=Object\.freeze\(\['THIEN'\+'_QUAN','LINH'\+'_LUNG','PHU'\+'_VAN'\]\)/);
    assert.match(source, /reacquireFarTarget\(scope,target,'tower'\)/);
    assert.match(source, /reacquireFarTarget\(scope,target,'tian_quan'\)/);
    assert.match(source, /user\.selectTar\(1,-1\)/);
    assert.match(source, /if\(!force&&__callKVPV1\(target\)\)return false;/);
    assert.match(source, /reacquireFarTarget\(scope,target,'floor_changed',\{force:true,forceKey:generationKey\}\)/);
    assert.match(source, /reacquireFarTarget\(scope,target,'wave_changed',\{force:true,forceKey:generationKey\}\)/);
    assert.match(source, /observeFarCastWatchdog\(\)/);
    assert.match(source, /hitrun_stop_stale/);
    assert.match(source, /lastTianQuanKey===key&&tqFighting/);
    assert.match(source, /lastTowerRetryAt<3000/);
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('a far-ring floor or wave change forces a native re-select even when loose eligibility still passes', () => {
  const keys = ['window', 'KVPV_MODE', 'KVPV_TH300', 'KVPV_V1', 'KVPV_FAR_SCOPE',
    'KVPV_FAR_STANDOFF', 'KVPV_MOVE_ATTACK', 'KVPV_TQ_POSITION_ONLY', 'KVPV_HITRUN1',
    'KVPV_HITRUN_AUTO', 'KVPV_RANGE281', 'KVPV_TH_FAR', 'KVPV_TQ_SCOPE',
    'KVPV_BASIC10', 'KVPV_EXPERIMENTAL_BOOST'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    for (const kind of ['THIEN' + '_QUAN', 'LINH' + '_LUNG', 'PHU' + '_VAN']) {
      for (const key of keys) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: null });
      const searches = [];
      const scope = { kind, inside: true, current: 1, floor: 1 };
      const target = {
        property: {
          get(key) {
            if (key === 'type') return 1;
            if (key === 'hp') return [1000, 1000];
            if (key === 'id') return 'stale-boss';
            if (key === 'occ') return 100;
            if (key === 'position') return { x: 307, y: 0 };
            return undefined;
          }
        }
      };
      const role = {
        property: { get: key => key === 'position' ? { x: 0, y: 0 } : key === 'hp' ? [1000, 1000] : undefined },
        getComponent: key => key === 'combat' ? { target, combat() {} } : key === 'mover' ? { moveTo() {}, stop() {} } : null
      };
      // Deliberately loose: a leftover live monster still passes eligibility.
      const farScope = { status: () => scope, inside: () => true, eligible: () => true, goalFor: () => 306 };
      const th300 = { start() {}, stop() {}, sync() {}, status: () => ({ running: true, fastCasts: 0, confirmedSkills: [] }) };
      const w = {
        __KVPV_OWN_ACTOR_ID: '123456',
        __KVPV_USER_UI_UNTIL: 0,
        __KVPV_UNIVERSAL_HALTED: false,
        _Ba: {
          _rJ: { _O$: { ins: { actorId: '123456', isDead: false, selectTar(type, id) { searches.push([type, id]); } } } },
          _Co: { _Mo: { ins: { curLv: 7, auto: false } } }
        },
        _C: { _Ba: { instance: { getRole: () => role } } },
        _d: { _Yct: { _Het: 'combat', _zet: 'mover' } },
        console: { info() {}, warn() {}, error() {}, table() {} },
        setInterval: () => ({}),
        clearInterval() {},
        KVPV_FAR_SCOPE: farScope,
        KVPV_FAR_STANDOFF: { goalFor: () => 306 },
        KVPV_MOVE_ATTACK: { standStill: () => true, ringRecovery: () => true, owning: () => false, allow: () => false },
        KVPV_TQ_POSITION_ONLY: { enabled: true, distance: 306 },
        KVPV_TH300: th300,
        KVPV_RANGE281: { setTrialRange() {}, enable() {} },
        KVPV_V1: { timers: { setInterval: () => ({}), clearInterval() {} }, diagnostics: { record() {} } }
      };
      Object.defineProperties(globalThis, {
        window: { configurable: true, writable: true, value: w },
        KVPV_MODE: { configurable: true, writable: true, value: null },
        KVPV_FAR_SCOPE: { configurable: true, writable: true, value: farScope },
        KVPV_FAR_STANDOFF: { configurable: true, writable: true, value: w.KVPV_FAR_STANDOFF },
        KVPV_MOVE_ATTACK: { configurable: true, writable: true, value: w.KVPV_MOVE_ATTACK },
        KVPV_TQ_POSITION_ONLY: { configurable: true, writable: true, value: w.KVPV_TQ_POSITION_ONLY },
        KVPV_TH300: { configurable: true, writable: true, value: th300 },
        KVPV_RANGE281: { configurable: true, writable: true, value: w.KVPV_RANGE281 },
        KVPV_V1: { configurable: true, writable: true, value: w.KVPV_V1 },
        KVPV_HITRUN1: { configurable: true, writable: true,
          value: { start() {}, stop() {}, status: () => ({ running: true, phase: 'FIGHT' }) } },
        KVPV_HITRUN_AUTO: { configurable: true, writable: true,
          value: { rearm() {}, stop() {}, repairPolling() {}, status: () => ({ enabled: true, lastMode: 'session-unavailable' }) } }
      });

      initModes();
      const mode = w.KVPV_MODE;
      mode.start('BOSS_TH300_SCAN');
      mode.syncMap();
      assert.equal(searches.length, 1, kind + ' selects once on first entry');
      mode.syncMap();
      assert.equal(searches.length, 1, kind + ' does not repeat the same generation key');

      if (kind === 'THIEN' + '_QUAN') w._Ba._Co._Mo.ins.curLv = 8;
      else scope.floor = 2;
      now += 1000;
      mode.syncMap();
      assert.equal(searches.length, 2, kind + ' re-selects on a new wave/floor generation');
      const forcedKey = mode.status(false).farForcedKey;
      assert.match(forcedKey, kind === 'THIEN' + '_QUAN' ? /\/8\// : /\/2\//,
        kind + ' exposes the forced generation key');
    }
  } finally {
    Date.now = realNow;
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('far-ring no-cast watchdog recovers a stopped controller but respects event holds', () => {
  const keys = ['window', 'KVPV_MODE', 'KVPV_TH300', 'KVPV_V1', 'KVPV_FAR_SCOPE',
    'KVPV_FAR_STANDOFF', 'KVPV_MOVE_ATTACK', 'KVPV_TQ_POSITION_ONLY', 'KVPV_HITRUN1',
    'KVPV_HITRUN_AUTO', 'KVPV_RANGE281', 'KVPV_TH_FAR', 'KVPV_TQ_SCOPE',
    'KVPV_BASIC10', 'KVPV_EXPERIMENTAL_BOOST', 'KVPV_EVENT_PRIORITY', 'KVPV_ENTRY_POLICY'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    for (const key of keys) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: null });
    const scope = { kind: 'LINH' + '_LUNG', inside: true, current: 1, floor: 1 };
    const target = {
      property: {
        get(key) {
          if (key === 'type') return 1;
          if (key === 'hp') return [1000, 1000];
          if (key === 'id') return 'boss1';
          if (key === 'occ') return 100;
          if (key === 'position') return { x: 307, y: 0 };
          return undefined;
        }
      }
    };
    const role = {
      property: { get: key => key === 'position' ? { x: 0, y: 0 } : key === 'hp' ? [1000, 1000] : undefined },
      getComponent: key => key === 'combat' ? { target, combat() {} } : key === 'mover' ? { moveTo() {}, stop() {} } : null
    };
    const farScope = { status: () => scope, inside: () => true, eligible: () => true, goalFor: () => 307 };
    const th300 = { start() {}, stop() {}, sync() {}, repairPolling() { return true; },
      status: () => ({ running: true, fastCasts: 0, confirmedSkills: [] }) };
    const hrState = { running: false, phase: 'OFF', starts: 0 };
    const hitrun = {
      start() { hrState.starts++; hrState.running = true; hrState.phase = 'FIGHT'; return {}; },
      stop() { hrState.running = false; hrState.phase = 'OFF'; },
      status: () => hrState
    };
    let eventHold = null;
    const w = {
      __KVPV_OWN_ACTOR_ID: '123456',
      __KVPV_USER_UI_UNTIL: 0,
      __KVPV_UNIVERSAL_HALTED: false,
      _Ba: { _rJ: { _O$: { ins: { actorId: '123456', isDead: false, selectTar() {} } } } },
      _C: { _Ba: { instance: { getRole: () => role } } },
      _d: { _Yct: { _Het: 'combat', _zet: 'mover' } },
      console: { info() {}, warn() {}, error() {}, table() {} },
      setInterval: () => ({}),
      clearInterval() {},
      KVPV_FAR_SCOPE: farScope,
      KVPV_FAR_STANDOFF: { goalFor: () => 307 },
      KVPV_MOVE_ATTACK: { standStill: () => true, ringRecovery: () => true, owning: () => false, allow: () => false },
      KVPV_TQ_POSITION_ONLY: { enabled: true, distance: 307 },
      KVPV_TH300: th300,
      KVPV_RANGE281: { setTrialRange() {}, enable() {} },
      KVPV_EVENT_PRIORITY: { hold: () => eventHold },
      KVPV_ENTRY_POLICY: { manual: false },
      KVPV_V1: { timers: { setInterval: () => ({}), clearInterval() {} }, diagnostics: { record() {} } }
    };
    Object.defineProperties(globalThis, {
      window: { configurable: true, writable: true, value: w },
      KVPV_MODE: { configurable: true, writable: true, value: null },
      KVPV_FAR_SCOPE: { configurable: true, writable: true, value: farScope },
      KVPV_FAR_STANDOFF: { configurable: true, writable: true, value: w.KVPV_FAR_STANDOFF },
      KVPV_MOVE_ATTACK: { configurable: true, writable: true, value: w.KVPV_MOVE_ATTACK },
      KVPV_TQ_POSITION_ONLY: { configurable: true, writable: true, value: w.KVPV_TQ_POSITION_ONLY },
      KVPV_TH300: { configurable: true, writable: true, value: th300 },
      KVPV_RANGE281: { configurable: true, writable: true, value: w.KVPV_RANGE281 },
      KVPV_EVENT_PRIORITY: { configurable: true, writable: true, value: w.KVPV_EVENT_PRIORITY },
      KVPV_ENTRY_POLICY: { configurable: true, writable: true, value: w.KVPV_ENTRY_POLICY },
      KVPV_V1: { configurable: true, writable: true, value: w.KVPV_V1 },
      KVPV_HITRUN1: { configurable: true, writable: true, value: hitrun },
      KVPV_HITRUN_AUTO: { configurable: true, writable: true,
        value: { rearm() {}, stop() {}, repairPolling() {}, status: () => ({ enabled: true, lastMode: 'session-unavailable' }) } }
    });

    initModes();
    const mode = w.KVPV_MODE;
    let castAttempts = 0;
    th300.status = () => ({ running: true, fastCasts: 0, castAttempts, timerActive: true, confirmedSkills: [] });
    mode.start('BOSS_TH300_SCAN');
    mode.syncMap();
    mode.syncMap();
    assert.equal(mode.status(false).farWatchdog.recoveries, 0, 'no watchdog on entry');

    // The main actor can cast through transform/another lane without a TH300
    // fastCast. That must count as alive; pet casts never touch this counter.
    now += 5000;
    castAttempts = 7;
    mode.syncMap();
    assert.equal(mode.status(false).farWatchdog.recoveries, 0,
      'a main-actor cast outside TH300 must defer the watchdog');
    assert.equal(mode.status(false).farWatchdog.castAttempts, 7);

    hrState.running = false; hrState.phase = 'OFF';
    eventHold = { key: 'timed_event' };
    now += 5000;
    mode.syncMap();
    assert.equal(mode.status(false).farWatchdog.recoveries, 0, 'event hold defers the watchdog');

    eventHold = null;
    th300.status = () => ({ running: true, fastCasts: 0, castAttempts, timerActive: false, confirmedSkills: [] });
    now += 1000;
    mode.syncMap();
    const report = mode.status(false);
    assert.equal(report.farWatchdog.recoveries, 1, 'no-cast window triggers one bounded recovery');
    assert.ok(report.farWatchdog.sinceCastMs >= 4000, 'watchdog waits for a real no-cast window');
    assert.match(report.farWatchdog.lastReason ?? '', /th300_poll_repair/, 'watchdog repairs the caster timer directly');
    assert.ok(hrState.starts >= 2, 'watchdog start reaches the native HitRun owner');
    assert.match(report.history.at(-1)?.event ?? '', /FAR-WATCHDOG|TOWER-HITRUN|TQ-BOSS-HANDOFF/);
  } finally {
    Date.now = realNow;
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Thiên Quan rearms HitRun if it stops on an unchanged wave key', () => {
  const keys = ['window', 'KVPV_MODE', 'KVPV_TH300', 'KVPV_V1', 'KVPV_FAR_SCOPE',
    'KVPV_FAR_STANDOFF', 'KVPV_MOVE_ATTACK', 'KVPV_TQ_POSITION_ONLY', 'KVPV_HITRUN1',
    'KVPV_HITRUN_AUTO', 'KVPV_RANGE281', 'KVPV_TH_FAR', 'KVPV_TQ_SCOPE',
    'KVPV_BASIC10', 'KVPV_EXPERIMENTAL_BOOST'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const realNow = Date.now;
  let now = realNow();
  Date.now = () => now;
  try {
    for (const key of keys) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: null });
    const target = {
      property: { get: key => key === 'type' ? 1 : key === 'hp' ? [1000, 1000] :
        key === 'id' ? 'boss1' : key === 'occ' ? 100 : key === 'position' ? { x: 306, y: 0 } : undefined }
    };
    const role = {
      property: { get: key => key === 'position' ? { x: 0, y: 0 } : key === 'hp' ? [1000, 1000] : undefined },
      getComponent: key => key === 'combat' ? { target, combat() {} } : key === 'mover' ? { moveTo() {}, stop() {} } : null
    };
    const scope = { kind: 'THIEN' + '_QUAN', inside: true, current: 1, floor: 1 };
    const farScope = { status: () => scope, inside: () => true, eligible: () => true, goalFor: () => 306 };
    const hrState = { running: false, phase: 'OFF', bossId: 'boss1', starts: 0 };
    const hitrun = {
      start() { hrState.starts++; hrState.running = true; hrState.phase = 'FIGHT'; return {}; },
      stop() { hrState.running = false; hrState.phase = 'OFF'; },
      status: () => hrState
    };
    const w = {
      __KVPV_OWN_ACTOR_ID: '123456',
      __KVPV_USER_UI_UNTIL: 0,
      __KVPV_UNIVERSAL_HALTED: false,
      _Ba: {
        _rJ: { _O$: { ins: { actorId: '123456', isDead: false, selectTar() {} } } },
        _Co: { _Mo: { ins: { curLv: 7, auto: false } } }
      },
      _C: { _Ba: { instance: { getRole: () => role } } },
      _d: { _Yct: { _Het: 'combat', _zet: 'mover' } },
      console: { info() {}, warn() {}, error() {}, table() {} },
      setInterval: () => ({}),
      clearInterval() {},
      KVPV_FAR_SCOPE: farScope,
      KVPV_FAR_STANDOFF: { goalFor: () => 306 },
      KVPV_MOVE_ATTACK: { standStill: () => true, ringRecovery: () => true, owning: () => false, allow: () => false },
      KVPV_TQ_POSITION_ONLY: { enabled: false, distance: 306 },
      KVPV_TH300: { start() {}, stop() {}, sync() {}, status: () => ({ running: true, confirmedSkills: [] }) },
      KVPV_RANGE281: { setTrialRange() {}, enable() {} },
      KVPV_V1: { timers: { setInterval: () => ({}), clearInterval() {} }, diagnostics: { record() {} } }
    };
    Object.defineProperties(globalThis, {
      window: { configurable: true, writable: true, value: w },
      KVPV_MODE: { configurable: true, writable: true, value: null },
      KVPV_FAR_SCOPE: { configurable: true, writable: true, value: farScope },
      KVPV_FAR_STANDOFF: { configurable: true, writable: true, value: w.KVPV_FAR_STANDOFF },
      KVPV_MOVE_ATTACK: { configurable: true, writable: true, value: w.KVPV_MOVE_ATTACK },
      KVPV_TQ_POSITION_ONLY: { configurable: true, writable: true, value: w.KVPV_TQ_POSITION_ONLY },
      KVPV_TH300: { configurable: true, writable: true, value: w.KVPV_TH300 },
      KVPV_RANGE281: { configurable: true, writable: true, value: w.KVPV_RANGE281 },
      KVPV_V1: { configurable: true, writable: true, value: w.KVPV_V1 },
      KVPV_HITRUN1: { configurable: true, writable: true, value: hitrun },
      KVPV_HITRUN_AUTO: { configurable: true, writable: true,
        value: { rearm() {}, stop() {}, repairPolling() {}, status: () => ({ enabled: true, lastMode: 'session-unavailable' }) } }
    });

    initModes();
    const mode = w.KVPV_MODE;
    mode.start('BOSS_TH300_SCAN');
    mode.syncMap(); // fresh wave key: native re-select first
    mode.syncMap(); // now hand off the verified native target
    assert.equal(hrState.starts, 1, 'first live boss arms HitRun');

    hrState.running = false; hrState.phase = 'OFF';
    now += 1000;
    mode.syncMap();
    assert.equal(hrState.starts, 1, 'same key respects the 3s rearm cooldown');

    now += 4000;
    mode.syncMap();
    assert.equal(hrState.starts, 2, 'stopped HitRun on the same boss re-arms after cooldown');
  } finally {
    Date.now = realNow;
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('force-enabled modules arbitrate combat, movement and stage ownership', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');

  const scene = read('esm/modules/02-scene.mjs');
  assert.match(scene, /'player','companion','movement'/, 'scene must expose a movement lane');
  assert.match(scene, /export function createStageOwnership/, 'stage ownership must be a shared API');
  assert.match(scene, /W\.KVPV_STAGE_OWNERSHIP=stageOwnership/, 'stage ownership must be published');
  assert.match(scene, /String\(scope\?\.kind\?\?''\)/, 'dispatcher context must include far-ring scope');

  const basic310 = read('esm/modules/84-basic310-universal.mjs');
  assert.match(basic310, /return 'far_ring_owner'/, 'generic 310 sender must yield to far-ring caster');
  assert.match(basic310, /claim\?\.\('84-basic310-universal',50,'movement'\)/, '310 movement must claim a lane');

  const engine = read('esm/modules/09-combat-engine.mjs');
  assert.match(engine, /function ringGoalFor\(kind\)/, 'fallback caster must resolve far-ring goals');
  assert.match(engine, /tagGoal:ringGoalFor\(kind\)/, 'fallback caster must not force 310 on Linh Lung');
  assert.match(engine, /claim\?\.\('09-combat-engine',60,'movement'\)/, 'engine movement must claim a lane');
  assert.ok(engine.indexOf("'09-combat-engine',60,'movement'") < engine.indexOf("running===true){S.reason='yield_tower_owner'"),
    'movement boost must stay active while TH300 owns casting');
  assert.match(engine, /if\(!movementOwner\|\|!canBoostMove\(moveRole\)\)restoreMove\(\)/, 'engine must restore a lost movement lane');

  const kiemKhieu = read('esm/modules/71-kiem-khieu-basic.mjs');
  assert.doesNotMatch(kiemKhieu, /__getKVPV2\(\)\.stop\('Kiem Khieu scene84/, 'scene 84 must not stop a shared mode');
  assert.match(kiemKhieu, /claim\?\.\('71-kiem-khieu-basic',60,'movement'\)/, 'scene 84 boost must claim movement');
  assert.match(kiemKhieu, /KVPV_MOVE_VISUAL99\?\.status\?\.\(\)\?\.hookActive===true/, 'scene 84 must not stack visual hooks');

  const linhLung = read('esm/modules/17-linh-lung-th.mjs');
  assert.match(linhLung, /function autoArmGate\(\)/, 'Linh Lung auto-arm needs shared gates');
  assert.match(linhLung, /KVPV_EVENT_PRIORITY\?\.hold\?\.\(\)/, 'auto-arm must yield to events');
  assert.match(linhLung, /scene_lease_/, 'auto-arm must yield to an active task lease');
  assert.match(linhLung, /fightingHere&&\(lease\?\.owner==='stage'\|\|lease\?\.owner==='daily'/, 'a resumed daily lease must not disarm Linh Lung while the map is live');
  const sceneLease = read('esm/modules/02-scene.mjs');
  assert.match(sceneLease, /farKind==='LINH'\+'_LUNG'\|\|farKind==='PHU'\+'_VAN'/, 'Linh Lung and Phù Văn must outrank a resumed daily job');
  assert.match(read('esm/modules/04-engine.mjs'), /if\(farTowerOwnsActor\(\)\)/, 'Auto Daily resume must not follow a job inside Linh Lung or Phù Văn');

  const resume = read('esm/modules/62-resume-stage.mjs');
  assert.match(resume, /alreadyResumed\(\)/, 'stage resume must be one-shot per actor');
  assert.match(resume, /acquire\?\.\(OWNER_KEY,OWNER,15000\)/, 'stage resume must own the stage');

  const trial = read('esm/modules/20-daily-trial.mjs');
  assert.match(trial, /h\?\.key==='stage-resume'/, 'daily trial must not steal a live stage resume');
  assert.match(trial, /release\?\.\('daily-trial','combat'\)/, 'daily trial must release stage ownership');
});

test('far-ring watchdog forces a deterministic TH300 ring recovery', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const read = file => fs.readFileSync(path.join(root, file), 'utf8');

  const range = read('esm/modules/08-range-evidence.mjs');
  assert.match(range, /function recoverFarRing\(reason=''\)/);
  assert.match(range, /recoverFarRing,sync:tick/, 'TH300 must expose the deterministic recovery');
  assert.match(range, /ST\.positionPause=null;ST\.positionRecovery=0/, 'recovery must clear sticky positioning');
  assert.match(range, /forceClaim\?\.\('08-far-ring-recovery',90,'movement'\)/, 'recovery must own movement without waiting for the settle window');
  assert.match(range, /beginRingRecovery\?\.\(\)/, 'recovery must arm radial pass-through');
  assert.match(range, /watchdog_radial_recovery/, 'off-band recovery must issue an exact waypoint');
  assert.match(range, /farRecoveries:ST\.farRecoveries\|\|0/, 'recovery telemetry must be visible');
  assert.match(range, /if\(!ST\.running\)\{try\{start\('SCAN'\);\}/, 'recovery must re-arm a stopped caster');
  assert.match(range, /KVPV_SKILL_PACKAGE\?\.applyToScope\?\./, 'recovery must use the one canonical package');
  assert.doesNotMatch(range, /setTianQuanFiveBasics\?\.\(true,0\)/, 'recovery must not carry another package');

  const modes = read('esm/modules/09-modes.mjs');
  assert.match(modes, /function rearmFarRing\(key,reason\)/, 'handoff must re-arm ring state');
  assert.match(modes, /rearmFarRing\('tower\/'\+key,'tower_handoff'\)/);
  assert.match(modes, /rearmFarRing\('tq\/'\+key,'tq_handoff'\)/);
  assert.match(modes, /recoverFarRing\?\.\(reason\)/, 'no-cast watchdog must force ring recovery');
  assert.match(modes, /far_recover_blocked:/, 'blocked recovery must be reported');
  assert.match(modes, /lastRecovery:S\.lastFarRecovery\?\?null/, 'watchdog status must expose the action');
  assert.match(modes, /syncTowerBoss\(\);syncTianQuanBoss\(\);observeFarCastWatchdog\(\);\s*\}/,
    'liveness must not depend on KVPV_MODE being non-OFF');
  assert.match(modes, /if\(!targetOk\)\{[\s\S]{0,900}reacquireFarTarget\(scope,target,'watchdog_'\+reason,\{force:true,forceKey:key\}\)/,
    'watchdog must reselect even when the native target is missing');
});
