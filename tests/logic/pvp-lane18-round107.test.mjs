/* Lane 18 PvP round 107: *Champion sweep — isChampion state only,
 * 71 keeps champion via keepOutSize retry (round 29).
 *   node --test tests/logic/pvp-lane18-round107.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('champion sweep mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/71-kiem-khieu.mjs'), 'utf8');
  assert.match(s, /isChampion===true/);
  assert.match(s, /reqKeepOutSize/);
});
