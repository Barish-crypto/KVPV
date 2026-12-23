/* Lane 8 round 205: lane8HealthTierShort into lane8 aggregate.
 *   node --test tests/logic/farm-lane8-round205.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('lane8 aggregate has lane8HealthTierShort', () => {
  assert.match(farm, /lane8:\{lane8HealthTierOk:lane8Health\(\)>=70,lane8HealthTierShort:true,lane8HealthTierChars:/);
});
