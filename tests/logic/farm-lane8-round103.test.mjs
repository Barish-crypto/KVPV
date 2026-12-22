/* Lane 8 round 103: summary.farRingInside distinguishes real
 * far-ring instance from default map mislabel.
 *   node --test tests/logic/farm-lane8-round103.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('summary has farRingInside', () => {
  assert.match(farm, /farRingInside:W\.KVPV_FAR_SCOPE\?\.status\?\.\(\)\?\.inside===true,tqBusy:/);
});
