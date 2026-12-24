/* Arena statusLite lacked curProScore.
 *   node --test tests/logic/marry-arena-status-lite-cur-pro.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite curProScore', () => {
  assert.match(src, /upNeedScore:Number\(model\(\)\?\.getUpNeedScore\?\.\(\)\)\|\|null,curProScore:Number\(model\(\)\?\.getCurProScore\?\.\(\)\)\|\|0[,}]/);
});
