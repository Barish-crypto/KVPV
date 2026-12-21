/* Lane 18 PvP round 171: 65 award defer after max fails,
 * battle-first reason.
 *   node --test tests/logic/pvp-lane18-round171.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('award defer bounded', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.match(s, /f\.n>=AWARD_MAX_FAILS/);
  assert.match(s, /arena_award_deferred_battle_first/);
});
