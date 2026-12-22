/* Lane 8 round 143: lane8DiagnosisHigh into lane8 aggregate.
 *   node --test tests/logic/farm-lane8-round143.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('lane8 aggregate has lane8DiagnosisHigh', () => {
  assert.match(farm, /lane8:\{lane8HealthLabel:.*lane8NextActionLabel:.*lane8NextAction:.*lane8DiagnosisHigh:.*lane8DiagnosisUsedPct:/);
});
