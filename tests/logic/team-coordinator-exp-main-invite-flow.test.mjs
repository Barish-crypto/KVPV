/* Abigail EXP flow: main creates room first, then invites clone; clone
 * only accepts main's native invitation and never applies via room list.
 *   node --test tests/logic/team-coordinator-exp-main-invite-flow.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../esm/modules/46-team-coordinator.mjs', import.meta.url), 'utf8');
test('EXP source order is create room before invite, clone invite-only', () => {
  assert.ok(src.indexOf("sendRetry(s.key+'/create','creSerAreRoom'") < src.indexOf("sendRetry(s.key+'/invite/'+rid+'/'+id,'inviUserSARoom'"));
  assert.match(src, /clone_waiting_main_invitation/);
  assert.doesNotMatch(src, /applySerAreRoom|getRoomList/);
  assert.match(src, /sendRetry\(joinKey,'agrInviUSARoom'/);
});

globalThis.window = globalThis;
globalThis.BroadcastChannel = class { postMessage() {} close() {} };
globalThis.__KVPV_OWN_ACTOR_ID = '22222';
let inbox = [];
const calls = [];
globalThis.KVPV_TEAM_COORDINATOR = {
  _handoff: () => ({
    actor: '22222',
    session: { leader: '11111', ids: ['11111', '22222'], type: 2, map: 2091,
      tier: 1, key: '2026-12-21/2/11111,22222/1', createdAt: Date.now(),
      abortSent: false, matching: false },
    boatSession: null, locks: [], seenBattle: false, joinedRoom: null,
    expFailUntil: 0,
  }),
  stop() {},
};
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '22222', isDead: false, bornLev: 100 } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: {
    TeamTypeToFuncId: { 1: 400, 2: 43, 4: 582 },
    _q3t: { ins: {
      getHasTeams: () => false, getHasTeamByType: () => false,
      getTeamAllMembers: () => [], getAskLs: () => inbox,
      roomList: [[0, 999, 2, 0, 1, 1, 0, 0, 0, '11111']],
      roomId: null, roomMapId: 0, isLeader: false, mapLve: 1,
    } },
    _u3t: { ins: {
      creSerAreRoom: a => calls.push(['create', a]),
      inviUserSARoom: a => calls.push(['invite', a]),
      agrInviUSARoom: a => calls.push(['accept', a]),
      applySerAreRoom: a => calls.push(['apply', a]),
      getRoomList: a => calls.push(['roomList', a]),
      exitSerAreRoom() {}, getApplyList() {},
    } },
    _vJ: { ins: { remainTimes: 1 } },
  },
  _qo: { _Ro: { ins: { fight: 900 } } },
  _htt: { _stt: { inst: { isopen: false, isHave: false } } },
};
globalThis.KVPV = { core: { scene: { status: () => ({}), statusLite: () => ({}) } } };
globalThis.KVPV_DAILY = {
  config: { tinhThanMainId: '11111', tinhThanCloneId: '22222' },
  quickState: () => ({ job: 'rảnh' }),
  vnTime: () => ({ ldTeam: false }),
};
globalThis.KVPV_DAILY_CLOCK = { key: () => '2026-12-21' };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_BOSS_TEAM = { priority: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_RED_DOT = { isActive: () => true };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/46-team-coordinator.mjs');
initialize();
const team = globalThis.KVPV_TEAM_COORDINATOR;

test('clone waits for main invitation, then accepts only that invitation', () => {
  team.receive([{ actor: '11111', power: 1000, at: Date.now(), role: 'main',
    idle: true, idleReason: 'idle', quotas: [[2, 1]],
    session: team.status().session, boatSession: null }]);
  team.sync();
  assert.equal(team.status().reason, 'clone_waiting_main_invitation');
  assert.deepEqual(calls, [], 'clone must not create/apply/list rooms');

  inbox = [[0, 2, 777, 0, 1, '11111']];
  team.sync();
  assert.deepEqual(calls, [['accept', [2, 777, 1]]]);
  assert.equal(team.status().reason, 'waiting_join_ack');
});
