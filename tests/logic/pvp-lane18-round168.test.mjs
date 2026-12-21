/* Lane 18 PvP round 168: 74 history bounded 40, carry 30.
 *   node --test tests/logic/pvp-lane18-round168.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('history bounded', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/74-tien-ton-native-auto.mjs'), 'utf8');
  assert.match(s, /history\.length>40/);
  assert.match(s, /carry\.history\.slice\(-30\)/);
});
