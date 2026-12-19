/* Quiz bank durability (60-quiz-auto): only server-confirmed answers are
 * learned/imported, never guessed. Pins three real defects:
 * - connectFile() to a non-empty .jsonl never backfilled the known bank.
 * - importJSON() was merge-only, so a newer server correction could not
 *   replace a stale answer (and an older file must not overwrite newer).
 * - importJSON() keyed parsing on the .jsonl extension, so the .txt file
 *   connectFile() itself offers failed to import; one corrupt trailing
 *   line (crash mid-append) also aborted the whole import.
 *   node --test tests/logic/quiz-bank-import-connect.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis;
globalThis.__KVPV_OWN_ACTOR_ID = 'actor1';
globalThis._Ba = { _rJ: { _O$: { ins: { actorId: 'actor1', isDead: false } } } };
globalThis._Sa = { svrTime: 0, notify: { on() {}, off() {} } };
globalThis.KVPV_V1 = { timers: { setInterval: () => 1, clearInterval() {} } };
globalThis.localStorage = { getItem: () => null };
// No indexedDB: initialize() records the error, writes queue in memory.

const row = (question, answer, updatedAt) => ({
  questionKey: question.toLowerCase(), question, answer,
  answerText: answer, options: [answer, 'khác'], correctIndex: 0,
  serverConfirmed: true, source: 'server_result', updatedAt,
});
const fileOf = (name, content) => ({ name, text: async () => content });

const { initialize } = await import('../../esm/modules/60-quiz-auto.mjs');
initialize();
const quiz = globalThis.KVPV_QUIZ_AUTO;
assert.ok(quiz, 'KVPV_QUIZ_AUTO installed');

test('import .txt jsonl with corrupt trailing line; newer correction wins, older does not', async () => {
  const bank = [row('Câu một?', 'đáp án cũ', 1000), row('Câu hai?', 'hai', 1000)]
    .map(r => JSON.stringify(r)).join('\n') + '\n{"question":"dở dang';
  let res = await quiz.importJSON(fileOf('dap-an.txt', bank));
  assert.deepEqual([res.added, res.updated, res.total], [2, 0, 2]);

  // Newer server-confirmed correction replaces the stale answer.
  res = await quiz.importJSON(fileOf('fix.json', JSON.stringify({
    answers: [row('Câu một?', 'đáp án đúng', 2000)],
  })));
  assert.deepEqual([res.added, res.updated], [0, 1]);
  assert.equal(quiz.allAnswers().find(r => r.question === 'Câu một?').answer, 'đáp án đúng');

  // Older file must not roll the correction back; unconfirmed rows refused.
  res = await quiz.importJSON(fileOf('old.jsonl',
    JSON.stringify(row('Câu một?', 'đáp án cũ', 500)) + '\n' +
    JSON.stringify({ ...row('Câu ba?', 'ba', 3000), serverConfirmed: false })));
  assert.deepEqual([res.added, res.updated, res.skipped], [0, 0, 2]);
  assert.equal(quiz.answerCount(), 2);
});

test('connectFile backfills missing rows into a non-empty file, append-only', async () => {
  let content = JSON.stringify(row('Câu hai?', 'hai', 1000)); // no trailing \n
  const handle = {
    queryPermission: async () => 'granted',
    getFile: async () => ({ size: content.length, text: async () => content }),
    createWritable: async () => {
      let buf = '', pos = null;
      return {
        seek: async n => { pos = n; },
        write: async s => { buf += s; },
        abort: async () => {},
        close: async () => { content = content.slice(0, pos) + buf; },
      };
    },
  };
  globalThis.showSaveFilePicker = async () => handle;
  await quiz.connectFile();
  const lines = content.split('\n').filter(Boolean).map(l => JSON.parse(l));
  assert.equal(lines.length, 2, 'existing row kept, missing row appended');
  assert.equal(lines[0].question, 'Câu hai?');
  assert.equal(lines[1].question, 'Câu một?');
  assert.equal(lines[1].answer, 'đáp án đúng', 'backfill carries the corrected answer');

  // Reconnecting the same file appends nothing (dedupe by question+answer).
  await quiz.connectFile();
  assert.equal(content.split('\n').filter(Boolean).length, 2);
});
