/* Lane 18 PvP round 93: 04-engine diff is confined to the Arena
 * quest region (5 hunks around line 19228-19525 at base) — low
 * merge-conflict surface with lanes 1/9.
 *   node --test tests/logic/pvp-lane18-round93.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('arena quest markers present in 04', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/04-engine.mjs'), 'utf8');
  assert.match(s, /challengeArena/);
  assert.match(s, /flushArena/);
});
