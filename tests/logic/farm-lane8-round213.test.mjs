/* Lane 8 round 213: lane8HealthTierExcellent into lane8 aggregate.
 *   node --test tests/logic/farm-lane8-round213.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('lane8 aggregate has lane8HealthTierExcellent', () => {
  assert.match(farm, /lane8:\{lane8HealthTierMid:lane8Health\(\)>=50&&lane8Health\(\)<90,lane8HealthTierExcellent:lane8Health\(\)>=90,lane8HealthTierCritical:/);
});
