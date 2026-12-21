/* Lane 18 PvP round 105: *FireGod sweep — fireGodInfo state only,
 * 15 uses team check (round 53), no claim RPC.
 *   node --test tests/logic/pvp-lane18-round105.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('firegod sweep mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/15-honor-targets.mjs'), 'utf8');
  assert.match(s, /fireGodInfo|getMyFightTeamId/);
});
