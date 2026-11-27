import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { initialize as initializeBeastIsland } from '../esm/modules/23-beast-island.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'esm/modules/23-beast-island.mjs'), 'utf8');

function installGlobals(values) {
  const previous = new Map(Object.keys(values).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  return () => {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  };
}

function setupBeastIsland({ stored = {} } = {}) {
  const items = new Map(Object.entries(stored).map(([key, value]) => [key, String(value)]));
  const window = {
    __KVPV_OWN_ACTOR_ID: '123456',
    localStorage: {
      getItem: key => items.has(key) ? items.get(key) : null,
      setItem: (key, value) => items.set(key, String(value)),
      removeItem: key => items.delete(key)
    },
    setInterval: () => ({}),
    clearInterval() {},
    setTimeout: () => 0,
    clearTimeout() {},
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
      _$a: { SceneUtil: { curScene: 0, isCommonScene: false }, _yo: { ins: { intoSce: [0, 0, 0] } } }
    },
    _C: { _Mn: { _Cn: { currentID: 0 } } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { status: () => ({}), acquire: () => false, release() {}, renew: () => false } } }
  };
  const restore = installGlobals({
    window,
    KVPV_BEAST_ISLAND: undefined,
    KVPV_ENTRY_POLICY: { manual: true },
    KVPV_CONFIRM_POPUPS: { beforeTask: () => false },
    KVPV_DAILY: { config: {} },
    KVPV_DAILY_CLOCK: { key: () => '2000-01-01' },
    KVPV_EVENT_PRIORITY: { hold: () => false },
    KVPV_HITRUN1: { status: () => ({ running: false }) },
    KVPV_QUEST_PRIORITY: { blocks: () => false },
    KVPV_RED_DOT: { isActive: () => false },
    KVPV_RED_DOT_MODULE: { blocksProgression: () => false, blocksProgressionAfterWait: () => false },
    KVPV_V1: { timers: { setInterval: () => ({}), clearInterval() {} } }
  });
  initializeBeastIsland();
  return { window, items, restore };
}

