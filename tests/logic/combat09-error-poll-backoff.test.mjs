import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/09-combat-engine.mjs', import.meta.url), 'utf8');
// Error reason used to poll at 10ms: throw loop. Now escalating backoff.
test('combat-engine error poll backs off and resets', () => {
  assert.match(src, /S\.errorStreak=\(Number\(S\.errorStreak\)\|\|0\)\+1;/);
  assert.match(src, /else S\.errorStreak=0;/);
  assert.match(src, /return Math\.min\(30000,1000\*2\*\*Math\.min\(Math\.max\(\(Number\(S\.errorStreak\)\|\|1\)-1,0\),5\)\);/);
});
