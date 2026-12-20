/* Lane 8 round 39 (2026-12-21): volatile rests in diagnosis;
 * total rests and long-rest share exposed.
 *   node --test tests/logic/farm-lane8-round39.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('rest diagnosis names volatile rests', () => {
  assert.match(farm, /nghỉ dài vì dao động '\+F\.volatileRests\+' lần/);
});

test('total rests and long-rest share are exposed', () => {
  assert.match(farm, /totalRests:S\.farm\.rests\|\|0,/);
  assert.match(farm, /longRestPct:/);
});
