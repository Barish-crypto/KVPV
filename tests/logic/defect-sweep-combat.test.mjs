import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const read = p => readFileSync(path.join(ROOT, p), 'utf8');
const scope = read('esm/modules/00-far-scope.mjs');
const range = read('esm/modules/08-range-evidence.mjs');
const keeper = read('esm/modules/09-range-keeper310.mjs');
const pacing = read('esm/modules/00-skill-pacing.mjs');
const companion = read('esm/modules/50-companion-combat.mjs');

test('physical far scope incl TQ + effectiveKind consumers', () => {
  assert.match(scope, /observedStageMap===true\)\)\{[\s\S]{0,120}tqAcceptedTarget=/);
  assert.match(scope, /tqPhysicalProof\?STAGE_KIND:null/);
  assert.match(scope, /effectiveKind:base\.inside===true\?base\.kind:\(physical\?\?base\.kind\)/);
  for (const src of [range, keeper, pacing, companion]) assert.match(src, /effectiveKind/);
  assert.match(companion, /packageScopeCheck\(\)\{[\s\S]*?effectiveKind/);
});
test('TQ generation change requires native boss', () => {
  assert.match(scope, /isBoss\(occ\)===true/);
  assert.match(scope, /generationChanged&&nativeBoss&&/);
});
test('centre tap timeout fires while mover running, anchor refreshes', () => {
  assert.match(range, /tapTimedOut=ct\.active/);
  assert.match(range, /!forceExit&&!tapTimedOut/);
  assert.match(range, /ct\.pos=\{x:livePos\.x,y:livePos\.y\}/);
});
test('cast band unified 304.5..312 and recovery casts in band', () => {
  assert.match(range, /function inRingCastBand\(d,goal\)\{return tqCastBand\(d,goal\);\}/);
  assert.match(range, /recovery_cast_attempt/);
  assert.match(range, /fastCast\(r,\{recovering:true\}\)/);
});
test('cast budget spent only on actual ask', () => {
  assert.match(range, /function castBudgetOk\(consume=true\)/);
  assert.match(range, /if\(!consume\)return true;/);
  assert.ok((range.match(/castBudgetOk\(false\)/g) || []).length >= 4);
});
test('keeper lane claim/withdraw + far tolerance lock, orbit withdraw', () => {
  assert.match(keeper, /forceClaim\('09-range-keeper310',65,'movement'\)/);
  assert.match(keeper, /withdraw\?\.\('09-range-keeper310','movement'\)/);
  assert.match(keeper, /const farRing=hasIn\(FAR_KINDS,strRaw\(scope\?\.effectiveKind\?\?scope\?\.kind\)\)&&!farStandoffOff\(\);\s*const tol=farRing\?C\.farTolerance:C\.tolerance;/);
  assert.match(pacing, /withdraw\?\.\('00-skill-pacing-orbit','movement'\)/);
});
test('companion approach state resets on target change', () => {
  assert.match(companion, /approachKey\[key\]!==approachKey/);
  assert.match(companion, /approachFallbackUntil\[key\]=0/);
});
