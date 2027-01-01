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
 assert.doesNotMatch(read('esm/modules/01-red-dot-module.mjs'),/frontline_no_touch_reward/); // guard removed, client-first blacklist pins absence
 assert.match(read('esm/modules/03-daily-core.mjs'),/frontlineRewardBlocked/);
});

test('frame-budget governor + idle scans + duplicate tab dedupe',()=>{
 const f93=read('esm/modules/93-freeze-heal.mjs');
 assert.match(f93,/__KVPV_PERF_GOVERNOR/);
 assert.match(f93,/P\.scanFloorMs = 0;/); // guard removed 2026-12-19
 assert.match(f93,/PerformanceObserver/); assert.doesNotMatch(f93,/requestAnimationFrame/);
 const f08=read('esm/modules/08-range-evidence.mjs');
 assert.match(f08,/__KVPV_PERF_GOVERNOR\?\.scanFloorMs/);
 assert.match(f08,/idle\?100:0/);
 const f50=read('esm/modules/50-companion-combat.mjs');
 assert.match(f50,/if\(!S\.role\)return Math\.max\(250,floor\)/);
 const bg=read('edge-addon/background.js');
 assert.match(bg,/Duplicate same-actor tabs/);
 assert.match(bg,/for\(const id of ids\)if\(id!==keep\)await detach\(id,true\)/); // duplicate forgets desired tab; transient navigation keeps it (lane 13)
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

test('attach truly lightweight: cap, inject gate, no popup polling storm, build visible', () => {
  const bg = read('edge-addon/background.js');
  const popup = read('edge-addon/popup.js');
  const html = read('edge-addon/popup.html');
  const core = read('live/core.cjs');
  assert.match(core, /MAX_GAME_TABS=4/);
  assert.match(core, /INJECT_GAP_MS=4000/);
  assert.match(core, /claimActor\(String\(state\.actor\),key\)/);
  assert.match(core, /queueInjection/);
  assert.match(core, /monitorCache/);
  assert.match(bg, /all\.slice\(0,4\)/);
  assert.match(bg, /state:tabs\.has\(tabId\)\?'already':'pending'/);
  assert.match(bg, /schedulePump\(2500\)/);
  assert.match(bg, /extVersion:chrome\.runtime\.getManifest\(\)\.version/);
  assert.match(html, /id="buildLine"/);
  assert.match(popup, /buildLine\.textContent='Extension v'/);
  assert.match(popup, /lastMonitorAt>=15000/);
  assert.doesNotMatch(popup, /setInterval[\s\S]{0,400}runTruTien/);
  assert.equal(JSON.parse(read('edge-addon/manifest.json')).version, '1.0.1');
});

test('runtime freeze after attach: probe drift detection + central timer coalescing', () => {
  const f93 = read('esm/modules/93-freeze-heal.mjs');
  // Sensitive detection: 250ms probe drift, not only longtask/2s drift.
  assert.match(f93, /probeDriftEmaMs > 35/);
  assert.match(f93, /P\.longMs > 150/);
  assert.match(f93, /frame_budget_shed/);
  // Hard budget: runtime timer API coalesces fast intervals to the floor.
  const rt = read('runtime-v1.js');
  assert.doesNotMatch(rt, /floor > delay/); // coalescing guard removed
  assert.match(rt, /coalescedSkips/);
  // No deep JSON clone on cached context/remainingWork reads.
  const ctx = read('esm/modules/43-context-brain.mjs');
  assert.doesNotMatch(ctx, /cached=JSON\.parse\(JSON\.stringify\(remainingCache\.value\)\)/);
  assert.doesNotMatch(ctx, /cached=JSON\.parse\(JSON\.stringify\(contextCache\.value\)\)/);
  // Diagnostics visible in popup via moduleMonitor.
  assert.match(read('live/core.cjs'), /coalescedSkips:timers\?\.coalescedSkips/);
  assert.match(read('edge-addon/popup.js'), /governor level/);
});

test('tab freeze 2026-12-18: 0ms popup loop, pump budget, probe backoff, monitor cache', () => {
  const pop = read('esm/modules/22-confirm-popups.mjs');
  assert.match(pop, /mayClose/);
  assert.match(pop, /mayClose\(id\)\{return true;\}/);
 // 04 unified scheduler pump removed; the successor scheduler in 03
 // (__KVPV29.every) is a setInterval wrapper floored at 1000ms, so no
 // sub-second pump batch can spin the tab.
 const daily = read('esm/modules/03-daily-core.mjs');
 assert.match(daily, /every\(fn,ms\)\{[\s\S]{0,200}timers\.setInterval\(fn,Math\.max\(1000,Number\(ms\)\|\|1000\)\)/);
 assert.equal(fs.existsSync(new URL('../../esm/modules/04-engine.mjs', import.meta.url)), false, '04-engine removed');
 assert.ok(!read('esm/manifest.json').includes('04-engine'), '04-engine not in manifest');
  const f93 = read('esm/modules/93-freeze-heal.mjs');
  assert.match(f93, /P\.level = 0/);
  const core = read('live/core.cjs');
  assert.match(core, /monitorInFlight/);
  assert.match(core, /ACTOR_CLAIM_TTL_MS=180000/);
  assert.doesNotMatch(core, /cooldownKey=String\(context/);
  const mon = read('monitor-local.cjs');
  assert.match(mon, /cachedPollCharacters/);
  assert.match(mon, /statusInFlight/);
});

test('monitor connection diagnostics + light probe fallback', () => {
  const mon = read('monitor-local.cjs');
  assert.match(mon, /LIGHT_EXPR/);
  assert.match(mon, /EVAL_EXPR, 6000/);
  assert.match(mon, /diag: \{ targets:/);
  assert.match(mon, /MO_EDGE_CHONG_THROTTLE\.bat/);
});

test('stall watchdog: one timeout counts once, no reload mid-inject', () => {
  const bg = read('edge-addon/background.js');
  assert.match(bg, /stallCountedTimeout/);
  assert.match(bg, /if\(!syncInFlight\.has\(tabId\)\)await healStalledTab/);
  assert.match(bg, /exprLen>100000\?30000:5000/);
});

test('round3: bridge traps, monitor queue, host/build, hot runtime', () => {
  const core = read('live/core.cjs');
  assert.match(core, /Inject\/probe timeout: clear the attempt/);
  assert.match(core, /Loaded check FIRST/);
  assert.match(core, /reloadAllowed\(map,key,now\)/);
  assert.match(core, /releaseActorClaimByKey/);
  assert.match(read('monitor-local.cjs'), /heavyTimeoutAt/);
  assert.match(read('bridge/server.cjs'), /actor_temporarily_missing_retry/);
  assert.match(read('live/desktop-controls.cjs'), /controlProfileCache\.clear/);
  assert.match(read('edge-addon/native/host.cjs'), /lastRelayBuildAt/);
  assert.match(read('live/git-autoupdate.cjs'), /NODE_PATH/);
  assert.match(read('esm/modules/08-range-evidence.mjs'), /standingCache/);
  assert.match(read('esm/modules/50-companion-combat.mjs'), /lastBurstAt/);
  assert.doesNotMatch(read('runtime-v1.js'), /prearm:true/);
});

test('round4: sync-press shock reduction', () => {
  assert.doesNotMatch(read('edge-addon/background.js'), /pumpSuppressed>0\{schedulePump/);
  assert.doesNotMatch(read('edge-addon/background.js'), /deferred:true/);
  assert.doesNotMatch(read('live/core.cjs'), /launched>=2/);
  assert.match(read('live/core.cjs'), /state\.hasRuntime&&state\.loaded===runtime\.build/);
  assert.match(read('esm/modules/72-desktop-control.mjs'), /startsThisTick/);
  assert.match(read('runtime-v1.js'), /No coalescing/);
  assert.doesNotMatch(read('live/runtime-bundles.cjs'), /KVPV_DESKTOP_CONTROL\?\.\sync/);
});

test('round5: autoupdate execFile callback not eaten by comment', () => {
  const src = read('live/git-autoupdate.cjs');
  assert.match(src, /NODE_PATH:path\.join\(root,'node_modules'\),KVPV_CARGO_TARGET_DIR:path\.join\(root,'rust-core','target'\)\}\},\(error,stdout,stderr\)=>/);
  assert.doesNotMatch(src, /root\(error,stdout,stderr\)/);
});

test('round6: outside-map spike reduction', () => {
  assert.match(read('esm/modules/22-confirm-popups.mjs'), /const openIds=/);
  assert.match(read('esm/modules/22-confirm-popups.mjs'), /lastPriorityScan>=200/);
  assert.match(read('esm/modules/62-event-priority.mjs'), /cacheMs:1000/);
  assert.match(read('esm/modules/43-context-brain.mjs'), /remainingCache\.at<2500/);
  assert.doesNotMatch(read('esm/modules/43-context-brain.mjs'), /return JSON\.parse\(JSON\.stringify\(value\)\)/);
  assert.match(read('esm/modules/08-range-evidence.mjs'), /statusCache/);
  assert.match(read('esm/modules/50-companion-combat.mjs'), /statusCache/);
  assert.match(read('esm/modules/12-basic-outside.mjs'), /lastTickAt<25/);
});

test('round7: dispatch budget, input-click, outside caches', () => {
  assert.doesNotMatch(read('esm/modules/01-red-dot-module.mjs'), /dispatch budget/);
  assert.doesNotMatch(read('esm/modules/01-red-dot-module.mjs'), /force \? 2000/);
  assert.match(read('edge-addon/input-click.js'), /knownContext/);
  assert.match(read('esm/modules/12-basic-outside.mjs'), /membersMobs/);
  assert.match(read('esm/modules/43-context-brain.mjs'), /panelsCache/);
  assert.match(read('runtime-v1.js'), /warnSeen/);
});

test('round8: monitor/dashboard/host/statusLite', () => {
  assert.match(read('monitor-local.cjs'), /const pathname/);
  assert.match(read('monitor-local.cjs'), /enable must be boolean/);
  assert.match(read('live/desktop-controls.cjs'), /preserveInvalid/);
  assert.match(read('edge-addon/native/host.cjs'), /packed-refs/);
  assert.match(read('live/core.cjs'), /statusLite/);
  assert.match(read('live/module-dashboard.cjs'), /08-range-evidence\.js','50-companion-combat\.js/);
});

test('round9: non-blocking lag optimizations only', () => {
  assert.match(read('runtime-v1.js'), /staggered/);
  assert.doesNotMatch(read('runtime-v1.js'), /prearm:true/);
  assert.match(read('esm/modules/01-red-dot-module.mjs'), /schedule\(tickPending, 1000\)/);
  assert.match(read('esm/modules/12-basic-outside.mjs'), /cachedHold/);
  assert.match(read('live/core.cjs'), /Promise\.all\(candidates\.map/);
  assert.match(read('esm/modules/93-freeze-heal.mjs'), /P\.level = 0/);
});

test('daily trial not blocked by quest/daily-job/throttle', () => {
  const t = read('esm/modules/20-daily-trial.mjs');
  assert.doesNotMatch(t, /priority_quest/);
  assert.doesNotMatch(t, /daily_job:/);
  assert.doesNotMatch(t, /entry_preflight_throttle/);
});

test('approve-update approves current remote head, not stale pending', () => {
  const s = read('live/approve-update.cjs');
  assert.match(s, /remoteHead\(ROOT\)/);
  assert.match(s, /pending\.pending !== head/);
});
