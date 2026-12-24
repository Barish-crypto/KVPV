/* Arena statusLite lacked scoreGain.
 *   node --test tests/logic/marry-arena-status-lite-score-gain.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite scoreGain', () => {
  assert.match(src, /avgGainPerWin:S\.outcomes\.wins\?Math\.round\(S\.outcomes\.scoreGain\/S\.outcomes\.wins\*10\)\/10:null,scoreGain:S\.outcomes\.scoreGain[,}]/);
});
