/* Lane 8 round 87 (2026-12-22) scenario: farm spot contested by
 * another player - monsters present but EXP zero. summary.
 * spotContested distinguishes it from an empty spot.
 *   node --test tests/logic/farm-lane8-round87.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('summary has spotContested', () => {
  assert.match(farm, /spotContested:\(S\.farm\.expZeroSlices\|\|0\)>=1&&\(S\.area\.members\|\|0\)>0,longFight:/);
});
