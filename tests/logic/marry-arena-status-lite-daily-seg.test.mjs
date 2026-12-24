/* Arena statusLite lacked dailySeg.
 *   node --test tests/logic/marry-arena-status-lite-daily-seg.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite dailySeg', () => {
  assert.match(src, /curProScore:Number\(model\(\)\?\.getCurProScore\?\.\(\)\)\|\|0,dailySeg:Number\(model\(\)\?\.getDailyState\?\.\(\)\?\.seg\)\|\|0[,}]/);
});
