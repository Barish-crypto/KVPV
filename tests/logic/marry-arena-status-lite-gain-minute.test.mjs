/* Arena statusLite lacked gainPerMinute.
 *   node --test tests/logic/marry-arena-status-lite-gain-minute.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite gainPerMinute', () => {
  assert.match(src, /battles:S\.outcomes\.wins\+S\.outcomes\.losses,gainPerMinute:S\.outcomes\.battleMs\?Math\.round\(S\.outcomes\.scoreGain\/\(S\.outcomes\.battleMs\/60000\)\*10\)\/10:null[,}]/);
});
