/* Lane 18 PvP round 162: 65 queriedAt carried in handoff.
 *   node --test tests/logic/pvp-lane18-round162.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('queriedAt handoff', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /queriedAt:same\?Number\(c\.queriedAt\)\|\|0:0/);
  assert.match(s, /queriedAt:S\.queriedAt/);
});
