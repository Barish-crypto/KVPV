/* Lane 8 round 6 (2026-12-20): round 5 capped train by policy, round 6
 * measures the real ratio and remembers proven spots; entry timeouts
 * back off exponentially; adapted boss level expires at 05:00 game day.
 *   node --test tests/logic/farm-lane8-round6.test.mjs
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

test('real train ratio is measured, not just policy', () => {
  assert.match(farm, /if\(sliceExpired\)\{F\.trainMs\+=FARM_SLICE_MS;/);
  assert.match(farm, /trainRatioPct:\(S\.farm\.trainMs\+S\.farm\.restMs\)>0\?Math\.round\(S\.farm\.trainMs\/\(S\.farm\.trainMs\+S\.farm\.restMs\)\*100\):null,/);
});

test('densest bãi per scene is remembered and preferred on move', () => {
  assert.match(farm, /if\(members>=8&&\(!A\.bestSpot\|\|A\.bestSpot\.scene!==A\.scene\|\|members>A\.bestSpot\.members\)\)/);
  assert.match(farm, /const best=A\.bestSpot&&A\.bestSpot\.scene===A\.scene&&/);
  assert.match(farm, /if\(best\)\{nearest=\{x:best\.cx,y:best\.cy\};\}/);
});

test('entry timeouts back off exponentially, confirmed entry resets', () => {
  assert.match(tower, /autoVuot\.loop\.entryBackoffUntil=manualRetry\?0:[\s\S]{0,40}Date\.now\(\)\+Math\.min\(300000,30000\*Math\.pow\(2,autoVuot\.loop\.entryTimeouts-1\)\);/);
  assert.match(tower, /if\(Date\.now\(\)<autoVuot\.loop\.entryBackoffUntil\)\{autoVuot\.lastReason='entry_backoff';return false;\}/);
  assert.match(tower, /clearEntryPending\(\);clearEntryBackoff\(\);autoVuot\.loop\.entryTimeouts=0;autoVuot\.loop\.entryBackoffUntil=0;/);
});

test('adapted boss level expires at 05:00 game-day reset', () => {
  assert.match(beast, /const gameDay=Math\.floor\(\(Date\.now\(\)\+2\*3600000\)\/86400000\);/);
  assert.match(beast, /if\(S\.bossAdaptedLevel&&S\.bossAdaptedDay!==gameDay\)\{S\.bossAdaptedLevel=0;S\.bossAdaptedDay=0;\}/);
});
