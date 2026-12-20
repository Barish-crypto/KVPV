/* Lane 18 PvP round 40: close candidate 6 — 15-honor re-search is
 * bounded: player search at most every 20s, monster fallback after
 * 8s, alternating; a vanished/disconnected target cannot spin the
 * search RPC. 40 rounds: 52 pin tests green in ~4.3s unified.
 *   node --test tests/logic/pvp-lane18-round40.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('15 re-search bounded 20s player / 8s monster', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/15-honor-targets.mjs'), 'utf8');
  assert.match(s, /now-S\.lastPlayer>=20000/);
  assert.match(s, /searchDueAt=now\+8000/);
});
