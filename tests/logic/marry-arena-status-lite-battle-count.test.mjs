/* Arena statusLite lacked battleCount.
 *   node --test tests/logic/marry-arena-status-lite-battle-count.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite battleCount', () => {
  assert.match(src, /battleMs:S\.outcomes\.battleMs,battleCount:S\.outcomes\.battleCount[,}]/);
});
