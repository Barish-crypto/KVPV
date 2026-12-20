/* Quiz notify-driven answering (60): score scales with answer speed, so
 * a new-question notify (6513/6514) must select immediately instead of
 * waiting up to 500ms for the poll tick.
 *   node --test tests/logic/quiz-notify-answer.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
let phase = 2;
const choices = [], handlers = {};
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _vlt: { _llt: { ins: {
    getCopyInfo: () => [phase, Date.now() + 60000, 'Câu một?', ['đúng', 'sai'], phase === 3 ? 0 : null, 999],
    getSyncChat: () => false, choiceAnswer: i => choices.push(i),
  } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 6901 } } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 69] } } };
globalThis._Sa = { svrTime: Date.now(), notify: {
  on: (id, ctx, fn) => { handlers[id] = fn; }, off() {} } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.localStorage = { getItem: () => null };

const { initialize } = await import('../../esm/modules/60-quiz-auto.mjs');
initialize();
const quiz = globalThis.KVPV_QUIZ_AUTO;

test('notify selects known answer immediately in answer phase', async () => {
  await quiz.importJSON({ name: 'bank.json', text: async () => JSON.stringify({
    answers: [{ questionKey: 'câu một?', question: 'Câu một?', answer: 'đúng',
      answerText: 'đúng', options: ['đúng', 'sai'], correctIndex: 0,
      serverConfirmed: true, source: 'server_result', updatedAt: 1000 }] }) });
  phase = 1;
  handlers[6514]();
  assert.deepEqual(choices, [0], 'answered on notify, no poll wait');
  handlers[6514]();
  assert.deepEqual(choices, [0], 'duplicate notify deduped');
  phase = 3; handlers[6514]();
  const sess = quiz.status().session;
  assert.deepEqual([sess.correct, sess.wrong, sess.answerCount], [1, 0, 1]);
  assert.ok(sess.avgAnswerMs >= 0);
});
