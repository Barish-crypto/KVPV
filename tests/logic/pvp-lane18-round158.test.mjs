/* Lane 18 PvP round 158: 74 native auto owned/restored only
 * when owned.
 *   node --test tests/logic/pvp-lane18-round158.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('native auto owned restore', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.match(s, /if\(S\.ownedAuto&&owned\(\)&&model\(\)\?\.atMatch===true\)/);
  assert.match(s, /allowPurchase:false/);
});
