import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('offline profit panel 96 explicit close, freeze heal wired',()=>{
 assert.match(read('esm/modules/22-confirm-popups.mjs'),/\[31,212,96\]/);
 assert.match(read('esm/modules/22-confirm-popups.mjs'),/offline_profit_panel_closed/);
 assert.match(read('esm/manifest.json'),/"93-freeze-heal\.js"/);
 assert.match(read('esm/index.mjs'),/__initialize138/);
 assert.match(read('esm/modules/93-freeze-heal.mjs'),/classification/);
});
test('perf/leak guards',()=>{
 assert.doesNotMatch(read('esm/modules/43-context-brain.mjs'),/decision!=='clear'/);
 assert.match(read('esm/modules/00-bot-manager.mjs'),/__KVPV_BUNDLE_BUILD/);
 assert.match(read('esm/modules/50-companion-combat.mjs'),/signalBound\.clear/);
 assert.match(read('edge-addon/background.js'),/tabs\.delete\(tabId\)/);
});
test('frontline no-touch reward guard',()=>{
 assert.match(read('esm/modules/01-red-dot-module.mjs'),/frontline_no_touch_reward/);
 assert.match(read('esm/modules/03-daily-core.mjs'),/frontlineRewardBlocked/);
});

test('frame-budget governor + idle scans + duplicate tab dedupe',()=>{
 const f93=read('esm/modules/93-freeze-heal.mjs');
 assert.match(f93,/__KVPV_PERF_GOVERNOR/);
 assert.match(f93,/scanFloorMs = \[0, 25, 50, 100\]/);
 assert.match(f93,/PerformanceObserver/); assert.doesNotMatch(f93,/requestAnimationFrame/);
 const f08=read('esm/modules/08-range-evidence.mjs');
 assert.match(f08,/__KVPV_PERF_GOVERNOR\?\.scanFloorMs/);
 assert.match(f08,/idle\?100:0/);
 const f50=read('esm/modules/50-companion-combat.mjs');
 assert.match(f50,/if\(!S\.role\)return Math\.max\(250,floor\)/);
 const bg=read('edge-addon/background.js');
 assert.match(bg,/Duplicate same-actor tabs/);
 assert.match(bg,/for\(const id of ids\)if\(id!==keep\)await detach\(id\)/);
});

test('attach-all is non-blocking sequential with progress and timeouts', () => {
  const bg = read('edge-addon/background.js');
  const popup = read('edge-addon/popup.js');
  assert.match(bg, /function attachAll\(\)\{/);
  assert.doesNotMatch(bg, /i\+=4|Promise\.allSettled\(candidates/);
  assert.match(bg, /attachAllState=\{running:true/);
  assert.match(bg, /pumpSuppressed\+\+/);
  assert.match(bg, /setTimeout\(r,600\)/);
  assert.match(bg, /withTimeout\(chrome\.debugger\.attach/);
  assert.match(bg, /Sequential \+ staggered/);
  assert.match(popup, /attachAll\.running/);
});
