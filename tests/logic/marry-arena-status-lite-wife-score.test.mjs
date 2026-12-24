/* Arena statusLite lacked wifeScoreDetail.
 *   node --test tests/logic/marry-arena-status-lite-wife-score.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite wifeScoreDetail', () => {
  assert.match(src, /myScoreDetail:Number\(model\(\)\?\.getScoreDetail\?\.\(\)\?\.\[0\]\)\|\|0,wifeScoreDetail:Number\(model\(\)\?\.getScoreDetail\?\.\(\)\?\.\[1\]\)\|\|0[,}]/);
});
