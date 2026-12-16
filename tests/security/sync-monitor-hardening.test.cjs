'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');

test('monitor: every generated CDP expression parses',()=>{
  const m=require(path.join(ROOT,'monitor-local.cjs'));
  const exprs=[m.EVAL_EXPR,m.buildToggleExpr('1','nightauto',true),m.buildToggleExpr('1','KVPV_X',false),
    m.buildProfilePushExpr('1',{}),m.buildHealExpr('1'),m.buildSkillExpr('1','Digit1'),
    m.buildPresetExpr('1',{stop:[],start:[]}),m.buildAllOffExpr('1')];
  for(const e of exprs)assert.doesNotThrow(()=>new Function('return '+e));
});

test('launcher never bypasses update approval with a raw pull',()=>{
  for(const f of ['MO_EDGE_CHONG_THROTTLE.bat','scripts/launch-main-edge.cmd']){
    const s=read(f).split(/\r?\n/).filter(l=>!/^\s*rem\b/i.test(l)).join('\n');
    assert.doesNotMatch(s,/git\s+.*\bpull\b/i,f);
  }
  assert.match(read('MO_EDGE_CHONG_THROTTLE.bat'),/--load-extension="%~dp0edge-addon"/);
});

test('bridge raw-input allowlist has no WASD steering keys',()=>{
  const s=read('bridge/server.cjs');
  for(const k of ['KeyW','KeyA','KeyS','KeyD'])assert.ok(!s.includes(`'${k}'`),k);
});

test('extension rediscovery requires prior attach consent; manual detach clears it',()=>{
  const s=read('edge-addon/background.js');
  assert.match(s,/kvpvAttachConsent/);
  assert.match(s,/if\(!tabs\.size&&attachConsent\)/);
  assert.match(s,/detach\(m\.tabId,true\)/);
  assert.match(s,/if\(forget&&!desiredTabs\.size\)attachConsent=false/);
});

test('host/verify builds are time-bounded and updater runs tests pre-merge',()=>{
  assert.match(read('edge-addon/native/host.cjs'),/timeout:180000/);
  assert.match(read('live/verify.cjs'),/timeout:180000/);
  assert.match(read('live/verify.cjs'),/startedAt/);
  const up=read('live/git-autoupdate.cjs');
  assert.match(up,/--test','tests\/logic\/','tests\/security\//);
  assert.match(up,/GENERATED\.has/);
  assert.equal(JSON.parse(read('package.json')).engines.node,'>=22');
});
