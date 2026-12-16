/* Overlap2 Task A: 04-engine sub-API hot-reload guards are build-stamped
 * (same build = reuse/start, stale build = prev-stop + re-init), V86/V864
 * do not create duplicate timers on same-build re-init, and the
 * isValidRange prototype hook goes through KVPV_HOOK_CHAIN.
 *   node --test tests/logic/overlap2-04.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const src = fs.readFileSync(path.join(ROOT, 'esm/modules/04-engine.mjs'), 'utf8');
const lines = src.split('\n');

test('04 top guard: same build no-op, stale MAIN_SOLO/V881 prev-stop', () => {
  assert.match(src, /__soloSame=__prevSolo\?\.installed&&__prevSolo\.__build===window\.__KVPV_BUNDLE_BUILD/);
  assert.match(src, /__v881Same=__prev881\?\.installed&&__prev881\.__build===window\.__KVPV_BUNDLE_BUILD/);
  assert.match(src, /if\(__soloSame&&__v881Same\)return;/);
  assert.match(src, /__prevSolo\.stop\?\.\(\)/);
  assert.match(src, /__prev881\.stop\?\.\(\)/);
  assert.doesNotMatch(src, /if\(__getKVPV52\(\)\?\.installed \|\| __getKVPV132\(\)\?\.installed\)/);
});

test('04: no existence-only installed install-guard remains', () => {
  const offenders = [];
  for (const [i, line] of lines.entries()) {
    if (!line.includes('?.installed')) continue;
    if (line.includes('__build')) continue; // build-stamped guard
    if (/stale build: prev-stop|prev-restore|__prevSolo|__prev881/.test(line)) continue; // prev-stop line
    if (/!__getKVPV\d+\(\)\?\.installed|!M\?\.installed/.test(line)) continue; // dependency check
    if (/fullLoaded|modules:\{|transform:|demonBoss:/.test(line)) continue; // status reporting
    offenders.push(`${i + 1}: ${line.trim().slice(0, 120)}`);
  }
  assert.deepEqual(offenders, []);
});

test('04: every guarded sub-API is stamped __build', () => {
  const stamped = [
    'KVPV_V82', 'KVPV_V83', 'KVPV_V84', 'KVPV_V85', 'KVPV_QUEST_GUARD',
    'KVPV_V86', 'KVPV_V864', 'KVPV_V865', 'KVPV_V866', 'KVPV_V868',
    'KVPV_V870', 'KVPV_V871', 'KVPV_QUEST_ATLAS', 'KVPV_V873', 'KVPV_V874',
    'KVPV_V875', 'KVPV_V876', 'KVPV_V877', 'KVPV_V878', 'KVPV_V878_STRENGTH',
    'KVPV_V879_STONE', 'KVPV_V879_FAST', 'KVPV_V880', 'KVPV_V881',
    'KVPV_MAIN_SOLO', 'KVPV_BIENTHAN33', 'KVPV_HEALTH34', 'KVPV_MATHAN32',
    'KVPV_GEAR36', 'KVPV_TIANKIEP45', 'KVPV_EVENTS9', 'KVPV_LINHLUNG922',
    'KVPV_ASYNC_V35', 'KVPV_BG_RESOURCES', 'KVPV_BOSS_POSITION',
    'KVPV_V121_PERF', 'KVPV_V124_EFFICIENCY',
  ];
  // Each stamp is an object literal carrying __build near installed/version;
  // count stamps overall and spot-check the assignment shapes.
  const stamps = src.match(/__build:(?:W|window)\.__KVPV_BUNDLE_BUILD/g) || [];
  assert.ok(stamps.length >= stamped.length, `expected >=${stamped.length} stamps, got ${stamps.length}`);
  assert.match(src, /W\.KVPV_V881=\{installed:true,__build:/);
  assert.match(src, /version:'3\.8\.0',installed:true,__build:/); // KVPV_BOSS_POSITION
  assert.match(src, /NS\.stageGuard=Object\.freeze\(\{version:'10\.5\.1',installed:true,__build:/);
  assert.match(src, /NS\.tienTon=Object\.freeze\(\{version:'11\.8\.0',installed:true,__build:/);
  assert.match(src, /NS\.teamBoss|teamBoss=api/);
  assert.match(src, /version:'11\.6\.0',installed:true,__build:/);
});

test('04: stale sub-APIs prev-stop (not just same-build reuse)', () => {
  const prevStops = src.match(/stale build: prev-(?:stop|restore|disable)/g) || [];
  assert.ok(prevStops.length >= 35, `expected >=35 prev-stop sites, got ${prevStops.length}`);
  // QUEST_GUARD has no stop/timer: stale closure preserved while unverified.
  assert.match(src, /WAITING_UNVERIFIED'\)\)return;/);
  // V879_FAST prev-restores instead of stop.
  assert.match(src, /__getKVPV129\(\)\.restore\?\.\(\)/);
});

test('V86/V864: same-build guard precedes prev-stop and timer creation', () => {
  const v86Guard = src.indexOf("if(__getKVPV111()?.installed&&__getKVPV111()?.__build===window.__KVPV_BUNDLE_BUILD)");
  const v86Stop = src.indexOf('try { __getKVPV111()?.stop?.(); }');
  const v86Timer = src.indexOf('timer=__KVPV29.every', v86Guard);
  assert.ok(v86Guard > 0 && v86Guard < v86Stop && v86Stop < v86Timer, 'V86 guard -> prev-stop -> timer');
  assert.match(src, /const publicApi=\{installed:true,__build:window\.__KVPV_BUNDLE_BUILD,config:C,/);

  const v864Guard = src.indexOf("if(__getKVPV115()?.installed&&__getKVPV115()?.__build===W.__KVPV_BUNDLE_BUILD)");
  const v864StopLoop = src.indexOf("for(const api of ['KVPV_V864','KVPV_V863','KVPV_V862','KVPV_V861'])");
  assert.ok(v864Guard > 0 && v864Guard < v864StopLoop, 'V864 guard before stop-loop');
  assert.match(src, /const api=\{installed:true,__build:W\.__KVPV_BUNDLE_BUILD,config:C,task,plan:statusCore,/);
});

test('isValidRange: hook-chain install/remove with legacy fallback, native first', () => {
  assert.match(src, /const HOOK_OWNER='04-boss-position';/);
  assert.match(src, /chain\.install\(p,'isValidRange',HOOK_OWNER,handler\)/);
  assert.match(src, /KVPV_HOOK_CHAIN\?\.remove\?\.\(proto,'isValidRange',HOOK_OWNER\)/);
  assert.match(src, /hookAttached\(\)/);
  // Handler calls next() (native/below) before any tightening decision.
  const handlerAt = src.indexOf('const handler=(next,self,args)=>{');
  const nativeAt = src.indexOf('const nativeResult = next(...args);', handlerAt);
  const tightenAt = src.indexOf("stats.tightened++;stats.lastReason='approaching_via_native_ai';", handlerAt);
  assert.ok(handlerAt > 0 && nativeAt > handlerAt && tightenAt > nativeAt);
  // Legacy fallback retained when chain absent/refuses.
  assert.match(src, /function hookedRange\(\) \{\s+return handler\(\(\.\.\.a\)=>previous\.apply\(this,a\),this,\[\.\.\.arguments\]\);/);
  assert.doesNotMatch(src, /const nativeResult = previous\.apply\(this, arguments\);/);
});

test('hook chain: boss-position style handler splices under a foreign hook', async () => {
  globalThis.window = globalThis;
  const scene = await import(
    pathToFileURL(path.join(ROOT, 'esm/modules/02-scene.mjs')).href + '?overlap2-04=1');
  const chain = scene.createHookChain();
  const proto = { isValidRange() { return true; } };
  const native = proto.isValidRange;
  // 04 handler tightens: native true -> false while closing.
  chain.install(proto, 'isValidRange', '04-boss-position',
    (next, self, args) => (next(...args) === true ? false : next(...args)));
  // 06-range style foreign wrapper above it captures the chain wrapper.
  const below = proto.isValidRange;
  proto.isValidRange = function (...args) { return below.apply(this, args); };
  assert.equal(proto.isValidRange(), false);
  // Stop 04 while buried: pass-through, foreign hook keeps working, no revive.
  assert.equal(chain.remove(proto, 'isValidRange', '04-boss-position'), true);
  assert.equal(proto.isValidRange(), true, 'disabled handler never tightens again');
  // Reinstall same owner replaces handler instead of stacking.
  chain.install(proto, 'isValidRange', '04-boss-position', next => next());
  chain.install(proto, 'isValidRange', '04-boss-position', () => 'new');
  assert.equal(chain.status(proto, 'isValidRange').filter(e => e.enabled).length, 1);
  assert.equal(native.call(proto), true);
});
