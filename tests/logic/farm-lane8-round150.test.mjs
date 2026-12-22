/* Lane 8 round 150: summary.lane8HealthLabel.
 *   node --test tests/logic/farm-lane8-round150.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has lane8HealthLabel', () => {
  assert.match(farm, /lane8HealthLabel:lane8Health\(\)>=90\?'xuất sắc':lane8Health\(\)>=70\?'ổn':lane8Health\(\)>=50\?'yếu':'nguy cấp',lane8HealthScore:/);
});
