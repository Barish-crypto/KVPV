import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// Full 123-module/API conflict audit (2026-12-16): pin the confirmed fixes so
// a later round cannot silently reintroduce two owners for one global/lane.
test('conflict audit: profile default missing = ON everywhere', () => {
  assert.match(read('esm/modules/72-desktop-control.mjs'), /moduleSettings\[file\]!==false/);
});

test('conflict audit: shared globals have one lifecycle owner in schema', () => {
  const s = read('live/desktop-controls.cjs');
  for (const pair of ["['49-adventure.js','KVPV_ADVENTURE']", "['03-daily-core.js','KVPV_DAILY']", "['07-hitrun-compat.js','KVPV_HITRUN_AUTO']"])
    assert.ok(s.includes(pair), pair);
});

test('conflict audit: 17 on forces 04 dependency on', () => {
  assert.match(read('live/module-dashboard.cjs'), /04-engine\.js' && profile\?\.modules\?\.\['17-linh-lung-th\.js'\] !== false/);
});

test('conflict audit: all-off keeps skill package + ring keeper', () => {
  const s = read('monitor-local.cjs');
  assert.match(s, /KVPV_SKILL_PACKAGE_PLAYER'\|\|id==='KVPV_COMPANION_COMBAT'\|\|id==='KVPV_RANGE_KEEP310'/);
  assert.ok(!s.includes('KVPV_PHUVAN_TH'), 'dead PHUVAN_TH api removed from monitor');
});

test('conflict audit: pacing hot-reload stops prev orbit, keeps ask gap', () => {
  const s = read('esm/modules/00-skill-pacing.mjs');
  assert.match(s, /KVPV_MOVE_ATTACK\?\.stop\?\.\('reload'\)/);
  assert.match(s, /if\(window\.KVPV_ASK_GAP_MS===undefined\)/);
});

test('conflict audit: Ma Than single summon sender', () => {
  assert.match(read('esm/modules/79-mathan-rage.mjs'), /mathan_summon_owned_elsewhere/);
  assert.match(read('esm/modules/04-engine.mjs'), /do not steal|Engine chưa vào vòng Ma Thần'\)W\.KVPV_MATHAN_SUMMON=maAPI/);
});

test('conflict audit: focus hooks are tagged and removed', () => {
  assert.match(read('esm/modules/25-rune-boss.mjs'), /__kvpvRuneBoss/);
  assert.match(read('esm/modules/16-phu-van-th.mjs'), /__kvpvPhuVan/);
});

test('conflict audit: scene lease is tag-owned', () => {
  const s = read('esm/modules/02-scene.mjs');
  assert.match(s, /reserved by '\+who\+'\/'\+l\.tag/);
  assert.match(s, /release\(who,tag\)/);
});

test('conflict audit: every player cast sender claims the lane', () => {
  assert.match(read('esm/modules/86-tien-duyen-dai-chien.mjs'), /claim\('86-tien-duyen',85\)/);
  assert.match(read('esm/modules/90-self-invincibility.mjs'), /claim\('90-self-invincibility',95\)/);
});

test('conflict audit: no stale TH300/TUYET_HOC names in live paths', () => {
  assert.ok(!read('tools/runtime-console.cjs').includes('TH300'));
  assert.ok(read('esm/modules/00-skill-async-observer.mjs').includes("'KVPV_TH_FAR'"));
});
