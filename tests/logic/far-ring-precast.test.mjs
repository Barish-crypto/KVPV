/* Far-ring pre-cast positioning (2026-12-15): Abigail - Linh Lung / Phu Van /
 * Thien Quan must touch boss centre, run back out to the far ring and stand
 * there, only then cast. Gate lives in 08 tick reusing centreTapTick. */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const src = readFileSync(path.join(ROOT, 'esm/modules/08-range-evidence.mjs'), 'utf8');

test('pre-cast centre sequence gates cast once per boss/wave in far rings', () => {
  assert.match(src, /precast\/'\+String\(scope\.kind\)/);
  assert.match(src, /ST\.centerTap\.doneKey!==preKey&&\s*\n\s*centreTapTick\(r,scope,r\.c\.target,preKey\)/);
  assert.match(src, /precast_centre_/);
  // gate sits before towerFinish/fastCast paths
  assert.ok(src.indexOf('precast_centre_') < src.indexOf('if(towerFinish()&&canFight())'));
});

test('centre tap polls fast only while active, governor-capped, no permanent polling', () => {
  assert.match(src, /ST\?\.centerTap\?\.active===true\)return Math\.max\(4,Math\.min\(floor\|\|4,25\)\);/);
});

test('gated/transforming scope cannot park cast (centreTapTick false falls through)', () => {
  assert.match(src, /function centreTapAllowed\(scope\)\{[\s\S]*?!transforming\(\)/);
});
