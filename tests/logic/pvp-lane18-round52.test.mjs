/* Lane 18 PvP round 52: Kiem Khieu enterInfo fields — [1]
 * registered, [2] damage, [3] received rewards; [0] unused by
 * client UI too, no hidden win/loss reward field.
 *   node --test tests/logic/pvp-lane18-round52.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('71 uses enterInfo 1/2/3 only', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/71-kiem-khieu.mjs'), 'utf8');
  assert.match(s, /info\[1\]/);
  assert.match(s, /info\[2\]/);
  assert.match(s, /info\[3\]/);
  assert.doesNotMatch(s, /info\[0\]|info\[4\]/);
});
