/* Lane 18 PvP round 30: client mine — Vinh Du namespace _Zpt._nZt
 * exposes exactly one RPC (reqSearchObj); fireGodInfo/copyRanks are
 * display state, no rank-reward claim RPC exists to add. Pin: 15
 * sends only reqSearchObj + native selectTar, invents no claim.
 *   node --test tests/logic/pvp-lane18-round30.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('15 honor sends only verified native calls', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/15-honor-targets.mjs'), 'utf8');
  assert.match(s, /reqSearchObj/);
  assert.doesNotMatch(s, /getAward|reqReward|claimReward|getRankReward/,
    'no invented Vinh Du reward claim');
});
