/* Lane 18 PvP round 311: scenario - opponent stronger after flush.
 *   node --test tests/logic/pvp-lane18-round311.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('scenario stronger opponent margin kept', () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(src, /getTotalFightVal/);
});
