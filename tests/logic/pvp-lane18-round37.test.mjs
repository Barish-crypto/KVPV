/* Lane 18 PvP round 37: 75-pvp-luofeng does not exist in this base
 * (75 is dragon-boat); luoFeng is a Tian Quan profile inside
 * 08-range-evidence (lane 1 scope). Pin: no luofeng module file,
 * lane 18 does not invent one.
 *   node --test tests/logic/pvp-lane18-round37.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('no luofeng PvP module to audit in this base', () => {
  const files = fs.readdirSync(path.join(ROOT, 'esm/modules'));
  assert.ok(!files.some(f => /luofeng/i.test(f)),
    'luoFeng lives in 08 TQ profile, not a PvP module');
  assert.ok(files.includes('75-dragon-boat-auto.mjs'));
});
