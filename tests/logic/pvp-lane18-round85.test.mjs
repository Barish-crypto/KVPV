/* Lane 18 PvP round 85: *Seg client sweep — marry seg award only,
 * claimed by 65; seg getters are display state.
 *   node --test tests/logic/pvp-lane18-round85.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('seg sweep mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /GetMarryArenaSegAward/);
});
