/* Lane 18 PvP round 176: done latch only after boss exit.
 *   node --test tests/logic/pvp-lane18-round176.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('done latch after boss', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(s, /if\(S\.wasInBoss&&!inEvent\(\)&&!doneToday\(\)\)\{S\.doneDay=S\.dayKey/);
});
