/* Arena statusLite lacked lastWinSegScore.
 *   node --test tests/logic/marry-arena-status-lite-last-win-seg.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite lastWinSegScore', () => {
  assert.match(src, /lastWinRankScore:Array\.isArray\(model\(\)\?\.winAwdScore\)\?Number\(model\(\)\.winAwdScore\[0\]\)\|\|0:null,lastWinSegScore:Array\.isArray\(model\(\)\?\.winAwdScore\)\?Number\(model\(\)\.winAwdScore\[1\]\)\|\|0:null[,}]/);
});
