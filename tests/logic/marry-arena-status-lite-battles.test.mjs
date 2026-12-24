/* Arena statusLite lacked battles.
 *   node --test tests/logic/marry-arena-status-lite-battles.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite battles', () => {
  assert.match(src, /lossRatePct:\(S\.outcomes\.wins\+S\.outcomes\.losses\)\?Math\.round\(S\.outcomes\.losses\/\(S\.outcomes\.wins\+S\.outcomes\.losses\)\*1000\)\/10:null,battles:S\.outcomes\.wins\+S\.outcomes\.losses[,}]/);
});
