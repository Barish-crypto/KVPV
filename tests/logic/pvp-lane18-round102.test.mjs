/* Lane 18 PvP round 102: *Marry sweep — intimacy/task rewards
 * already in red-dot/daily/engine; 65 only arena awards.
 *   node --test tests/logic/pvp-lane18-round102.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('marry sweep mapped', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/65-marry-arena.mjs'), 'utf8');
  assert.doesNotMatch(s, /GetMarryIntimacyLevelReward|GetMarryTaskReward/);
  assert.match(s, /GetMarryArenaDailyAward/);
});
