/* Thien Quan inside proof (Abigail live 2026-12-26 07:01 VN): overlay
 * read "Thien Quan 3/3 stack - trong map 305" on the Vua Server generic
 * boss map and clicking it was a no-op. Generic mission/type-35 boss maps
 * are not Thien Quan; inside needs TQ-specific proof, and a manual click
 * at full stack forces entry unless verifiably inside real Thien Quan.
 *   node --test tests/logic/tq-inside-proof.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
globalThis.window = globalThis;
let seq = 0;
const loadMod = async name => import(pathToFileURL(
  path.join(ROOT, 'esm/modules/' + name)).href + '?tqproof=' + (++seq));

const roleWith = occ => ({ isValid: true,
  getComponent: () => ({ target: { isValid: true,
    property: { get: k => ({ type: 1, occ, hp: [100] })[k] } } }) });

async function loadTqScope(mutate) {
  globalThis.__KVPV_OWN_ACTOR_ID = 'me';
  delete globalThis.__KVPV_TQ_ENTRY_PENDING_UNTIL;
  delete globalThis.__KVPV_TQ_ENTRY_PENDING_FROM;
  globalThis._Ba = {
    _Co: { _Mo: { ins: { curLv: 5, curWare: 3 } } },
    _$a: { _yo: { ins: { intoSce: [2998], isInMission: true } },
           SceneUtil: { isCommonScene: true, curScene: 35 } },
    _rJ: { _O$: { ins: { actorId: 'me' } } },
  };
  const role = roleWith(999); // generic boss, not the stage boss occ
  globalThis._C = { _Mn: { _Cn: { currentID: 2998 } },
    _Ba: { instance: { getRole: () => role, getRoles: () => [role] } } };
  globalThis._d = { _Yct: { _Het: {} } };
  globalThis._ft = {
    _h$: { ins: { getCfgByLv: () => [2011, 0, 3], occ: () => 777 } },
    _po: { ins: { getCfgById: id => [id, 'Map', 0, 0, 0, 0, 0, 35] } },
  };
  if (mutate) mutate(globalThis, role);
  const mod = await loadMod('00-thienquan-scope.mjs');
  mod.initialize();
  return globalThis.KVPV_TQ_SCOPE;
}

test('generic boss map 3/3 stack is not inside Thien Quan (live 2026-12-26)', async () => {
  const api = await loadTqScope();
  const st = api.status();
  assert.equal(st.observedStageMap, true, 'structural type-35 shape present');
  assert.equal(st.mission, true);
  assert.equal(st.stageBossMatches, false);
  assert.equal(st.inside, false, 'mission+type35 generic boss is not TQ');
  assert.equal(st.proof, null);
});

test('real Thien Quan: mission + stage boss occ proves inside', async () => {
  const api = await loadTqScope((g, role) => {
    g._Ba._Co._Mo.ins.curWare = 2; // in-stage wave, stack consumed
    role.getComponent = () => ({ target: { isValid: true,
      property: { get: k => ({ type: 1, occ: 777, hp: [100] })[k] } } });
  });
  const st = api.status();
  assert.equal(st.inside, true);
  assert.equal(st.proof, 'stage_boss');
});

/* Live 2026-12-26 07:32 lava boss map + 07:34 tower stage 10103:
 * overlay "trong map 305" at full 3/3 stack. Generic stages reuse
 * the stage-boss occ template; full stack means no TQ entry has
 * consumed it, so mission+occ must not prove inside. */
test('generic stage at full stack with stage-boss occ is not inside', async () => {
  for (const mapType of [1, 35]) {
    const api = await loadTqScope((g, role) => {
      g._Ba._$a.SceneUtil.isCommonScene = false;
      g._ft._po.ins.getCfgById = id => [id, 'Map', 0, 0, 0, 0, 0, mapType];
      role.getComponent = () => ({ target: { isValid: true,
        property: { get: k => ({ type: 1, occ: 777, hp: [100] })[k] } } });
    });
    const st = api.status();
    assert.equal(st.stageBossMatches, true, 'occ template matches');
    assert.equal(st.inside, false,
      'full-stack generic stage type ' + mapType + ' is not TQ');
    assert.equal(st.proof, null);
  }
});

