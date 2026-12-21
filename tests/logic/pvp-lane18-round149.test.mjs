/* Lane 18 PvP round 149: event windows — Tiên Tôn 19:30-19:45
 * (1170-1185), Tiên Duyên Mon 20:00-20:25 (1200-1225).
 *   node --test tests/logic/pvp-lane18-round149.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('event windows', () => {
  assert.match(fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8'),
    /windowStart:1170,windowEnd:1185/);
  assert.match(fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8'),
    /weekday===1&&c\.minute>=1200&&c\.minute<1225/);
});
