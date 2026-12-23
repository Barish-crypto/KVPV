/* Quiz unknown cap: at 50 tracked unknowns, a new unknown question was
 * dropped, hiding the newest bank gap behind stale entries. Evict oldest.
 *   node --test tests/logic/quiz-unknown-evict.test.mjs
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
const store = { 'kvpv.quiz.unknown.v1': JSON.stringify(Array.from({length:50},(_,i)=>['câu cũ '+i+'?','Câu cũ '+i+'?'])) };
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };

const { initialize } = await import('../../esm/modules/60-quiz-auto.mjs');
initialize();
const quiz = globalThis.KVPV_QUIZ_AUTO;

test('new unknown evicts oldest at cap', () => {
  quiz.sync();
  const st = quiz.status();
  assert.equal(st.unknownSeen, 50);
  assert.ok(st.unknownQuestions.includes('Câu lạ?'), 'newest unknown tracked');
  assert.ok(!st.unknownQuestions.includes('Câu cũ 0?'), 'oldest evicted');
});
