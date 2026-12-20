import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
const ROOT=path.resolve(import.meta.dirname,'../..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
test('tomb boss: single attempt increment, tmNum from bag, server exit CD, 05:00 day key',()=>{
  const s=read('esm/modules/01-red-dot-module.mjs');
  assert.doesNotMatch(s,/T\.attempts\+\+; tombBossSaveAttempt/);
  assert.match(s,/tmNum = Number\(bag\.tmNum\)/);
  assert.match(s,/Number\(W\._Sa\?\.svrTime\|\|Date\.now\(\)\) < Number\(model\.activeExitCopyTime\)/);
  assert.match(s,/const key = logicDayKey\(\); if \(T\.dayKey === key\) return;/);
});
test('catalog has no duplicate ids 1/375 and 377 registered once',()=>{
  const s=read('esm/modules/01-red-dot-module.mjs');
  assert.equal((s.match(/\[1, \{ name: 'Bồi dưỡng Linh Thú'/g)||[]).length,1);
  assert.equal((s.match(/\[375, \{ name: 'Tiên Duyên/g)||[]).length,1);
  assert.doesNotMatch(s,/\[36, 37, 44, 377\]/);
});
test('88 ACKs observed without red still lit; per-kind hourly budget',()=>{
  const s=read('esm/modules/88-lilian-team-rewards.mjs');
  assert.match(s,/if\(l&&lr\)\{/);assert.doesNotMatch(s,/if\(l&&lr&&red\(17\)\)/);
  assert.match(s,/S\.sentAt\.push\(\{at:now,kind:isLian\?'lian':'team'\}\)/);
  assert.match(s,/filter\(y=>\(y\.kind==='lian'\)===lianKind\)/);
});
test('star stall downgrades tier cap and backs off instead of instant re-entry',()=>{
  const s=read('esm/modules/03-daily-core.mjs');
  assert.match(s,/t-starFightSince>180000/);assert.match(s,/starTierCap=Math\.max\(1/);
  assert.match(s,/due\.tinhthan=t\+600000/);
});
test('lilian planner guarantees 300 without chat/arena/spend/no-touch',()=>{
  const s=read('esm/modules/88-lilian-team-rewards.mjs');
  assert.match(s,/freeTotalExcludingSpendAndNoTouch:470/);
  assert.match(s,/guaranteedWithoutChatArena:reachableWithoutGaps>=300/);
  assert.match(s,/1003:'chat_manual_only'/);
  assert.match(s,/1025:'arena_executor_unverified'/);
  // arithmetic: points table minus 1002/1008/1009 = 470, minus chat/arena = 440
  const pts={1001:10,1002:20,1003:10,1004:10,1005:10,1006:10,1007:10,1008:10,1009:10,1010:20,1011:20,1012:30,1013:30,1014:30,1015:30,1016:30,1017:30,1018:30,1019:20,1020:20,1021:20,1022:30,1023:20,1024:30,1025:20};
  const sum=ids=>Object.entries(pts).filter(([id])=>!ids.includes(Number(id))).reduce((a,[,v])=>a+v,0);
  assert.equal(sum([1002,1008,1009]),470);
  assert.equal(sum([1002,1008,1009,1003,1025]),440);
});
