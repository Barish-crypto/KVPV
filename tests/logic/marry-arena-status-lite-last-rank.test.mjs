/* Arena statusLite lacked lastTimeRank.
 *   node --test tests/logic/marry-arena-status-lite-last-rank.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite lastTimeRank', () => {
  assert.match(src, /teamRankScore:Number\(model\(\)\?\.getTeamRankScore\?\.\(\)\)\|\|0,lastTimeRank:Number\(model\(\)\?\.getLasTimetRank\?\.\(\)\)\|\|0[,}]/);
});
