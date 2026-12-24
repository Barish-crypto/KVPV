/* Arena statusLite lacked dailyState.
 *   node --test tests/logic/marry-arena-status-lite-daily-state.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite dailyState', () => {
  assert.match(src, /dailySeg:Number\(model\(\)\?\.getDailyState\?\.\(\)\?\.seg\)\|\|0,dailyState:Number\(model\(\)\?\.getDailyState\?\.\(\)\?\.state\)\|\|0[,}]/);
});
