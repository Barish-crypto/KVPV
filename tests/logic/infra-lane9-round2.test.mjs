/* Làn 9 vòng 2: baseline tự động hoá toàn bộ — health watchdog tự restart
 * module chết/kẹt, preflight wrapper, sticky Thiên Quan có trần, profile ids.
 *   node --test tests/logic/infra-lane9-round2.test.mjs
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const load = (f, q) => import(pathToFileURL(path.join(ROOT, 'esm/modules', f)).href + q);
globalThis.window = globalThis;
const realNow = Date.now;
let now = realNow();
Date.now = () => now;
after(() => { Date.now = realNow; });

delete globalThis.KVPV_BOT_MANAGER;
const bmMod = await load('00-bot-manager.mjs', '?lane9r2=1');
bmMod.initialize();
const bm = globalThis.KVPV_BOT_MANAGER;

test('health watchdog restarts a stale module with backoff, respects desired-off', () => {
  let restarts = 0;
  let desired = true;
  assert.equal(bm.registerHealth({ file: '00-skill-async-observer.js', staleMs: 30000,
    check: () => desired, restart: () => { restarts++; } }).ok, true);
  bm.heartbeat('00-skill-async-observer.js');
  now += 10000;
  assert.deepEqual(bm.healthSweep(), [], 'fresh heartbeat: no restart');
  now += 25000;
  const swept = bm.healthSweep();
  assert.equal(restarts, 1, 'stale heartbeat restarted once');
  assert.equal(swept[0].file, '00-skill-async-observer.js');
  now += 60000;
  bm.healthSweep();
  assert.equal(restarts, 1, 'backoff/grace: no immediate re-restart loop');
  now += 120000;
  bm.healthSweep();
  assert.equal(restarts, 2, 'still dead after backoff: restart again');
  desired = false;
  now += 600000;
  bm.healthSweep();
  assert.equal(restarts, 2, 'desired-off (manual/profile off) never restarted');
  const st = bm.healthStatus();
  assert.equal(st[0].restarts, 2);
  bm.unregisterHealth('00-skill-async-observer.js');
});

test('health watchdog: restart throwing does not kill the sweep', () => {
  bm.registerHealth({ file: '00-material-reserve.js', staleMs: 1000,
    restart: () => { throw new Error('boom'); } });
  bm.heartbeat('00-material-reserve.js');
  now += 5000;
  const swept = bm.healthSweep();
  assert.equal(swept.length, 1);
  assert.equal(swept[0].ok, false);
  bm.unregisterHealth('00-material-reserve.js');
});

test('preflight call_KVPV_CHECK wrapper reaches KVPV_CHECK', async () => {
  const mod = await load('00-preflight.mjs', '?lane9r2=1');
  globalThis.KVPV_CHECK = () => 42;
  assert.equal(mod.call_KVPV_CHECK(), 42);
  delete globalThis.KVPV_CHECK;
});

test('tq basic profile report().ids is a copy', async () => {
  const mod = await load('00-tq-basic-profile.mjs', '?lane9r2=1');
  mod.initialize();
  const profile = globalThis.KVPV_TQ_BASIC_PROFILE.create(
    { scope: () => 'THIEN_QUAN', learned: () => [] });
  profile.report().ids.push(999999);
  assert.ok(!profile.ids().includes(999999));
});

test('thien quan sticky inside is bounded, not forever', async () => {
  globalThis.__KVPV_OWN_ACTOR_ID = '123';
  const boss = { isValid: true, property: { get: k => ({ type: 1, occ: 999, hp: [100, 100] }[k]) } };
  globalThis._C = { _Mn: { _Cn: { currentID: 2999 } },
    _Ba: { instance: { getRole: () => null, getRoles: () => [boss] } } };
  globalThis._Ba = {
    _$a: { _yo: { ins: { intoSce: [2999], isInMission: true } },
      SceneUtil: { curScene: 35, isCommonScene: false } },
    _Co: { _Mo: { ins: { curLv: 1, curWare: 1 } } },
    _rJ: { _O$: { ins: { actorId: 123 } } },
  };
  globalThis._ft = {
    _h$: { ins: { getCfgByLv: () => [2011, 0, 3], occ: () => 999 } },
    _po: { ins: { getCfgById: () => [0, 0, 0, 0, 0, 0, 0, 35] } },
  };
  const mod = await load('00-thienquan-scope.mjs', '?lane9r2=1');
  mod.initialize();
  const scope = globalThis.KVPV_TQ_SCOPE;
  assert.equal(scope.status().inside, true, 'proven inside instance');
  assert.equal(scope.status().proof, 'stage_boss', 'mission + stage boss proof');
  // Proof flickers: mission off + boss gone, same instance map. Since the
  // 2026-12-29 live fixes a confirmed stage-cycle map (cfg 2011) keeps its
  // inside latch through mission flicker (confirmed_map, not sticky), so
  // the ring is not lost between waves.
  globalThis._Ba._$a._yo.ins.isInMission = false;
  globalThis._C._Ba.instance.getRoles = () => [];
  now += 30000;
  assert.equal(scope.status().inside, true, 'confirmed map holds through flicker at 30s');
  assert.equal(scope.status().proof, 'confirmed_map');
  assert.equal(scope.status().stickyInside, false);
  now += 31000;
  assert.equal(scope.status().inside, true, 'still physically on the instance map');
  // Bounded by the map, not forever: leaving the instance clears inside.
  globalThis._C._Mn._Cn.currentID = 100;
  globalThis._Ba._$a._yo.ins.intoSce = [100];
  assert.equal(scope.status().inside, false, 'leaving instance map clears inside');
});
