/* Quiz file auto-restore (60): after reload the remembered file handle
 * reconnects without a click, but answers learned while disconnected
 * never reached the file. Restore must backfill append-only.
 *   node --test tests/logic/quiz-file-restore-backfill.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } } };
globalThis._Sa = { svrTime: 0, notify: { on() {}, off() {} } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.localStorage = { getItem: () => null };

const bankRow = { questionKey: 'STALE_OLD_NORM_KEY', question: 'Câu một?', answer: 'đúng',
  answerText: 'đúng', options: ['đúng', 'sai'], correctIndex: 0,
  serverConfirmed: true, source: 'server_result', updatedAt: 1000 };
let content = JSON.stringify({ question: 'Câu hai?', answer: 'sai', answerText: 'sai',
  options: ['đúng', 'sai'], correctIndex: 1, serverConfirmed: true, updatedAt: 2000 }) + '\n';
const handle = {
  queryPermission: async () => 'granted',
  getFile: async () => ({ size: content.length, text: async () => content }),
  createWritable: async () => {
    let buf = '', pos = 0;
    return { seek: async n => { pos = n; }, write: async s => { buf += s; },
      abort: async () => {}, close: async () => { content = content.slice(0, pos) + buf; } };
  },
};
const later = fn => queueMicrotask(fn);
const db = {
  objectStoreNames: { contains: () => true },
  transaction: store => {
    const tx = { objectStore: () => store === 'answers' ? {
      openCursor: () => {
        const req = {}; let sent = false;
        later(() => { req.result = sent ? null
          : { value: bankRow, continue: () => { sent = true; later(() => { req.result = null; req.onsuccess(); }); } };
          req.onsuccess(); });
        return req;
      },
      put() {},
    } : {
      get: () => { const req = {}; later(() => { req.result = handle; req.onsuccess(); }); return req; },
      put() {},
    } };
    later(() => tx.oncomplete?.());
    return tx;
  },
};
globalThis.indexedDB = { open: () => {
  const req = {}; later(() => { req.result = db; req.onsuccess(); }); return req;
} };

const { initialize } = await import('../../esm/modules/60-quiz-auto.mjs');
initialize();
const quiz = globalThis.KVPV_QUIZ_AUTO;

test('restored handle backfills the bank with no click', async () => {
  for (let i = 0; i < 50 && content.split('\n').filter(Boolean).length < 2; i++) await new Promise(r => setTimeout(r, 10));
  const lines = content.split('\n').filter(Boolean).map(l => JSON.parse(l));
  assert.equal(lines.length, 2, 'bank row appended after file row');
  assert.equal(lines[1].question, 'Câu một?');
  assert.equal(quiz.allAnswers().length, 2, 'file row imported into bank (two-way)');
  assert.equal(quiz.status().legacyUnverified, 0, 'no hardcoded answer seed');
  assert.equal(quiz.status().fileState, 'connected');
  assert.equal(quiz.allAnswers()[0].questionKey, 'câu một?', 're-keyed from question text');
});
