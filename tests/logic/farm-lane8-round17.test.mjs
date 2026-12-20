/* Lane 8 round 17 (2026-12-20): rest diagnosis names top yield source;
 * bossAligned/moveFails join lane8 view.
 *   node --test tests/logic/farm-lane8-round17.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');

test('rest diagnosis names the most frequent yield source', () => {
  assert.match(farm, /hay nhường nhất là '\+top\[0\]\+' \('\+top\[1\]\+' lần\)/);
});

test('failed spot moves are counted', () => {
  assert.match(farm, /A\.reason='exp_zero_no_other_cluster';A\.moveFails=\(A\.moveFails\|\|0\)\+1;/);
});

test('lane8 view carries bossAlignedRests and moveFails', () => {
  assert.match(farm, /bossAlignedRests:S\.farm\.bossAlignedRests\|\|0,moveFails:S\.area\.moveFails\|\|0,/);
});
