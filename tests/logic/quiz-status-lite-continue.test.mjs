/* Quiz statusLite lacked continueAfterRewardLimit.
 *   node --test tests/logic/quiz-status-lite-continue.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite continueAfterRewardLimit', () => {
  assert.match(src, /resultEvents:typeof W\._Sa\?\.notify\?\.on==='function',continueAfterRewardLimit:true\}\),panel,/);
});
