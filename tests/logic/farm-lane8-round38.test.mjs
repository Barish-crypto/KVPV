/* Lane 8 round 38 (2026-12-20): volatility episodes decay on
 * recovery; volatile rests counted; recoveries in diagnosis.
 *   node --test tests/logic/farm-lane8-round38.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('recovery decays the episode count', () => {
  assert.match(farm, /if\(F\.volatileEpisodes>0\)F\.volatileEpisodes--;/);
});

test('volatile rests are counted and exposed', () => {
  assert.match(farm, /if\(\(F\.volatileEpisodes\|\|0\)>=3\)F\.volatileRests=/);
  assert.match(farm, /volatileRests:S\.farm\.volatileRests\|\|0,/);
});

test('rest diagnosis names volatility recoveries', () => {
  assert.match(farm, /đã thoát dao động '\+F\.volatileRecoveries\+' lần/);
});
