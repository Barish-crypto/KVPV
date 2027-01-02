/* Kẹt di chuyển trên map (Rivera live 2027-01-02): 84/23/85 tự lease orbit
 * (owner(true,310)) rồi gate moveTo + stall watchdog sau orbitActive()!==true.
 * Orbit trên map thường không tự đi (00-skill-pacing standing_latched_cast,
 * chỉ keeper/basic310 đi 1 lần ra vòng), nên orbitActive luôn true và không
 * ai phát waypoint: ngoài keeperScope của 09 (mission/dungeon/đảo thú/event
 * map) nhân vật đứng yên vĩnh viễn, d<=315 còn không cast.
 * Fix: mẫu vị trí ngoài cổng orbit; đứng yên >=1200ms khi lệch vòng thì
 * stop path kẹt + tự phát waypoint vòng 310 (né 30 độ sau 2 lần kẹt),
 * bất kể orbitActive. Orbit đang thật sự chở nhân vật (vị trí đổi) thì
 * không can thiệp.
 *   node --test tests/logic/move-orbit-stall-escape.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = p => readFileSync(path.join(ROOT, p), 'utf8');
const importModule = name =>
  import(pathToFileURL(path.join(ROOT, 'esm/modules', name)).href + '?t=' + Date.now() + Math.random());

const ACTOR = '12345';
globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};

let now = 1_000_000;
const realNow = Date.now;
Date.now = () => now;

// Orbit lease mock: owner(true) latches, orbitActive stays true (ordinary
// map: orbit timer alive + lease renewed by the controller itself).
function orbitMock() {
  const ma = {
    owned: false,
    owner(ok) { ma.owned = ok !== false; },
    statusLite: () => ({ owner: ma.owned }),
    status: () => ({ owner: ma.owned }),
    orbitActive: () => ma.owned,
    standStill: () => false,
    ringRecovery: () => false,
  };
  return ma;
}

function sceneMock() {
  return { core: { scene: {
    statusLite: () => ({ owner: null }),
    status: () => ({ owner: null }),
    combat: { claim: () => true, forceClaim: () => true, withdraw: () => {} },
  } } };
}

test('84: orbit lease + đứng yên lệch vòng 310 -> tự phát waypoint sau 1200ms', async () => {
  now = 1_000_000;
  const moves = [], stops = [];
  const mover = { moveTo: (x, y) => moves.push({ x, y }), running: () => false, stop: () => stops.push(now) };
  const target = { isValid: true, property: { get: k =>
    k === 'type' ? 1 : k === 'hp' ? [100, 100] : k === 'position' ? { x: 500, y: 0 } : null } };
  const combat = { target, combat: () => {}, isValidTarget: () => true, isValidRange: () => false };
  const selector = { _f7t: () => 8001 };
  const role = {
    property: { get: k => k === 'position' ? { x: 0, y: 0 } : k === 'hp' ? [100, 100] : null },
    getComponent: id => id === 'combat' ? combat : id === 'sel' ? selector : id === 'move' ? mover : null,
  };
  globalThis._d = { _Yct: { _Eet: 'sel', _Het: 'combat', _zet: 'move' } };
  globalThis._C = { _Ba: { instance: { getRole: () => role } }, _Mn: { _Cn: { currentID: 1234 } } };
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } },
    _$a: { _yo: { ins: { intoSce: [1234] } }, SceneUtil: { isCommonScene: false } },
    _K_t: { _Z7t: { ins: { gathering: false } } } };
  globalThis._ft = { _po: { ins: { getCfgById: () => { const c = []; c[7] = 0; return c; } } } };
  globalThis.KVPV_MOVE_ATTACK = orbitMock();
  globalThis.KVPV = sceneMock();
  globalThis.KVPV_FAR_SCOPE = { status: () => ({ kind: 'OUTSIDE', inside: false, physical: '' }) };
  globalThis.KVPV_MODE = { statusLite: () => ({ mode: 'OFF' }), status: () => ({ mode: 'OFF' }) };
  globalThis.KVPV_DAILY = { quickState: () => ({ running: false, job: 'idle' }) };
  delete globalThis.KVPV_BASIC310_UNIVERSAL;
  delete globalThis.KVPV_ENTRY_POLICY;
  delete globalThis.KVPV_EVENT_PRIORITY;
  delete globalThis.KVPV_BOSS_TEAM;
  delete globalThis.KVPV_BEAST_ISLAND;
  delete globalThis.KVPV_SKILL_PACKAGE_PLAYER;
  const mod = await importModule('84-basic310-universal.mjs');
  mod.initialize();
  const api = globalThis.KVPV_BASIC310_UNIVERSAL;
  // t0: orbit leased, actor still off-ring. No move yet (bounded grace).
  assert.equal(moves.length, 0);
  now += 1199; api.tick();
  assert.equal(moves.length, 0, 'chưa đủ 1200ms đứng yên thì chưa cướp lượt orbit');
  now += 1; api.tick();
  assert.equal(moves.length, 1, 'đứng yên >=1200ms lệch vòng phải tự phát waypoint dù orbitActive');
  assert.ok(Math.abs(Math.hypot(moves[0].x - 500, moves[0].y - 0) - 310) < 0.001,
    'waypoint nằm đúng vòng 310: ' + JSON.stringify(moves[0]));
  assert.ok(api.status().moveStallStops >= 1, 'status lộ moveStallStops cho live trace');
  api.stop();
});

test('84: path native kẹt running + đứng yên -> stop rồi phát lại, lần 2 né 30 độ', async () => {
  now = 2_000_000;
  const moves = [];
  let stops = 0;
  const mover = { moveTo: (x, y) => moves.push({ x, y }), running: () => true, stop: () => { stops++; } };
  const target = { isValid: true, property: { get: k =>
    k === 'type' ? 1 : k === 'hp' ? [100, 100] : k === 'position' ? { x: 500, y: 0 } : null } };
  const combat = { target, combat: () => {}, isValidTarget: () => true, isValidRange: () => false };
  const role = {
    property: { get: k => k === 'position' ? { x: 0, y: 0 } : k === 'hp' ? [100, 100] : null },
    getComponent: id => id === 'combat' ? combat : id === 'sel' ? { _f7t: () => 8001 } : id === 'move' ? mover : null,
  };
  globalThis._C = { _Ba: { instance: { getRole: () => role } }, _Mn: { _Cn: { currentID: 1234 } } };
  globalThis.KVPV_MOVE_ATTACK = orbitMock();
  delete globalThis.KVPV_BASIC310_UNIVERSAL;
  const mod = await importModule('84-basic310-universal.mjs');
  mod.initialize();
  const api = globalThis.KVPV_BASIC310_UNIVERSAL;
  now += 1200; api.tick();
  assert.equal(stops, 1, 'path kẹt running phải bị stop');
  assert.equal(moves.length, 1, 'stop xong phát lại waypoint ngay tick đó');
  now += 1200; api.tick();
  assert.equal(moves.length, 2);
  const ang = Math.atan2(moves[1].y - 0, moves[1].x - 500);
  assert.ok(Math.abs(Math.abs(ang) - (Math.PI - Math.PI / 6)) < 0.001 ||
            Math.abs(Math.abs(ang) - Math.PI) > 0.1,
    'lần kẹt 2 waypoint né góc khỏi đường radial: ' + JSON.stringify(moves[1]));
  assert.ok(Math.abs(Math.hypot(moves[1].x - 500, moves[1].y) - 310) < 0.001);
  api.stop();
});

test('85: event map orbit lease + đứng yên lệch vòng -> tự phát waypoint sau 1200ms', async () => {
  now = 3_000_000;
  const moves = [];
  const mover = { moveTo: (x, y) => moves.push({ x, y }), running: () => false, stop: () => {} };
  const target = { isValid: true, property: { get: k =>
    k === 'type' ? 1 : k === 'hp' ? [100, 100] : k === 'position' ? { x: 500, y: 0 } : null } };
  const combat = { target, combat: () => {}, isValidTarget: () => true, isValidRange: () => false };
  const role = {
    property: { get: k => k === 'position' ? { x: 0, y: 0 } : null },
    getComponent: id => id === 'combat' ? combat : id === 'sel' ? { _f7t: () => 8001 } : id === 'move' ? mover : null,
  };
  globalThis._C = { _Ba: { instance: { getRole: () => role } }, _Mn: { _Cn: { currentID: 7777 } } };
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } },
    _$a: { _yo: { ins: { intoSce: [7777] } }, SceneUtil: { isCommonScene: false } } };
  globalThis._ft = { _po: { ins: { getCfgById: () => { const c = []; c[7] = 48; return c; } } } };
  globalThis.KVPV_MOVE_ATTACK = orbitMock();
  globalThis.KVPV = sceneMock();
  delete globalThis.KVPV_LE_HOI_KHU_THU;
  const mod = await importModule('85-le-hoi-khu-thu-boss.mjs');
  mod.initialize();
  const api = globalThis.KVPV_LE_HOI_KHU_THU;
  api.calibrateHere();
  api.start();
  api.tick();
  assert.equal(moves.length, 0);
  now += 1200; api.tick();
  assert.equal(moves.length, 1, '85 đứng yên >=1200ms lệch vòng phải tự phát waypoint dù orbitActive');
  assert.ok(Math.abs(Math.hypot(moves[0].x - 500, moves[0].y) - 310) < 0.001);
  assert.ok(api.status().moveStallStops >= 1);
  api.stop();
});

test('84: overlap d=0 không đứng yên vĩnh viễn, escape ra vòng 310 theo trục fallback', async () => {
  now = 4_000_000;
  const moves = [];
  const mover = { moveTo: (x, y) => moves.push({ x, y }), running: () => false, stop: () => {} };
  const target = { isValid: true, property: { get: k =>
    k === 'type' ? 1 : k === 'hp' ? [100, 100] : k === 'position' ? { x: 0, y: 0 } : null } };
  const combat = { target, combat: () => {}, isValidTarget: () => true, isValidRange: () => false };
  const role = {
    property: { get: k => k === 'position' ? { x: 0, y: 0 } : k === 'hp' ? [100, 100] : null },
    getComponent: id => id === 'combat' ? combat : id === 'sel' ? { _f7t: () => 8001 } : id === 'move' ? mover : null,
  };
  globalThis._C = { _Ba: { instance: { getRole: () => role } }, _Mn: { _Cn: { currentID: 1234 } } };
  globalThis._Ba = { _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false } } },
    _$a: { _yo: { ins: { intoSce: [1234] } }, SceneUtil: { isCommonScene: false } },
    _K_t: { _Z7t: { ins: { gathering: false } } } };
  globalThis.KVPV_MOVE_ATTACK = orbitMock();
  delete globalThis.KVPV_BASIC310_UNIVERSAL;
  const mod = await importModule('84-basic310-universal.mjs');
  mod.initialize();
  const api = globalThis.KVPV_BASIC310_UNIVERSAL;
  now += 1200; api.tick();
  assert.equal(moves.length, 1);
  assert.ok(Math.abs(Math.hypot(moves[0].x, moves[0].y) - 310) < 0.001);
  api.stop();
});

test('23/84/85: mẫu stall nằm ngoài cổng orbit, escape có giới hạn, far-ring giữ nguyên', () => {
  const beast = read('esm/modules/23-beast-island.mjs');
  const basic = read('esm/modules/84-basic310-universal.mjs');
  const lehoi = read('esm/modules/85-le-hoi-khu-thu-boss.mjs');
  // Stall sampling must not sit behind orbitActive()!==true: the controller
  // leases the orbit itself, so that gate is (almost) always closed.
  for (const [name, src] of [['23', beast], ['84', basic], ['85', lehoi]]) {
    assert.match(src, /stallEscape/, name + ' có đường thoát kẹt có giới hạn');
    assert.match(src, />=1200/, name + ' cửa sổ đứng yên 1200ms như watchdog 09/12');
  }
  assert.doesNotMatch(beast, /orbitActive\?\.\(\)!==true&&typeof mover\?\.moveTo==='function'&&Date\.now\(\)-B\.lastMove>=800\)\{\s*\/\/ Owner-side stall watchdog/,
    '23 watchdog không còn nằm sau cổng orbit');
  // Far-ring yield + ring goal untouched.
  assert.match(basic, /return 'far_ring_owner'/);
  assert.match(basic, /owner\?\.\(true,310\)/);
  Date.now = realNow;
});
