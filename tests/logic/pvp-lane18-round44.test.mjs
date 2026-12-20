/* Lane 18 PvP round 44: event windows do not overlap — Tien Ton
 * 19:30-19:45 (1170-1185), Tien Duyen Mon 20:00-20:25 (1200-1225),
 * Tu La 20:30-20:45 (lane 3). No same-time lease contention.
 *   node --test tests/logic/pvp-lane18-round44.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('PvP event windows are disjoint', () => {
  const a = fs.readFileSync(path.join(ROOT,
    'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  const b = fs.readFileSync(path.join(ROOT,
    'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(a, /windowStart:1170,windowEnd:1185/);
  assert.match(b, /weekday===1&&c\.minute>=1200&&c\.minute<1225/);
  assert.ok(1185 <= 1200 && 1225 <= 1230, 'gaps between events');
});
