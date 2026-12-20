/* Lane 8 round 23 (2026-12-20): health down-streak, recoveries, and
 * health named in the rest diagnosis.
 *   node --test tests/logic/farm-lane8-round23.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('consecutive health drops form a down streak', () => {
  assert.match(farm, /F\.downStreak=F\.healthTrend==='down'\?\(F\.downStreak\|\|0\)\+1:0;/);
});

test('crossing back over 70 counts a recovery', () => {
  assert.match(farm, /if\(F\.healthPrev!==undefined&&F\.healthPrev<70&&healthNow>=70\)F\.healthRecoveries=/);
});

test('rest diagnosis names health and a long down streak', () => {
  assert.match(farm, /sức khoẻ làn '\+lane8Health\(\)\+'\/100/);
  assert.match(farm, /đang tụt '\+F\.downStreak\+' lần liên tiếp/);
});
