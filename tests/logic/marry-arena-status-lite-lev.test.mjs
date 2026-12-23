/* Arena statusLite lacked curLev.
 *   node --test tests/logic/marry-arena-status-lite-lev.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite curLev', () => {
  assert.match(src, /entryTimeouts:S\.entryTimeouts\|\|0,curLev:/);
});
