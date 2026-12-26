/* Keeper wave-mob fallback timer (Abigail 2026-12-20): a live type-1 wave
 * mob that is not the eligible boss still gets radial backing-off, but the
 * fallback fell through to the waiting branch every 250 ms poll, which
 * reset offBandSince (so tryRingSelfMove's 700 ms gate never matured) and
 * stopOwnPath() cancelled the path the fallback itself had issued.
 * Simulate the 250 ms ticks and pin: timer matures, waypoint fires at
 * exactly 305, and the issued path is never stopped while waiting. */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const ACTOR = '12345';
let now = 1_000_000_000;
const realNow = Date.now;
Date.now = () => now;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = ACTOR;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
globalThis.setInterval = () => 1;
globalThis.clearInterval = () => {};
globalThis.KVPV = { core: { scene: { combat: { forceClaim: () => true, withdraw: () => {} } } } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_BOSS_TEAM = { priority: () => false };
globalThis.KVPV_HITRUN1 = { status: () => ({ running: false }) };
globalThis.KVPV_FAR_SCOPE = {
  status: () => ({ inside: true, kind: 'THIEN_QUAN', effectiveKind: 'THIEN_QUAN', current: 2171, floor: 1 }),
  eligible: () => false, // wave mob, not the eligible boss
};
globalThis.KVPV_FAR_STANDOFF = { goalFor: () => 305 };
let ringArmed = 0;
globalThis.KVPV_MOVE_ATTACK = {
  standStill: () => true,
  centerTap: () => null,
  ringRecovery: () => false,
  beginRingRecovery: () => { ringArmed++; },
  owning: () => false,
  statusLite: () => ({ owner: true }),
  owner: () => {},
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, selectTar: () => {} } } },
  _$a: { SceneUtil: { isCommonScene: false }, _yo: { ins: { intoSce: [2171], isInMission: true } } },
};

const MOVER = Symbol('mover'), COMBAT = Symbol('combat');
const actorPos = { x: 100, y: 0 }; // 100 from the mob: far inside the 305 ring
const moves = [];
let stops = 0, running = false;
const mover = {
  moveTo: (x, y) => { moves.push({ x, y, at: now }); running = true; },
  running: () => running,
  stop: () => { stops++; running = false; },
};
const mob = {
  isValid: true,
  property: { get: k => ({ position: { x: 0, y: 0 }, hp: [50, 100], type: 1, occ: 999 })[k] },
};
const combat = { target: mob }; // no setTarget: retarget ladder stays out
const role = {
  property: { get: k => (k === 'position' ? actorPos : k === 'hp' ? [100, 100] : undefined) },
  getComponent: t => (t === MOVER ? mover : t === COMBAT ? combat : null),
};
globalThis._d = { _Yct: { _zet: MOVER, _Het: COMBAT } };
globalThis._C = { _Mn: { _Cn: { currentID: 2171 } }, _Ba: { instance: { getRole: () => role, getRoles: () => ({}) } } };

globalThis.KVPV_SINGULARITY = 0; // keeper logic under test; singularity native-move is default-on
test('wave-mob off-band timer matures across 250ms ticks and path is not cancelled', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/09-range-keeper310.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_RANGE_KEEP310;
  const tick = ms => { now += ms; api.tick(); return api.status(); };

  // t+0/250/500: off-band, gate not yet mature, timer must keep counting.
  let st = tick(0);
  assert.equal(st.reason, 'wave_mob_too_close_waiting_recovery');
  st = tick(250);
  assert.equal(st.reason, 'wave_mob_too_close_waiting_recovery');
  assert.equal(st.moveDiag.offBandMs, 250, 'offBandSince not reset by the poll');
  st = tick(250);
  assert.equal(st.moveDiag.offBandMs, 500);
  assert.equal(moves.length, 0, 'no waypoint before the 700ms gate');
  assert.equal(stops, 0);

  // t+750: gate matured -> exact 305 waypoint, ring recovery armed.
  st = tick(250);
  assert.equal(moves.length, 1, 'waypoint fires once the timer matures');
  assert.deepEqual({ x: moves[0].x, y: moves[0].y }, { x: 305, y: 0 });
  assert.equal(st.reason, 'ring_self_recovery_too_close');
  assert.ok(ringArmed >= 1);
  assert.equal(running, true);

  // Actor has not arrived yet: later polls must not stop the issued path
  // (old code stopOwnPath()ed it on the very next tick).
  st = tick(250);
  assert.equal(st.reason, 'wave_mob_too_close_waiting_recovery');
  st = tick(250);
  assert.equal(stops, 0, 'own fallback path never cancelled while waiting');
  assert.equal(running, true);
  assert.equal(moves.length, 1, 'minMoveMs throttle still respected');

  // Move-once latch spacing: no re-issue before minMoveMs 3000.
  st = tick(500);
  assert.equal(moves.length, 1, 'no re-move inside 3000ms latch spacing');
  st = tick(2000);
  assert.equal(moves.length, 2);
  assert.equal(stops, 1);

  // On-band wave mob: plain waiting again, timer cleared.
  actorPos.x = 305;
  st = tick(250);
  assert.equal(st.reason, 'waiting_native_target_or_mover');
  assert.equal(st.moveDiag.offBandMs, 0);
  Date.now = realNow;
});
