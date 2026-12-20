/* Quiz score rewards (60-quiz-auto): client model _VVh rows
 * [id, score, state], state 1 claimable via rpc getScoreRwd([id]).
 * Claim between questions only; ACK is the state flip; unknown shape
 * no-ops.   node --test tests/logic/quiz-score-reward.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
const claims = [], infos = [];
const rows = [[7, 100, 1], [8, 200, 0], [9, 300, 2]];
globalThis._Ba = {
  _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } },
  _vlt: {
    _llt: { ins: {
      _VVh: rows,
      getCopyInfo: () => [3, 0, 'Câu một?', ['đúng', 'sai'], 0, 999],
      getSyncChat: () => false, choiceAnswer() {},
    } },
    _hcn: { ins: {
      getScoreRwd: ([id]) => { claims.push(id); rows.find(r => r[0] === id)[2] = 2; },
      getScoreRwdInfo: () => infos.push(1),
      setAnswerSyncChat() {},
    } },
  },
};
let mapId = 6901;
globalThis._C = { _Mn: { _Cn: { get currentID() { return mapId; } } } };
globalThis._ft = { _po: { ins: { getCfgById: id => [0, 0, 0, 0, 0, 0, 0, id === 6901 ? 69 : 1] } } };
globalThis._Sa = { svrTime: Date.now(), notify: { on() {}, off() {} } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.localStorage = { getItem: () => null };

const { initialize } = await import('../../esm/modules/60-quiz-auto.mjs');
initialize();
const quiz = globalThis.KVPV_QUIZ_AUTO;

test('claimable score reward claimed once, others untouched', () => {
  assert.deepEqual(claims, [7], 'state 1 row claimed at result phase');
  quiz.sync(); quiz.sync();
  assert.deepEqual(claims, [7], 'no duplicate claim after ACK state flip');
  assert.equal(quiz.answerCount(), 1, 'server result still learned');
  // Outside the copy after the event: claimable rows still claimed.
  rows[1][2] = 1; mapId = 100; quiz.sync();
  assert.deepEqual(claims, [7, 8], 'claimed outside quiz window');
  assert.equal(quiz.status().scoreRewardsClaimable, 0);
});
