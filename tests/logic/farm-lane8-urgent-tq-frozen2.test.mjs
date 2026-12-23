/* Lane 8 urgent 2026-12-23 08:11 VN: TQ still frozen after wave-gap fix.
 * 1) target-id flicker reset stall progress clock forever -> thrash cap.
 * 2) frozenStageExit required isInMission, false during live-wave freeze.
 *   node --test tests/logic/farm-lane8-urgent-tq-frozen2.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');
const modes = readFileSync(path.join(ROOT, 'esm/modules/09-modes.mjs'), 'utf8');
test('target thrash does not reset stall clock', () => {
  assert.match(tq, /if\(S\.keyChanges<4\|\|!S\.progressAt\)S\.progressAt=now;/);
  assert.match(tq, /S\.keyChanges=\(Number\(S\.keyChanges\)\|\|0\)\+1;/);
});
test('blind/no-cast frozen exit not blocked by isInMission false', () => {
  assert.match(modes, /\(stage\?\.isInMission!==true&&!blindAllowExit\)/);
});
