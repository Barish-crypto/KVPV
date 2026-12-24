/* Arena statusLite lacked segAward.
 *   node --test tests/logic/marry-arena-status-lite-seg-award.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite segAward', () => {
  assert.match(src, /retryInMs:Math\.max\(0,S\.retryAfter-Date\.now\(\)\),segAward:model\(\)\?\.hasSatgeAwd\?\.\(\)===true[,}]/);
});
