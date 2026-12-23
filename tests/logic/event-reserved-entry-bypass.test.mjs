/* Reserved entry owners (75 boat / 71 kiem-khieu): with 62 holding the
 * event, a busy daily job label must not block entry (quiz precedent
 * round 28) — the reservation already made daily yield.
 *   node --test tests/logic/event-reserved-entry-bypass.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const MAIN = '11111', ALT = '22222';
let seq = 0;
const RealDate = Date;
let nowMs = 0;
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [nowMs])); }
  static now() { return nowMs; }
}
globalThis.window = globalThis;
globalThis.__KVPV_UNIVERSAL_HALTED = false;
let timeouts = [];
globalThis.setTimeout = (fn, ms) => { timeouts.push({ fn, ms }); return timeouts.length; };
globalThis.clearTimeout = () => {};

function setup({ actor, vnHour, vnMinute, config = {}, boat = {}, party = {}, rpc = {}, boatRpc = {} }) {
  // 2026-12-14 VN = UTC+7
  nowMs = RealDate.UTC(2026, 11, 14, vnHour - 7, vnMinute, 0);
  globalThis.Date = FakeDate;
  timeouts = [];
  globalThis.__KVPV_OWN_ACTOR_ID = actor;
  globalThis.KVPV = {};
  globalThis.KVPV_DRAGON_BOAT_AUTO = undefined;
  globalThis.KVPV_DESKTOP_CONTROL = undefined;
  globalThis.KVPV_DAILY = {
    config: { tinhThanMainId: MAIN, tinhThanCloneId: ALT, ...config },
    quickState: () => ({ running: true, job: 'rảnh' }),
  };
  const calls = { create: [], invite: [], enter: [], join: [], cheer: [] };
  globalThis._Ba = {
    _rJ: { _O$: { ins: { actorId: actor } } },
    _htt: {
      _stt: { inst: { isopen: true, isHave: false, myRanking: 0, getEnterCD: () => 0, ...boat } },
      _z0n: { inst: { DragonBoatCheer: (...a) => calls.cheer.push(a), ...boatRpc } },
    },
    _cm: {
      TeamTypeToFuncId: { 4: 4404 },
      _q3t: { ins: {
        getHasTeams: () => false, getHasTeamByType: () => false,
        getTeamAllMembers: () => [[actor]], getAskLs: () => [],
        roomId: 777, roomMapId: 2641, mapLve: 1, isLeader: true, ...party,
      } },
      _u3t: { ins: {
        creSerAreRoom: a => calls.create.push(a),
        inviUserSARoom: a => calls.invite.push(a),
        sendInviteChatInfo: a => calls.enter.push(a),
        agrInviUSARoom: a => calls.join.push(a),
        ...rpc,
      } },
    },
    _$a: { _yo: { ins: { intoSce: [1], isInMission: false } },
           SceneUtil: { isCommonScene: true } },
  };
  globalThis._C = { _Mn: { _Cn: { currentID: 1 } } };
  return calls;
}
const load = async () => {
  const mod = await import(pathToFileURL(
    path.join(ROOT, 'esm/modules/75-dragon-boat-auto.mjs')).href + '?v=' + (++seq));
  mod.initialize();
  return globalThis.KVPV_DRAGON_BOAT_AUTO;
};
const advance = ms => { nowMs += ms; };

test('boat entry proceeds under 62 hold despite busy daily label', async () => {
  const calls = setup({ actor: MAIN, vnHour: 15, vnMinute: 5 });
  globalThis.KVPV_DAILY.quickState = () => ({ running: true, job: 'train' });
  globalThis.KVPV_EVENT_PRIORITY = { hold: () => ({ key: 'dua_thuyen', phase: 'opening' }) };
  const api = await load();
  assert.equal(calls.create.length, 1, api.status().reason);
  api.stop();
  const kiem = fs.readFileSync(path.join(ROOT, 'esm/modules/71-kiem-khieu.mjs'), 'utf8');
  assert.match(kiem, /kiem_khieu_quan_hung/, '71 bypasses job label under its hold');
  globalThis.Date = RealDate;
});
