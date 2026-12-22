import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../esm/modules/22-confirm-popups.mjs', import.meta.url), 'utf8');

// Explicit-close branches (118 first-recharge, 31/212/96 reward/offline,
// quick-buy) used to re-close the same showing on every schedule(0) tick
// when close() was async or a no-op: an unbounded main-thread loop.
// closeOnce dedupes per panel+generation (retry >2s, <=5 tries, then >30s);
// a re-opened panel bumps generation via the open hook and closes at once.
test('explicit popup closes are deduped per panel+generation', () => {
  assert.match(src, /function closeOnce\(id,panel\)/);
  assert.match(src, /capSet\(S\.closeSeen,id,\{panel,generation,at:Date\.now\(\)/);
  assert.match(src, /closeOnce\(118,manager\.getPanelById\?\.\(118\)/);
  assert.match(src, /if\(!closeOnce\(id,panel\)\)continue;/);
  assert.match(src, /\|\|!closeOnce\(id,panel\)\)continue;/);
  // Dedupe state survives hot reload like seen/generations.
  assert.match(src, /closeSeen:carry\?\.actor===actor\?carryMap\(carry\.closeSeen\)/);
  assert.match(src, /entries\.slice\(-200\)/);
  assert.match(src, /closeSeen:\[\.\.\.S\.closeSeen\]/);
  // Not a blocking guard: mayClose stays removed/always-true.
  assert.match(src, /function mayClose\(id\)\{return true;\}/);
});

test('skip cache keys on full content and clears on config change', () => {
  // length+first-120 collided on tail-only content changes.
  assert.doesNotMatch(src, /rawContent\.slice\(0,120\)/);
  assert.match(src, /skipHash=\(\(skipHash<<5\)\+skipHash\+rawContent\.charCodeAt\(i\)\)\|0/);
  // Enabling disconnectAuto/setAll must re-evaluate an already-open panel
  // instead of serving the cached skip for that showing.
  assert.match(src, /S\.disconnectAuto=da;S\.skipCache\.clear\(\);/);
  assert.match(src, /S\.confirmAll=value===true;S\.skipCache\.clear\(\);/);
  // confirmAll survives hot reload via _handoff like disconnectAuto.
  assert.match(src, /confirmAll:carry\?\.actor===actor\?carry\.confirmAll!==false:true/);
});

// Full-automation baseline: a skipped popup (currency/unverified/no-touch)
// must not hang waiting for a human. Same showing past the dwell is closed
// (declined, never agreed), respecting user-UI and disconnectAuto=false.
test('skipped popup closes after dwell instead of waiting for a human', () => {
  assert.match(src, /function noteSkip\(manager,id,panel,generation,reason,urgent\)/);
  assert.match(src, /if\(!urgent&&!countdown&&now-since<S\.skippedCloseMs\)return false;/);
  assert.match(src, /if\(id===675&&S\.disconnectAuto!==true\)return false;/);
  assert.match(src, /kind:'skipped_panel_close',skipReason:reason/);
  assert.match(src, /noteSkip\(manager,id,panel,generation,cachedSkip\.reason,countdownUrgent\(\)\)/);
  assert.match(src, /unknownCosts:'close_after_dwell'/);
  assert.match(src, /skippedCloseMs must be 0\.\.30000/);
  // Spam re-open bumps generation but must not reset the dwell.
  assert.match(src, /prev\?\.panel===panel&&now-\(prev\.lastAt\|\|0\)<5000\?prev\.since:now/);
});

// summary() one bounded line; skipped carries a bounded panel title.
test('popup summary line and skipped title', () => {
  assert.match(src, /const wait=S\.skipped\.slice\(0,4\)/);
  assert.match(src, /status,statusLite,summary,sync:schedule/);
  assert.match(src, /S\.skipped\.push\(\{id,reason,title:skipTitle\}\)/);
});

// Native confirm dialog: countdown auto-clicks ok; close() runs the close
// handler, cancel runs p_no. Skipped countdown box declines immediately
// via cancelBtn when visible.
test('skipped countdown popup declines immediately via cancel', () => {
  assert.match(src, /const countdown=\/\\\(\\s\*\\d\+\(\?:\\\.\\d\+\)\?\\s\*s\?\\s\*\\\)\\s\*\$\/\.test/);
  assert.match(src, /if\(!urgent&&!countdown&&now-since<S\.skippedCloseMs\)return false;/);
  assert.match(src, /try\{cancel\.event\('click'\);\}catch/);
  assert.match(src, /S\.reason='skipped_panel_cancelled';/);
});

// Perf: one openSet per tick from native isOpen, no per-branch isOpened.
test('tick builds one openSet from openTable isOpen', () => {
  assert.match(src, /const openSet=new Set\(openIds\.filter/);
  assert.match(src, /entry&&'isOpen' in entry\?entry\.isOpen===true/);
  assert.doesNotMatch(src, /manager\?\.isOpened\?\.\(id\)!==true/);
  // One orderedIds list per tick, no per-branch Set+spread; fixed ids are
  // polled via isOpened even when omitted from openTable (675 notice).
  assert.doesNotMatch(src, /new Set\(\[(372|92|12),/);
  assert.match(src, /for\(const id of FIXED_IDS\)\{try\{if\(!openSet\.has\(id\)&&manager\?\.isOpened\?\.\(id\)===true\)openSet\.add\(id\);/);
  // statusLite/summary cached by skipped identity+length.
  assert.match(src, /liteCache\.skipped===S\.skipped&&liteCache\.length===S\.skipped\.length/);
  assert.match(src, /summaryCache\.skipped===S\.skipped/);
  // Dwell key is panel+continuous observation, not reason (alternating
  // skip reasons must not reset the dwell clock).
  assert.match(src, /const since=prev\?\.panel===panel&&now-\(prev\.lastAt\|\|0\)<5000\?prev\.since:now;/);
  assert.match(src, /statusCache\.historyLength===S\.history\.length&&statusCache\.last===last/);
  // beforeTask: halt first, priority window skips owned().
  assert.match(src, /try\{if\(!S\.enabled\|\|W\.__KVPV_UNIVERSAL_HALTED\)return false;\}catch\{return false;\}\s+S\.gateCalls\+\+;\s+const now=Date\.now\(\);\s+if\(now<S\.priorityUntil\)\{S\.gateHits\+\+;return true;\}/);
  assert.match(src, /if\(raw\.length<=64\)\{\s+const hit=normCache\.get\(raw\);/);
  assert.match(src, /if\(manager\?\.open===S\.hook\.topSeen\)return;/);
  assert.match(src, /if\(!HUD_IDS\.has\(key\)\)schedule\(\);return result;/);
  // capSet refreshes insertion order so eviction is true LRU.
  assert.match(src, /function capSet\(map,key,value\)\{\s+if\(map\.has\(key\)\)map\.delete\(key\);/);
  assert.equal((src.match(/\.size>200\)S\./g) || []).length, 0);
  // One capped history writer; no scattered push+shift pairs.
  assert.equal((src.match(/S\.history\.push/g) || []).length, 1);
  assert.equal((src.match(/S\.history\.shift/g) || []).length, 1);
  assert.match(src, /Object\.freeze\(value\.skipped\);Object\.freeze\(value\.history\);Object\.freeze\(value\);/);
  assert.match(src, /skipped:Object\.freeze\(S\.skipped\.slice\(0,8\)/);
  assert.match(src, /dwellMs:Math\.max\(0,Date\.now\(\)-\(S\.skipSeen\.get\(x\.id\)\?\.since\?\?Date\.now\(\)\)\)/);
  assert.match(src, /\/1000\)\+'s';\}catch\(_\)\{return '\?';\}\}\)\.join/);
  assert.match(src, /gateCalls:S\.gateCalls,gateHits:S\.gateHits/);
  assert.match(src, /statusCache\.gateCalls===S\.gateCalls/);
  assert.match(src, /' · gate '\+S\.gateHits\+'\/'\+S\.gateCalls/);
  assert.match(src, /S\.busy=true;S\.ticks\+\+;try\{/);
  assert.match(src, /' · tick '\+S\.ticks/);
  assert.match(src, /summaryCache\.tickBucket===Math\.floor\(S\.ticks\/10\)/);
  assert.match(src, /Math\.round\(S\.requests\/S\.ticks\*100\)/);
  assert.match(src, /requests:S\.requests,ticks:S\.ticks,gateHits:S\.gateHits,gateCalls:S\.gateCalls/);
  assert.match(src, /liteCache\.ticks===S\.ticks/);
  assert.match(src, /statusCache\.tickBucket===Math\.floor\(S\.ticks\/10\)/);
  assert.match(src, /value\.planner=Object\.freeze\(\{rank:10,blocking:value\.skipped\.length>0/);
  assert.match(src, /action:value\.skipped\.length\?'close_after_dwell':'none'/);
  assert.match(src, /planner:Object\.freeze\(\{rank:10,blocking:S\.skipped\.length>0,etaMs:liteEta\}\)/);
  assert.match(src, /' · eta '\+Math\.ceil/);
  assert.match(src, /cancel\.disabled!==true&&cancel\.gray!==true/);
  assert.equal((src.match(/Math\.max\(200,/g)||[]).length,2);
  assert.match(src, /seen\.sig===skipSig/);
  assert.equal((src.match(/\\s\*s\?\\s\*\\\)/g)||[]).length,4);
  assert.match(src, /id===12&&typeof panel\._aBn==='function'&&\s*\(!String\(button\?\.label/);
  assert.match(src, /panel\._oBn\?\.method\?\.name/);
  assert.match(src, /\[22,23,49,50,2013,1293\]\.includes\(id\)/);
  assert.equal((src.match(/isInMission/g)||[]).length,1); // free-invite mission guard kept from integrate
  assert.match(src, /try\{if\(nativeGeneric\)panel\._aBn\(\)/);
  assert.match(src, /try\{cancel\.event\('click'\);\}catch/);
  assert.match(src, /norm\(button\?\.label\)\.replace/);
  assert.match(src, /try\{button\.event\('click'\);\}catch/);
  assert.match(src, /try\{panel\.close\(\);\}catch/);
  assert.equal((src.match(/try\{manager\.close\(/g)||[]).length,4);
  assert.match(src, /let rawContent;try\{rawContent=/);
  assert.match(src, /let panel,button;try\{panel=manager\.getPanelById/);
  assert.match(src, /let table;try\{table=manager\?\.openTable/);
  assert.match(src, /try\{if\(!openSet\.has\(id\)&&manager\?\.isOpened/);
  assert.match(src, /filter\(id=>\{try\{const entry=table\[id\]/);
  assert.match(src, /try\{attach\(manager\);\}catch/);
  assert.match(src, /try\{return W\.KVPV_NATIVE\?\.panelManager\(\)\?\?W\._ft\?\._Y4n\?\.ins;\}catch\{return null;\}/);
  assert.match(src, /UNIVERSAL_HALTED;\}catch\{return false;\}/);
  assert.match(src, /try\{S\.soon=\(__getKVPV1/);
  assert.match(src, /try\{if\(!S\.enabled\|\|W\.__KVPV_UNIVERSAL_HALTED\)return false;\}catch\{return false;\}/);
  assert.match(src, /\.map\(x=>\{try\{return x\.id/);
  assert.match(src, /try\{\(__getKVPV1\(\)\?\.timers\?\.clearInterval/);
  assert.match(src, /try\{S\.timer=\(__getKVPV1/);
  assert.match(src, /try\{if\(h&&h\.obj\.open===h\.fn\)/);
  assert.match(src, /open_chain_cycle/);
  assert.match(src, /open_reentrancy_break/);
  assert.match(src, /maximum call stack\|call stack size exceeded/);
  assert.match(src, /config unreadable/);
  assert.match(src, /catch\(_\)\{return \{actor\};\}/);
  assert.match(src, /try\{old\?\.stop\?\.\(\);\}catch/);
  assert.match(src, /let actor='';try\{actor=String/);
  assert.match(src, /const c=\{actor\}/);
  assert.match(src, /Splice out/);
  assert.match(src, /parent\.__KVPV_ORIGINAL=next/);
});
