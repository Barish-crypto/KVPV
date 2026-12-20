/* Lane 18 PvP round 29: 71 keepOutSize is a toggle setting (client
 * checkbox cbKeep -> reqKeepOutSize(1/0)), not a reward. A swallowed
 * ACK used to lose the whole day via the once key; now retries every
 * 20min while server still reports false, stops when true.
 *   node --test tests/logic/pvp-lane18-round29.test.mjs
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
globalThis.localStorage = { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = v; } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: true, job: 'rảnh' }) };
globalThis.KVPV_DAILY_CLOCK = { key: () => '2026-12-20' };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis.KVPV = { core: { scene: { acquire: () => true, renew() {}, release() {}, statusLite: () => null } } };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._Sa = { get svrTime() { return now; } };
globalThis._ft = {
  _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 1] } },
  _UAh: { ins: { getRewardCfgByType: () => [] } },
};
const sends = [];
const model = {
  enterInfo: [0, 5, 0, []], stageStat: 1, isChampion: true,
  keepOutSize: false, matchCd: 0,
  getSceneState1: () => [0, 0, 2, 0, now + 3600000, 0, 0, true],
  reqInfo() {},
};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true }, _yo: { ins: { isInMission: false } } },
  _cm: { _q3t: { ins: { getHasTeams: () => false } } },
  _T_t: { _k_t: { ins: model },
    _O3n: { ins: { reqHurtReward() {}, reqKeepOutSize: v => sends.push(v) } } },
};

test('keep-champion toggle retries swallowed ACK every 20min', async () => {
  const mod = await import('../../esm/modules/71-kiem-khieu.mjs');
  mod.initialize();
  const kk = globalThis.KVPV_KIEM_KHIEU;
  assert.deepEqual(sends, [1], 'toggle sent once');
  kk.sync();
  assert.deepEqual(sends, [1], 'no spam inside 20min');
  now += 21 * 60000; kk.sync();
  assert.deepEqual(sends, [1, 1], 'retries while server still false');
  model.keepOutSize = true;
  now += 21 * 60000; kk.sync();
  assert.deepEqual(sends, [1, 1], 'stops once server confirms true');
  kk.stop();
});
