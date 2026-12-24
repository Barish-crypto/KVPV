/* Arena statusLite lacked byTier.
 *   node --test tests/logic/marry-arena-status-lite-by-tier.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite byTier', () => {
  assert.match(src, /battleCount:S\.outcomes\.battleCount,byTier:S\.outcomes\.byTier[,}]/);
});