// Scene 48 now costs one 3-hour cycle per entry. The timestamp is written
// when the entry is requested (or first seen for a manual teleport), not when
// the daily key rolls over.
test('the infinite run is a 3-hour cycle marked at entry', () => {
  assert.match(source, /INFINITE_CYCLE_MS=3\*3600000/);
  assert.match(source, /const infiniteKey='KVPV_BEAST_INFINITE_AT_'\+actor/);
  assert.match(source, /markInfiniteEntry\(now\);state\.entryMarked=true;/);
  assert.match(source, /if\(!cycle\.ready\)\{\s*S\.reason='infinite_cycle_cooldown';/);
  assert.match(source, /KVPV_SCENE_ENTRY_GUARD\?\.lock\?\.\('infinite_cycle_cooldown'/);
  assert.doesNotMatch(source, /KVPV_BEAST_INFINITE_DONE_/);
});

test('a manual scene-48 entry spends the cycle exactly once', () => {
  assert.match(source, /function ensureInfiniteMark\(now\)/);
  assert.match(source, /if\(!storedAt\(infiniteKey\)\)markInfiniteEntry\(now\)/);
  assert.match(source, /ensureInfiniteMark\(now\);\s*\n\s*if\(!q\.valid\)/);
  assert.match(source, /inf\.entryMarked=inf\.entryMarked===true\|\|storedAt\(infiniteKey\)>0/);
});

test('bad rows, scene stalls, and events cannot evict an unfinished run', () => {
  const badStart = source.indexOf('if(!q.valid){');
  const badEnd = source.indexOf("if(S.phase==='ENTERING'", badStart);
  assert.ok(badStart > 0 && badEnd > badStart);
  assert.doesNotMatch(source.slice(badStart, badEnd), /exit\(/);

  const leaseStart = source.indexOf('if(!S.lease&&!reserve()){');
  const leaseEnd = source.indexOf('state.blockedAt=0;', leaseStart);
  assert.ok(leaseStart > 0 && leaseEnd > leaseStart);
  assert.doesNotMatch(source.slice(leaseStart, leaseEnd), /exit\(/);

  const eventStart = source.indexOf('if(infInside&&!S.infinite.donePending');
  const eventEnd = source.indexOf("if(eventHold.phase==='opening')", eventStart);
  assert.ok(eventStart > 0 && eventEnd > eventStart);
  assert.match(source.slice(eventStart, eventEnd), /yield_event_keep_infinite_scene/);
  assert.doesNotMatch(source.slice(eventStart, eventEnd), /exit\(/);
});

test('the existing bounded exit policy only runs after all three bosses die', () => {
  assert.match(source, /INFINITE_EXIT_RETRY_MS\s*=\s*15000/);
  assert.match(source, /INFINITE_EXIT_MAX_TRIES\s*=\s*8/);
  assert.match(source, /exit\('infinite_exit_retry_'\+state\.exitAttempts\)/);
  assert.match(source, /infinite_exit_gave_up_after_/);
  assert.match(source, /INFINITE_EXIT_CONFIRM_MS/);
  assert.match(source, /infinite_complete_outside_map/);
  assert.match(source, /if\(Object\.keys\(state\.defeated\)\.length>=3\)\{completeInfinite\(\);return true;\}/);
});

test('a boss that is already dead when we arrive still counts', () => {
  assert.match(source, /INFINITE_UNSEEN_GRACE_MS/);
  assert.match(source, /if\(!state\.unseenAt\[key\]\)state\.unseenAt\[key\]=now/);
  assert.match(source, /state\.defeated\[key\]=true;delete state\.unseenAt\[key\]/);
  assert.match(source, /delete state\.unseenAt\[key\];\}/, 'seeing a boss alive must clear the unseen timer');
});

test('floor 2 waits for respawn in place instead of releasing the map', () => {
  assert.doesNotMatch(source, /now-S\.idleSince>45000/);
  assert.doesNotMatch(source, /exit\('respawn_wait_release_map'\)/);
  assert.match(source, /\/\/ Phượng Huyết \/ boss waiting is part of the quest: stay in the map\./);
  const stallStart = source.indexOf('if(S.bossFailures>=3){');
  const stallEnd = source.indexOf('}else if(!d.inside)', stallStart);
  assert.ok(stallStart > 0 && stallEnd > stallStart);
  const stall = source.slice(stallStart, stallEnd);
  assert.match(stall, /S\.bossFailures=0;S\.bossTrialAt=now;S\.reason='boss_stall_max_retries'/);
  assert.doesNotMatch(stall, /exit\(/);
});

test('Long Phách early exit persists a wait and blocks re-entry', () => {
  assert.match(source, /LONG_PHACH_WAIT_MS=60000/);
  assert.match(source, /const longPhachKey='KVPV_BEAST_LONG_PHACH_AT_'\+actor/);
  assert.match(source, /setItem\(longPhachKey,String\(now\+LONG_PHACH_WAIT_MS\)\)/);
  assert.match(source, /if\(!lp\.ready\)\{S\.reason='long_phach_waiting_cooldown';return;\}/);
  assert.match(source, /if\(d\.dragon\.remaining===0\)clearLongPhachWait\(\)/);
  // Function declaration plus the two early-exit call sites.
  assert.equal((source.match(/markLongPhachWait\(now\)/g) || []).length, 3);
});

test('a handoff from an older build is healed before use', () => {
  assert.match(source, /for\(const key of \['witnessed','defeated','diedAt','unseenAt'\]\)/);
  assert.match(source, /inf\.gaveUp=inf\.gaveUp===true/);
  assert.match(source, /inf\.entryMarked=inf\.entryMarked===true\|\|storedAt\(infiniteKey\)>0/);
});

test('the new gates are translated for the dashboard', () => {
  for (const reason of [
    'infinite_cycle_cooldown', 'long_phach_waiting_cooldown', 'yield_event_keep_infinite_scene',
    'infinite_scene_blocked', 'infinite_bad_rows', 'boss_stall_max_retries', 'infinite_exit_retry_'
  ]) assert.ok(source.includes(reason), 'missing diagnosis branch for ' + reason);
  assert.match(source, /infiniteCycle:infiniteCycle\(\)/);
  assert.match(source, /longPhachWait:longPhachWindow\(\)/);
  assert.match(source, /infiniteDiagnosis:infiniteDiagnosis\(\)/);
  assert.match(source, /infiniteExit:\{pending:/);
});

test('status exposes the live 3-hour entry window', () => {
  const now = Date.now();
  const state = setupBeastIsland({ stored: { KVPV_BEAST_INFINITE_AT_123456: String(now) } });
  try {
    const status = state.window.KVPV_BEAST_ISLAND.status();
    assert.equal(status.infiniteCycle.cooldownHours, 3);
    assert.equal(status.infiniteCycle.lastEntryAt, now);
    assert.equal(status.infiniteCycle.nextEntryAt, now + 3 * 3600000);
    assert.equal(status.infiniteCycle.ready, false);
    assert.ok(status.infiniteCycle.remainingMs > 3 * 3600000 - 5000);
    assert.equal(status.infiniteDoneToday, true);
  } finally {
    state.restore();
  }
});

test('status is ready when no infinite entry has been recorded', () => {
  const state = setupBeastIsland();
  try {
    const status = state.window.KVPV_BEAST_ISLAND.status();
    assert.equal(status.infiniteCycle.ready, true);
    assert.equal(status.infiniteCycle.remainingMs, 0);
    assert.equal(status.infiniteDoneToday, false);
  } finally {
    state.restore();
  }
});

test('status exposes the Long Phách wait before floor-2 re-entry', () => {
  const until = Date.now() + 60000;
  const state = setupBeastIsland({ stored: { KVPV_BEAST_LONG_PHACH_AT_123456: String(until) } });
  try {
    const status = state.window.KVPV_BEAST_ISLAND.status();
    assert.equal(status.longPhachWait.waitUntil, until);
    assert.equal(status.longPhachWait.retryMs, 60000);
    assert.equal(status.longPhachWait.ready, false);
    assert.ok(status.longPhachWait.remainingMs > 0 && status.longPhachWait.remainingMs <= 60000);
  } finally {
    state.restore();
  }
});

test('Phuong Huyet collection survives stale nodes and stale red dots', () => {
  assert.match(source, /function redDotBlocksProgression\(\)/, 'red-dot gate must be live, not cached');
  assert.match(source, /const inside=type===48;/, 'stale SceneUtil.curScene must not hijack floor 2');
  assert.match(source, /const dragonQuota=dragon\?quota\(dragon,limits\.dragon,2\):/,
    'a missing Long Phach row must not block Phuong Huyet');
  assert.match(source, /const pathActive=kind===3\s*\? S\.action===key&&now-S\.lastAction<8000/,
    'crystal waypoints must not be suppressed by a stale movePoint/target');
  assert.match(source, /phoenix_collect_recheck/, 'stale crystals must force a native table refresh');
  assert.match(source, /exit\('phoenix_collect_stall_90s'\)/, 'unacknowledged crystals must re-enter after 90s');
  assert.ok(source.includes('phoenix_collect_stall_90s:\''), 'the new reason must appear in diagnostics');
});
