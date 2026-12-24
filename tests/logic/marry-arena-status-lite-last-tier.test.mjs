/* Arena statusLite lacked lastTier.
 *   node --test tests/logic/marry-arena-status-lite-last-tier.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite lastTier', () => {
  assert.match(src, /scoreGain:S\.outcomes\.scoreGain,lastTier:S\.outcomes\.lastTier\}\),status:/);
});
