/* Arena statusLite lacked teamRank.
 *   node --test tests/logic/marry-arena-status-lite-team-rank.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite teamRank', () => {
  assert.match(src, /myRankSmallLev:Number\(model\(\)\?\.getMyRankSmalLev\?\.\(\)\)\|\|0,teamRank:Number\(model\(\)\?\.getTeamRank\?\.\(\)\)\|\|0[,}]/);
});
