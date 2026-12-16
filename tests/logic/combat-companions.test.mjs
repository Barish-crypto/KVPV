/* All five companions must cast (2026-12-15): Linh Thu pet, Ngu Thu ride,
 * Than Thu, Phuc Oa fuwa, Dinh Thu mansion. */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const src = readFileSync(path.join(ROOT, 'esm/modules/50-companion-combat.mjs'), 'utf8');

test('all five companion lanes dispatched with types', () => {
  assert.match(src, /\['pet',2,/);
  assert.match(src, /\['fuwa',9,/);
  assert.match(src, /\['ride',7,rideOn\],\['than_thu',7,thanThuOn\],\['mansion',12,mansionOn\]/);
});
test('ride/than_thu only cast rows present in _rtt or _wet, never fabricated', () => {
  assert.match(src, /selector\?\._wet/);
  assert.match(src, /if\(!existing\.length\)return null;/);
  assert.doesNotMatch(src, /candidates=existing\.length\?existing\.map\(row=>Number\(row\[0\]\)\):order\.slice\(\)/);
  assert.match(src, /waiting_native_'\+key\+'_skills/);
});
test('mansion has own rate lane, cursor, animation bypass', () => {
  assert.match(src, /mansionMaxPerSec:120,mansionMinGapMs:10/);
  assert.match(src, /mansion:rate\.mansionMaxPerSec/);
  assert.match(src, /key==='mansion'\?'mansionCursor'/);
  assert.match(src, /key!=='mansion'&&combat\._jh\?\.isPlaying/);
});
test('burst fairness: per-companion cap and lane gap on burst', () => {
  assert.match(src, /Math\.min\(4,/);
  assert.match(src, /const gap=laneGap\+rate\.backoffMs;/);
});
test('status per companion', () => {
  assert.match(src, /companions:Object\.fromEntries/);
  assert.match(src, /reasonByCompanion/);
  assert.match(src, /rejectedByCompanion/);
});
test('common gate self-heals: dynamic actor, scan always scheduled, start()', () => {
  assert.match(src, /function refreshActor\(\)/);
  assert.match(src, /applySkillPackage\(\);sync\(\);scheduleScan\(nextScanInterval\(\)\);/);
  assert.doesNotMatch(src, /if\(owned\(\)\)scheduleScan/);
  assert.match(src, /function start\(\)\{S\.enabled=true;/);
  assert.match(src, /scanTimerAlive:S\.timer!==null/);
});
test('claim arbitration absent does not silence all companions', () => {
  assert.match(src, /typeof claimFn==='function'&&claimFn\(/);
});
test('desktop control rearms companion module', () => {
  const ctl = readFileSync(path.join(ROOT, 'esm/modules/72-desktop-control.mjs'), 'utf8');
  assert.match(ctl, /REARM_FILES=new Set\(\[[^\]]*'50-companion-combat\.js'[^\]]*\]/);
});
