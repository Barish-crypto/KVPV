/* Arena statusLite lacked teamRankScore.
 *   node --test tests/logic/marry-arena-status-lite-team-rank-score.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/65-marry-arena.mjs', import.meta.url), 'utf8');
test('statusLite teamRankScore', () => {
  assert.match(src, /teamRank:Number\(model\(\)\?\.getTeamRank\?\.\(\)\)\|\|0,teamRankScore:Number\(model\(\)\?\.getTeamRankScore\?\.\(\)\)\|\|0[,}]/);
});
