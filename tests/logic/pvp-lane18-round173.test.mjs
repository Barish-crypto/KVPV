/* Lane 18 PvP round 173: 74 clock cache 900ms TTL.
 *   node --test tests/logic/pvp-lane18-round173.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('clock cache ttl', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.match(s, /now-S\.clockCacheAt<900/);
});
