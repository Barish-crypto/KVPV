import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');

test('red-dot audit does not re-scan RP keys per lit dot',()=>{
  const s=read('esm/modules/01-red-dot-module.mjs');
  assert.match(s,/function pluginList\(\)/);
  assert.equal((s.match(/report\?\.\(\)\?\.plugins/g)||[]).length,1,'only pluginList may call report()');
});

test('sync probe/topology throttled, epoch forces immediate probe',()=>{
  const s=read('live/core.cjs');
  assert.match(s,/TOPOLOGY_TTL_MS=30000/);
  assert.match(s,/nextProbeAt\.set\(key,Date\.now\(\)\+10000\)/);
  assert.match(s,/epoch!==this\.probeEpoch/);
  assert.match(s,/!W\.__KVPV_LIVE_BUILD&&Array\.isArray\(W\.__KVPV_RUNTIME_MODULE_SET\)/);
});

test('host relay 3s, popup status 2s + monitor 15s, far-scope cache 50ms',()=>{
  assert.match(read('edge-addon/native/host.cjs'),/\}\},3000\);/);
  assert.match(read('edge-addon/popup.js'),/lastMonitorAt>=15000/);
  assert.match(read('esm/modules/00-far-scope.mjs'),/now-statusCacheAt<50/);
});

test('companion telemetry rank throttled, rearm check throttled',()=>{
  assert.match(read('esm/modules/50-companion-combat.mjs'),/rankAt/);
  assert.match(read('esm/modules/72-desktop-control.mjs'),/REARM_CHECK_MS=5000/);
});
