/* Lane 18 PvP round 58: Tien Duyen done-latch only after being in
 * boss map 2812 and leaving the event; leaving a stage map before
 * the boss does not latch done, re-entry stays possible in window.
 *   node --test tests/logic/pvp-lane18-round58.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('86 done-latch requires boss visit', () => {
  const s = fs.readFileSync(
    path.join(ROOT, 'esm/modules/86-tien-duyen-dai-chien.mjs'), 'utf8');
  assert.match(s, /S\.wasInBoss&&!inEvent\(\)&&!doneToday\(\)/);
  assert.match(s, /BOSS=2812,STAGES=\[2811,2813\]/);
});
