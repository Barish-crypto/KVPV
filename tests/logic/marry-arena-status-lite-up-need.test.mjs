/* Arena statusLite lacked upNeedScore.
 *   node --test tests/logic/marry-arena-status-lite-up-need.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite upNeedScore', () => {
  assert.match(src, /segAward:model\(\)\?\.hasSatgeAwd\?\.\(\)===true,upNeedScore:Number\(model\(\)\?\.getUpNeedScore\?\.\(\)\)\|\|null[,}]/);
});
