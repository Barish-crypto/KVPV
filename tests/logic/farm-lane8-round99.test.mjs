/* Lane 8 round 99 URGENT live 13:15: default map 2998 read as
 * Thien Quan, ring 305 at distance 0. Farm approach treated
 * scope.physical far-kind as far-ring even when not inside.
 * Ring 305 only for a real far-ring instance (inside===true);
 * default/normal map trains with native band.
 *   node --test tests/logic/farm-lane8-round99.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('far ring only inside real instance, not default map', () => {
  assert.match(farm, /const farRing=!!farKind&&scope\?\.inside===true;/);
  assert.doesNotMatch(farm, /farRing=!!farKind&&\(scope\?\.inside===true\|\|!!scope\?\.physical\)/);
});
