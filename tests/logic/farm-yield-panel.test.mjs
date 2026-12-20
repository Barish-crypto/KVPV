/* Farm yield + panel lock (Abigail live 2026-12-17): common-scene farm
 * held the scene ~12min, daily/quest/red-dot/mail never preempted, and an
 * open user panel was closed by the eventual scene transition. Farm now
 * runs bounded 90s slices (lease-less) and withdraws on preempt signals;
 * a user-opened panel extends the user-UI window (cap 10min, +2s grace);
 * the red navigator holds a ui lease while its worker ACK is pending.
 *   node --test tests/logic/farm-yield-panel.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const farm = read('esm/modules/12-basic-outside.mjs');
const parallel = read('esm/modules/01-parallel-actions.mjs');
const nav = read('esm/modules/44-red-navigator.mjs');

test('12: bounded 90s farm slice, 1s cached preempt check, 5s resume grace, scene reset, renew on expiry', () => {
  assert.match(farm, /FARM_SLICE_MS=90000,FARM_CHECK_MS=1000,FARM_GRACE_MS=5000/);
  assert.match(farm, /if\(sliceExpired\|\|now-F\.checkedAt>=FARM_CHECK_MS\)\{F\.checkedAt=now;F\.signal=farmSignal\(now\);\}/);
  assert.match(farm, /if\(sliceExpired\)\{F\.trainMs\+=FARM_SLICE_MS;F\.startedAt=now;F\.renewals\+\+;/);
  assert.match(farm, /if\(now-F\.clearSince<FARM_GRACE_MS\)return F\.yieldSrc;/);
  assert.match(farm, /if\(F\.scene!==scene\)\{F\.scene=scene;F\.startedAt=now;/);
  assert.match(farm, /S\.reason='farm_yield_'\+farmYield/);
  assert.match(farm, /farm:\{sliceMs:FARM_SLICE_MS/);
  assert.match(farm, /yieldSrc:S\.farm\.yieldSrc\|\|null/);
});

test('12: preempt signals cover panel/user-ui/quest/daily/red-dot/leases; farm stays lease-less', () => {
  assert.match(farm, /now<Number\(W\.__KVPV_PANEL_LOCK_UNTIL\|\|0\)\)return 'panel'/);
  assert.match(farm, /now<Number\(W\.__KVPV_USER_UI_UNTIL\|\|0\)\)return 'user_ui'/);
  // Quest EXP deadlock fix: level-goal farm is the EXP owner (quest-first
  // blocks towers); only turn-in state2 yields.
  assert.match(farm, /q\?\.priority===true&&Number\(q\.task\?\.state\)===2\)return 'quest'/);
  assert.match(farm, /levelGoalOwner:'farm_common_scene'/);
  assert.match(farm, /farm_exp_zero_level_goal/);
  assert.match(farm, /!\[.rảnh.,.ranh.\]\.includes\(String\(d\.job\|\|'rảnh'\)\)\)return 'daily'/);
  assert.match(farm, /blockingRedIds\?\.\(\)/);
  assert.match(farm, /KVPV_RED_NAVIGATOR\?\.status\?\.\(\)\?\.pending===true\)return 'red_dot'/);
  // Broken red scan sentinel must not park farm forever.
  assert.match(farm, /ids\.some\(id=>Number\.isSafeInteger\(Number\(id\)\)&&Number\(id\)>0\)/);
  assert.match(farm, /holder\?\.\('scene'\)/);
  assert.match(farm, /holder\?\.\('ui'\)/);
  // Parallel renews ui lease by design; counting it yields farm forever.
  assert.match(farm, /uiHolder!=='01-parallel-actions\.js'\)return 'ui_lease'/);
  assert.doesNotMatch(farm, /BOT_MANAGER\?\.acquire/);
});

test('12: slice only on common-scene normal mobs; boss/road/mission/event exempt; withdraw before selectTar/move/cast', () => {
  assert.match(farm, /if\(!farmScene\(\)\|\|boss\|\|\(t&&Number\(t\?\.property\?\.get\?\.\('type'\)\)!==1\)\)/);
  assert.match(farm, /isCommonScene===true&&W\._Ba\?\._\$a\?\._yo\?\.ins\?\.isInMission!==true/);
  assert.match(farm, /!road\(\)/);
  const gate = farm.indexOf('const farmYield=farmGate(combat,now);');
  assert.ok(gate > 0);
  assert.ok(farm.indexOf('user.selectTar(1,locked)', gate) > gate, 'yield gate before target select');
  assert.ok(farm.indexOf('if(approachNormalMap(role,combat))return;', gate) > gate, 'yield gate before approach move');
  assert.ok(farm.indexOf("claim?.('12-basic-outside',30)", gate) > gate, 'yield gate before claim/cast');
  // Anchor is not re-remembered while yielded, so resume keeps the bãi.
  assert.ok(gate < farm.indexOf('rememberArea(combat.target);', gate));
  // Final panel/user-UI check immediately before claim/cast.
  const finalCheck = farm.indexOf('Final panel/user-UI check');
  assert.ok(finalCheck > gate && finalCheck < farm.indexOf("claim?.('12-basic-outside',30)", gate));
});

test('01: panel lock extends user-UI window, baseline HUD, 10min cap, 2s close grace', () => {
  assert.match(parallel, /PANEL_LOCK_CAP_MS = 600000, PANEL_LOCK_GRACE_MS = 2000, PANEL_LOCK_INPUT_MS = 15000/);
  assert.match(parallel, /__KVPV_PANEL_LOCK_UNTIL = now \+ 6000/);
  assert.match(parallel, /now - L\.since < PANEL_LOCK_CAP_MS/);
  assert.match(parallel, /__KVPV_PANEL_LOCK_UNTIL = now \+ PANEL_LOCK_GRACE_MS/);
  assert.match(parallel, /ids\.filter\(id => !L\.baseline\.includes\(id\)\)/);
  assert.match(parallel, /now - L\.lastInputAt <= PANEL_LOCK_INPUT_MS/);
  assert.match(parallel, /panelLock: \{ lockedIds:/);
});

test('44: ui lease 15s on open, renew while pending, release on ACK/close/timeout/stop, no lease bypass', () => {
  assert.match(nav, /acquire\?\.\('ui','44-red-navigator\.js',15000\)/);
  assert.match(nav, /if\(S\.pending&&Date\.now\(\)-S\.leaseRenewAt>=5000\)acquireUiLease\(\);/);
  assert.ok((nav.match(/releaseUiLease\(\)/g) || []).length >= 6, 'release wired to ACK/timeout/close/stop');
  assert.match(nav, /if\(S\.leaseBlocked\)\{S\.reason='ui_lease_held_defer';return;\}/);
  assert.match(nav, /uiLease:S\.uiLease,leaseBlocked:S\.leaseBlocked/);
});

test('01 vm: user-opened panel locks beyond 5s, cap stops extension, close grants 2s grace, quiet bot panel does not lock', async () => {
  globalThis.window = globalThis;
  globalThis.__KVPV_OWN_ACTOR_ID = 'actor-1';
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 'actor-1' } } },
    _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } } };
  const listeners = {};
  globalThis.document = { addEventListener: (t, fn) => { listeners[t] = fn; }, removeEventListener: () => {} };
  const openIds = new Set([1]); // HUD baseline
  globalThis._ft = { _Y4n: { ins: {
    openTable: new Proxy({}, { ownKeys: () => [...openIds].map(String),
      getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }),
    isOpened: id => openIds.has(id),
    getPanelById: id => openIds.has(id) ? { parent: {}, visible: true } : null,
    getDialogById: () => null,
  } } };
  globalThis.KVPV_DAILY = { quickState: () => ({ running: true, job: 'rảnh', step: '-' }) };
  globalThis.KVPV_RED_DOT = { activeIds: () => [] };
  globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
  globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval: () => {} } };
  globalThis.KVPV_V8 = { config: {}, register: () => {}, toggle: () => {}, provide: () => null, report: () => ({ plugins: [] }) };
  globalThis.KVPV_UPGRADES = { busy: () => false, config: {}, run: () => {} };
  delete globalThis.KVPV_PARALLEL_ACTIONS;
  delete globalThis.__KVPV_PANEL_LOCK_UNTIL;
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/01-parallel-actions.mjs')).href + '?farmyield=1');
  mod.initialize();
  const pa = globalThis.KVPV_PARALLEL_ACTIONS;
  const realNow = Date.now;
  let offset = 0;
  Date.now = () => realNow() + offset;
  try {
    pa.sync(); // baseline = HUD [1]
    listeners.pointerdown({ isTrusted: true, type: 'pointerdown', clientX: 10, clientY: 10 });
    assert.ok(globalThis.__KVPV_USER_UI_UNTIL > Date.now(), 'trusted input sets 5s window');
    openIds.add(413); // user panel opens after the click
    pa.sync();
    assert.deepEqual(pa.status().panelLock.lockedIds, [413]);
    offset += 30000; // still reading 30s later: window must stay extended
    globalThis.__KVPV_USER_UI_UNTIL = 0;
    pa.sync();
    assert.ok(globalThis.__KVPV_USER_UI_UNTIL > Date.now() + 4000, 'panel lock extends beyond 5s');
    assert.ok(globalThis.__KVPV_PANEL_LOCK_UNTIL > Date.now());
    offset += 601000; // past the 10min cap: no more extension
    globalThis.__KVPV_USER_UI_UNTIL = 0;
    globalThis.__KVPV_PANEL_LOCK_UNTIL = 0;
    pa.sync();
    assert.equal(globalThis.__KVPV_USER_UI_UNTIL, 0, 'cap stops extending');
    openIds.delete(413); // close: +2s grace
    pa.sync();
    assert.deepEqual(pa.status().panelLock.lockedIds, []);
    assert.ok(globalThis.__KVPV_PANEL_LOCK_UNTIL > Date.now(), 'close grace');
    assert.ok(globalThis.__KVPV_PANEL_LOCK_UNTIL <= Date.now() + 2000);
    offset += 20000; // quiet: bot panel enters baseline, no lock
    openIds.add(999);
    pa.sync();
    assert.deepEqual(pa.status().panelLock.lockedIds, [], 'quiet bot panel does not lock');
  } finally {
    Date.now = realNow;
    pa.stop();
  }
});

test('44 vm: openRedPanel acquires ui lease, denial defers open, close/stop release', async () => {
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  delete globalThis.__KVPV_PANEL_LOCK_UNTIL;
  const opened = [];
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 'actor-1' } } },
    _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
    _xf: { BotmTabData: { instance: {
        getPanelIdArr: () => [413], getRpsByPanelId: () => [249],
        getTabDataByPanelId: () => [0, 0, 0, 777] } },
      _Kf: { instance: { openPanelByPanelId: id => opened.push(id) } } } };
  let panelOpen = false;
  globalThis._ft = { _Y4n: { ins: { isOpened: () => panelOpen, getPanelById: () => null, getDialogById: () => null } } };
  const leases = [];
  let deny = false;
  globalThis.KVPV_BOT_MANAGER = {
    acquire: (resource, file, ttl) => { leases.push(['acquire', resource, file, ttl]);
      return deny ? { ok: false, reason: 'waiting_priority_tier1_x' } : { ok: true }; },
    release: (resource, file) => { leases.push(['release', resource, file]); return true; },
  };
  delete globalThis.KVPV_RED_NAVIGATOR;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/44-red-navigator.mjs')).href + '?farmyield=1');
  mod.initialize();
  const navApi = globalThis.KVPV_RED_NAVIGATOR;

  panelOpen = true;
  const route = navApi.openRedPanel(249);
  assert.equal(route.panelId, 413);
  assert.deepEqual(opened, [413]);
  assert.deepEqual(leases.at(-1), ['acquire', 'ui', '44-red-navigator.js', 15000]);
  assert.equal(navApi.status().uiLease, true);

  panelOpen = false; // panel closed, nothing pending: lease released
  navApi.sync();
  assert.deepEqual(leases.at(-1), ['release', 'ui', '44-red-navigator.js']);
  assert.equal(navApi.status().uiLease, false);

  deny = true; // holder exists: defer, never open
  assert.equal(navApi.openRedPanel(249), null);
  assert.deepEqual(opened, [413], 'denied lease does not open panel');
  assert.equal(navApi.status().leaseBlocked, true);
  assert.equal(navApi.status().reason, 'ui_lease_held_defer');

  deny = false;
  panelOpen = true;
  navApi.openRedPanel(249);
  assert.equal(navApi.status().uiLease, true);
  navApi.stop();
  assert.deepEqual(leases.at(-1), ['release', 'ui', '44-red-navigator.js'], 'stop releases lease');
});

test('12: world train limit - max 2 slices then 120s rest, 300s long rest', () => {
  assert.match(farm, /FARM_MAX_SLICES=2,FARM_REST_MS=120000,FARM_LONG_REST_MS=300000/);
  assert.match(farm, /F\.restUntil=now\+\(longRest\?FARM_LONG_REST_MS:FARM_REST_MS\);return 'farm_rest';/);
  assert.match(farm, /if\(F\.restUntil&&now<F\.restUntil\)return 'farm_rest';/);
});
