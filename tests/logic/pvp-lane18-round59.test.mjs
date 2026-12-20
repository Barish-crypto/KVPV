/* Lane 18 PvP round 59: 71-basic target types — 1 monster / 4
 * player both valid in scene 84; native selectTar(2,-1)/(1,-1)
 * alternates every 3s on target loss (team filtering is native,
 * module never picks a target itself).
 *   node --test tests/logic/pvp-lane18-round59.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('71-basic target type 1/4, native retarget', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/71-kiem-khieu-basic.mjs'), 'utf8');
  assert.match(s, /\[1,4\]\.includes\(Number\(target/);
  assert.match(s, /selectTar\(S\.retargetKind,-1\)/);
  assert.match(s, /lastRetargetAt>=3000/);
});
