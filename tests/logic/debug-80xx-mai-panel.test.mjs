import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL(`../../esm/modules/${f}`, import.meta.url), 'utf8');

test('rp 8011/8013-8032 classified catalog-only unknown, no dispatch', () => {
  const s = read('01-red-dot-module.mjs');
  assert.match(s, /\['unknown', \[[^\]]*8011,8013,8014[^\]]*8032\]\]/);
  assert.match(s, /8011: 'rp key dãy 80xx/);
});

test('04 scan known set includes red-dot catalog (no spam for classified ids)', () => {
  const s = read('04-engine.mjs');
  assert.match(s, /catalogIds=\(\(\)=>\{try\{return \(__getKVPV58\(\)\?\.catalog\?\.\(\)/);
  assert.match(s, /new Set\(\[\.\.\.Object\.keys\(KNOWN_RED\)\.map\(Number\),\.\.\.catalogIds,/);
});

test('expedition/milestone stale blocked retries after 10 minutes', () => {
  const s = read('01-red-dot-module.mjs');
  assert.equal((s.match(/blockedExpired = Date\.now\(\) - Number\(T\.blocked\.at \|\| 0\) > 600000/g) || []).length, 2);
  assert.match(s, /FinishExpeditionTask\(task\.id, false\)/);
});

test('daily-trial panel exception scoped to live trial map, no-touch otherwise', () => {
  const s = read('02-scene.mjs');
  assert.match(s, /daily_trial_panel_allowed/);
  assert.match(s, /\{679:2721,25:2071,24:2081,219:2301,222:2331,221:2321,220:2311\}/);
  assert.match(s, /manual_panel_allowed/);
  assert.match(s, /dailyTrialPanelContext\(\)/);
  assert.match(s, /if\(trialMap&&\(dailyTrialEntryAllowed\(trialMap\)\|\|dailyTrialPanelContext\(\)\)\)/);
  assert.match(s, /DAILY_TRIAL_SWEEP_MAPS=new Set\(\[2051,2061,2721,2071,2081,2301,2331,2321,2311,2341\]\)/);
});

test('stale hot-swap guard wrapper is spliced, sweep/manual panel pass', () => {
  const s = read('02-scene.mjs');
  assert.match(s, /GUARD_VERSION=11/);
  assert.match(s, /__KVPV_GUARD_VERSION===GUARD_VERSION/);
  assert.match(s, /parent\.__KVPV_ORIGINAL=next/);
  assert.match(s, /daily_trial_sweep_authorized/);
  assert.match(s, /'TBhw'/);
});
