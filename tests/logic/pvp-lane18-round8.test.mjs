/* Lane 18 PvP round 8: lane-wide invariants over the 8 PvP modules.
 * Measurable evolution vs rounds 1-7 (single-module fixes): these pins
 * cover the whole scope at once and fail if any module regresses to a
 * permanent latch or a spend path.
 *  1. No module stops permanently on transient actor mismatch.
 *  2. Every module reports an actor-wait reason instead of stale state.
 *  3. No module calls a buy/reset-cooldown RPC.
 *   node --test tests/logic/pvp-lane18-round8.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const SCOPE = [
  '15-honor-targets.mjs', '30-tienvi-goals.mjs', '65-marry-arena.mjs',
  '71-kiem-khieu.mjs', '71-kiem-khieu-basic.mjs',
  '74-tien-ton-native-auto.mjs', '86-tien-duyen-dai-chien.mjs',
  '87-crossserver-achievements.mjs',
];
const src = Object.fromEntries(SCOPE.map(f =>
  [f, fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8')]));

test('no PvP module stops permanently on actor mismatch', () => {
  for (const [f, s] of Object.entries(src)) {
    assert.doesNotMatch(s, /if\(![^\n)]*(?:own|owned|valid)\(\)[^\n)]*\)\s*\{?\s*stop\(/,
      f + ' must wait out actor mismatch, not stop');
  }
});

test('every PvP module reports actor-wait state honestly', () => {
  const reporting = SCOPE.filter(f =>
    /waiting_actor|actor_changed|actor_or_manual_guard/.test(src[f]));
  assert.deepEqual(reporting.sort(), [...SCOPE].sort(),
    'all 8 scope modules report actor state');
});

test('no PvP module calls buy/reset-cooldown RPCs', () => {
  for (const [f, s] of Object.entries(src)) {
    assert.doesNotMatch(s,
      /BuyMarryArenaTimes|resetEnterCD|buyAttempts|rqBuy|BuyArena/,
      f + ' must never spend');
  }
});
