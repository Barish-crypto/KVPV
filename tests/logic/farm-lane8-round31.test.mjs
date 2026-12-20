/* Lane 8 round 31 (2026-12-20): health grade transitions counted;
 * critical rests in the rest diagnosis.
 *   node --test tests/logic/farm-lane8-round31.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('grade changes between rest decisions are counted', () => {
  assert.match(farm, /if\(F\.gradePrev&&F\.gradePrev!==gradeNow\)F\.gradeTransitions=\(F\.gradeTransitions\|\|0\)\+1;/);
  assert.match(farm, /gradeTransitions:S\.farm\.gradeTransitions\|\|0,/);
});

test('rest diagnosis names critical rests', () => {
  assert.match(farm, /nghỉ nguy cấp '\+F\.criticalRests\+' lần/);
});
