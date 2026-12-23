/* Lane 8 round 180: summary.lane8HealthSurplus.
 *   node --test tests/logic/farm-lane8-round180.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has lane8HealthSurplus', () => {
  assert.match(farm, /lane8HealthSurplus:Math\.max\(0,lane8Health\(\)-70\),bossDuringRest:/);
});
