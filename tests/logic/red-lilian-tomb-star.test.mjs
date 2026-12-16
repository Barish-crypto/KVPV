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
  assert.match(s,/filter\(x=>\(x\.kind==='lian'\)===isLian\)/);
});
test('star stall downgrades tier cap and backs off instead of instant re-entry',()=>{
  const s=read('esm/modules/03-daily-core.mjs');
  assert.match(s,/t-starFightSince>180000/);assert.match(s,/starTierCap=Math\.max\(1/);
  assert.match(s,/due\.tinhthan=t\+600000/);
});
