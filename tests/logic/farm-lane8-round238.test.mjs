/* Lane 8 round 238: summary.lane8HealthGradeExcellent.
 *   node --test tests/logic/farm-lane8-round238.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has lane8HealthGradeExcellent', () => {
  assert.match(farm, /lane8HealthGradeExcellent:lane8Health\(\)>=90,lane8HealthGradeMid:/);
});
