import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-modes.mjs', import.meta.url), 'utf8');
// lastMaintenanceAt was declared -Infinity and never assigned: the 2s
// maintenance branch ran on every 250ms syncMap tick.
test('09-modes maintenance stamps lastMaintenanceAt', () => {
  assert.match(src, /Date\.now\(\)-lastMaintenanceAt>=2000\)\{\s*\n(?:\s*\/\/[^\n]*\n)*\s*lastMaintenanceAt=Date\.now\(\);/);
});
// Cached boss proof resets to false per wave; `cached ?? fresh` never
// reached fresh, so blind accrued on the first pass despite a live boss.
test('09-modes bossProof uses fresh proof on the same pass', () => {
  assert.doesNotMatch(src, /_cachedBossProof\?\?/);
  assert.match(src, /const freshProof=isTq&&__getKVPV10\(\)\?\.status\?\.\(\)\?\.stageBossMatches===true;/);
  assert.match(src, /const bossProof=isTq&&\(S\._cachedBossProof===true\|\|freshProof\);/);
});
