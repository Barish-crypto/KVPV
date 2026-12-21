/* Lane 18 PvP round 183: client *Fight* scan — marryFight owned
 * by 65, cpFight/warFight candidate lane 4/7, rest fight-value UI.
 *   node --test tests/logic/pvp-lane18-round183.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('marryFight owned', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /marryFight/);
});
