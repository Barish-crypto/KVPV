/* Quiz statusLite lacked leftDoubleMs.
 *   node --test tests/logic/quiz-status-lite-left-double.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/60-quiz-auto.mjs', import.meta.url), 'utf8');
test('statusLite leftDoubleMs', () => {
  assert.match(src, /leftHookMs:Number\(model\(\)\?\.getLeftHookTime\?\.\(\)\)\|\|0,leftDoubleMs:Number\(model\(\)\?\.getLeftDoubleTime\?\.\(\)\)\|\|0[,}]/);
});
