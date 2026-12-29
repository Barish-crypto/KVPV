/* Lane 8 urgent 2026-12-23 04:10 VN: TQ không cast.
 * Soft cast recover at 15s no-progress: re-apply skill package +
 * armTianQuan + re-select; hard 30s latch clear also re-arms cast.
 *   node --test tests/logic/farm-lane8-urgent-tq-cast.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const tq = readFileSync(path.join(ROOT, 'esm/modules/11-auto-tianquan.mjs'), 'utf8');
test('soft cast recover at 15s re-arms combat', () => {
  assert.match(tq, /now-S\.progressAt>=15000&&now-S\.softAt>=15000/);
  assert.match(tq, /S\.castRecovers\+\+;rearmCast\(\);/);
  assert.match(tq, /autoVuot\.lastReason='tq_cast_recover';/);
});
test('rearmCast re-applies skill package and armTianQuan', () => {
  assert.match(tq, /KVPV_SKILL_PACKAGE\?\.applyToScope\?\.\(scope\?\.effectiveKind\?\?scope\?\.kind\?\?STAGE_KIND,farStandoffGoal\(\)\)/);
  assert.match(tq, /__getKVPV2\(\)\?\.armTianQuan\?\.\(\)/);
});
test('hard 30s recover also re-arms cast, progress resets soft clock', () => {
  assert.match(tq, /S\.recovers\+\+;S\.suppressUntil=now\+20000;rearmCast\(\);/);
  assert.match(tq, /hp<S\.bestHp\)\)\{S\.bestHp=hp;S\.progressAt=now;S\.softAt=0;S\.suppressUntil=0;/);
  assert.match(tq, /castRecovers:autoVuot\.tqStall\.castRecovers/);
});
