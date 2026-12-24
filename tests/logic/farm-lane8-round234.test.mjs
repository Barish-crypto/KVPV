/* Lane 8 round 234: summary.lane8HealthGradeLow.
 *   node --test tests/logic/farm-lane8-round234.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has lane8HealthGradeLow', () => {
  assert.match(farm, /lane8HealthGradeLow:lane8Health\(\)<70,lane8HealthGradeCritical:/);
});
