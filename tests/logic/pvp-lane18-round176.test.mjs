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
  // Latch only after a stable common-scene exit (>=2s), so a scene
  // flicker/kick mid-boss cannot falsely finish the event.
  assert.match(s, /if\(S\.wasInBoss&&!inside&&!doneToday\(\)\)\{/);
  assert.match(s, /if\(!common\(\)\)\{S\.bossExitAt=0;/);
  assert.match(s, /Date\.now\(\)-outAt<2000/);
  assert.match(s, /S\.doneDay=S\.dayKey;S\.bossExitAt=0;/);
});
