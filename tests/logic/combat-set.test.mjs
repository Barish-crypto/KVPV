/* Character + pet combat set (2026-12-15), client-first:
 * pet 4001 finisher, Phuc Oa Tien Ky rotation all maps, approach dead-zone,
 * mount 5423-5431, passive filter, 7703 team destination, TH dmg/lock rank,
 * hpGate hp_pct only without trusted estimate. */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const src50 = readFileSync(path.join(ROOT, 'esm/modules/50-companion-combat.mjs'), 'utf8');
const src08 = readFileSync(path.join(ROOT, 'esm/modules/08-range-evidence.mjs'), 'utf8');

test('pet casts 4001 when native due, basic 8012 is filler', () => {
  assert.match(src50, /petSkill===null&&id===4001/);
  assert.match(src50, /Number\(petSkill\[1\]\)<=Date\.now\(\)&&cooldownWaitMs\(4001,'pet'\)<=0/);
  assert.match(src50, /4001:5000/);
});
test('Phuc Oa rotates Tien Ky on every map, basic never _rtt[0]', () => {
  assert.match(src50, /if\(key==='fuwa'&&selector&&!forcedPreview\)\{/);
  assert.doesNotMatch(src50, /ready\.find\(row=>Number\(row\?\.\[0\]\)>0\)/);
});
test('approach castDistance 240 kills 90-240 dead zone', () => {
  assert.equal((src50.match(/castDistance:240/g) || []).length, 3);
  assert.doesNotMatch(src50, /castDistance:90/);
});
test('mount order includes 5423-5431, passive rows filtered, 7703 to role', () => {
  assert.match(src50, /5423,5424,5425,5426,5427,5428,5429,5430,5431,5406/);
  assert.match(src50, /COMPANION_PASSIVE_NON_CAST\.has\(Number\(row\[0\]\)\)/);
  assert.match(src50, /\(targetKind===1\|\|targetKind===2\)\?role:target/);
});
test('TH rank by damage per lock-second, hpGate finisher rules', () => {
  assert.match(src08, /score:exhausted\|\|dead\?-1:ucb\*1000\/\(TH_LOCK_MS\[r\.id\]\|\|1000\)/);
  assert.match(src08, /if\(!\(est>0\)&&cur\/max\*100<=cfg\.hpPct\)/);
});
