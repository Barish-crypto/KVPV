/* Lane 8 round 32 (2026-12-20): health volatility flag, previous
 * grade, excellent entries, volatility in rest diagnosis.
 *   node --test tests/logic/farm-lane8-round32.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('five grade transitions mark health volatile', () => {
  assert.match(farm, /healthVolatile:\(S\.farm\.gradeTransitions\|\|0\)>=5,/);
  assert.match(farm, /gradePrev:S\.farm\.gradePrev\|\|null,/);
});

test('entering excellent is counted', () => {
  assert.match(farm, /if\(gradeNow==='excellent'&&F\.gradePrev!=='excellent'\)F\.excellentEntries=/);
});

test('rest diagnosis names health volatility', () => {
  assert.match(farm, /sức khoẻ dao động '\+F\.gradeTransitions\+' lần đổi hạng/);
});