test('entry press landing bossless on non-common mission map proves inside', async () => {
  const api = await loadTqScope(g => {
    g._Ba._$a.SceneUtil.isCommonScene = false;
    g.__KVPV_TQ_ENTRY_PENDING_UNTIL = Date.now() + 30000;
    g.__KVPV_TQ_ENTRY_PENDING_FROM = 1002; // pressed from common, landed 2998
  });
  const st = api.status();
  assert.equal(st.inside, true);
  assert.equal(st.proof, 'entry_press');
});

test('entry/live mismatch is not inside even with stage boss present', async () => {
  const api = await loadTqScope((g, role) => {
    g._Ba._$a._yo.ins.intoSce = [1001]; // stale entry from previous map
    role.getComponent = () => ({ target: { isValid: true,
      property: { get: k => ({ type: 1, occ: 777, hp: [100] })[k] } } });
  });
  assert.equal(api.status().inside, false);
});

async function loadFarScope(tqStatus, mutate) {
  delete globalThis.KVPV_BOT_MANAGER;
  delete globalThis.__KVPV_FAR_STATE_V1;
  globalThis.__KVPV_OWN_ACTOR_ID = 'me';
  globalThis._Ba = {
    _$a: { _yo: { ins: { intoSce: [2998], isInMission: true } },
           SceneUtil: { isCommonScene: true, curScene: 35 } },
    _tQ: { _$Y: { ins: { finishLevel: 0 } } },
    _IH: { _ZY: { inst: { currLv: 0, finishLv: 0 } } },
    _rJ: { _O$: { ins: { actorId: 'me' } } },
    _Co: { _Mo: { ins: { curLv: 5 } } },
  };
  globalThis._C = { _Mn: { _Cn: { currentID: 2998 } },
    _Ba: { instance: { getRole: () => null } } };
  globalThis._ft = {
    _u$: { ins: { maxLv: NaN, getCfgByLv: () => null } },
    _wZ: { ins: { getCfgByLv: () => null } },
    _po: { ins: { getCfgById: id => [id, 'Map', 0, 0, 0, 0, 0, 35] } },
    _h$: { ins: { getCfgByLv: () => [2011], occ: () => 777 } },
    _tY: { ins: { isBoss: () => false } },
  };
  globalThis.KVPV_LINHLUNG922 = { statusLite: () => ({ pendingFloor: null }) };
  globalThis.KVPV_TQ_SCOPE = { status: () => tqStatus };
  if (mutate) mutate(globalThis);
  const mod = await loadMod('00-far-scope.mjs');
  mod.initialize();
  return globalThis.KVPV_FAR_SCOPE;
}

test('far-scope: common map mission-only or boss-only is not TQ, both is', async () => {
  let api = await loadFarScope({ inside: true, type: 35, mission: true,
    observedStageMap: true, stageBossMatches: false, current: 2998 });
  assert.equal(api.status().inside, false, 'mission alone on common boss map');
  assert.notEqual(api.status().kind, 'THIEN_QUAN');
  assert.notEqual(api.status().effectiveKind, 'THIEN_QUAN');

  api = await loadFarScope({ inside: true, type: 35, mission: false,
    observedStageMap: true, stageBossMatches: true, current: 2998 });
  assert.equal(api.status().inside, false, 'boss occ template alone on common map');

  api = await loadFarScope({ inside: true, type: 35, mission: true,
    observedStageMap: true, stageBossMatches: true, proof: 'stage_boss',
    current: 2998 });
  assert.equal(api.status().inside, true, 'mission + stage boss is real TQ');
  assert.equal(api.status().kind, 'THIEN_QUAN');

  // Pending direct landing 2991/common/135, mission flag lagging:
  // far-scope must probe TQ scope instead of shortcutting OUTSIDE.
  api = await loadFarScope({ inside: true, type: 135, mission: false,
    observedStageMap: false, stageBossMatches: false,
    proof: 'entry_press', current: 2991 }, g => {
    g._C._Mn._Cn.currentID = 2991;
    g._Ba._$a._yo.ins.intoSce = [2011];
    g._Ba._$a._yo.ins.isInMission = false;
    g._ft._po.ins.getCfgById = id => [id, 'Map', 0, 0, 0, 0, 0, 135];
    g.__KVPV_TQ_ENTRY_PENDING_UNTIL = Date.now() + 30000;
    g.__KVPV_TQ_ENTRY_PENDING_FROM = 1002;
  });
  assert.equal(api.status().inside, true, 'pending entry_press landing probes');
  assert.equal(api.status().kind, 'THIEN_QUAN');
  delete globalThis.__KVPV_TQ_ENTRY_PENDING_UNTIL;
  delete globalThis.__KVPV_TQ_ENTRY_PENDING_FROM;
});

