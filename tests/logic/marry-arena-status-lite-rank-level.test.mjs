/* Arena statusLite lacked myRankLevel.
 *   node --test tests/logic/marry-arena-status-lite-rank-level.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite myRankLevel', () => {
  assert.match(src, /dailyState:Number\(model\(\)\?\.getDailyState\?\.\(\)\?\.state\)\|\|0,myRankLevel:Number\(model\(\)\?\.getMyRankLevel\?\.\(\)\)\|\|0[,}]/);
});
