/* Movement/CDP (2026-12-15): Abigail suspected character movement.
 * CDP press on canvas = click-to-move order cancelling native moveTo. */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => readFileSync(path.join(ROOT, f), 'utf8');

test('CDP input never presses canvas (no click-to-move order)', () => {
  const src = read('edge-addon/input-click.js');
  assert.doesNotMatch(src, /mousePressed/);
  assert.match(src, /mouseMoved/);
  assert.match(src, /browser_input_moved_no_press/);
  assert.match(src, /pressSuppressed/);
});
test('keeper exposes movement diagnostic for CDP monitor', () => {
  const src = read('esm/modules/09-range-keeper310.mjs');
  assert.match(src, /moveDiag:\{waypoint:S\.lastWaypoint/);
  assert.match(src, /movedSinceWaypoint/);
  assert.match(src, /why:'ring_goal'/);
  assert.match(read('monitor-local.cjs'), /moveDiag:rk\.moveDiag/);
});
test('approach stall cannot block casting forever', () => {
  const src = read('esm/modules/12-basic-outside.mjs');
  assert.match(src, /approach_stall_cast_fallback/);
  assert.match(src, /approachStall\.since>=3000/);
});
test('companion approach fallback latches, no 1-tick-per-3s cast window', () => {
  const src = read('esm/modules/50-companion-combat.mjs');
  assert.match(src, /approachFallbackUntil\[key\]=nowFallback\+10000/);
  assert.match(src, /approach_fallback_casting/);
  assert.match(src, /approachDistance/);
});
