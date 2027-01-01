import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
const ROOT=path.resolve(import.meta.dirname,'../..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
test('dragon boat: unknown actor is none, server clock, join wait capped, racing after RPC',()=>{
  const s=read('esm/modules/75-dragon-boat-auto.mjs');
  assert.match(s,/return clone\?'none':'solo';/);
  assert.match(s,/sv>1e12&&Math\.abs\(sv-now\)<=12\*3600000\?sv:now/); // svrTime sanity window
  assert.match(s,/waited<Math\.min\(C\.joinWaitMs,windowLeftMs\)/);
  assert.ok(s.indexOf('rpc().sendInviteChatInfo')<s.indexOf("S.phase='racing';\n    S.reason='race_entry_requested'")||s.includes("S.enteredAt=Date.now();S.phase='racing';"));
});
test('restorePausedAuto shares manual/dead/hold guards',()=>{
  const s=read('esm/modules/62-event-priority.mjs');
  const seg=s.slice(s.indexOf('function restorePausedAuto'));
  assert.match(seg,/manual===true/);assert.match(seg,/enableTuVuot!==true/);
  assert.match(seg,/isDead===true/);assert.match(seg,/if\(canYield\(\)\)return false;/); // canYield() defaults to hold(): opening big-event hold blocks restore; upcoming lead does not idle stage-auto
});
test('rearm set covers timed modules',()=>{
  const s=read('esm/modules/72-desktop-control.mjs');
  for(const f of ['86-tien-duyen-dai-chien.js','16-strongest-team.js','60-quiz-auto.js','01-red-dot-module.js'])assert.ok(s.includes(f),f);
});
