/* Offline: 75-dragon-boat-auto (Đua Thuyền Rồng 15:00-15:30 VN).
 * Main creates room, invites alt, bounded wait, solo fallback; main NEVER
 * cheers. Alt auto-joins main's invite and is the only trợ-lực spender,
 * capped by count and KNB/day (client-verified cost 200/cheer default).
 *   node --test tests/logic/dragon-boat.test.mjs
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

test('window: sleeps outside 15:00-15:30, wakes at 15:00, fast poll inside', async () => {
  setup({ actor: MAIN, vnHour: 14, vnMinute: 0 });
  let api = await load();
  assert.equal(api.status().reason, 'outside_1500_1530');
  assert.ok(api.status().nextDelayMs <= 30000);
  api.stop();
  setup({ actor: MAIN, vnHour: 14, vnMinute: 59 });
  api = await load();
  assert.ok(api.status().nextDelayMs <= 60000, 'wake at window start');
  api.stop();
  setup({ actor: MAIN, vnHour: 15, vnMinute: 5 });
  api = await load();
  assert.equal(api.status().nextDelayMs, 250);
  api.stop();
  globalThis.Date = RealDate;
});

test('main: creates room, invites alt, waits, solo fallback after timeout, never cheers', async () => {
  const calls = setup({ actor: MAIN, vnHour: 15, vnMinute: 1 });
  const api = await load(); // tick: create
  assert.equal(calls.create.length, 1);
  assert.deepEqual(calls.create[0].slice(0, 3), [4, 'DRAGON BOAT', 2641]);
  // room ack
  globalThis._Ba._cm._q3t.ins.getHasTeams = () => true;
  globalThis._Ba._cm._q3t.ins.getHasTeamByType = () => true;
  api.tick(); // invite alt + wait
  assert.equal(calls.invite.length, 1);
  assert.deepEqual(calls.invite[0], [4, 1, [Number(ALT)]]);
  assert.equal(api.status().reason, 'waiting_alt_join');
  assert.equal(calls.enter.length, 0);
  advance(91000); // past joinWaitMs
  api.tick(); // solo fallback entry
  assert.equal(calls.enter.length, 1);
  assert.deepEqual(calls.enter[0], [4, 777, 2641, -1, 0, 0]);
  // racing: main must never cheer even over time
  advance(30000); api.tick(); advance(30000); api.tick();
  assert.equal(calls.cheer.length, 0);
  assert.equal(api.status().allowKNB, false);
  assert.equal(api.status().premiumCheer, 'disabled');
  api.stop(); globalThis.Date = RealDate;
});

test('main: alt present in room -> starts immediately without waiting', async () => {
  const calls = setup({ actor: MAIN, vnHour: 15, vnMinute: 2, party: {
    getHasTeams: () => true, getHasTeamByType: () => true,
    getTeamAllMembers: () => [[MAIN], [ALT]],
  } });
  const api = await load();
  assert.equal(calls.enter.length, 1);
  assert.equal(calls.invite.length, 0);
  api.stop(); globalThis.Date = RealDate;
});

test('alt: auto-joins only main invite, cheers during race within caps', async () => {
  const calls = setup({ actor: ALT, vnHour: 15, vnMinute: 1, config: {
      dragonBoatAltCheerCapKnb: 300, dragonBoatCheerCostKnb: 100,
      dragonBoatAltCheerMaxCount: 20 },
    party: { isLeader: false,
      getAskLs: () => [[0, 4, 999, 0, 1, MAIN]] } });
  const api = await load(); // accept invite
  assert.deepEqual(calls.join, [[4, 999, 1]]);
  assert.equal(calls.create.length, 0, 'alt never creates');
  assert.equal(calls.enter.length, 0, 'alt never starts');
  // in room, race started by main
  const p = globalThis._Ba._cm._q3t.ins;
  p.getHasTeams = () => true; p.getHasTeamByType = () => true;
  globalThis._Ba._htt._stt.inst.isHave = true;
  globalThis._Ba._$a._yo.ins.isInMission = true;
  globalThis._Ba._$a.SceneUtil.isCommonScene = false;
  api.tick(); // -> racing
  for (let i = 0; i < 6; i++) { advance(5100); api.tick(); }
  assert.equal(calls.cheer.length, 3, 'KNB cap 300 / cost 100 = 3 cheers');
  assert.equal(api.status().altCheer.spentKnbEst, 300);
  assert.equal(api.status().premiumCheer, 'alt_capped');
  api.stop(); globalThis.Date = RealDate;
});

test('alt: ignores invite from stranger; count cap binds when cost set 0', async () => {
  let calls = setup({ actor: ALT, vnHour: 15, vnMinute: 1, party: {
    isLeader: false, getAskLs: () => [[0, 4, 999, 0, 1, '33333']] } });
  let api = await load();
  assert.equal(calls.join.length, 0);
  assert.equal(api.status().reason, 'alt_waiting_main_invite');
  api.stop();

  calls = setup({ actor: ALT, vnHour: 15, vnMinute: 3, config: {
      dragonBoatAltCheerMaxCount: 2, dragonBoatCheerCostKnb: 0 },
    party: { isLeader: false, getHasTeams: () => true,
      getHasTeamByType: () => true },
    boat: { isHave: true } });
  globalThis._Ba._$a._yo.ins.isInMission = true;
  globalThis._Ba._$a.SceneUtil.isCommonScene = false;
  api = await load();
  for (let i = 0; i < 5; i++) { advance(5100); api.tick(); }
  assert.equal(calls.cheer.length, 2, 'count cap binds');
  assert.equal(api.status().altCheer.costUnknown, true);
  api.stop(); globalThis.Date = RealDate;
});

test('guards: already entered today does nothing; no Tam Gioi/support RPC in source', async () => {
  const calls = setup({ actor: MAIN, vnHour: 15, vnMinute: 10,
    boat: { isHave: true } });
  const api = await load();
  assert.equal(api.status().reason, 'already_entered_today');
  assert.equal(calls.create.length + calls.enter.length + calls.cheer.length, 0);
  api.stop(); globalThis.Date = RealDate;
  const src = fs.readFileSync(path.join(ROOT,
    'esm/modules/75-dragon-boat-auto.mjs'), 'utf8');
  assert.equal((src.match(/DragonBoatCheer\(/g) || []).length, 1,
    'exactly one cheer call site (alt, capped)');
  const code=src.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
  assert.ok(!/Tam Giới|hỗ trợ/.test(code), 'no Tam Gioi/support call in code');
});

test('alt: default cost 200 (client) -> 2000 KNB cap = 10 cheers, cadence >=5s', async () => {
  const calls = setup({ actor: ALT, vnHour: 15, vnMinute: 3, party: {
      isLeader: false, getHasTeams: () => true, getHasTeamByType: () => true },
    boat: { isHave: true } });
  globalThis._Ba._$a._yo.ins.isInMission = true;
  globalThis._Ba._$a.SceneUtil.isCommonScene = false;
  const api = await load();
  assert.equal(api.status().altCheer.costKnb, 200);
  assert.equal(api.status().altCheer.costUnknown, false);
  assert.equal(api.status().altCheer.cheerEveryMs, 5000);
  // 2s cadence would waste stacking (5s buff, 15s cap): no second cheer yet.
  const afterFirst = calls.cheer.length;
  advance(2000); api.tick();
  assert.equal(calls.cheer.length, afterFirst, 'no cheer inside 5s cadence');
  for (let i = 0; i < 30; i++) { advance(5000); api.tick(); }
  assert.equal(calls.cheer.length, 10, '2000 KNB / 200 = 10 cheers hard cap');
  assert.equal(api.status().altCheer.spentKnbEst, 2000);
  api.stop(); globalThis.Date = RealDate;
});

test('main in room: pre-entry gates flipping after create do not strand challenge', async () => {
  const calls = setup({ actor: MAIN, vnHour: 15, vnMinute: 2, party: {
    getHasTeams: () => true, getHasTeamByType: () => true,
    getTeamAllMembers: () => [[MAIN], [ALT]],
  } });
  // Lobby flips scene non-common, daily picks up a job, user-UI panel lock
  // arms, another event takes the hold: all after the room already exists.
  globalThis._Ba._$a.SceneUtil.isCommonScene = false;
  globalThis.KVPV_DAILY.quickState = () => ({ running: true, job: 'train' });
  globalThis.__KVPV_USER_UI_UNTIL = nowMs + 600000;
  globalThis.KVPV_EVENT_PRIORITY = { hold: () => ({ key: 'tien_ma' }) };
  const api = await load();
  assert.equal(calls.enter.length, 1, 'challenge fires from inside the room');
  assert.deepEqual(calls.enter[0], [4, 777, 2641, -1, 0, 0]);
  api.stop();
  globalThis.__KVPV_USER_UI_UNTIL = 0;
  globalThis.KVPV_EVENT_PRIORITY = undefined;
  globalThis.Date = RealDate;
});

test('main: swallowed challenge ACK re-sends bounded, then slow retry', async () => {
  const calls = setup({ actor: MAIN, vnHour: 15, vnMinute: 2, party: {
    getHasTeams: () => true, getHasTeamByType: () => true,
    getTeamAllMembers: () => [[MAIN], [ALT]],
  } });
  const api = await load(); // first challenge, phase racing, no ACK state
  assert.equal(calls.enter.length, 1);
  advance(5000); api.tick();
  assert.equal(calls.enter.length, 1, 'no resend inside enterRetryMs');
  advance(11000); api.tick();
  assert.equal(calls.enter.length, 2, 'bounded re-challenge after 15s no ACK');
  advance(16000); api.tick();
  assert.equal(calls.enter.length, 3);
  advance(16000); api.tick();
  assert.equal(calls.enter.length, 3, 'enterMax binds');
  assert.equal(api.status().reason, 'entry_retry_slow');
  advance(60000); api.tick();
  assert.equal(calls.enter.length, 4, 'slow retry reopens');
  api.stop(); globalThis.Date = RealDate;
});
