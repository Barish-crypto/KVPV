/* Lane 8 round 111: summary.tqDiagnosis.
 *   node --test tests/logic/farm-lane8-round111.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has tqDiagnosis', () => {
  assert.match(farm, /tqDiagnosis:plannerNextActionText\(\)==='tq_busy'\?'nhường Thiên Quan':null,/);
});
