import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {createStageAutoGate} from '../../esm/modules/02-scene.mjs';
const ROOT=path.resolve(import.meta.dirname,'../..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
test('stage-auto: expired pause holder can still restore; live manual holder blocks',()=>{
  let now=0;const gate=createStageAutoGate({now:()=>now});const m={auto:true};
  assert.equal(gate.request(m,'62-event-priority',false,{priority:85,ttlMs:180000}).ok,true);
  assert.equal(m.auto,false);now=200000;
  assert.equal(gate.request(m,'03-daily-tuvuot',true,{priority:50,ttlMs:30000}).ok,true);
  assert.equal(m.auto,true);
  // second scenario: manual-off holder live after pause expiry
  now=0;const g2=createStageAutoGate({now:()=>now});const m2={auto:true};
  g2.request(m2,'62-event-priority',false,{priority:85,ttlMs:180000});now=200000;
  g2.request(m2,'manual',false,{priority:95,ttlMs:180000});
  assert.equal(g2.release('62-event-priority',m2,true),false);assert.equal(m2.auto,false);
  // expired with no successor restores
  now=0;const g3=createStageAutoGate({now:()=>now});const m3={auto:true};
  g3.request(m3,'62-event-priority',false,{priority:85,ttlMs:180000});now=999999;
  assert.equal(g3.release('62-event-priority',m3,true),true);assert.equal(m3.auto,true);
});
test('62 renews pause, entry cap slow-retries, hold carries dateKey',()=>{
  const s=read('esm/modules/62-event-priority.mjs');
  assert.match(s,/if\(!wasAuto&&S\.pausedAuto\)\{W\.KVPV_STAGE_AUTO/);
  assert.match(s,/state\.attempts=0;state\.nextRetryAt=now\+ENTRY\.retryMaxMs/);
  assert.match(s,/dateKey:new Date\(serverMs\(\)/);
});
test('03 daily yields to event hold in dispatch and tuVuotIdle',()=>{
  const s=read('esm/modules/03-daily-core.mjs');
  assert.match(s,/function tuVuotIdle\(\) \{[\s\S]{0,700}farRingGate[\s\S]{0,500}hold/);
  assert.match(s,/dispatchFixedWindowV102\(t,c\)\)return;\r?\n    if\(__getKVPV3\(\)\?\.hold\?\.\(\)\)return;/);
});
test('sweep commit never precedes a bail check without abort',()=>{
  for(const f of ['23-beast-island','84-basic310-universal','85-le-hoi-khu-thu-boss']){
    const s=read(`esm/modules/${f}.mjs`);
    assert.doesNotMatch(s,/SWEEP_COMMIT\?\.\([^)]*\)!==true\|\|combat\.target/,f);
  }
  assert.match(read('esm/modules/86-tien-duyen-dai-chien.mjs'),/player_lane_busy'.*|SWEEP_ABORT\?\.\(selected\);S\.reason='player_lane_busy'/s);
  assert.match(read('esm/modules/12-basic-outside.mjs'),/SWEEP_ABORT\?\.\(Number\(id\)\);return undefined;/);
});
test('22 confirm popups stamp at/tries on every seen path',()=>{
  const s=read('esm/modules/22-confirm-popups.mjs');
  assert.equal((s.match(/capSet\(S\.seen,id,\{panel,generation,(?:sig:skipSig,)?at:Date\.now\(\)/g)||[]).length,4);
});
test('stage-auto: orphan pause expiry restores without release call',()=>{
  let now=0;const gate=createStageAutoGate({now:()=>now});const m={auto:true};
  gate.request(m,'02-scene-exit',false,{priority:100,ttlMs:60000});
  assert.equal(m.auto,false);now=120000;
  gate.status(); // lazy expiry check
  assert.equal(m.auto,true);
  // manual-off via canRestore=false blocks expiry restore
  now=0;const g2=createStageAutoGate({now:()=>now,canRestore:()=>false});const m2={auto:true};
  g2.request(m2,'02-scene-exit',false,{priority:100,ttlMs:60000});now=120000;g2.status();
  assert.equal(m2.auto,false);
});
