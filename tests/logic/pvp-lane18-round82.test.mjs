/* Lane 18 PvP round 82: *Match client sweep — reqBeginMatch is
 * the native layer under Tiên Tôn rqBeginMatch(2171); ttiScoreAward
 * is display-only win/streak points, no separate claim RPC.
 *   node --test tests/logic/pvp-lane18-round82.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('match sweep mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.match(s, /rqBeginMatch/);
  assert.match(s, /rqcelMatch/);
  assert.doesNotMatch(s, /ttiScoreAward/);
});
