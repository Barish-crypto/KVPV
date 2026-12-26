/* Lane 8 round 90 (2026-12-22) URGENT live: overlay 'Thien Quan
 * 3/3 stack Tu Vuot!' but actor walks in town/other mission map,
 * never enters. Causes: enterFromCommon only accepted OUTSIDE
 * scope (OTHER_MAP/mission silently refused), stageGate denied
 * native_auto_on and waiting_stage_spawn on the entry path.
 * Entry now accepts any non-far scope, bounded by pendingEntry,
 * and entry path bypasses those two in-stage denies; quest-first,
 * event hold, manual, dead/user-UI gates unchanged.
 *   node --test tests/logic/farm-lane8-round90.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');

test('TQ entry from other/mission map at 3 stacks', () => {
  assert.match(tq, /if\(\(scope\?\.inside===true\|\|FAR_SCOPES\.includes\(String\(scope\?\.kind\?\?''\)\)\)&&!manualForce\)return false;/);
  assert.match(tq, /if\(autoVuot\.loop\.pendingEntryAt\)\{autoVuot\.lastReason='entry_pending';return false;\}/);
  assert.match(tq, /if\(autoVuot\.nativeAuto&&!entry\)return deny\('native_auto_on'\);/);
  assert.match(tq, /if\(!entry&&stage\?\.isInMission===true&&alive===0\)/);
  assert.doesNotMatch(tq, /kind\?\?''\)!=='OUTSIDE'/);
});
