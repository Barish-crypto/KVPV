/* Lane 8 round 41 (2026-12-21): grade label in train diagnosis;
 * long-rest share over half warns and is exposed.
 *   node --test tests/logic/farm-lane8-round41.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('train diagnosis names the health grade', () => {
  assert.match(farm, /function gradeLabel\(h\)/);
  assert.match(farm, /', hạng '\+gradeLabel\(health\)/);
});

test('long rests over half warn and are exposed', () => {
  assert.match(farm, /cảnh báo nghỉ dài chiếm trên nửa số lần nghỉ/);
  assert.match(farm, /longRestHigh:\(S\.farm\.rests\|\|0\)>=4/);
});
