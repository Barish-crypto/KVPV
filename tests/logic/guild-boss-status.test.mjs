/* Guild boss (48) round 32, new client knowledge: FightTeam boss layer
 * rewards live in model._Gra rows [idx,state] via getStateByIdx(idx)
 * (1=claimable, 2=claimed), idx list from _ft._uph.ins.getAllAwdIdx(),
 * claimed with getWarBondBossReward([1,idx]) (TMbf). No module claimed
 * them. Bounded claim: one per tick, retry 60s, max 3 sends per idx.
 * Missed free rewards: all -> claimed.
 *   node --test tests/logic/guild-boss-warbond-reward.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 3, 0, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const claims = [];
const svr = () => Math.floor(now / 1000);
const states = { 5: 1, 10: 2 };
const model = { inspireEndTime: 0, leftFightTm: 1, resetEndTm: 123456, c_isAutoIn: true, curTeamPassLayer: 12,
  c_isAutoIn: false, mvpObjId: '99999', getStateByIdx: (i) => states[i] ?? 0 };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _a1: { _Rvn: { ins: model },
    _h1: { inst: { hasFightTeam: () => true, getMyFightTeamId: () => '777' } },
    _qvn: { inst: { getFTBossInfo() {},
      getWarBondBossReward: (a) => claims.push(a) } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _Co: { _Mo: { ins: { auto: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } }, _u3t: { ins: {} } },
  _sst: { _Cht: { inst: { rqEtScene() {} } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._ft = { _uph: { ins: { getMaxLayer: () => 20, getAllAwdIdx: () => [5, 10] } } };
globalThis._Sa = { svrTime: svr(), notify: { on() {}, off() {} } };
globalThis.KVPV = { core: { scene: { acquire: () => true, renew() {}, release() {},
  status: () => ({}) } } };
globalThis.KVPV_ENTRY_POLICY = { manual: false };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => false };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV_MODE = { statusLite: () => ({ autoMaintain: false }), stop() {}, armTianQuan() {} };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} }, diagnostics: { record() {} } };

const { initialize } = await import('../../esm/modules/48-guild-boss.mjs');
initialize();
const guild = globalThis.KVPV_GUILD_BOSS;
assert.ok(guild);

const boss = globalThis.KVPV_GUILD_BOSS;
assert.ok(boss);
test('status exposes fight-team boss summary', () => {
  const b = boss.status().boss;
  assert.ok(b, 'boss summary present');
  assert.equal(b.leftFightTm, 1);
  assert.equal(b.warbondClaimable, 1);
  assert.equal(b.hasFightTeam, true);
  assert.equal(b.fightTeamId, '777');
  assert.equal(b.resetEndTm, 123456);
  assert.equal(b.nativeAutoIn, false);
  assert.equal(b.mvpObjId, '99999');
});
