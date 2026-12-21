/* Lane 18 PvP round 181: client *Pk* scan — topPk (Đỉnh Cao
 * scene 2161) already owned by lane 3 daily-core; CampBattlePk
 * candidate lane 4/7; rest Pkg/red packet.
 *   node --test tests/logic/pvp-lane18-round181.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('topPk owned by daily', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/03-daily-core.mjs'), 'utf8');
  assert.match(s, /rqEtScene\(2161\)/);
  assert.match(s, /topPkData\[2\]/);
});
