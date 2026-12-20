/* Lane 8 round 21 (2026-12-20): low health named in diagnosis and
 * episodes counted; health formula shared.
 *   node --test tests/logic/farm-lane8-round21.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('health formula is one shared helper', () => {
  assert.match(farm, /function lane8Health\(\)\{const F=S\.farm;/);
  assert.match(farm, /healthScore:lane8Health\(\),lowHealthEpisodes:S\.farm\.lowHealthEpisodes\|\|0,healthTrend:/);
});

test('low health is named in the train diagnosis', () => {
  assert.match(farm, /sức khoẻ làn thấp '\+health\+'\/100/);
});

test('low-health episodes are counted at rest decisions', () => {
  assert.match(farm, /if\(healthNow<70\)F\.lowHealthEpisodes=\(F\.lowHealthEpisodes\|\|0\)\+1;/);
});
