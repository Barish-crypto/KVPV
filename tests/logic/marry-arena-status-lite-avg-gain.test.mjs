/* Arena statusLite lacked avgGainPerWin.
 *   node --test tests/logic/marry-arena-status-lite-avg-gain.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite avgGainPerWin', () => {
  assert.match(src, /gainPerMinute:S\.outcomes\.battleMs\?Math\.round\(S\.outcomes\.scoreGain\/\(S\.outcomes\.battleMs\/60000\)\*10\)\/10:null,avgGainPerWin:S\.outcomes\.wins\?Math\.round\(S\.outcomes\.scoreGain\/S\.outcomes\.wins\*10\)\/10:null[,}]/);
});
