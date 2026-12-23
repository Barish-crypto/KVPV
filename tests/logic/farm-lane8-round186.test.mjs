/* Lane 8 round 186: summary.lane8HealthEdge.
 *   node --test tests/logic/farm-lane8-round186.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has lane8HealthEdge', () => {
  assert.match(farm, /lane8HealthEdge:lane8Health\(\)<50\|\|lane8Health\(\)>=90,lane8HealthStable:/);
});