async function loadTqControl(scope) {
  globalThis.__KVPV_TQ_AUTO_VUOT_SETTLE_MS = 0;
  let direct = 0;
  const model = { curLv: 100, curWare: 3, auto: false };
  globalThis._Ba = {
    _Co: { _Mo: { ins: model },
           _Dit: { ins: { challenge() { direct++; } } } },
    _rJ: { _O$: { ins: { actorId: '1', isDead: false, target: {} } } },
    _$a: { _yo: { ins: { monsters: [{}], isInMission: true } },
           SceneUtil: { isCommonScene: true } },
  };
  globalThis._C = { _Mn: { _Cn: { currentID: scope.current } } };
  globalThis._ft = { _h$: { ins: { getCfgByLv: () => [2011, 0, 3] } } };
  globalThis.KVPV_FAR_SCOPE = { status: () => scope };
  globalThis.KVPV_TQ_SCOPE = { status: () =>
    ({ stageBossMatches: scope.proof === 'stage_boss' }) };
  globalThis.KVPV_DAILY = { tuVuotCanRun: () => true, tuVuotStart: () => {},
    tuVuotStatus: () => ({ inStage: false }) };
  globalThis.KVPV_DESKTOP_CONTROL = { status: () => ({ stageAuto: null }) };
  globalThis.KVPV_SKILL_PACKAGE = { applyToScope: () => ({ applied: true }) };
  globalThis.KVPV_MODE = { armTianQuan() {}, stop() {},
    status: () => ({ mode: 'ON' }) };
  let tickCb = null;
  globalThis.KVPV_V1 = { timers: { setInterval: cb => { tickCb = cb; return 1; },
    clearInterval: () => {} } };
  globalThis.KVPV_SCENE_ENTRY_GUARD = { exit: () => {
    globalThis._Ba._$a._yo.ins.isInMission = false;
    globalThis._C._Mn._Cn.currentID = 1002;
    return { ok: true, reason: 'requested' }; } };
  globalThis.KVPV_CONTEXT_BRAIN = { farRingGate: () =>
    ({ allow: true, decision: 'clear', reason: 'tu_vuot_stack_ready', blocking: [] }) };
  globalThis.KVPV = { core: { scene: { reason: () => null,
    acquire: () => true, release() {} } } };
  globalThis.KVPV_STAGE_AUTO = { request: (m, owner, on) =>
    { model.auto = on; return { ok: true }; } };
  const mod = await loadMod('11-auto-tianquan.mjs');
  mod.initialize();
  return { ctl: globalThis.KVPV_TQ_AUTO_CONTROL, direct: () => direct,
    tick: () => tickCb && tickCb() };
}

test('manual click 3/3 on misclassified boss map forces entry press', async () => {
  const { ctl, direct, tick } = await loadTqControl(
    { kind: 'THIEN_QUAN', inside: true, current: 2614, proof: null });
  ctl.start({ manual: true });
  assert.equal(direct(), 0, 'no challenge press while still in mission');
  assert.match(ctl.status().reason, /manual_tq_exit_first_sent/);
  tick();
  assert.equal(direct(), 1, 'challenge pressed after exit-first');
  assert.equal(ctl.status().verifiedInside, false);
  assert.equal(ctl.status().manualForce.attempts, 1);
  assert.match(ctl.status().reason, /manual_tq_force_entry/);
});

