/* Quiz unknown-question tracking (60): unknown answers are never guessed,
 * but the bank gap must be visible (status/panel) and clear once the
 * server result teaches the answer.
 *   node --test tests/logic/quiz-unknown-tracking.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
let phase = 1;
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _vlt: { _llt: { ins: {
    getCopyInfo: () => [phase, Date.now() + 60000, 'Câu lạ?', ['A', 'B'], phase === 3 ? 1 : null, 999],
    getSyncChat: () => false, choiceAnswer() { throw Error('must not guess'); },
    getDoneRwdQNum: () => 12, getLeftHookTime: () => 60000, getLeftDoubleTime: () => 0,
    finalScore: 340, finalAccuracy: 0.85,
    getScore: id => id === 'actor1' ? 320 : 0, getRank: () => 7, getAccuracy: () => 0.8,
    getPlayerLst: () => [['actor1', 'Me', 320], ['x', 'Top', 500]],
  } } },
};
globalThis._C = { _Mn: { _Cn: { currentID: 6901 } } };
globalThis._ft = { _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 69] } } };
globalThis._Sa = { svrTime: Date.now(), notify: { on() {}, off() {} } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };

const { initialize } = await import('../../esm/modules/60-quiz-auto.mjs');
initialize();
const quiz = globalThis.KVPV_QUIZ_AUTO;

test('unknown tracked once, cleared after server teaches it', () => {
  quiz.sync(); quiz.sync();
  assert.equal(quiz.status().unknownSeen, 1);
  assert.deepEqual(quiz.status().unknownQuestions, ['Câu lạ?']);
  assert.deepEqual(JSON.parse(store['kvpv.quiz.unknown.v1']), [['câu lạ?', 'Câu lạ?']]);
  phase = 3; quiz.sync();
  assert.equal(quiz.status().unknownSeen, 0);
  assert.equal(quiz.answerCount(), 1);
  const st = quiz.status();
  assert.deepEqual([st.doneRewardQuestions, st.leftHookMs, st.finalScore], [12, 60000, 340]);
  assert.deepEqual([st.myScore, st.myRank, st.myAccuracy], [320, 7, 0.8]);
  assert.deepEqual([st.playerCount, st.topScore, st.gapToTop], [2, 500, 180]);
  assert.deepEqual([st.knownAnswers, st.verifiedAnswers, st.legacyUnverified], [1, 1, 0]);
  assert.equal(quiz.status().knownAnswers, 1, 'cached counts stable');
});
