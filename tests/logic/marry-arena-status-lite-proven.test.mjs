/* Arena statusLite lacked proven.
 *   node --test tests/logic/marry-arena-status-lite-proven.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite proven', () => {
  assert.match(src, /winsNeededForProven:Math\.max\(0,3-S\.outcomes\.wins\),proven:S\.outcomes\.wins>=3&&S\.outcomes\.losses\*3<=S\.outcomes\.wins[,}]/);
});
