/* Arena statusLite lacked lastWinRankScore.
 *   node --test tests/logic/marry-arena-status-lite-last-win-rank.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite lastWinRankScore', () => {
  assert.match(src, /wifeScoreDetail:Number\(model\(\)\?\.getScoreDetail\?\.\(\)\?\.\[1\]\)\|\|0,lastWinRankScore:Array\.isArray\(model\(\)\?\.winAwdScore\)\?Number\(model\(\)\.winAwdScore\[0\]\)\|\|0:null[,}]/);
});
