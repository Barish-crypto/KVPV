/* Lane 8 round 30 (2026-12-20): critical health rests counted and
 * named in the train diagnosis.
 *   node --test tests/logic/farm-lane8-round30.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('critical health rests are counted and exposed', () => {
  assert.match(farm, /if\(healthNow<50\)F\.criticalRests=\(F\.criticalRests\|\|0\)\+1;/);
  assert.match(farm, /criticalRests:S\.farm\.criticalRests\|\|0,/);
});

test('train diagnosis names critical health', () => {
  assert.match(farm, /sức khoẻ nguy cấp/);
});
