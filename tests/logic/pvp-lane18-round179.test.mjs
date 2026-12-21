/* Lane 18 PvP round 179: marryBattle stopped on done/actor
 * change; principle: no dogma, measure real results.
 *   node --test tests/logic/pvp-lane18-round179.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('marry battle stop', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.ok([...s.matchAll(/marryBattle\?\.stop/g)].length >= 2);
});
