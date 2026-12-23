/* Quiz sync-chat gate: setAnswerSyncChat(false) was requested once per
 * question signature; a lost RPC left syncChat true and the bot never
 * answered that question. Retry the disable request on a bounded cadence.
 *   node --test tests/logic/quiz-syncchat-retry.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
let phase = 2, syncChat = true, clockOffset = 0;
const choices = [], handlers = [], syncRequests = [];
const realNow = Date.now; Date.now = () => realNow() + clockOffset;
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _vlt: { _llt: { ins: {
    getCopyInfo: () => [phase, Date.now() + 60000, 'Câu một?', ['đúng', 'sai'], phase === 3 ? 0 : null, 999],
    getSyncChat: () => syncChat, choiceAnswer: i => choices.push(i),
  } }, _hcn: { ins: { setAnswerSyncChat: a => syncRequests.push(a) } } },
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

test('sync-chat disable retried, then answers once off', async () => {
  await quiz.importJSON({ name: 'bank.json', text: async () => JSON.stringify({
    answers: [{ questionKey: 'câu một?', question: 'Câu một?', answer: 'đúng',
      answerText: 'đúng', options: ['đúng', 'sai'], correctIndex: 0,
      serverConfirmed: true, source: 'server_result', updatedAt: 1000 }] }) });
  phase = 1;
  quiz.sync();
  assert.deepEqual(syncRequests, [[false]]);
  assert.deepEqual(choices, [], 'no answer while sync chat on');
  clockOffset += 3000;
  quiz.sync();
  assert.deepEqual(syncRequests, [[false], [false]], 'disable retried after cadence');
  syncChat = false;
  quiz.sync();
  assert.deepEqual(choices, [0], 'answers once sync chat off');
});
