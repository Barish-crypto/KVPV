/* Lane 18 PvP round 164: 71 attempts persisted localStorage
 * covers pending across reload, prune 150.
 *   node --test tests/logic/pvp-lane18-round164.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('71 attempts persisted', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/71-kiem-khieu.mjs'), 'utf8');
  assert.match(s, /slice\(-150\)/);
  assert.match(s, /localStorage\?\.setItem\(storage,JSON\.stringify\(attempts\)\)/);
});
