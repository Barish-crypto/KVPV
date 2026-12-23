/* Lane 8 urgent 2026-12-23 06:42 VN: TQ unstable. Wave-gap hold must run
 * before clearStageAuto, else every gap clears native auto latch and the
 * next wave cannot challenge / frozen-exit fires (self-exit instability).
 *   node --test tests/logic/farm-lane8-urgent-tq-stability.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');
test('wave-gap hold precedes clearStageAuto in quest-first branch', () => {
  const hold = tq.indexOf("autoVuot.lastReason='tq_hold_recent_live_wave'");
  const clear = tq.indexOf('clearStageAuto(qfTick.reason);');
  assert.ok(hold > 0 && clear > hold, 'hold before clear');
});
test('hold window stays 20s sustained empty', () => {
  assert.match(tq, /Date\.now\(\)-Number\(autoVuot\.lastLiveAt\|\|0\)<20000/);
});
