/* Lane 8 round 44 (2026-12-21): summary carries longRestHigh and
 * totalRests; train diagnosis counts long-rest-high rests.
 *   node --test tests/logic/farm-lane8-round44.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('summary carries long-rest state', () => {
  assert.match(farm, /stableMax:S\.farm\.stableMax\|\|0,longRestHigh:/);
  assert.match(farm, /totalRests:S\.farm\.rests\|\|0,verdictChanges:/);
});

test('train diagnosis counts long-rest-high rests', () => {
  assert.match(farm, /đã '\+F\.longRestHighRests\+' lần nghỉ trong tình trạng đó/);
});
