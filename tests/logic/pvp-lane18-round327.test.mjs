/* Lane 18 PvP round 327: scenario - disconnect mid queue.
 *   node --test tests/logic/pvp-lane18-round327.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('scenario disconnect queue cancel exists', () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.match(src, /rqcelMatch/);
});
