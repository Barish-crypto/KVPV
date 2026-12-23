/* Keeper bossless-wave hole (Abigail live 2026-12-20 20:02: Thien Quan
 * #2998, ring 305, distance 0 despite the wave-mob off-band timer fix).
 * A bossless TQ wave (stageBossMatches false) suspends standStill in
 * 00-skill-pacing, and the wave-mob fallback gated on farStandStill, so
 * it fell through to waiting_native_target_or_mover and reset the
 * off-band timer every poll: actor parked on the mob at distance 0.
 * Pin: standStill false + wave mob at distance 0 -> exact 305 waypoint.
 *   node --test tests/logic/keeper310-bossless-wave-mob.test.mjs
 */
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
  status: () => ({ inside: true, kind: 'THIEN_QUAN', effectiveKind: 'THIEN_QUAN', current: 2998, floor: 1, type: 35, stageBossMatches: false }),
  eligible: () => false, // wave mob, not the eligible boss
};
globalThis.KVPV_FAR_STANDOFF = { goalFor: () => 305 };
globalThis.KVPV_MOVE_ATTACK = {
  standStill: () => false, // bossless wave suspends standStill
  centerTap: () => null,
  ringRecovery: () => false,
  beginRingRecovery: () => {},
  owning: () => false,
  statusLite: () => ({ owner: true }),
  owner: () => {},
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: ACTOR, isDead: false, selectTar: () => {} } } },
  _$a: { SceneUtil: { isCommonScene: false }, _yo: { ins: { intoSce: [2998], isInMission: true } } },
};

const MOVER = Symbol('mover'), COMBAT = Symbol('combat');
const actorPos = { x: 0, y: 0 }; // standing on the mob: distance 0
const moves = [];
let running = false;
const mover = {
  moveTo: (x, y) => { moves.push({ x, y, at: now }); running = true; },
  running: () => running,
  stop: () => { running = false; },
};
const mob = {
  isValid: true,
  property: { get: k => ({ position: { x: 0, y: 0 }, hp: [50, 100], type: 1, occ: 999 })[k] },
};
const combat = { target: mob };
const role = {
  property: { get: k => (k === 'position' ? actorPos : k === 'hp' ? [100, 100] : undefined) },
  getComponent: t => (t === MOVER ? mover : t === COMBAT ? combat : null),
};
globalThis._d = { _Yct: { _zet: MOVER, _Het: COMBAT } };
globalThis._C = { _Mn: { _Cn: { currentID: 2998 } }, _Ba: { instance: { getRole: () => role, getRoles: () => ({}) } } };

globalThis.KVPV_SINGULARITY = 0; // keeper logic under test; singularity native-move is default-on
test('bossless wave mob at distance 0: keeper backs off to exactly 305', async () => {
  const mod = await import(pathToFileURL(path.join(ROOT, 'esm/modules/09-range-keeper310.mjs')).href);
  mod.initialize();
  const api = globalThis.KVPV_RANGE_KEEP310;
  const tick = ms => { now += ms; api.tick(); return api.status(); };

  let st = tick(0);
  assert.equal(st.distance, 0);
  assert.equal(st.reason, 'wave_mob_too_close_waiting_recovery',
    'fallback engages without standStill, timer armed');
  st = tick(250);
  assert.equal(st.moveDiag.offBandMs, 250, 'timer not reset by the poll');
  st = tick(500);
  assert.equal(moves.length, 1, 'waypoint fires once the 700ms gate matures');
  assert.equal(Math.hypot(moves[0].x, moves[0].y), 305, 'exact 305 from mob core');
  assert.equal(st.reason, 'ring_self_recovery_too_close');
  Date.now = realNow;
});
