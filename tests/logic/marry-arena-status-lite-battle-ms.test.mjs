/* Arena statusLite lacked battleMs.
 *   node --test tests/logic/marry-arena-status-lite-battle-ms.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite battleMs', () => {
  assert.match(src, /lastWon:S\.outcomes\.lastWon,battleMs:S\.outcomes\.battleMs[,}]/);
});
