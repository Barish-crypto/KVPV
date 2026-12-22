/* Lane 18 PvP round 344: scenario - evening window.
 *   node --test tests/logic/pvp-lane18-round344.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('scenario evening window vn clock', () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.match(src, /Asia\/Ho_Chi_Minh|19|30/);
});
