/* Lane 18 PvP round 142: storage keys actor-scoped (71 local,
 * 87 session).
 *   node --test tests/logic/pvp-lane18-round142.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('storage actor scoped', () => {
  assert.match(fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8'),
    /storageKey='KVPV_CROSSSERVER_ACHIEVEMENTS_V1_'\+actor/);
  assert.match(fs.readFileSync(
    path.join(ROOT, 'esm/modules/71-kiem-khieu.mjs'), 'utf8'),
    /kvpv\.kiem-khieu\.v1\./);
});
