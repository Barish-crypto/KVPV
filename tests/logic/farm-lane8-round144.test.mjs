/* Lane 8 round 144: diagnosis weak health.
 *   node --test tests/logic/farm-lane8-round144.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const farm = readFileSync(path.join(ROOT, 'esm/modules/12-basic-outside.mjs'), 'utf8');
test('diagnosis weak', () => {
  assert.match(farm, /if\(lane8Health\(\)<70\)return 'sức khoẻ làn yếu '\+lane8Health\(\)\+'\/100, giảm trần lát train';/);
});
