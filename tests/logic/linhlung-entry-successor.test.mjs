/* Successor entry Linh Lung (manual-only, fail-closed).
 * 04-engine/LINHLUNG922 is gone and the clone is shallow, so rqEtScene
 * arg2 for Linh Lung has no evidence yet: the press must stay blocked
 * with linh_lung_entry_arg_unverified while every evidenced gate
 * (floor=finishLevel+1, scene=cfg[0], power vs cfg[6]) runs for real.
 *   node --test tests/logic/linhlung-entry-successor.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.window = globalThis;
const timers = [];
globalThis.KVPV_V1 = { timers: {
  setInterval: (fn) => { timers.push(fn); return timers.length; },
  clearInterval: () => {},
} };
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
globalThis.__KVPV_OWN_ACTOR_ID = '12345';
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let kinds = ['LINH_LUNG'];
let gateAllow = true;
globalThis.KVPV_CONTEXT_BRAIN = {
  manualFarStatus: () => ({ kinds }),
  farRingGate: () => gateAllow
    ? { allow: true, reason: 'manual_overlay_linh_lung' }
    : { allow: false, reason: 'manual_overlay_wait_exit' },
};
let scope = { inside: false, kind: null, current: 1, floor: null };
globalThis.KVPV_FAR_SCOPE = { status: () => scope };
let armed = 0;
globalThis.KVPV_MODE = { armTianQuan: () => { armed++; }, syncMap: () => {} };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => null };
let popupBlocking = false;
globalThis.KVPV_CONFIRM_POPUPS = { statusLite: () => ({
  skipped: popupBlocking ? ['1:potential_currency_cost'] : [],
  planner: { blocking: popupBlocking },
}) };
const presses = [];
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
  _$a: { _yo: { ins: { isInMission: false, intoSce: [1], monsters: {} } } },
  _tQ: { _$Y: { ins: { finishLevel: 9 } } },
  _qo: { _Ro: { ins: { fight: 400000000000 } } },
  _sst: { _Cht: { inst: { rqEtScene: (...a) => presses.push(a) } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 1 } } };
// cfg[0]=tower scene for floor, cfg[6]=recommended power (fossil pins).
globalThis._ft = { _u$: { ins: {
  maxLv: 100,
  getCfgByLv: (f) => (f === 10 ? [9220, 0, 0, 0, 0, 0, 299045000000] : null),
} } };
delete globalThis.KVPV_LINHLUNG922;
delete globalThis.KVPV_LINHLUNG_TH;
const mod = await import('../../esm/modules/17-linh-lung-th.mjs');
mod.initialize();
const th = globalThis.KVPV_LINHLUNG_TH;
const press = () => th.start({ force: true, manualOverlay: true });

test('manual press runs evidenced gates, press fail-closed on unverified arg', () => {
  const st = press();
  assert.equal(st.enabled, true);
  assert.equal(st.entry.floor, 10, 'floor = finishLevel+1');
  assert.equal(st.entry.scene, 9220, 'scene = cfg[0]');
  assert.equal(st.entry.argVerified, false);
  assert.equal(st.entry.allowKNB, false);
  assert.equal(st.reason, 'linh_lung_entry_arg_unverified');
  assert.equal(presses.length, 0, 'no rqEtScene press without arg evidence');
  assert.ok(armed >= 1);
  // Bấm lại không nhân đôi entry.
  const again = press();
  assert.equal(again.reason, 'linh_lung_entry_arg_unverified');
  assert.equal(presses.length, 0);
  assert.equal(again.entry.pendingFloor, null);
});

test('no manual session: no entry attempt at all', () => {
  kinds = [];
  const st = th.start({});
  assert.equal(st.enabled, false);
  assert.equal(st.autoArmBlocked, 'manual_overlay_required');
  assert.equal(presses.length, 0);
  kinds = ['LINH_LUNG'];
});

test('far-ring gate wait-exit blocks entry with its reason', () => {
  gateAllow = false;
  const st = press();
  assert.equal(st.reason, 'manual_overlay_wait_exit');
  assert.equal(presses.length, 0);
  gateAllow = true;
});

test('paid/unverified popup stops entry for manual handling', () => {
  popupBlocking = true;
  const st = press();
  assert.equal(st.reason, 'linh_lung_paid_popup_manual');
  assert.equal(presses.length, 0);
  popupBlocking = false;
});

test('power below cfg[6] recommended blocks entry (power gate)', () => {
  globalThis._Ba._qo._Ro.ins.fight = 90660000000;
  const st = press();
  assert.equal(st.reason, 'linh_lung_power_gate');
  assert.equal(st.power, 90660000000);
  assert.equal(st.recommended, 299045000000);
  assert.equal(presses.length, 0);
  globalThis._Ba._qo._Ro.ins.fight = 400000000000;
});

test('already inside: arms in-map, no entry press, ring goal untouched', () => {
  scope = { inside: true, kind: 'LINH_LUNG', current: 9220, floor: 10 };
  globalThis._C._Mn._Cn.currentID = 9220;
  const st = press();
  assert.equal(st.enabled, true);
  assert.equal(st.reason, 'linh_lung_inside');
  assert.equal(presses.length, 0);
  scope = { inside: false, kind: null, current: 1, floor: null };
  globalThis._C._Mn._Cn.currentID = 1;
  const src = readFileSync(new URL('../../esm/modules/17-linh-lung-th.mjs', import.meta.url), 'utf8');
  assert.match(src, /farStandoffGoal/, 'ring goal still from KVPV_FAR_STANDOFF.goalFor');
  assert.doesNotMatch(src, /KVPV_LINHLUNG922\s*=(?!=)/, 'provider name not republished');
  assert.match(src, /ENTRY_ARG_VERIFIED=false/, 'press gate pinned closed until live trace');
});

test('stop clears pending state and latches manual stop', () => {
  press();
  th.stop();
  const st = th.status();
  assert.equal(st.enabled, false);
  assert.equal(st.entry.pendingFloor, null);
  assert.equal(presses.length, 0);
});
