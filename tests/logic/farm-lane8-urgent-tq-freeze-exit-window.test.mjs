/* Urgent 2026-12-23 14:47 VN: TQ frozen while Abigail asleep.
 * Hard stall recover cleared native auto latch, but maintainStageAuto
 * re-armed it next tick (same owner passes stage-auto gate), so frozen
 * exit never got a window. Pin the 20s suppress window + HP-progress clear.
 *   node --test tests/logic/farm-lane8-urgent-tq-freeze-exit-window.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');
test('hard recover opens 20s exit window', () => {
  assert.match(tq, /S\.suppressUntil=now\+20000;rearmCast\(\);/);
});
test('maintain holds re-arm during window', () => {
  assert.match(tq, /tq_stall_exit_window/);
  assert.ok(tq.indexOf('tq_stall_exit_window') < tq.indexOf("stage_auto_rearmed_wave"));
});
test('real HP progress clears window', () => {
  assert.match(tq, /hp<S\.bestHp\)\)\{S\.bestHp=hp;S\.progressAt=now;S\.softAt=0;S\.suppressUntil=0;/);
});
