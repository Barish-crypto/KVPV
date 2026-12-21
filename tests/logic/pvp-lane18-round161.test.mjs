/* Lane 18 PvP round 161: 74 claimBackoff carried in handoff
 * (reload must not reset 5-min claim backoff).
 *   node --test tests/logic/pvp-lane18-round161.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('claimBackoff handoff', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.match(s, /claimBackoff:same\?carry\.claimBackoff\?\?0:0/);
  assert.match(s, /claimBackoff:S\.claimBackoff/);
});
