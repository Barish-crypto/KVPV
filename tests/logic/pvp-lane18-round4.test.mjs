/* Lane 18 PvP round 4 pin (static, 04-engine V8.6.5 Arena quest 165):
 * no-safe-opponent must free-flush the opponent list (bounded/day),
 * and a silently swallowed challenge must retry after 10 minutes
 * instead of latching the same signature forever. No buying/reset.
 *   node --test tests/logic/pvp-lane18-round4.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const src = fs.readFileSync(path.join(ROOT, 'esm/modules/04-engine.mjs'), 'utf8');
const seg = src.slice(src.indexOf('KE THANG LAM VUA'), src.indexOf('V8.6.6'));
assert.ok(seg.length > 5000, 'V865 arena segment found');

test('no-safe-opponent flushes free opponent list, bounded per day', () => {
  assert.match(seg, /maxFlushesPerDay:10,flushCooldownMs:30000/);
  assert.match(seg, /p\.step==='no-safe-opponent'&&S\.flushes<C\.maxFlushesPerDay/);
  assert.match(seg, /api\(\)\.flushArena\(\)/);
  assert.match(seg, /S\.flushes=0;S\.lastFlushAt=0;\}/, 'flush budget resets daily');
});

test('swallowed challenge retries after 10min, caps unchanged', () => {
  assert.match(seg, /sameStateRetryMs:600000/);
  assert.match(seg, /if\(now\(\)-S\.lastRequestAt<C\.sameStateRetryMs\)return false;\s*\n\s*S\.attempts\.set\(p\.sig,0\);/);
  assert.match(seg, /maxRequestsSameState:2/);
  assert.match(seg, /maxChallengesPerQuest:10/);
  assert.match(seg, /allowBuyAttempts:false,allowResetCooldown:false/);
  assert.doesNotMatch(seg, /resetEnterCD|BuyMarryArenaTimes|buyAttempts\(/);
});
