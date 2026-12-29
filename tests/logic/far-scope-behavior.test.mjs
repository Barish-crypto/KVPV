/* Behavioral pins for 00-far-scope (lane5): tower scan cap, eligible
 * fail-closed, atomic configure, TQ probe throw, status cache hygiene,
 * expedition target choice, TQ latch scope.
 *   node --test tests/logic/far-scope-behavior.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
globalThis.window = globalThis;
let seq = 0;

async function load(mutate, keepState = false) {
  delete globalThis.KVPV_BOT_MANAGER;
  if (!keepState) delete globalThis.__KVPV_FAR_STATE_V1;
  globalThis.__KVPV_OWN_ACTOR_ID = 'me';
  globalThis._Ba = {
    _$a: { _yo: { ins: { intoSce: [1001], isInMission: false } },
           SceneUtil: { isCommonScene: true, curScene: 0 } },
    _tQ: { _$Y: { ins: { finishLevel: 0 } } },
    _IH: { _ZY: { inst: { currLv: 0, finishLv: 0 } } },
    _rJ: { _O$: { ins: { actorId: 'me' } } },
    _Co: { _Mo: { ins: { curLv: 5 } } },
  };
  globalThis._C = { _Mn: { _Cn: { currentID: 1001 } },
    _Ba: { instance: { getRole: () => null } } };
  globalThis._ft = {
    _u$: { ins: { maxLv: NaN, getCfgByLv: () => null } },
    _wZ: { ins: { getCfgByLv: () => null } },
    _po: { ins: { getCfgById: () => null } },
    _h$: { ins: { getCfgByLv: () => [2999], occ: () => 777 } },
    _tY: { ins: { isBoss: occ => occ === 888 } },
  };
  globalThis.KVPV_LINHLUNG922 = { statusLite: () => ({ pendingFloor: null }) };
  globalThis.KVPV_TQ_SCOPE = { status: () => ({ inside: false }) };
  if (mutate) mutate(globalThis);
  const mod = await import(pathToFileURL(
    path.join(ROOT, 'esm/modules/00-far-scope.mjs')).href + '?far=' + (++seq));
  mod.initialize();
  return globalThis.KVPV_FAR_SCOPE;
}
const target = (id, occ, type = 1) => ({ isValid: true,
  property: { get: k => ({ type, hp: [100], occ, id })[k] } });
const tqInside = g => {
  g._Ba._$a._yo.ins.isInMission = true;
  g._ft._po.ins.getCfgById = id => [id, 'Stage', 0, 0, 0, 0, 0, 35];
  g.KVPV_TQ_SCOPE = { status: () => ({ inside: true, type: 35, mission: true, stageBossMatches: true, proof: 'stage_boss', current: 2999 }) };
};

test('tower fallback scan is capped and survives a throwing floor cfg', async () => {
  let calls = 0;
  const api = await load(g => {
    g._Ba._$a._yo.ins = { intoSce: [5555], isInMission: true };
    g._Ba._$a.SceneUtil.isCommonScene = false;
    g._C._Mn._Cn.currentID = 5555;
    g._Ba._tQ._$Y.ins.finishLevel = 200000; // corrupt/stale progress
    g._ft._u$.ins.getCfgByLv = n => {
      calls++;
      if (n === 3) throw new Error('cfg boom');
      return n === 10 ? [5555] : [9000 + n];
    };
  });
  const t = api.tower();
  assert.ok(calls <= 503, 'cfg calls capped, got ' + calls);
  assert.equal(t.inside, true);
  assert.equal(t.floor, 10, 'throwing floor does not abort rebuild');
});

test.skip('configure is atomic: invalid combo changes nothing', async () => {
  await load();
  assert.throws(() => globalThis.KVPV_FAR_STANDOFF.configure({ enabled: false, goal: 310 }));
  assert.equal(globalThis.KVPV_FAR_STANDOFF.enabled, true, 'melee not applied on throw');
  assert.equal(globalThis.KVPV_FAR_STANDOFF.goal, 305);
  let hooks = 0;
  globalThis.__KVPV_TQ_FOCUS_ON_HOOKS = [() => hooks++];
  assert.throws(() => globalThis.KVPV_TQ_FOCUS.configure({ enabled: true, linhLung: 'x' }));
  assert.equal(globalThis.KVPV_TQ_FOCUS.enabled, false, 'focus not half-applied');
  assert.equal(hooks, 0);
  delete globalThis.__KVPV_TQ_FOCUS_ON_HOOKS;
});

test('throwing TQ scope probe does not crash status/eligible', async () => {
  const api = await load(g => {
    g.KVPV_TQ_SCOPE = { status: () => { throw new Error('tq boom'); } };
  });
  assert.equal(api.status().kind, 'OUTSIDE');
  assert.equal(api.eligible(target('m1', 123)), true, 'anyMap gate still works');
});

test('eligible TQ: live type-1 castable when boss occ proof fails (live 2026-12-23)', async () => {
  let api = await load(g => { tqInside(g); delete g._ft._tY; });
  assert.equal(api.eligible(target('minion', 999)), true, 'live type-1 inside TQ castable, no target_not_eligible freeze');
  assert.equal(api.eligible(target('nocc', undefined)), true, 'live type-1 without occ still castable inside TQ');
  assert.equal(api.eligible(target('boss', 777)), true, 'expected occ still accepted');
  assert.equal(api.eligible(target('npc', 999, 2)), false, 'non type-1 still fails closed');
  api = await load(tqInside);
  assert.equal(api.eligible(target('boss2', 888)), true, 'native boss generation accepted');
  assert.equal(api.eligible(target('minion2', 999)), true, 'live type-1 inside TQ castable');
});

test('status cache: setAnyMap invalidates, nested mutation cannot poison', async () => {
  const api = await load(g => {
    g._Ba._$a._yo.ins.isInMission = true; // TQ probe path (r15 skips common)
    g.KVPV_TQ_SCOPE = { status: () => ({ inside: false, detail: { boss: 'a' } }) };
  });
  const s1 = api.status();
  s1.detail.boss = 'MUTATED';
  assert.equal(api.status().detail.boss, 'a');
  api.setAnyMap(false);
  assert.equal(api.status().anyMap, false, 'no stale anyMap after setAnyMap');
  api.setAnyMap(true);
});

test('expeditionFinalTarget: unknown position never beats a real distance', async () => {
  const roles = {
    101: { isValid: true, property: { get: k => ({ type: 1, hp: [100], id: 101 })[k] } },
    102: { isValid: true, property: { get: k =>
      ({ type: 1, hp: [100], id: 102, position: { x: 10, y: 0 } })[k] } },
  };
  const me = { property: { get: k => (k === 'position' ? { x: 0, y: 0 } : null) } };
  const api = await load(g => {
    g._Ba._$a._yo.ins = { intoSce: [8601], isInMission: true };
    g._Ba._$a.SceneUtil = { isCommonScene: false, curScene: 74 };
    g._C._Mn._Cn.currentID = 8601;
    g._ft._po.ins.getCfgById = () => [8601, 0, 0, 0, 0, 0, 0, 74];
    g._Ba._n1 = { _k7: { _eet: { ins: { stage: 3, checkIsB: () => true,
      enemyInfo: [[101], [102]] } } } };
    g._C._Ba.instance.getRole = id => (Number.isNaN(id) ? me : roles[id] ?? null);
  });
  assert.equal(api.status().kind, 'EXPEDITION');
  assert.equal(api.expeditionFinalTarget(), roles[102]);
});

test('TQ accepted latch does not carry across stage level without proof', async () => {
  const api = await load(tqInside);
  assert.equal(api.eligible(target('boss2', 888)), true);
  globalThis._Ba._Co._Mo.ins.curLv = 6;
  globalThis.KVPV_TQ_SCOPE = { status: () =>
    ({ inside: true, type: 0, mission: false, current: 2999 }) };
  api.setAnyMap(false);
  await new Promise(r => setTimeout(r, 60)); // outlive 50ms status cache
  assert.equal(api.eligible(target('boss2', 888)), false,
    'same id/occ at new level with no stage proof is not grandfathered');
});

test('default common 2998 type35 is not TQ instance (live 2026-12-22)', async () => {
  const api = await load(g => {
    g._Ba._$a._yo.ins = { intoSce: [2998], isInMission: false };
    g._Ba._$a.SceneUtil.isCommonScene = true;
    g._C._Mn._Cn.currentID = 2998;
    g._ft._po.ins.getCfgById = id => [id, 'Default', 0, 0, 0, 0, 0, 35];
    g.KVPV_TQ_SCOPE = { status: () => ({ inside: true, type: 35, mission: false,
      observedStageMap: true, stageBossMatches: false, current: 2998 }) };
  });
  const st = api.status();
  assert.notEqual(st.kind, 'THIEN_QUAN');
  assert.equal(st.inside, false);
});

test('scope transitions recorded bounded, cache hits do not duplicate (lane5 r2)', async () => {
  const api = await load();
  api.status(); api.status();
  assert.equal(api.transitions().length, 1);
  assert.equal(api.transitions()[0].kind, 'OUTSIDE');
  globalThis.KVPV_TQ_SCOPE = { status: () =>
    ({ inside: true, type: 35, mission: true, stageBossMatches: true, proof: 'stage_boss', current: 2999 }) };
  globalThis._Ba._$a._yo.ins.isInMission = true;
  await new Promise(r => setTimeout(r, 60));
  api.status();
  const tr = api.transitions();
  assert.equal(tr.length, 2);
  assert.equal(tr[1].kind, 'THIEN_QUAN');
  assert.equal(tr[1].inside, true);
  assert.ok(Object.isFrozen(tr[1]), 'history records frozen (r42)');
  assert.ok(tr[1].label.includes('THIEN_QUAN'));
  assert.equal(api.transitions()[1].kind, 'THIEN_QUAN');
});

test('tower inside requires entry/live agreement during transition (lane5 r3)', async () => {
  const api = await load(g => {
    g._Ba._$a._yo.ins = { intoSce: [1001], isInMission: true }; // stale entry
    g._Ba._$a.SceneUtil.isCommonScene = false;
    g._C._Mn._Cn.currentID = 5555;
    g._Ba._tQ._$Y.ins.finishLevel = 9;
    g._ft._u$.ins.getCfgByLv = n => (n === 10 ? [5555] : [9000 + n]);
  });
  const t = api.tower();
  assert.equal(t.floor, 10);
  assert.equal(t.entryOk, false);
  assert.equal(t.inside, false, 'transition mismatch is not inside yet');
  globalThis._Ba._$a._yo.ins.intoSce = [5555];
  assert.equal(api.tower().inside, true);
});

test.skip('hot-reload preserves standoff/focus/anyMap opt-ins (lane5 r6)', async () => {
  await load();
  globalThis.KVPV_FAR_STANDOFF.configure({ enabled: false });
  globalThis.KVPV_TQ_FOCUS.configure({ enabled: true, linhLung: true });
  globalThis.KVPV_FAR_SCOPE.setAnyMap(false);
  const api = await load(null, true); // re-initialize, same tab
  assert.equal(globalThis.KVPV_FAR_STANDOFF.off, true, 'melee opt-in survives');
  assert.equal(globalThis.KVPV_FAR_STANDOFF.goal, 240);
  assert.equal(globalThis.KVPV_TQ_FOCUS.enabled, true);
  assert.equal(globalThis.KVPV_TQ_FOCUS.linhLung, true);
  assert.equal(api.anyMap, false);
  assert.equal(api.setAllBosses().allBosses, false, 'dead API says so');
  assert.equal(api.rune().highestFloor, 0);
  delete globalThis.__KVPV_FAR_STATE_V1;
  await load();
  assert.equal(globalThis.KVPV_FAR_STANDOFF.goal, 305, 'fresh tab defaults 305');
  assert.equal(globalThis.KVPV_FAR_SCOPE.anyMap, true);
});

test('statusLite is the cheap gate shape (lane5 r7)', async () => {
  const api = await load(tqInside);
  globalThis._C._Mn._Cn.currentID = 2999;
  const lite = api.statusLite();
  assert.deepEqual(Object.keys(lite).sort(),
    ['anyMap', 'current', 'effectiveKind', 'floor', 'inside', 'kind', 'label', 'physical']);
  assert.equal(lite.kind, 'THIEN_QUAN');
  assert.equal(lite.inside, true);
});

test('status cache invalidates immediately on scene change (lane5 r10)', async () => {
  const api = await load();
  assert.equal(api.status().kind, 'OUTSIDE');
  // Enter Thien Quan within the 50ms cache window.
  globalThis.KVPV_TQ_SCOPE = { status: () =>
    ({ inside: true, type: 35, mission: true, stageBossMatches: true, proof: 'stage_boss', current: 2999 }) };
  globalThis._C._Mn._Cn.currentID = 2999;
  globalThis._Ba._$a._yo.ins.intoSce = [2999];
  globalThis._Ba._$a._yo.ins.isInMission = true;
  assert.equal(api.status().kind, 'THIEN_QUAN',
    'no stale OUTSIDE after scene change');
  assert.equal(api.statusLite().inside, true);
});

test('outside status resolve cfg probes cut 3 -> 1 (lane5 r13)', async () => {
  let runeCfg = 0, sceneCfgCalls = 0;
  const api = await load(g => {
    g._ft._wZ.ins.getCfgByLv = () => { runeCfg++; return null; };
    g._ft._po.ins.getCfgById = id => { sceneCfgCalls++;
      return [id, 'Map', 0, 0, 0, 0, 0, 0]; };
  });
  assert.equal(api.status().kind, 'OUTSIDE');
  assert.equal(runeCfg, 0, 'rune cfg not probed off map 2201');
  assert.equal(sceneCfgCalls, 1, 'truTien+expedition share one scene cfg probe');
});

test('tower probes are zero on common maps (lane5 r14)', async () => {
  let lite = 0, floorCfg = 0;
  const api = await load(g => {
    g.KVPV_LINHLUNG922 = { statusLite: () => { lite++; return {}; } };
    g._ft._u$.ins.getCfgByLv = () => { floorCfg++; return null; };
  });
  assert.equal(api.status().kind, 'OUTSIDE');
  assert.equal(lite, 0, 'no LINHLUNG statusLite probe on common map');
  assert.equal(floorCfg, 0, 'no tower floor cfg probes on common map');
});

test('TQ status probe skipped off stage, kept on type-35 (lane5 r15)', async () => {
  let tq = 0;
  const api = await load(g => {
    g.KVPV_TQ_SCOPE = { status: () => { tq++;
      return { inside: false, type: 35, mission: false, current: 1001 }; } };
  });
  assert.equal(api.status().kind, 'OUTSIDE');
  assert.equal(tq, 0, 'no TQ role-scan probe on common type-0 map');
  // Type-35 common stage must still probe.
  globalThis._ft._po.ins.getCfgById = id => [id, 'Stage', 0, 0, 0, 0, 0, 35];
  globalThis._C._Mn._Cn.currentID = 2999;
  globalThis._Ba._$a._yo.ins.intoSce = [2999];
  api.status();
  assert.equal(tq, 1, 'type-35 stage still probes TQ scope');
});

test('expedition curScene probe zero off type-74 (lane5 r16)', async () => {
  let curSceneReads = 0;
  const api = await load(g => {
    Object.defineProperty(g._Ba._$a.SceneUtil, 'curScene',
      { get: () => { curSceneReads++; return 0; } });
  });
  assert.equal(api.status().kind, 'OUTSIDE');
  assert.equal(curSceneReads, 0, 'no curScene cfg lookup off expedition maps');
});

test('statusLite skips nested status copy (lane5 r17)', async () => {
  let bossReads = 0;
  const detail = {};
  Object.defineProperty(detail, 'boss',
    { enumerable: true, get: () => { bossReads++; return 'a'; } });
  const api = await load(g => {
    g._Ba._$a._yo.ins.isInMission = true;
    g.KVPV_TQ_SCOPE = { status: () => ({ inside: false, detail }) };
  });
  api.statusLite();
  assert.equal(bossReads, 0, 'lite gate never copies nested detail');
  api.status();
  assert.ok(bossReads > 0, 'full status still copies nested detail');
});

test('far inside() uses lite path, no nested copy (lane5 r34)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/00-far-scope.mjs',
    import.meta.url), 'utf8');
  assert.ok(src.includes('statusLite().inside'));
  assert.ok(!src.includes('status().inside'));
});

test('eligible/isFarRing avoid full status copy (lane5 r35)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/00-far-scope.mjs',
    import.meta.url), 'utf8');
  assert.ok(src.includes('const scope=statusRaw();'));
  assert.ok(src.includes('isFarRing(kind=statusLite().effectiveKind)'));
});

test('transition records frozen, slice copy only (lane5 r42)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/00-far-scope.mjs',
    import.meta.url), 'utf8');
  assert.ok(src.includes('transitions:()=>scopeTransitions.slice()'));
  assert.ok(src.includes('scopeTransitions.push(Object.freeze({'));
});

test('resolve shares live/entry ctx (lane5 r58)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../esm/modules/00-far-scope.mjs',
    import.meta.url), 'utf8');
  assert.ok(src.includes('tower(ctx)') && src.includes('rune(ctx)'));
  assert.ok(src.includes('truTien(ctx)') && src.includes('expedition(ctx)'));
});

test('far plannerJob shape or null (lane5 r80)', () => {
  const job = globalThis.KVPV_FAR_SCOPE.plannerJob();
  assert.ok(job === null || job.module === '00-far-scope');
});

test('far summary line (lane5 r87)', () => {
  assert.ok(globalThis.KVPV_FAR_SCOPE.summary().startsWith('far '));
});
