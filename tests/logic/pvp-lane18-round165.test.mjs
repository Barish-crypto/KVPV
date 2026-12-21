/* Lane 18 PvP round 165: 87 acked/lastClaim persisted session
 * + handoff.
 *   node --test tests/logic/pvp-lane18-round165.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('acked persisted', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/87-crossserver-achievements.mjs'), 'utf8');
  assert.match(s, /acked:S\.acked,lastClaim:S\.lastClaim/);
  assert.match(s, /S\.acked=Number\(x\.acked\)\|\|0/);
  assert.match(s, /S\.lastClaim=carry\.lastClaim\|\|0/);
});
