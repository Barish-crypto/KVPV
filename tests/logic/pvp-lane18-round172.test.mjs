/* Lane 18 PvP round 172: 74 matchStuckUntil carried in handoff,
 * restart backoff 60s after 3 retries.
 *   node --test tests/logic/pvp-lane18-round172.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('match stuck handoff', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.match(s, /matchStuckUntil:same\?carry\.matchStuckUntil\?\?0:0/);
  assert.match(s, /matchStuckUntil:S\.matchStuckUntil/);
  assert.match(s, /native_match_restart_backoff/);
});
