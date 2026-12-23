/* Lane 8 round 222: summary.lane8HealthTierZoneLabel.
 *   node --test tests/logic/farm-lane8-round222.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has lane8HealthTierZoneLabel', () => {
  assert.match(farm, /lane8HealthTierZoneLabel:lane8Health\(\)>=90\?'đỉnh':/);
});