test('manual click verifiably inside real TQ does not re-enter spam', async () => {
  const { ctl, direct } = await loadTqControl(
    { kind: 'THIEN_QUAN', inside: true, current: 2996, proof: 'stage_boss' });
  ctl.start({ manual: true });
  assert.equal(direct(), 0, 'no direct entry challenge inside real TQ');
  assert.equal(ctl.status().verifiedInside, true);
  assert.equal(ctl.status().manualForce.active, false);
});

/* Live 2026-12-26 10:01: direct landed 2994/t0/mission/common, no
 * proof fired, pending rejected still_foreign, give-up on the
 * stage-cycle map. Type-0 outer map + stage boss + consumed stack
 * is inside; full stack is not; pending entry landing in mission
 * on 2994 (intoSce still cfg 2011) is entry provenance. */
test('type-0 stage-cycle map: boss+wave proves, full stack does not, pending entry proves', async () => {
  const boss = (g, role) => {
    g._C._Mn._Cn.currentID = 2994;
    g._Ba._$a._yo.ins.intoSce = [2994];
    g._ft._po.ins.getCfgById = id => [id, 'Map', 0, 0, 0, 0, 0, 0];
    role.getComponent = () => ({ target: { isValid: true,
      property: { get: k => ({ type: 1, occ: 777, hp: [100] })[k] } } });
  };
  let api = await loadTqScope((g, role) => {
    boss(g, role); g._Ba._Co._Mo.ins.curWare = 2; });
  assert.equal(api.status().inside, true, 'type0+mission+stage boss+wave<needed');
  assert.equal(api.status().proof, 'stage_boss');

  api = await loadTqScope(boss); // curWare 3/3 full stack
  assert.equal(api.status().inside, false, 'full-stack type0 generic stage');
  assert.equal(api.status().proof, null);

  api = await loadTqScope(g => {
    g._C._Mn._Cn.currentID = 2994;
    g._Ba._$a._yo.ins.intoSce = [2011];
    g._ft._po.ins.getCfgById = id => [id, 'Map', 0, 0, 0, 0, 0, 0];
    g.__KVPV_TQ_ENTRY_PENDING_UNTIL = Date.now() + 30000;
    g.__KVPV_TQ_ENTRY_PENDING_FROM = 1002; // direct sent from common
  });
  assert.equal(api.status().inside, true, 'pending direct landing 2994 mission');
  assert.equal(api.status().proof, 'entry_press');
});

/* Live 2026-12-26 10:14 Abigail: "thay khong, no dien dao qua lai
 * kia" -- overlay flipped Tu Vuot <-> trong map 305, scene flipped
 * with it. Pending press standing on its ORIGIN map (2994 mission,
 * repeat intoSce=2011, full 3/3 stack) is a refused press, never
 * entry_press proof; no FROM fails closed too. */
test('pending on origin map is not inside (dien dao qua lai 10:14)', async () => {
  const base = g => {
    g._C._Mn._Cn.currentID = 2994;
    g._Ba._$a._yo.ins.intoSce = [2011];
    g._ft._po.ins.getCfgById = id => [id, 'Map', 0, 0, 0, 0, 0, 0];
    g.__KVPV_TQ_ENTRY_PENDING_UNTIL = Date.now() + 30000;
  };
  let api = await loadTqScope(g => { base(g);
    g.__KVPV_TQ_ENTRY_PENDING_FROM = 2994; });
  assert.equal(api.status().inside, false, 'same-map pending is not proof');
  assert.equal(api.status().proof, null);
  assert.equal(api.status().inside, false, 'no latch flip on re-read');
  assert.equal(api.status().proof, null);

  api = await loadTqScope(base); // no FROM published
  assert.equal(api.status().inside, false, 'pending without origin fails closed');
  assert.equal(api.status().proof, null);
});

/* Live 2026-12-26 10:22-10:24 build 9be5d255e343: direct x3 ->
 * landed_stage_unverified:2991/t35 give-up att 3, landing
 * 2991/common/135, repeat:- (intoSce = instance map). Stage-cycle
 * instance maps are common/type-35/135 on this client, so entry
 * provenance must accept that landing after a real transition;
 * standing on the origin map still proves nothing. */
