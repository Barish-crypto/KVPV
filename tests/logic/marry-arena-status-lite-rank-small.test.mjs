/* Arena statusLite lacked myRankSmallLev.
 *   node --test tests/logic/marry-arena-status-lite-rank-small.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite myRankSmallLev', () => {
  assert.match(src, /myRankLevel:Number\(model\(\)\?\.getMyRankLevel\?\.\(\)\)\|\|0,myRankSmallLev:Number\(model\(\)\?\.getMyRankSmalLev\?\.\(\)\)\|\|0[,}]/);
});
