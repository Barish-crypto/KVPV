/* Lane 18 PvP round 51: Arena records/rank are display only
 * (getArenaChallengeRecord/getArenaRank + cfg lookups); no win-
 * streak claim RPC exists. Rank reward stays mail (lane 4).
 * 04-engine was deleted; 38 is the remaining Arena executor and no
 * module anywhere may call the display RPCs as claims.
 *   node --test tests/logic/pvp-lane18-round51.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8');
const pin04Gone = () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'esm/modules/04-engine.mjs')), false,
    '04-engine.mjs is absent');
  assert.ok(!fs.readFileSync(path.join(ROOT, 'esm/manifest.json'), 'utf8')
    .includes('04-engine'), '04-engine is not in esm/manifest.json');
};

test('no invented Arena streak claim', () => {
  pin04Gone();
  assert.doesNotMatch(read('38-reborn-executors.mjs'),
    /getArenaChallengeRecord\(|getArenaRank\(/,
    '38 display RPCs not called as claims');
  for (const f of fs.readdirSync(path.join(ROOT, 'esm/modules')).filter(n => n.endsWith('.mjs')))
    assert.doesNotMatch(read(f), /getArenaChallengeRecord\(|getArenaRank\(/,
      f + ' display RPCs not called as claims');
});
