/* Quiz entry ignored a hold for another big event; overlapping windows
 * could steal the stage from the reserved event.
 *   node --test tests/logic/quiz-event-hold.test.mjs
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
globalThis.KVPV_DAILY = { quickState: () => ({ job: 'rảnh' }), config: {} };
globalThis.KVPV_EVENT_PRIORITY = { hold: () => ({ key: 'tien_ma', phase: 'opening' }) };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.localStorage = { getItem: () => null };

const { initialize } = await import('../../esm/modules/60-quiz-auto.mjs');
initialize();
const quiz = globalThis.KVPV_QUIZ_AUTO;

test('quiz does not enter during another event hold', () => {
  quiz.sync();
  assert.equal(entries, 0);
  assert.equal(quiz.status().reason, 'waiting_event_hold');
});
