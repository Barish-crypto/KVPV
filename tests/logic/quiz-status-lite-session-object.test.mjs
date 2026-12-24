/* Quiz statusLite lacked session object.
 *   node --test tests/logic/quiz-status-lite-session-object.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite session object', () => {
  assert.match(src, /finalAccuracy:Number\(model\(\)\?\.finalAccuracy\)\|\|0,session:\{\.\.\.S\.session\}/);
});
