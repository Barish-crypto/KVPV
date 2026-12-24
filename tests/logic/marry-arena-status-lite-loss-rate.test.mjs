/* Arena statusLite lacked lossRatePct.
 *   node --test tests/logic/marry-arena-status-lite-loss-rate.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite lossRatePct', () => {
  assert.match(src, /proven:S\.outcomes\.wins>=3&&S\.outcomes\.losses\*3<=S\.outcomes\.wins,lossRatePct:\(S\.outcomes\.wins\+S\.outcomes\.losses\)\?Math\.round\(S\.outcomes\.losses\/\(S\.outcomes\.wins\+S\.outcomes\.losses\)\*1000\)\/10:null[,}]/);
});
