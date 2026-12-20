/* Lane 18 PvP round 42: Kiem Khieu stageStat coverage — stage 0
 * elimination entry, stages 1-3 champion keep-toggle, non-champion
 * 1-3 waits native rounds; hurt rewards are claimed BEFORE the
 * stage gate so no stage skips rewards.
 *   node --test tests/logic/pvp-lane18-round42.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('71 covers all stageStat, rewards before stage gate', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/71-kiem-khieu.mjs'), 'utf8');
  assert.match(s, /\[1,2,3\]\.includes\(Number\(m\.stageStat\)\)/);
  assert.match(s, /Number\(m\.stageStat\)!==0/);
  assert.ok(s.indexOf('reqHurtReward') < s.indexOf('isChampion'),
    'reward claim precedes champion/stage branch');
});
