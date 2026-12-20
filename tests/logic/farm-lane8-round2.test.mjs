/* Lane 8 round 2 (2026-12-20): EXP-zero bãi moves, beast native quota max,
 * boss respawn wait inside the map is bounded.
 *   node --test tests/logic/farm-lane8-round2.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = f => readFileSync(path.join(ROOT, f), 'utf8');
const farm = read('esm/modules/12-basic-outside.mjs');
const beast = read('esm/modules/23-beast-island.mjs');

test('two EXP-zero slices request an anchor move to another cluster', () => {
  assert.match(farm, /if\(F\.expZeroSlices>=2\)\{S\.area\.expMovePending=true;F\.expReason='farm_exp_zero_move_spot';\}/);
  assert.match(farm, /if\(A\.expMovePending\)\{/);
  assert.match(farm, /A\.reason='reanchored_exp_zero';saveArea\(\);return;/);
  assert.match(farm, /A\.reason='exp_zero_no_other_cluster';/);
  // Move target must be outside the current anchor radius.
  assert.match(farm, /if\(ax\*ax\+ay\*ay<=AREA_RADIUS\*AREA_RADIUS\)continue;/);
});

test('beast quota limit is the native max, cap only as invalid fallback', () => {
  assert.match(beast, /return \{row,used,max,limit:valid\?max:cap,remaining:valid\?Math\.max\(0,max-used\):null\};/);
  assert.doesNotMatch(beast, /Math\.min\(cap,max\)/);
});

test('boss-only respawn wait exits after 90s, manual map kept', () => {
  assert.match(beast, /const bossOnly=d\.boss\.remaining>0&&d\.phoenix\.remaining===0&&!dragonPending;/);
  assert.match(beast, /if\(bossOnly&&now-S\.idleSince>=90000&&!S\.manualInside\)\{/);
  assert.match(beast, /exit\('boss_respawn_wait_exit'\);return;/);
  assert.match(beast, /boss_respawn_wait_exit:'chờ boss hồi quá 90 giây/);
});
