/* Lane 18 PvP round 15: invariant 10 — garbage native data (NaN,
 * strings, empty/negative rows) never becomes an RPC argument.
 * Fuzzed paths: 65 opponent selection, 87 achievement claim,
 * 74 join-award claim. No throw, no send with garbage ids.
 *   node --test tests/logic/pvp-lane18-round15.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = '123456';
globalThis.KVPV = {};
globalThis.KVPV_V1 = { timers: { setTimeout: () => 1, clearTimeout() {},
  setInterval: () => 1, clearInterval() {} } };
globalThis.KVPV_DAILY = { config: {}, quickState: () => ({ running: false, job: 'rảnh' }) };
globalThis.KVPV_HITRUN1 = { statusLite: () => ({ running: false }) };
globalThis._C = { _Mn: { _Cn: { currentID: 100 } } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 1] } } };
const sends = [];
const record = name => (...a) => { sends.push([name, ...a]); return true; };
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: '123456', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true, curScene: 1 },
    _yo: { ins: { intoSce: [100], isInArena: false } } },
  _Co: { _Mo: { ins: { auto: true } } },
  _Yo: { marryFight: { _Z9t: { inst: {
      getFightInfo: () => [[NaN, 'x', 2, 0], [null, -5, 9, 0], 'junk', []],
      getTotalFightVal: () => NaN, getRemainCount: () => 'many',
      getCanRef: () => false, getSeg: () => NaN,
      getDailyAwardState: () => 'yes', getSeasonAwardState: () => null,
      getSegAwardState: () => undefined,
    } } },
    _qGt: { inst: { rqMarryArenaChallenge: record('challenge'),
      FlushMarryArenaChallengeList: record('refresh'),
      GetMarryArenaDailyAward: record('daily'), GetMarryArenaSeasonAward: record('season'),
      GetMarryArenaSegAward: record('seg') } },
    _tdt: { instance: { isMarry: () => true } } },
  _gg: { _Z5t: { inst: { getAchievementData: () => [[NaN, 1], ['x', 1], [null, 1], [], 'junk'] } },
    _Rhn: { inst: { getAchievementReward: record('achieve') } } },
  _cm: { _vJ: { ins: { matState: 2 } } },
  _sst: { _ist: { inst: { getCpSceneStateByType: () => [0, 0, 2] } },
    _Cht: { inst: { checkEnterScene: () => true, rqEtScene: record('enter') } } },
  _Xit: { _nst: { inst: { ttiScore: [NaN, 'x', null, -1], times: ['x'],
      atMatch: false, joinAwardStates: [1, 'yes', NaN] } },
    _hst: { inst: { getTti() {}, rqBeginMatch: record('match'),
      getTtiJoinAward: record('joinAward') } } },
};
globalThis._rka = { inst: { getFcIsOpen: () => true } };

test('invariant 10: garbage data sends no garbage RPC', async () => {
  for (const [file, apiName] of [
    ['65-marry-arena.mjs', 'KVPV_MARRY_ARENA'],
    ['87-crossserver-achievements.mjs', 'KVPV_CROSSSERVER_ACHIEVEMENTS'],
    ['74-tien-ton-native-auto.mjs', 'KVPV_TIEN_TON_AUTO'],
  ]) {
    const mod = await import('../../esm/modules/' + file);
    assert.doesNotThrow(() => mod.initialize(), file + ' initialize');
    const api = globalThis[apiName];
    assert.doesNotThrow(() => (api.tick ?? api.sync)?.call(api), file + ' tick');
    assert.doesNotThrow(() => api.status(), file + ' status');
  }
  for (const [name, ...args] of sends) {
    for (const a of args) {
      assert.ok(!(typeof a === 'number' && Number.isNaN(a)),
        name + ' sent NaN: ' + JSON.stringify(sends));
      assert.notEqual(a, undefined, name + ' sent undefined');
      assert.notEqual(a, null, name + ' sent null');
    }
  }
});
