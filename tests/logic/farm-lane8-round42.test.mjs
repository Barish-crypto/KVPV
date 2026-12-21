/* Lane 8 round 42 (2026-12-21): long-rest-high rests counted;
 * grade label reused in the rest diagnosis.
 *   node --test tests/logic/farm-lane8-round42.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('long-rest-high rests are counted and exposed', () => {
  assert.match(farm, /F\.longRestHighRests=\(F\.longRestHighRests\|\|0\)\+1;/);
  assert.match(farm, /longRestHighRests:S\.farm\.longRestHighRests\|\|0,/);
});

test('rest diagnosis names the grade', () => {
  assert.match(farm, /', hạng '\+gradeLabel\(lane8Health\(\)\)\+/);
});
