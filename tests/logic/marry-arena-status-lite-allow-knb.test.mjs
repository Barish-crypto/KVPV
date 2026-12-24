/* Arena statusLite lacked allowKNB.
 *   node --test tests/logic/marry-arena-status-lite-allow-knb.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite allowKNB', () => {
  assert.match(src, /byTier:S\.outcomes\.byTier,allowKNB:false[,}]/);
});
