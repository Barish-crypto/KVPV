/* Team coordinator (46) round 28, measurable evolution: send() locks
 * accumulated forever (day keys, room ids) in a long-lived tab and
 * travelled in handoff. Locks now prune oldest past 256.
 * Lock entries: unbounded -> <=256.
 *   node --test tests/logic/team-coordinator-locks-prune.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.BroadcastChannel = undefined;
globalThis.__KVPV_OWN_ACTOR_ID = '11111';
globalThis.KVPV_TEAM_COORDINATOR = {
  _handoff: () => ({ actor: '11111', session: null, boatSession: null,
    locks: Array.from({ length: 400 }, (_, i) => 'old/' + i),
    seenBattle: false, joinedRoom: null, expFailUntil: 0 }),
  stop() {},
};
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '11111', isDead: false, bornLev: 100 } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: { TeamTypeToFuncId: { 1: 400, 2: 43, 4: 582 },
    _q3t: { ins: { getHasTeams: () => false, getHasTeamByType: () => false,
      getTeamAllMembers: () => [], getAskLs: () => null } },
    _u3t: { ins: {} }, _vJ: { ins: { remainTimes: 1 } } },
  _qo: { _Ro: { ins: { fight: 1000 } } },
  _htt: { _stt: { inst: { isopen: false, isHave: false } } },
};
globalThis.KVPV = { core: { scene: { status: () => ({}), statusLite: () => ({}) } } };
globalThis.KVPV_DAILY = { config: { tinhThanMainId: '11111', tinhThanCloneId: '22222' },
  quickState: () => ({ job: 'rảnh' }), vnTime: () => ({ ldTeam: false }) };
globalThis.KVPV_DAILY_CLOCK = { key: () => '2026-12-20' };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_BOSS_TEAM = { priority: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_RED_DOT = { isActive: () => false };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };

const { initialize } = await import('../../esm/modules/46-team-coordinator.mjs');
initialize();
const team = globalThis.KVPV_TEAM_COORDINATOR;
assert.ok(team);

test('carried locks prune to bounded size on init', () => {
  const locks = team._handoff().locks;
  assert.ok(locks.length <= 256, 'locks bounded, got ' + locks.length);
  assert.ok(!locks.includes('old/0'), 'oldest pruned first');
});
