/* Lane 18 PvP round 124: arena challenge arg -1 normal / 1 quick,
 * both paths honor quick-mode state.
 *   node --test tests/logic/pvp-lane18-round124.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('arena challenge arg mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/38-reborn-executors.mjs'), 'utf8');
  assert.match(s, /challengeArena\(p\.target\.id,p\.quick\?1:-1\)/);
});
