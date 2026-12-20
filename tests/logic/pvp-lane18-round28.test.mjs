/* Lane 18 PvP round 28: client mine re-verified — PeakArena/FightArena
 * are UI views only (P_FightArenaView, P_ArenaRankAlert...); the only
 * arena rank-reward path is checkIsGetArenaReward + mail getAward,
 * already claimed by lane 4 mail claim. Pin: no scope module invents
 * a Peak/Fight arena RPC.
 *   node --test tests/logic/pvp-lane18-round28.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('no invented Peak/Fight arena RPC in PvP scope', () => {
  const scope = ['15-honor-targets.mjs', '30-tienvi-goals.mjs',
    '65-marry-arena.mjs', '71-kiem-khieu.mjs', '71-kiem-khieu-basic.mjs',
    '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
    '87-crossserver-achievements.mjs', '38-reborn-executors.mjs'];
  for (const f of scope) {
    const s = fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
    assert.doesNotMatch(s, /PeakArena|FightArena/,
      f + ' must not invent UI-only arena RPCs');
  }
});
