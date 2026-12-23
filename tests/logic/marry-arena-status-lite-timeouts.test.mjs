/* Arena statusLite lacked entryTimeouts.
 *   node --test tests/logic/marry-arena-status-lite-timeouts.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite entryTimeouts', () => {
  assert.match(src, /losses:S\.outcomes\.losses,entryTimeouts:/);
});
