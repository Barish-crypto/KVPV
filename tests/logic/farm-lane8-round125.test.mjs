/* Lane 8 round 125: summary.lane8Alert.
 *   node --test tests/logic/farm-lane8-round125.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has lane8Alert', () => {
  assert.match(farm, /lane8Alert:lane8Health\(\)<50\?'critical':plannerNextActionText\(\)==='tq_busy'\?'tq_busy':lane8Health\(\)<70\?'weak':null,lane8AlertLabel:/);
});
