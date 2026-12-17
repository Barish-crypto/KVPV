import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
const ROOT=path.resolve(import.meta.dirname,'../..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
test('parallel red-dot owner contract, retry day/success, stop restore',()=>{
 const s=read('esm/modules/01-parallel-actions.mjs');
 assert.match(s,/q\.owner === 'red-dot'/);assert.match(s,/S\.retryDay!==retryDay\(\)/);
 assert.match(s,/S\.retryCounts\?\.delete\(id\)/);assert.match(s,/S\.pending\.clear\(\); S\.taken=false/);
});
test('dragon role none, alt main required, cheer persist+verified, owner clear',()=>{
 const s=read('esm/modules/75-dragon-boat-auto.mjs');
 assert.match(s,/role\(\)==='none'.*role_none_blocked/);
 assert.match(s,/main&&String\(r\[5\]\)===main/);assert.doesNotMatch(s,/\(!main\|\|String\(r\[5\]\)/);
 assert.match(s,/KVPV_DRAGON_CHEER_/);assert.match(s,/alt_cheer_waiting_race_ack/);
 assert.match(s,/__KVPV_DRAGON_BOAT_OWNER=false/);
});
test('lilian planner free before arena/chat, retry persisted',()=>{
 const s=read('esm/modules/88-lilian-team-rewards.mjs');
 assert.match(s,/free tasks first, arena next, chat last/);
 assert.match(s,/retryCounts:\[\.\.\.S\.retryCounts\],exhausted:\[\.\.\.S\.exhausted\]/);
});
test('event manual yield + red watchdog health',()=>{
 const e=read('esm/modules/62-event-priority.mjs');
 assert.match(e,/manual_yield/);assert.match(e,/effectiveKind/);
 const r=read('esm/modules/01-red-dot-module.mjs');
 assert.match(r,/watchdogActive: watchdogTimer !== null/);
 assert.match(r,/if \(watchdogTimer === null\) watchdogTimer = schedule\(restartStalledTimer, 5000\)/);
});
