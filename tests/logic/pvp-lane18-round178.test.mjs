/* Lane 18 PvP round 178: hooks released on stop/actor change.
 *   node --test tests/logic/pvp-lane18-round178.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('hooks released', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(s, /restore\(G\.selector\);restore\(G\.combat\)/);
  assert.ok([...s.matchAll(/releaseHooks\(\)/g)].length >= 3);
});
