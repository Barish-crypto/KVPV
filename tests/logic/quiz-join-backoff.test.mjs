/* Quiz autoJoin backoff (60): a server refusing entry must not receive
 * rqEtScene every 20s for the whole window; retry spacing doubles to a
 * 5min cap and attempts reset once inside.
 *   node --test tests/logic/quiz-join-backoff.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
let now = Date.UTC(2026, 11, 20, 5, 0, 0);
const RealDate = Date;
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;
let entries = 0, inside = false;
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _$a: { SceneUtil: { isCommonScene: true } },
  _sst: { _ist: { inst: { getCpSceneStateByType: () => [0, 0, 2] } },
    _Cht: { inst: { checkEnterScene: () => true, rqEtScene: () => entries++ } } },
  _vlt: { _llt: { ins: { getCopyInfo: () => [2, 0, 'Câu?', ['A', 'B'], null, 999],
    getSyncChat: () => false, choiceAnswer() {} } } },
};
globalThis._C = { _Mn: { _Cn: { get currentID() { return inside ? 6901 : 100; } } } };
globalThis._ft = { _po: { ins: { getCfgById: id => [0, 0, 0, 0, 0, 0, 0, id === 6901 ? 69 : 1] } } };
globalThis._Sa = { svrTime: now, notify: { on() {}, off() {} } };
globalThis.KVPV_DAILY = { quickState: () => ({ job: 'daily' }), config: {} };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => ({ key: 'tam_tien', phase: 'opening' }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.localStorage = { getItem: () => null };

const { initialize } = await import('../../esm/modules/60-quiz-auto.mjs');
initialize();
const quiz = globalThis.KVPV_QUIZ_AUTO;

test('entry retry spacing doubles, capped, resets inside', () => {
  quiz.sync(); assert.equal(entries, 1);
  now += 20000; quiz.sync(); assert.equal(entries, 1, 'second wait is 40s');
  now += 20000; quiz.sync(); assert.equal(entries, 2);
  now += 40000; quiz.sync(); assert.equal(entries, 2, 'third wait is 80s');
  now += 40000; quiz.sync(); assert.equal(entries, 3);
  assert.equal(quiz.status().joinAttempts, 3);
  inside = true; quiz.sync();
  assert.equal(quiz.status().joinAttempts, 0, 'reset once inside');
});
