/* Lane 18 PvP round 32: client mine Tien Duyen — entry is generic
 * rqEtScene, in-map battle is marryBattle's native path; no
 * participation/rank reward RPC exists in the marry namespace
 * (only BuyMarryArenaTimes, which must never be called).
 *   node --test tests/logic/pvp-lane18-round32.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('86 entry-only, no invented reward claim, never buys', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(s, /rqEtScene/);
  assert.doesNotMatch(s, /BuyMarryArenaTimes|getAward|reqReward|claimReward/);
});
