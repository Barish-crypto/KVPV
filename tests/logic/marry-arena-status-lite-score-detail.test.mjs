/* Arena statusLite lacked myScoreDetail.
 *   node --test tests/logic/marry-arena-status-lite-score-detail.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite myScoreDetail', () => {
  assert.match(src, /lastTimeRank:Number\(model\(\)\?\.getLasTimetRank\?\.\(\)\)\|\|0,myScoreDetail:Number\(model\(\)\?\.getScoreDetail\?\.\(\)\?\.\[0\]\)\|\|0[,}]/);
});
