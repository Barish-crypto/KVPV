import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/20-daily-trial.mjs', import.meta.url), 'utf8');
const scene = readFileSync(new URL('../../esm/modules/02-scene.mjs', import.meta.url), 'utf8');
test('Abigail 2026-12-25: paid trial sweep open, normal path, no AI assistant', () => {
  assert.match(src, /paidSweep:true/);
  assert.match(src, /native\.swpCpy\(d\.id\)/);
  assert.doesNotMatch(src, /paid_sweep_disabled/);
  assert.match(src, /SWEEP-REQUEST/);
  assert.match(src, /costKNB:cost/);
  assert.match(src, /KHÔNG kích hoạt AI Trợ Lý/);
  // KNB inspire stays off: empty map set, allowKNB gate unchanged
  assert.match(src, /INSPIRE_KNB_MAPS=new Set\(\)/);
});

test('sweep button guard opened: Tbex/TadH out of purchase block, TBhw quick sweep stays', () => {
  assert.doesNotMatch(scene, /'Tbex'/);
  assert.doesNotMatch(scene, /'TadH'/);
  assert.match(scene, /'TBhw'/);
});
