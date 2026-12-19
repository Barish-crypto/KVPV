/* Quiz re-select (60-quiz-auto): native model choiceAnswer only sets the
 * movement target + pending-send flag (client _llt.choiceAnswer /
 * sendChoiceAnswer); the TrBN RPC fires on arrival. Selecting once lost
 * the point when movement was blocked. Re-issue the known answer every
 * 2.5s while the answer phase is still open; never guess unknown ones.
 *   node --test tests/logic/quiz-reselect-movement.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

const RealDate = Date;
let now = RealDate.UTC(2026, 11, 20, 12, 0, 0);
class FakeDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [now])); }
  static now() { return now; }
}
globalThis.Date = FakeDate;

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const choices = [];
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _vlt: { _llt: { ins: {
    getCopyInfo: () => [1, now + 60000, 'Câu một?', ['đáp án đúng', 'khác'], null, 999],
    getSyncChat: () => false,
    choiceAnswer: (i, manual) => choices.push([i, manual]),
  } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 6901 } } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 69] } } };
globalThis._Sa = { svrTime: now, notify: { on() {}, off() {} } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.localStorage = { getItem: () => null };

const { initialize } = await import('../../esm/modules/60-quiz-auto.mjs');
initialize();
const quiz = globalThis.KVPV_QUIZ_AUTO;

test('known answer re-issued after 2.5s until phase ends', async () => {
  assert.deepEqual(choices, [], 'unknown answer: no guess');
  await quiz.importJSON({ name: 'bank.json', text: async () => JSON.stringify({
    answers: [{ question: 'Câu một?', answer: 'đáp án đúng', serverConfirmed: true,
      source: 'server_result', updatedAt: 1000 }],
  }) });
  quiz.sync();
  assert.deepEqual(choices, [[0, true]]);
  quiz.sync();
  assert.equal(choices.length, 1, 'no spam inside the re-issue window');
  now += 2600; globalThis._Sa.svrTime = now;
  quiz.sync();
  assert.equal(choices.length, 2, 'blocked movement gets a re-issue');
  assert.equal(quiz.status().selected, 1, 're-issue is not a new answer');
});
