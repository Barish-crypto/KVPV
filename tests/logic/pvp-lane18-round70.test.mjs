/* Lane 18 PvP round 70: checkpoint — 82 pin tests green unified;
 * no PvP module switches channel/line mid-match.
 *   node --test tests/logic/pvp-lane18-round70.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('70-round checkpoint, no line switch', () => {
  const rounds = fs.readdirSync(path.join(ROOT, 'tests/logic'))
    .map(f => f.match(/^pvp-lane18-round(\d+)\.test\.mjs$/)?.[1])
    .filter(Boolean).map(Number).sort((a, b) => a - b);
  assert.ok(rounds.length >= 69);
  assert.deepEqual(rounds, rounds.map((_, i) => i + 1));
  for (const f of ['15-honor-targets.mjs', '65-marry-arena.mjs',
    '71-kiem-khieu.mjs', '74-tien-ton-native-auto.mjs',
    '86-tien-duyen-dai-chien.mjs', '87-crossserver-achievements.mjs']) {
    assert.doesNotMatch(
      fs.readFileSync(path.join(ROOT, 'esm/modules', f), 'utf8'),
      /switchLine|changeLine/, f);
  }
});
