/* Offline logic tests: actor guard re-arm (24/25/09-combat/keeper) and
 * 09-boss-unified stop() stopping KVPV_MODE. Fake window/model, fake timers.
 * Transient unreadable actor id -> pause (no action, timer kept), owned
 * actor back -> resume without reload/start. Different actor + universal
 * halt -> never acts. Explicit stop() stays stopped.
 *   node --test tests/logic/actor-rearm.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;

// Fake interval registry: proves a module kept (or cleared) its watcher.
const intervals = new Map();
let nextTimer = 1;
globalThis.setInterval = (fn, ms) => { const id = nextTimer++; intervals.set(id, { fn, ms }); return id; };
globalThis.clearInterval = id => { intervals.delete(id); };
const fireTimers = () => { for (const { fn } of [...intervals.values()]) fn(); };

const sceneStub = () => {
  const s = { tag: null,
    acquire: (lane, tag) => { s.tag = tag; return true; },
    renew: () => true,
    release: () => { s.tag = null; },
    status: () => ({ tag: s.tag }) };
  return s;
};
let scene = sceneStub();
globalThis.KVPV = { core: { scene } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_CONFIRM_POPUPS = { beforeTask: () => false };
globalThis.KVPV_HITRUN1 = { status: () => ({ running: false }) };
globalThis.KVPV_DAILY = { quickState: () => ({ job: 'rảnh' }) };
globalThis.KVPV_FAR_SCOPE = { status: () => ({ inside: false, kind: 'OUTSIDE' }),
  inside: () => false, isFarRing: () => false };

const user = { actorId: ACTOR, isDead: false };
const stage = { auto: true };
function baseBa() {
  return {
    _rJ: { _O$: { ins: user } },
    _Co: { _Mo: { ins: stage } },
    _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
           _yo: { ins: { isInMission: false, intoSce: [1000] } } },
  };
}
function resetActor() {
  user.actorId = ACTOR;
  globalThis.__KVPV_UNIVERSAL_HALTED = false;
  intervals.clear();
}
globalThis._C = { _Mn: { _Cn: { currentID: 1000 } }, _Ba: { instance: { getRole: () => null } } };

globalThis.KVPV_SINGULARITY = 0; // keeper logic under test; singularity native-move is default-on
test('24 summon boss: actor mismatch pauses, owned actor resumes, halt never acts', async () => {
  resetActor(); scene = sceneStub(); globalThis.KVPV.core.scene = scene; stage.auto = true;
  globalThis.KVPV_BEAST_ISLAND = { status: () => ({ bossLevel: 100 }) };
  globalThis.KVPV_QUEST_PRIORITY = { blocks: () => false };
  const model = { comItemId: 1, legendItemId: 2, isAutoCall: false };
  class Panel {}
  let summons = 0;
  const panel = new Panel();
  Object.assign(panel, { parent: {}, visible: true, gotoBtn: {}, curCheckBox: { selected: false },
    autoCheckBox: { visible: false }, _hQn: () => { summons++; }, _ngt: () => {},
    _sUs: () => {}, _nUs: () => {} });
  let inside = false;
  globalThis._Ba = { ...baseBa(), _F_t: { _E_t: { ins: model }, _eUs: Panel },
    _Ic: { _aQ: { ins: { getItemCountById: id => id === 1 ? 3 : 5 } } } };
  globalThis._ft = { _Y4n: { ins: { isOpened: () => true, getPanelById: () => panel, open: () => {} } },
    _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, inside ? 45 : 1] } } };
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/24-summon-boss.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_SUMMON_BOSS;
  assert.equal(summons, 1, 'manual summon sent for owned actor');
  assert.ok(api.status().pending);

  // Transient unreadable actor: pause in place, no action, timer kept.
  user.actorId = '';
  fireTimers(); api.sync(); api.sync();
  assert.equal(api.status().enabled, true, 'not stopped by actor mismatch');
  assert.equal(api.status().reason, 'waiting_actor');
  assert.ok(api.status().pending, 'pending preserved across pause');
  assert.equal(summons, 1, 'no summon on unreadable actor');
  assert.ok(intervals.size >= 1, 'watcher timer kept');

  // Owned actor back: resumes by itself, no reload / start() call.
  inside = true; user.actorId = ACTOR; api.sync();
  assert.equal(api.status().reason, 'fighting_summoned_boss');

  // Permanently different actor (universal halt latched): never acts.
  user.actorId = '99999'; globalThis.__KVPV_UNIVERSAL_HALTED = true;
  api.sync(); api.sync();
  assert.equal(api.status().reason, 'waiting_actor');
  assert.equal(summons, 1);

  // Explicit stop() is final even after the owned actor returns.
  resetActor(); api.stop();
  assert.equal(api.status().enabled, false);
  api.sync(); fireTimers();
  assert.equal(api.status().enabled, false);
  assert.equal(summons, 1);
});

test('25 rune boss: actor mismatch pauses, owned actor resumes', async () => {
  resetActor();
  // Manual-only (2026-12-21): phiên overlay Phù Văn đang active.
  globalThis.KVPV_CONTEXT_BRAIN = { farRingGate: () => ({ allow: true, decision: 'clear', reason: 'manual_overlay_phu_van', blocking: [] }),
    manualFarStatus: () => ({ kind: 'PHU_VAN', kinds: ['PHU_VAN'] }) };
  let syncMaps = 0;
  globalThis.KVPV_MODE = { syncMap: () => { syncMaps++; }, armTianQuan: () => {},
    status: () => ({ mode: 'OFF' }) };
  globalThis._Ba = { ...baseBa(), _IH: { _ZY: { inst: { currLv: 3, finishLv: 2 } } } };
  globalThis._Ba._$a.SceneUtil.isCommonScene = false;
  globalThis._C._Mn._Cn.currentID = 2201;
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/25-rune-boss.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_RUNE_BOSS;
  assert.equal(api.status().enabled, false, 'manual-only: init không tự bật Phù Văn');
  api.start(); // bấm nút overlay Phù Văn
  assert.equal(api.status().reason, 'phu_van_floor_settle', 'trong Phù Văn hết quái: settle rồi xin tầng kế');

  user.actorId = '';
  fireTimers(); api.sync(); api.sync();
  assert.equal(api.status().enabled, true, 'not stopped by actor mismatch');
  assert.equal(api.status().reason, 'waiting_actor');
  assert.equal(syncMaps, 0, 'stop() side effect not triggered by pause');
  assert.ok(intervals.size >= 1, 'watcher timer kept');

  user.actorId = ACTOR; api.sync();
  assert.equal(api.status().reason, 'phu_van_floor_settle', 'resumed without reload');

  user.actorId = '99999'; globalThis.__KVPV_UNIVERSAL_HALTED = true;
  api.sync();
  assert.equal(api.status().reason, 'waiting_actor');

  resetActor(); api.stop();
  assert.equal(api.status().enabled, false);
  assert.equal(syncMaps, 1, 'explicit stop still syncs map once');
});

test('09 combat engine: start before actor ready arms watcher and self-resumes', async () => {
  resetActor();
  globalThis.KVPV_BOSS_TEAM = { priority: () => false };
  globalThis._Ba = baseBa();
  globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 1] } } };
  globalThis._C._Mn._Cn.currentID = 1000;
  user.actorId = ''; // init races actor readiness
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/09-combat-engine.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_COMBAT_ENGINE;
  assert.equal(api.status().enabled, true, 'watcher armed despite actor not ready');
  assert.equal(api.status().armed, true);
  assert.equal(api.status().reason, 'waiting_actor');
  assert.equal(api.status().pollIntervalMs, 100, 'idle poll while waiting');
  assert.ok(intervals.size >= 1, 'watcher timer scheduled');
  fireTimers(); await api.tick();
  assert.equal(api.status().reason, 'waiting_actor');
  assert.equal(api.status().casts, 0);

  user.actorId = ACTOR; await api.tick();
  assert.equal(api.status().reason, 'outside_boss_scope', 'resumed without reload/start');
  assert.equal(api.status().casts, 0);

  // Mid-run mismatch + halt: pauses, never casts, timer kept at idle poll.
  user.actorId = '99999'; globalThis.__KVPV_UNIVERSAL_HALTED = true;
  await api.tick(); await api.tick();
  assert.equal(api.status().enabled, true);
  assert.equal(api.status().reason, 'waiting_actor');
  assert.equal(api.status().pollIntervalMs, 100);
  assert.equal(api.status().casts, 0);

  resetActor(); api.stop();
  assert.equal(api.status().enabled, false);
  assert.equal(api.status().reason, 'stopped');
  await api.tick();
  assert.equal(api.status().reason, 'stopped', 'explicit stop stays stopped');
});

test('09 range keeper: start before actor ready arms watcher and self-resumes', async () => {
  resetActor();
  globalThis._Ba = baseBa();
  globalThis._C._Mn._Cn.currentID = 1000;
  user.actorId = '';
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/09-range-keeper310.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_RANGE_KEEP310;
  assert.equal(api.status().enabled, true, 'watcher armed despite actor not ready');
  assert.equal(api.status().timer, true);
  assert.equal(api.status().reason, 'waiting_actor');
  fireTimers(); api.tick();
  assert.equal(api.status().reason, 'waiting_actor');
  assert.equal(api.status().moves, 0);

  user.actorId = ACTOR; api.tick();
  assert.equal(api.status().reason, 'waiting_native_target_or_mover', 'resumed without reload');

  user.actorId = '99999'; globalThis.__KVPV_UNIVERSAL_HALTED = true;
  api.tick();
  assert.equal(api.status().enabled, true);
  assert.equal(api.status().reason, 'waiting_actor');
  assert.equal(api.status().moves, 0);

  resetActor(); api.stop();
  assert.equal(api.status().enabled, false);
  assert.equal(api.status().timer, false);
});

test('09 boss unified: stop() stops the KVPV_MODE it started, only that one', async () => {
  resetActor();
  const mode = { current: 'OFF', starts: [], stops: 0,
    start: m => { mode.starts.push(m); mode.current = m; },
    stop: () => { mode.stops++; mode.current = 'OFF'; },
    status: () => ({ mode: mode.current }) };
  globalThis.KVPV_MODE = mode;
  globalThis._Ba = baseBa();
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/09-boss-unified.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_BOSS_UNIFIED;

  api.stop();
  assert.equal(mode.stops, 0, 'bare stop does not kill an independently started mode');

  api.start('BOSS');
  assert.deepEqual(mode.starts, ['BOSS']);
  assert.equal(api.status().enabled, true);
  api.tick();
  const cycles = api.status().cycles;
  assert.ok(cycles >= 1);

  user.actorId = ''; api.tick();
  assert.equal(api.status().reason, 'waiting_actor');
  assert.equal(api.status().cycles, cycles, 'no cycles on unreadable actor');
  user.actorId = ACTOR; api.tick();
  assert.equal(api.status().cycles, cycles + 1, 'resumed without reload');

  api.stop();
  assert.equal(mode.stops, 1, 'stop() stops KVPV_MODE');
  assert.equal(mode.current, 'OFF');
  assert.equal(api.status().enabled, false);
  assert.equal(api.status().timer, false);
  api.stop();
  assert.equal(mode.stops, 1, 'second stop is a no-op for KVPV_MODE');

  // Reload: initialize() calls previous.stop(); a mode started independently
  // since then must survive it.
  mode.current = 'BOSS';
  mod.initialize();
  assert.equal(mode.stops, 1);
  assert.equal(mode.current, 'BOSS');
});
