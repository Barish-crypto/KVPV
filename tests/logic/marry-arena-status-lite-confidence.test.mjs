/* Arena statusLite lacked confidence.
 *   node --test tests/logic/marry-arena-status-lite-confidence.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite confidence', () => {
  assert.match(src, /decision:[^}]*,confidence:/);
});
