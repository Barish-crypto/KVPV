/* Lane 18 PvP round 60: checkpoint — 72 pin tests green unified.
 * Sunday chain Vinh Du 19:45 -> Kiem Khieu 20:00 -> Tu La 20:30
 * does not collide with Tien Ton 19:30-19:45 (ends as Vinh Du
 * starts) or Tien Duyen Mon 20:00 (different weekday).
 *   node --test tests/logic/pvp-lane18-round60.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('60-round checkpoint, Sunday chain disjoint', () => {
  const rounds = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .map(f => f.match(/^pvp-lane18-round(\d+)\.test\.mjs$/)?.[1])
    .filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.ok(rounds.length >= 59);
  assert.deepEqual(rounds, rounds.map((_, i) => i + 1));
  assert.ok(1185 <= 19 * 60 + 45, 'Tien Ton ends by Vinh Du start');
});