test('pending landing 2991 common type135/35 mission proves inside, origin does not', async () => {
  for (const mapType of [135, 35]) {
    const api = await loadTqScope(g => {
      g._C._Mn._Cn.currentID = 2991;
      g._Ba._$a._yo.ins.intoSce = [2991];
      g._Ba._$a.SceneUtil.isCommonScene = true;
      g._ft._po.ins.getCfgById = id => [id, 'Map', 0, 0, 0, 0, 0, mapType];
      g.__KVPV_TQ_ENTRY_PENDING_UNTIL = Date.now() + 30000;
      g.__KVPV_TQ_ENTRY_PENDING_FROM = 1002;
    });
    assert.equal(api.status().inside, true,
      'transition landing 2991/common/t' + mapType + ' mission');
    assert.equal(api.status().proof, 'entry_press');
  }

  // Mission flag lagging, intoSce still at cfg scene 2011.
  let api = await loadTqScope(g => {
    g._C._Mn._Cn.currentID = 2991;
    g._Ba._$a._yo.ins.intoSce = [2011];
    g._Ba._$a._yo.ins.isInMission = false;
    g._Ba._$a.SceneUtil.isCommonScene = true;
    g._ft._po.ins.getCfgById = id => [id, 'Map', 0, 0, 0, 0, 0, 135];
    g.__KVPV_TQ_ENTRY_PENDING_UNTIL = Date.now() + 30000;
    g.__KVPV_TQ_ENTRY_PENDING_FROM = 1002;
  });
  assert.equal(api.status().inside, true, 'cfg-scene entry landing, mission lag');
  assert.equal(api.status().proof, 'entry_press');

  // Same map the direct was sent from: refused, never inside.
  api = await loadTqScope(g => {
    g._C._Mn._Cn.currentID = 2991;
    g._Ba._$a._yo.ins.intoSce = [2991];
    g._Ba._$a.SceneUtil.isCommonScene = true;
    g._ft._po.ins.getCfgById = id => [id, 'Map', 0, 0, 0, 0, 0, 135];
    g.__KVPV_TQ_ENTRY_PENDING_UNTIL = Date.now() + 30000;
    g.__KVPV_TQ_ENTRY_PENDING_FROM = 2991;
  });
  assert.equal(api.status().inside, false, 'origin-map pending is not proof');
  assert.equal(api.status().proof, null);
});

/* Live 2026-12-29 21:06-21:20: mission flag drops between TQ waves and
 * intoSce points at the 299x instance map. The latch earned from a real
 * stage-boss proof keeps inside through that flicker (cfg 2011 alone
 * must not, per the generic-map cases above); a real map change clears
 * the latch even though cfg stays 2011. */
test('real proof latch survives mission flicker, map change clears it', async () => {
  const api = await loadTqScope((g, role) => {
    g._Ba._Co._Mo.ins.curWare = 2; // stack consumed by entry
    role.getComponent = () => ({ target: { isValid: true,
      property: { get: k => ({ type: 1, occ: 777, hp: [100] })[k] } } });
  });
  assert.equal(api.status().proof, 'stage_boss');
  await new Promise(r => setTimeout(r, 30)); // outlive the 25ms status memo
  globalThis._Ba._$a._yo.ins.isInMission = false; // flicker between waves
  globalThis._Ba._Co._Mo.ins.curWare = 3;
  const flicker = api.status();
  assert.equal(flicker.tqStageConfig, true, 'cfg 2011 shape still present');
  assert.equal(flicker.inside, true, 'latch, not cfg, keeps inside');
  assert.equal(flicker.proof, 'confirmed_map');
  await new Promise(r => setTimeout(r, 30));
  globalThis._C._Mn._Cn.currentID = 2997; // real map change, same cfg
  globalThis._Ba._$a._yo.ins.intoSce = [2997];
  assert.equal(api.status().inside, false, 'latch cleared on map change');
  assert.equal(api.status().proof, null);
});
