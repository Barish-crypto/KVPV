/* Lane 18 PvP round 159: allowKNB/allowPurchase false in status.
 *   node --test tests/logic/pvp-lane18-round159.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('no spend flags', () => {
  assert.match(fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8'),
    /allowKNB:false/);
  assert.match(fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8'),
    /allowPurchase:false/);
});
