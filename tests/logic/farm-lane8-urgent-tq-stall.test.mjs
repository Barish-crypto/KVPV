/* Lane 8 URGENT 2026-12-22 18:37 VN: TQ đơ boss 100% ring 305.
 * maintainStageAuto returns true while alive, so latch-clear below tick
 * was unreachable; farm-stall far-ring is soft-heal only. tqStallWatch
 * inside maintain recovers after 30s no real progress.
 *   node --test tests/logic/farm-lane8-urgent-tq-stall.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');
test('tqStallWatch called in maintain before quest-first return', () => {
  assert.match(tq, /if\(tqStallWatch\(scope,m,alive,stallUser\)\)return true;[\s\S]{0,900}tq_stall_exit_window[\s\S]{0,200}const qf=questFirstGate\(\);/);
});
test('stall recover clears auto latch and reselects after 30s no progress', () => {
  assert.match(tq, /if\(now-S\.progressAt<30000\|\|now-S\.at<30000\)return false;/);
  assert.match(tq, /autoVuot\.lastReason='tq_stall_recover';/);
  assert.match(tq, /user\?\.selectTar\?\.\(1,-1\)/);
});
test('HP dropping resets stall clock, never interrupted', () => {
  assert.match(tq, /if\(Number\.isFinite\(hp\)&&\(S\.bestHp===null\|\|hp<S\.bestHp\)\)\{S\.bestHp=hp;S\.progressAt=now;S\.softAt=0;S\.suppressUntil=0;return false;\}/);
});
test('status exposes tqStall', () => {
  assert.match(tq, /tqStall:\{recovers:autoVuot\.tqStall\.recovers/);
});
