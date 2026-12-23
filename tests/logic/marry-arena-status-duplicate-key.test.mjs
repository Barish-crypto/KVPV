/* Arena status object declared teamPower twice (null-coalesced first,
 * numeric second); later key silently won. Keep one definition.
 *   node --test tests/logic/marry-arena-status-duplicate-key.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('status+statusLite define teamPower once each', () => {
  assert.equal((src.match(/teamPower:/g) || []).length, 2);
});
