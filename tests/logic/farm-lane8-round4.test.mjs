/* Lane 8 round 4 (2026-12-20): round 3 measured signals, round 4 acts.
 * Before: spotGrade/pendingEntryAgeMs/bossMismatchCount were display-only.
 * After: thin bãi 2 slices moves, pending entry 30s escalates,
 * boss mismatch 30s adopts the actual level.
 *   node --test tests/logic/farm-lane8-round4.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const tower = read('esm/modules/11-auto-tianquan.mjs');
const farm = read('esm/modules/12-basic-outside.mjs');
const beast = read('esm/modules/23-beast-island.mjs');

test('thin farm spot for two slices moves the anchor', () => {
  assert.match(farm, /if\(\(S\.area\.members\|\|0\)>0&&\(S\.area\.members\|\|0\)<=2\)\{F\.thinSlices\+\+;/);
  assert.match(farm, /if\(F\.thinSlices>=2\)\{S\.area\.expMovePending=true;F\.expReason='farm_spot_thin_move';F\.thinSlices=0;\}/);
});

test('pending tower entry unconfirmed for 30s escalates to re-press', () => {
  assert.match(tower, /if\(!verifiedInsideTQ\(scope\)&&autoVuot\.loop\.pendingEntryAt&&Date\.now\(\)-autoVuot\.loop\.pendingEntryAt>=30000\)\{/);
  assert.match(tower, /autoVuot\.loop\.entryTimeouts\+\+;/);
  assert.match(tower, /entry_pending_timeout:entry_rejected_give_up/);
});

test('boss mismatch for 30s adopts actual level, manual override kept', () => {
  assert.match(beast, /if\(mismatchKey&&manualBossLevel==null&&Date\.now\(\)-S\.bossMismatchSince>=30000\)/);
  assert.match(beast, /S\.bossAdaptedLevel=preferred\.level;/);
  assert.match(beast, /const wanted=manualBossLevel\?\?\(S\.bossAdaptedLevel\|\|bossOrder/);
});
