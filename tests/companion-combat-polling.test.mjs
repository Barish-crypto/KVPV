import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { initialize } from '../esm/modules/50-companion-combat.mjs';

test('companion fallback scan tightens near native skill readiness', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const intervals = [];
  const selector = {
    _rtt: [[8001, Date.now() + 6]],
    _wet: [],
    _Tet: -1,
    property: { get: key => key === 'type' ? 7 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const ride = {
    property: { get: key => key === 'type' ? 7 : key === 'id' ? 'ride' : null },
    getComponent: type => type === 'skill' ? selector : null,
    on() {},
    off() {}
  };
  const role = {
    property: {
      get: key => key === 'type' ? 4 : key === 'rideContext' ? ride : key === 'id' ? 'player' : null
    },
    getComponent: () => null,
    on() {},
    off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: { _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } } },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat', _zet: 'mover' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    setInterval(callback, ms) { const timer = { callback, ms }; intervals.push(timer); return timer; },
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { timers: {
      setInterval: window.setInterval.bind(window),
      clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: true, kind: 'TRU_TIEN' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    assert.equal(combat.status().thanThuNoCooldown, false, 'server rejected the trial, so the bypass must boot disabled');
    assert.equal(combat.status().companionCooldown.thanThuScale, 0.05, 'Thần Thú must start on the restored 5% gate');
    assert.ok(combat.status().pollIntervalMs >= 1);
    assert.ok(combat.status().pollIntervalMs <= 2);
    assert.deepEqual(combat.status().tempo, { scanMs: 1, readyWindowMs: 24, boostFactor: 0.35, castsPerPoll: 2 });
    assert.equal(window.KVPV_SKILL_PACKAGE.name, 'KVPV_FINAL_SKILL_PACKAGE');
    assert.ok(window.KVPV_SKILL_PACKAGE.status().lastApplyAt > 0, 'preset must auto-apply at boot on every map');
    assert.equal(typeof window.KVPV_SKILL_PACKAGE.drift, 'function', 'preset drift must be callable');
    assert.equal(window.KVPV_SKILL_PACKAGE.apply(), true, 'preset apply must be callable');
    assert.equal(window.KVPV_SKILL_PACKAGE.status().healthy, true, 'applied preset must be healthy');
    assert.ok(window.KVPV_SKILL_PACKAGE.status().lastApplyAt > 0, 'apply timestamp must be recorded');
    assert.equal(window.KVPV_SKILL_PACKAGE.status().applied.companion.tempo.castsPerPoll, 2);
    assert.equal(window.KVPV_SKILL_PACKAGE.reset(), true, 'preset reset must be callable');

    selector._rtt = [[8001, Date.now() + 100]];
    intervals[0].callback();
    assert.equal(combat.status().pollIntervalMs, 1);

    const tuned = combat.configure({ tempo: { scanMs: 4, readyWindowMs: 60, boostFactor: 0.4, castsPerPoll: 3 } });
    assert.deepEqual(tuned.tempo, { scanMs: 4, readyWindowMs: 60, boostFactor: 0.4, castsPerPoll: 3 });
    assert.throws(() => combat.configure({ tempo: { scanMs: 0 } }), /tempo.scanMs/);
    assert.throws(() => combat.configure({ tempo: { castsPerPoll: 0 } }), /tempo.castsPerPoll/);
    assert.throws(() => combat.configure({ tempo: { castsPerPoll: 17 } }), /tempo.castsPerPoll/);
    assert.throws(() => combat.configure({ continuous: 'yes' }), /continuous must be boolean/);
    assert.throws(() => combat.configure({ rate: { maxPerSec: 0 } }), /rate.maxPerSec/);
    assert.throws(() => combat.configure({ rate: { minGapMs: -1 } }), /rate.minGapMs/);
    assert.throws(() => combat.configure({ rate: { rideMaxPerSec: 121 } }), /rate.rideMaxPerSec/);
    assert.throws(() => combat.configure({ companionCooldown: { thanThuScale: 0 } }), /thanThuScale/);
    assert.equal(combat.configure({ companionCooldown: { thanThuScale: 0.01 } }).companionCooldown.thanThuScale, 0.01);
    assert.throws(() => combat.configure({ rate: { rideMinGapMs: -1 } }), /rate.rideMinGapMs/);
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});


test('companion source flags and global verified target scope are exposed', () => {
  const source=readFileSync(new URL('../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
  assert.ok(source.includes('sources:{pet:true,fuwa:true,ride:true,than_thu:true,cloak:true,mansion:true}'));
  assert.ok(source.includes('const mansionOn=forceAll||S.sources.mansion!==false||p.mansionFollow===true'), 'mansion must have an independently enabled lane');
  assert.ok(source.includes("for(const key of ['pet','fuwa','ride','than_thu','cloak','mansion'])"), 'Thần Thú source must be configurable');
  assert.match(source, /function globalScope\(role\)/);
  assert.ok(source.includes("['pet',2,forceAll||S.sources.pet!==false]"));
  assert.ok(source.includes('sync,status,stop,configure'));
  assert.ok(source.includes('const SKILL_PACKAGE=Object.freeze({'), 'runtime skill preset must be declared');
  assert.ok(source.includes('W.KVPV_SKILL_PACKAGE=Object.freeze('), 'runtime skill preset must be exposed globally');
  assert.match(source, /function packageDrift\(P=effectivePackage\(\)\)/, 'runtime preset must detect drift');
  assert.match(source, /drift,healthy:Object\.values\(drift\)\.every\(value=>!value\),[\s\S]{0,80}lastApplyAt/, 'runtime preset status must expose drift and health');
  assert.match(source, /function skillPackageDiagnosis\(P=effectivePackage\(\),drift=packageDrift\(P\)\)/, 'skill package must explain why casts are quiet');
  assert.ok(source.includes('diagnosis:skillPackageDiagnosis(P,drift)'), 'one-line diagnosis must be in status');
  assert.ok(source.includes('diagnosis:skillPackageDiagnosis,'), 'one-line diagnosis must be callable from the console');
  assert.ok(source.includes('applySkillPackage();sync();if(owned())scheduleScan'), 'skill package must auto-apply on every map at boot');
  assert.ok(source.includes('const packageAuto={enabled:true,intervalMs:2000'), 'skill package must self-heal drift on every map');
  assert.ok(source.includes('packageAutoCheck();'), 'each scan must check package drift');
  assert.ok(source.includes('configure:configureSkillPackage'), 'auto-heal must be configurable');
  assert.ok(source.includes('const CLONE_SAFE=Object.freeze({'), 'clone tab must use a lower request budget');
  assert.ok(source.includes('function effectivePackage()'), 'preset must resolve an actor-aware effective policy');
  assert.ok(source.includes("source.includes('fallback')||source.includes('from_main')"), 'clone detection must follow the control profile source');
  assert.ok(source.includes("String(W.KVPV_FAR_SCOPE?.status?.()?.kind??'')==='TRU_TIEN'"), 'Trừ Tiên must be detected as a basic-only map');
  assert.ok(source.includes("truTienBasicOnly:true"), 'package must declare the Trừ Tiên basic-only rule');
  assert.ok(source.includes("th?.setTuyetHocPriority?.(false);"), 'Trừ Tiên must disable Tuyệt Học priority');
  assert.ok(source.includes('thFive.tuyetHocEnabled===true'), 'package drift must watch the real tower Tuyệt Học gate');
  assert.match(source, /setTianQuanTuyetHoc\?\.\(true\)[\s\S]{0,400}if\(Object\.values\(drift\)\.every\(value=>!value\)\)/,
    'Tuyệt Học restore must run before the clean-drift early return');
  assert.ok(source.includes('tianQuanFiveBasics:th.tianQuanFiveBasics??null'), 'package status must expose the tower gate');
  assert.ok(source.includes("const actor=String(W.__KVPV_OWN_ACTOR_ID??'')"), 'companion policy must bind to the actor owning the tab');
  assert.doesNotMatch(source, /10228867268946|10228867268941/, 'companion policy must not whitelist hardcoded actor IDs');
  assert.ok(!source.includes('__getKVPV2()?.eligible?.'), 'companion dispatch must not require far-scope eligibility');
  assert.ok(source.includes("castResult=combat.combat(selected,0,targetKind)"), 'companion must cast through native combat without player TH bookkeeping');
  assert.ok(!source.includes("cast(selected,combat.target,combat,'50-companion-combat'"), 'companion must not call player cast verification');

  assert.ok(source.includes("coverage:'global_verified_monster_target'"));
  assert.ok(source.includes('if(!owned()||!(scope()||globalScope(role))||!live(role)'), 'the final pre-cast gate must accept a global verified target when standing outside far scope');
  assert.ok(source.includes('targetEligible(target)&&(farRingScope()||master?.isValidTarget?.()===true)'), 'far-ring companions must ignore the native 250-unit isValidTarget gate');
  assert.ok(!source.includes('if(!owned()||!scope()||!live(role)'), 'no bare far-scope gate may remain before companion cast');
  assert.ok(source.includes('const tempo={scanMs:1,readyWindowMs:24,boostFactor:0.35,castsPerPoll:2}'), 'companion tempo must stay at the disconnect-safe burst');
  assert.ok(source.includes('S.farSupportSkips++'), 'far-support casts must be counted when native range is bypassed');
  assert.ok(source.includes('const farSupport=S.farSupport!==false&&(scope()||globalScope(role))'), 'every companion skill block must work on every map');
  assert.ok(source.includes('const rideOn=forceAll||S.sources.ride!==false'), 'ride source flag must be authoritative');
  assert.ok(source.includes("const FAR_SUPPORT_SCOPES=Object.freeze(['THIEN_QUAN','LINH_LUNG','PHU_VAN'])"), 'far-ring maps must stay explicit');
  assert.ok(!source.includes('far_ring_hold_distance'), 'pet/fuwa must approach on far-ring maps too');
  assert.ok(source.includes("farRingHoldTargets:['player','ride']"), 'only player and ride must hold range on far-ring maps');
  assert.ok(source.includes("contexts:['pet','fuwa','ride','mansion']"), 'mansion context must be visible');
  assert.ok(source.includes('function keepMansionVisible(context)'), 'mansion avatar needs a visual keep-alive');
  assert.ok(source.includes('mansionVisual:{...mansionVisual}'), 'mansion visual state must be visible in status');
  assert.ok(source.includes('if(config.mansionVisual!==undefined)'), 'mansion visual keep-alive must be opt-out configurable');
  assert.ok(source.includes('const thanThuNoCooldown={enabled:false}'), 'Thần Thú cooldown bypass must stay off by default after server rejected it');
  assert.ok(source.includes('if(thanThuNoCooldown.enabled&&THAN_THU_SKILL_IDS.has(Number(id)))return 0;'), 'only Thần Thú skills skip the client cooldown gate');
  assert.ok(source.includes('if(config.thanThuNoCooldown!==undefined)'), 'Thần Thú cooldown bypass must be configurable');
  assert.ok(source.includes('thanThuNoCooldown:thanThuNoCooldown.enabled'), 'bypass state must be visible in status');
  assert.ok(source.includes('const stackRecovery={enabled:true,delayMs:3000,reducedMs:8000,timer:null,recoveries:0,reducedUntil:0,lastAt:0}'), 'stack guard must auto-recover instead of staying blocked forever');
  assert.ok(source.includes('function scheduleStackRecovery()'), 'stack guard must schedule a bounded recovery');
  assert.ok(source.includes('const recovering=Date.now()<Number(stackRecovery.reducedUntil||0)'), 'recovered companion must run at a reduced burst');
  assert.ok(source.includes('if(config.stackRecovery!==undefined)'), 'stack recovery must be opt-out configurable');
  assert.ok(source.includes('const stackDiag={enabled:true,frames:12'), 'stack overflow must be detectable with a bounded diagnostic');
  assert.ok(source.includes("blockOnStackError(e,'native_combat_'+key+'_'+selected)"), 'native cast errors must record the source companion and skill');
  assert.ok(source.includes('W.KVPV_COMPANION_COMBAT=Object.freeze({sync,status,stop,configure,probeStack,'), 'manual stack probe must be published for in-game diagnosis');
  assert.ok(source.includes('function approachTarget(key,context,target)'), 'support companions need a separate approach path');
  assert.ok(source.includes('approachTarget(key,context,target)'), 'approach must run before native skill selection');
  assert.ok(source.includes("S.approachReason[key]='approach_timeout_fallback'"), 'unreachable companion band must not block casts forever');
  assert.ok(source.includes('phucOaBasicFocus.enabled===true&&!farRingScope()'), 'far-ring Phúc Oa must skip the common buff row');
  assert.ok(source.includes('farRingScope()||phucOaFocus.skillId>0'), 'far-ring Phúc Oa must force the Tiên Kỹ rotation');
  assert.ok(source.includes('if(farRingScope())return {...base,approach:FAR_CAST_APPROACH}'), 'far-ring package must cast while still approaching');
  assert.ok(source.includes('nonBlockingFarRing:true}'), 'far-ring approach must not block the cast');
  assert.ok(source.includes('configureTowerJump?.({enabled:P.jump.towers,instantRetreatMs:P.jump.instantRetreatMs})'), 'skill package must apply the tower jump policy');
  assert.ok(source.includes('jump:(()=>{const j=W.KVPV_COMBO_POLICY?.towerJumpStatus?.()'), 'tower jump drift must be self-healed');
  assert.ok(source.includes('jump:Object.freeze({towers:false,instantRetreatMs:1200})'), 'tower jump must stay opt-in so 8006 cannot break the fixed standoff');
  assert.ok(source.includes('thPolicy:Object.freeze({towers:Object.freeze({minGapMs:1500,basicStreak:4})})'), 'tower TH pacing must be part of the skill package');
  assert.ok(source.includes("window.KVPV_TH_POLICY?.configure?.({tower:{...P.thPolicy.towers}})"), 'skill package must apply tower TH pacing');
  assert.ok(source.includes('cloakIllusion:Object.freeze({enabled:true})'), 'cloak illusion skills must be part of the skill package');
  assert.ok(source.includes('W.KVPV_CLOAK_ILLUSION_SKILLS?.configure?.({enabled:P.cloakIllusion.enabled})'), 'skill package must apply cloak illusion policy');
  assert.ok(source.includes('nativeCooldown:Object.freeze({scale:1})'), 'client cooldown must stay exact after the cooldown watchdog');
  assert.ok(source.includes('animation:Object.freeze({instant:true,governor:false})'), 'instant animation must be part of the skill package');
  assert.ok(source.includes('W.KVPV_NATIVE_COOLDOWN?.configure?.({scale:P.nativeCooldown.scale})'), 'skill package must apply native cooldown compression');
  assert.ok(source.includes('damageFirst:Object.freeze({enabled:true,fairEvery:8})'), 'damage-first must be part of the skill package');
  assert.ok(source.includes("version:'2026-11-26.31'"), 'skill package must carry the restored cooldown profile version');
  assert.ok(source.includes('W.KVPV_DAMAGE_FIRST?.configure?.({...P.damageFirst})'), 'skill package must apply damage-first policy');
  assert.ok(source.includes("component(context,'_zet')"), 'approach must use the companion native mover');
  assert.ok(source.includes("approach:{...approach,farRingHold:false},farRingHoldTargets:['player','ride']"), 'status must show only player/ride hold range');
  assert.ok(source.includes('castDistance:90'), 'companion casts must wait until the native move has closed the distance');
  assert.ok(source.includes("if(approachTarget(key,context,target)){S.reason='approach_in_progress';return;}"), 'pending approach must not spend a cast token');
  assert.ok(!source.includes('speed='), 'approach must not change movement speed');
  assert.ok(source.includes('function followBurst(key,type,role,target)'), 'companion dispatch must use a bounded burst');
  assert.ok(source.includes("const limit=recovering?1:((S.continuous||key==='fuwa'||key==='ride')?configured:1)"), 'burst must include every companion in continuous mode but drop to one during recovery');
  assert.ok(source.includes('function rateAllow(key,burst=false)'), 'continuous mode must use per-companion lanes under a global send budget');
  assert.ok(source.includes('maxPerSec:12,minGapMs:0'), 'global companion budget must stay below the disconnect threshold');
  assert.ok(source.includes('rideMaxPerSec:12,rideMinGapMs:0'), 'ride lane must follow the lower global budget');
  assert.ok(source.includes('thanThuMaxPerSec:4,thanThuMinGapMs:15'), 'Thần Thú budget must stay at the disconnect-safe rate');
  assert.ok(source.includes('const laneCaps={pet:rate.petMaxPerSec,fuwa:rate.fuwaMaxPerSec,ride:rate.rideMaxPerSec,than_thu:rate.thanThuMaxPerSec};'), 'all boosted lanes must have separate caps');
  assert.ok(source.includes("['pet','fuwa','ride','than_thu','mansion','other']"), 'all lanes must be reset per second');

  assert.ok(source.includes('castRate:{...rate,lanes:{...rate.lanes},laneCounts:{...rate.laneCounts}}'), 'ride lane counts must be visible');
  assert.ok(source.includes('Object.prototype.hasOwnProperty.call(rate.lanes,key)'), 'a companion must not reuse another companion lane');
  assert.ok(source.includes('follow(key,type,role,target,index>0)'), 'a burst must stay on the same lane without consuming another companion gap');
  assert.ok(source.includes('parallelLanes:true'), 'status must expose parallel lane mode');
  assert.ok(source.includes("S.reason='safe_rate_wait'"), 'rate-limited casts must expose a readable reason');
  assert.ok(source.includes('rateObserve(castResult)'), 'native false results must feed back into backoff');
  assert.ok(source.includes('farSupport:S.farSupport!==false'), 'far-support policy must be visible in status');
  assert.ok(source.includes('function isStackError(e)'), 'native RangeError must be isolated');
  assert.ok(source.includes("S.reason='native_stack_guard'"), 'stack guard must expose a readable reason');

});

test('companions cast at long range on a verified monster target outside far scope', async () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let casts = 0;
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 1;
  const selector = {
    _rtt: [[8001, Date.now() - 1]],
    _wet: [],
    _Tet: -1,
    selectSkill: () => 8001,
    property: { get: key => key === 'type' ? 2 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const petCombat = {
    target: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => false,
    combat() { casts++; }
  };
  const pet = {
    property: { get: key => key === 'type' ? 2 : key === 'id' ? 'pet' : null },
    getComponent: type => type === 'skill' ? selector : type === 'combat' ? petCombat : null,
    on() {}, off() {}
  };
  const master = {
    target,
    isValidTarget: () => true,
    property: { get: () => null }
  };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'petContext' ? pet : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window),
      clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({
      tempo: { castsPerPoll: 1 },
      rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0 },
      stackRecovery: { delayMs: 5, reducedMs: 3000 }
    });
    combat.sync(false);
    assert.equal(casts, 1, 'pet must cast once on the verified monster even when far-scope rejects the map');
    assert.equal(combat.status().perCompanion.pet, 1);
    assert.ok(combat.status().attempts >= 1);

    petCombat.combat = () => { throw new RangeError('Maximum call stack size exceeded'); };
    combat.sync(false);
    assert.equal(combat.status().nativeStackGuard, true, 'native stack overflow must pause companion dispatch');
    assert.match(combat.status().reason, /^native_stack_guard$/);
    assert.equal(combat.status().stackRecovery.recoveries, 0);
    const attemptsAfterGuard = combat.status().attempts;
    combat.sync(false);
    assert.equal(combat.status().attempts, attemptsAfterGuard, 'paused companion must not retry before recovery');

    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(combat.status().nativeStackGuard, false, 'stack guard must auto-recover after the short pause');
    assert.match(combat.status().reason, /^recovered_from_stack_guard$/);
    assert.equal(combat.status().stackRecoveries, 1);
    assert.equal(combat.status().stackRecovery.reduced, true, 'recovery window must keep the burst low');
    const diag = combat.status().stackDiag;
    assert.equal(diag.enabled, true);
    assert.match(diag.last.message, /Maximum call stack/);
    assert.match(diag.last.source, /^native_combat_/);
    assert.ok(diag.last.frames.length > 0, 'captured error must include stack frames');
    assert.ok(diag.maxDepth > 0, 'guard must sample a call-stack depth');
    assert.equal(diag.events.length, 1, 'diagnostics must keep a bounded event history');
    const probe = combat.probeStack();
    assert.ok(probe.depth > 0 && probe.guardActive === false, 'probe must return current depth without changing the guard');

    petCombat.combat = function () { casts++; };
    combat.sync(false);
    assert.equal(casts, 2, 'companion must cast again after recovery');

    combat.configure({ stackRecovery: false });
    petCombat.combat = () => { throw new RangeError('Maximum call stack size exceeded'); };
    combat.sync(false);
    assert.equal(combat.status().nativeStackGuard, true, 'opt-out must restore the permanent guard');
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(combat.status().nativeStackGuard, true, 'opt-out must not schedule a recovery timer');
    assert.equal(combat.status().stackRecoveries, 1);
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('continuous mode bypasses client cooldown but keeps animation and send budget', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let casts = 0;
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 1;
  const selector = {
    _rtt: [[8001, Date.now() + 60_000]],
    _wet: [],
    _Tet: -1,
    selectSkill: () => 8001,
    property: { get: key => key === 'type' ? 2 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const petCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => true,
    combat() { casts++; return true; }
  };
  const pet = {
    property: { get: key => key === 'type' ? 2 : key === 'id' ? 'pet' : null },
    getComponent: type => type === 'skill' ? selector : type === 'combat' ? petCombat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'petContext' ? pet : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0 } });
    assert.equal(combat.status().continuous, true);
    assert.equal(combat.status().nativeCooldownGate, false);
    combat.sync(false);
    assert.equal(casts, 1, 'isCooldown()=true must not block in continuous mode');

    petCombat._jh = { isPlaying: true };
    combat.sync(false);
    assert.equal(casts, 1, 'native animation gate must stay active');
    petCombat._jh = null;

    combat.configure({ continuous: false });
    combat.sync(false);
    assert.equal(casts, 1, 'opt-out restores the native cooldown gate');

    combat.configure({ continuous: true, rate: { minGapMs: 1000, maxPerSec: 60, petMinGapMs: 1000 } });
    combat.sync(false);
    assert.equal(casts, 1, 'global send budget must block the next cast');

    combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0, petMinGapMs: 0 } });
    petCombat.combat = () => false;
    combat.sync(false);
    assert.ok(combat.status().castRate.backoffMs > 0, 'native false must increase backoff');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('round-robin scheduling gives Ngự Thú a turn under a shared send budget', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 0;
  const petSelector = {
    _rtt: [[8001, Date.now() - 1]],
    _wet: [],
    _Tet: -1,
    selectSkill: () => 8001,
    property: { get: key => key === 'type' ? 2 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const petCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => true,
    combat() { return true; }
  };
  const pet = {
    property: { get: key => key === 'type' ? 2 : key === 'id' ? 'pet' : null },
    getComponent: type => type === 'skill' ? petSelector : type === 'combat' ? petCombat : null,
    on() {}, off() {}
  };
  const rideSelector = {
    _Cet: true,
    get onlyCommon() { return this._Cet; },
    set onlyCommon(value) { this._Cet = !!value; },
    _rtt: [[3834, Date.now() - 1]],
    _wet: [],
    selectSkill() {
      for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
      return -1;
    },
    property: { get: key => key === 'type' ? 7 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  let rideLastSkill = null;
  const rideCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => true,
    combat(id) { rideLastSkill = id; return true; }
  };
  const ride = {
    property: { get: key => key === 'type' ? 7 : key === 'id' ? 'ride' : null },
    getComponent: type => type === 'skill' ? rideSelector : type === 'combat' ? rideCombat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key =>
      key === 'type' ? 4 : key === 'petContext' ? pet : key === 'rideContext' ? ride : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 1, rideMinGapMs: 0 }, thanThu: false });
    combat.sync(false);
    assert.equal(combat.status().lastCompanion, 'pet', 'the first turn belongs to the first companion');
    const afterPet = combat.status().attempts;

    combat.configure({ rate: { maxPerSec: 1 } });
    combat.sync(false);
    assert.equal(combat.status().lastCompanion, 'ride', 'round-robin must give Ngự Thú the next token before pet');
    assert.ok([5406, 5407, 5408, 5409, 5410, 5411, 5418, 5419, 5405, 5417, 5404, 5416, 5403, 5415, 5402, 5412, 5413, 5414, 5420, 5421, 5422].includes(rideLastSkill),
      'Ngự Thú must cast one of the mount skills on its turn');
    assert.equal(combat.status().attempts, afterPet + 1, 'the shared budget must still allow only one cast per sync');
    assert.equal(combat.status().companionTurn, 2);
    const source = readFileSync(new URL('../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
    assert.ok(source.includes('function orderedCompanions(p,forceAll=false)'));
    assert.ok(source.includes('const companionOrder=orderedCompanions(p);'));
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Phúc Oa rotates Tiên Kỹ skills with forced cooldown under onlyCommon', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let casts = 0;
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 1;
  const now = Date.now();
  const selector = {
    _Cet: true,
    get onlyCommon() { return this._Cet; },
    set onlyCommon(value) { this._Cet = !!value; },
    _rtt: [[5613, now + 18000], [5611, now + 4000], [5612, now + 10000], [5614, now + 14000]],
    _wet: [],
    _Tet: -1,
    _f7t(rows, common) {
      if (this._Cet) return -1;
      for (const row of rows) if (Number(row?.[1]) < Date.now()) {
        row[1] = Date.now() + 3000;
        return Number(row[0]);
      }
      return -1;
    },
    selectSkill() { return this._f7t(this._rtt, this._wet, 1); },
    property: { get: key => key === 'type' ? 2 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const fuwaCombat = {
    target: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => false,
    combat(id) { casts++; this.lastSkill = id; }
  };
  const fuwa = {
    property: { get: key => key === 'type' ? 9 : key === 'id' ? 'fuwa' : null },
    getComponent: type => type === 'skill' ? selector : type === 'combat' ? fuwaCombat : null,
    on() {}, off() {}
  };
  const master = {
    target,
    isValidTarget: () => true,
    property: { get: () => null }
  };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'fuwaContext' ? fuwa : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({ rideFollow: false }), timers: {
      setInterval: window.setInterval.bind(window),
      clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0 }, phucOaFocus: false, phucOaBasicFocus: false, companionCooldown: false });
    combat.sync(false);
    assert.equal(fuwaCombat.lastSkill, 5611, 'first cast starts the rotation at 5611');
    combat.sync(false);
    assert.equal(fuwaCombat.lastSkill, 5612, 'second cast moves to the next ready skill');
    combat.sync(false);
    assert.equal(fuwaCombat.lastSkill, 5613);
    combat.sync(false);
    assert.equal(fuwaCombat.lastSkill, 5614, 'fourth cast completes the 5611..5614 rotation');
    assert.equal(casts, 4, 'every rotation step must reach the native combat call');
    assert.equal(selector.onlyCommon, true, 'the native onlyCommon flag must be restored after casting');
    const status = combat.status();
    assert.equal(status.perCompanion.fuwa, 4);
    assert.equal(status.lastSkill, 5614);
    assert.equal(status.lastCompanion, 'fuwa');
    assert.equal(status.phucOaCursor, 0, 'cursor wraps back to the first skill');
    assert.equal(status.phucOaForceCooldown, true, 'client cooldown rows are forced ready');
    assert.equal(status.contexts.find(entry => entry.kind === 'fuwa').onlyCommon, true);

    combat.configure({ tempo: { castsPerPoll: 2 } });
    combat.sync(false);
    assert.equal(casts, 6, 'one claim admits two forced ready casts');
    assert.equal(fuwaCombat.lastSkill, 5612, 'the burst advances the rotation twice');
    assert.equal(combat.status().perCompanion.fuwa, 6);
    assert.equal(combat.status().nativeAutoAttempts, 6, 'both burst casts count as native auto attempts');
    assert.equal(combat.status().phucOaCursor, 2);
    assert.equal(selector.onlyCommon, true, 'onlyCommon must survive the burst');
    const source = readFileSync(new URL('../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
    assert.ok(source.includes('selector.onlyCommon=false;onlyCommonRestore=true'), 'onlyCommon must be released for the native selection');
    assert.ok(source.includes('if(onlyCommonRestore!==null&&selector){try{selector.onlyCommon=true;}'), 'native onlyCommon must be restored after the cast');
    assert.ok(source.includes('selector._rtt=[own.row,'), 'the next rotated row must lead the native selector');
    assert.ok(source.includes('selector._rtt=rttRestore'), 'the original _rtt array must be restored after the cast');
  assert.ok(source.includes('const phucOaFocus={skillId:0,cooldownMs:14000,readyAt:0,casts:0}'), 'Tài Quyết Vạn Vật focus is opt-in after basic focus');
  assert.ok(source.includes('const phucOaBasicFocus={enabled:true,skillId:0,cooldownMs:0,readyAt:0,casts:0}'), 'Phúc Oa basic focus must be the default 0ms path');
  assert.ok(source.includes('function rotatePhucOaBasic(selector)'), 'Phúc Oa basic focus needs a native common-row helper');
  assert.ok(source.includes("if(phucOaFocus.skillId>0){\n      if(Date.now()<Number(phucOaFocus.readyAt||0))return null;"), 'focus skill must respect its 14s server cooldown');
  assert.ok(source.includes('phucOaFocus:{skillId:phucOaFocus.skillId'), 'focus state must be visible in status');
  assert.ok(source.includes('lastSkillByCompanion:{...S.lastSkillByCompanion}'), 'per-companion last skill must be visible in status');
  assert.ok(source.includes('const companionCooldown={enabled:true,scale:0.05,thanThuScale:0.05,lastAt:Object.create(null)}'), 'companion cooldown must use the restored 5% gate');
  assert.ok(source.includes('THAN_THU_SKILL_IDS.has(Number(id))?companionCooldown.thanThuScale:companionCooldown.scale'), 'Thần Thú must use its own cooldown scale');
  assert.ok(source.includes('c.thanThuScale<0.01'), 'per-family scale must stay above zero after server rejected a full bypass');
  assert.ok(source.includes('const HOLY_RELIC_SKILLS=Object.freeze({'), 'Thánh Trang skills must be registered in the companion skill registry');
  assert.ok(source.includes('passive:[3021,3031,3041,3051,3061]'), 'Thánh Trang passive rows must be known');
  assert.ok(source.includes('proc:[3022,3032]'), 'Thánh Trang proc rows must be known but not forced');
  assert.ok(source.includes('holyRelicSkills:{passive:[...HOLY_RELIC_SKILLS.passive],proc:[...HOLY_RELIC_SKILLS.proc]}'), 'Thánh Trang registry must be visible in status');
  assert.ok(source.includes("S.reason='companion_cooldown_half'"), 'half cooldown gate must expose a readable reason');
  assert.ok(source.includes('companionCooldown:{enabled:companionCooldown.enabled,scale:companionCooldown.scale,thanThuScale:companionCooldown.thanThuScale'), 'per-family cooldown state must be visible in status');
  assert.ok(source.includes('const petBasicFocus={skillId:8012,cooldownMs:0,readyAt:0,casts:0}'), 'pet basic 8012 must be the continuous 0ms focus');
  assert.ok(source.includes('petMaxPerSec:12,petMinGapMs:0,fuwaMaxPerSec:12,fuwaMinGapMs:0'), 'pet and Phúc Oa lanes must follow the lower budget');
  assert.ok(source.includes('function rotatePetBasicSkill(selector)'), 'pet basic focus needs its own ready row helper');
  assert.ok(source.includes('petBasicFocus:{skillId:petBasicFocus.skillId'), 'pet basic focus state must be visible in status');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Ngự Thú rotation forces 25 active mount skills', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const skillCfg = []; skillCfg[15] = 0;
  const futureAt = Date.now() + 60_000;
  const originalRows = [[3834, Date.now() - 1], [7701, futureAt]];
  const selector = {
    _Cet: true,
    get onlyCommon() { return this._Cet; },
    set onlyCommon(value) { this._Cet = !!value; },
    _rtt: originalRows,
    _wet: [],
    selectSkill() {
      if (this._Cet) return -1;
      for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
      return -1;
    },
    property: { get: key => key === 'type' ? 7 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  let casts = 0;
  const rideCombat = {
    target: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => false,
    combat(id) { casts++; this.lastSkill = id; }
  };
  const ride = {
    property: { get: key => key === 'type' ? 7 : key === 'id' ? 'ride' : null },
    getComponent: type => type === 'skill' ? selector : type === 'combat' ? rideCombat : null,
    on() {}, off() {}
  };
  const master = { target: { property: { get: () => 1 } }, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'rideContext' ? ride : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0, rideMaxPerSec: 0 }, thanThu: false });
    const expected = [
      5406, 5407, 5408, 5409, 5410, 5411, 5418, 5419,
      5405, 5417, 5404, 5416, 5403, 5415, 5402, 5412, 5413, 5414,
      5420, 5421, 5422
    ];
    for (const passive of [7704, 7705, 7706, 7707, 7709, 7710, 7711, 7712]) {
      assert.ok(!expected.includes(passive), `${passive} is passive/support and must stay out of the forced rotation`);
    }
    for (const [index, id] of expected.entries()) {
      combat.sync(false);
      assert.equal(rideCombat.lastSkill, id, `ride rotation step ${index + 1} must cast ${id}`);
    }
    assert.equal(casts, expected.length, 'every forced ride skill must reach native combat');
    assert.strictEqual(selector._rtt, originalRows, 'the original ride _rtt array must be restored');
    assert.equal(originalRows[1][1], futureAt, 'forced readiness must not mutate the native ride row');
    assert.equal(selector.onlyCommon, true, 'onlyCommon must be restored after each cast');
    const status = combat.status();
    assert.equal(status.perCompanion.ride, expected.length);
    assert.equal(status.rideCursor, 0, 'the mount cursor must wrap after 5422');
    assert.equal(status.rideSkillCursor, 0);
    assert.deepEqual(status.mountBasicSkillIds, expected.slice(0, 18));
    assert.deepEqual(status.mountIllusionSkillIds, [5420, 5421, 5422]);
    assert.deepEqual(status.rideSkillOrder, expected);
    assert.equal(status.rideForceCooldown, true);
    const source = readFileSync(new URL('../esm/modules/50-companion-combat.mjs', import.meta.url), 'utf8');
    assert.ok(source.includes('const MOUNT_ILLUSION_SKILL_ORDER=Object.freeze([5420,5421,5422])'));
    assert.ok(source.includes('const RIDE_SKILL_ORDER=Object.freeze([...THAN_THU_SKILL_ORDER,...MOUNT_SKILL_ORDER])'));
    assert.ok(source.includes('const MOUNT_SKILL_ORDER=Object.freeze([...MOUNT_BASIC_SKILL_ORDER,...MOUNT_ILLUSION_SKILL_ORDER])'));
    assert.ok(source.includes('const THAN_THU_SKILL_ORDER=Object.freeze([7701,7702,7703,7708])'));
    assert.ok(source.includes('if(RIDE_FORCE_COOLDOWN)row[1]=0'));
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Phúc Oa and Linh Thú keep support casts when the native client says out of range', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let casts = 0;
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 1;
  const selector = {
    _rtt: [[8001, Date.now() - 1]],
    _wet: [],
    _Tet: -1,
    selectSkill: () => 8001,
    property: { get: key => key === 'type' ? 2 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const petCombat = {
    target: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => false,
    isCooldown: () => false,
    combat() { casts++; }
  };
  const pet = {
    property: { get: key => key === 'type' ? 2 : key === 'id' ? 'pet' : null },
    getComponent: type => type === 'skill' ? selector : type === 'combat' ? petCombat : null,
    on() {}, off() {}
  };
  const master = {
    target,
    isValidTarget: () => true,
    property: { get: () => null }
  };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'petContext' ? pet : key === 'fuwaContext' ? pet : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window),
      clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({ continuous: false });
    assert.equal(combat.status().farSupport, true);
    combat.sync(false);
    assert.equal(casts, 1, 'verified monster target must receive support fire at the 310 ring');
    assert.equal(combat.status().farSupportSkips, 1);
    assert.equal(combat.status().lastFarSupport, true);

    assert.throws(() => combat.configure({ farSupport: 'no' }), /farSupport must be boolean/);
    combat.configure({ farSupport: false });
    selector._rtt = [[8001, Date.now() - 1]];
    combat.sync(false);
    assert.equal(casts, 1, 'opt-out restores the native range gate');
    assert.equal(combat.status().farSupportSkips, 1, 'blocked cast must not be counted as far support');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Linh Thú and Phúc Oa move toward a verified boss with the companion native mover', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const moves = { pet: [], fuwa: [] };
  const target = {
    property: {
      get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' :
        key === 'position' ? { x: 500, y: 0 } : null
    }
  };
  const skillCfg = []; skillCfg[15] = 1;
  const selector = {
    _rtt: [[8001, Date.now() + 60_000]],
    _wet: [],
    _Tet: -1,
    selectSkill() {
      for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
      return -1;
    },
    property: { get: key => key === 'type' ? 2 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  function makeCombat() {
    return {
      target: null,
      _jh: null,
      setTarget(value) { this.target = value; },
      isValidTarget: () => true,
      isValidRange: () => true,
      isCooldown: () => true,
      combat() { return true; }
    };
  }
  function makeContext(kind, type) {
    const combat = makeCombat();
    const mover = {
      running: () => false,
      moveTo(x, y) { moves[kind].push({ x, y }); }
    };
    const context = {
      property: {
        get: key => key === 'type' ? type : key === 'id' ? kind :
          key === 'position' ? context._position : null
      },
      _position: { x: 0, y: 0 },
      getComponent: key => key === 'skill' ? selector : key === 'combat' ? combat : key === 'mover' ? mover : null,
      on() {}, off() {}
    };
    return context;
  }
  const pet = makeContext('pet', 2);
  const fuwa = makeContext('fuwa', 9);
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'petContext' ? pet : key === 'fuwaContext' ? fuwa : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat', _zet: 'mover' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({ rideFollow: false }), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    assert.deepEqual(combat.status().approach, { enabled: true, distance: 240, castDistance: 90, stopDistance: 30, minGapMs: 700, maxWaitMs: 3000, nonBlockingFarRing: true, farRingHold: false });
    const tuned = combat.configure({
      tempo: { castsPerPoll: 1 },
      rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0 },
      phucOaFocus: false,
      approach: { enabled: true, distance: 240, castDistance: 90, stopDistance: 30, minGapMs: 700 }
    });
    assert.deepEqual(tuned.approach, { enabled: true, distance: 240, castDistance: 90, stopDistance: 30, minGapMs: 700, maxWaitMs: 3000, nonBlockingFarRing: true, farRingHold: false });
    assert.throws(() => combat.configure({ approach: { distance: 100, stopDistance: 100 } }), /stopDistance must be below distance/);
    assert.throws(() => combat.configure({ approach: { castDistance: 5 } }), /castDistance must be 20\.\.600/);
    assert.throws(() => combat.configure({ approach: { enabled: 'yes' } }), /approach.enabled must be boolean/);

    combat.sync(false);
    assert.deepEqual(moves.pet, [{ x: 470, y: 0 }], 'Linh Thú must move right up to the boss');
    assert.deepEqual(moves.fuwa, [{ x: 470, y: 0 }], 'Phúc Oa must use its own native mover');
    assert.equal(combat.status().approachMoves.pet, 1);
    assert.equal(combat.status().approachMoves.fuwa, 1);
    assert.equal(combat.status().lastApproach, 'fuwa');
    assert.equal(combat.status().contexts.find(entry => entry.kind === 'fuwa').mover, true);
    assert.equal(combat.status().perCompanion.pet, 0, 'no cast may fire while the companion is still outside castDistance');
    assert.equal(combat.status().perCompanion.fuwa, 0, 'Phúc Oa must not cast from the old position');

    combat.sync(false);
    assert.equal(moves.pet.length, 1, 'approach must be throttled separately from the cast budget');
    assert.equal(moves.fuwa.length, 1);
    assert.equal(combat.status().approachReason.fuwa, 'approach_throttled');

    combat.configure({ approach: { minGapMs: 0 } });
    combat.sync(false);
    assert.equal(moves.pet.length, 2);
    assert.equal(moves.fuwa.length, 2);

    combat.configure({ approach: { maxWaitMs: 0 } });
    combat.sync(false);
    assert.equal(combat.status().approachReason.pet, 'approach_timeout_fallback', 'unreachable band must stop blocking casts');
    const castsAfterFallback = combat.status().perCompanion.pet;
    assert.ok(castsAfterFallback > 0, 'companion must cast after the approach timeout');

    pet._position = { x: 450, y: 0 };
    fuwa._position = { x: 450, y: 0 };
    combat.sync(false);
    assert.equal(moves.pet.length, 2, 'a companion already inside the cast band must not repath');
    assert.equal(combat.status().approachReason.pet, 'cast_distance_reached');
    assert.equal(combat.status().perCompanion.pet, castsAfterFallback + 1, 'cast must continue after the companion is close enough');
    assert.equal(combat.status().perCompanion.fuwa, castsAfterFallback + 1);

    const beforeInvalid = moves.pet.length + moves.fuwa.length;
    target.property.get = key => key === 'type' ? 1 : key === 'hp' ? [0, 120] : key === 'id' ? 'mob' :
      key === 'position' ? { x: 500, y: 0 } : null;
    combat.sync(false);
    assert.equal(moves.pet.length + moves.fuwa.length, beforeInvalid, 'dead target must never trigger companion movement');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('companions cast in parallel lanes inside one sync under the global budget', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = { pet: [], fuwa: [], ride: [], mansion: [] };
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 0;
  function makeSelector() {
    return {
      _rtt: [[8001, Date.now() + 60_000]],
      _wet: [],
      _Tet: -1,
      selectSkill() {
        for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
        return -1;
      },
      property: { get: key => key === 'type' ? 7 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
    };
  }
  function makeContext(kind, type) {
    return {
      property: { get: key => key === 'type' ? type : key === 'id' ? kind : null },
      getComponent: key => key === 'skill' ? makeSelector() : key === 'combat' ? {
        target: null,
        _jh: null,
        setTarget(value) { this.target = value; },
        isValidTarget: () => true,
        isValidRange: () => true,
        isCooldown: () => true,
        combat(id) { casts[kind].push(id); return true; }
      } : null,
      on() {}, off() {}
    };
  }
  const pet = makeContext('pet', 2);
  const fuwa = makeContext('fuwa', 9);
  const ride = makeContext('ride', 7);
  const mansion = makeContext('mansion', 12);
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key =>
      key === 'type' ? 4 : key === 'petContext' ? pet : key === 'fuwaContext' ? fuwa :
        key === 'rideContext' ? ride : key === 'mansionContext' ? mansion : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({ mansionFollow: false }), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    const tuned = combat.configure({
      tempo: { castsPerPoll: 1 },
      rate: { minGapMs: 45, maxPerSec: 60 },
      phucOaFocus: false,
      thanThu: false
    });
    assert.equal(tuned.parallelLanes, true);
    assert.equal(tuned.mansionForced, true, 'mansion lane must be enabled without native mansionFollow');
    combat.sync(false);
    assert.equal(casts.pet.length, 1, 'Linh Thú must cast in the first sync');
    assert.equal(casts.fuwa.length, 1, 'Phúc Oa must not wait for the pet 45ms lane gap');
    assert.equal(casts.ride.length, 1, 'Ngự Thú must not wait for Phúc Oa either');
    assert.equal(casts.mansion.length, 1, 'Dinh Thự must own its own lane and cast in the same sync');
    const status = combat.status();
    assert.equal(status.perCompanion.pet, 1);
    assert.equal(status.perCompanion.fuwa, 1);
    assert.equal(status.perCompanion.ride, 1);
    assert.equal(status.perCompanion.mansion, 1);
    assert.equal(status.mansionPresent, true);
    assert.equal(status.mansionFollow, false);
    assert.equal(status.castRate.windowCount, 4, 'one global window must still count all four casts');
    for (const kind of ['pet', 'fuwa', 'ride', 'mansion']) {
      assert.ok(status.castRate.lanes[kind] > 0, `${kind} must own a separate rate lane`);
    }

    const totalAfterParallel = casts.pet.length + casts.fuwa.length + casts.ride.length + casts.mansion.length;
    combat.configure({ rate: { minGapMs: 0, maxPerSec: 1, rideMinGapMs: 0 } });
    combat.sync(false);
    const totalAfterCap = casts.pet.length + casts.fuwa.length + casts.ride.length + casts.mansion.length;
    assert.equal(totalAfterCap, totalAfterParallel + 1, 'global maxPerSec must still cap simultaneous lanes');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('pet approaches the boss on far-ring maps while player and ride hold range', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_DESKTOP_CONTROL', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const moves = [];
  const casts = [];
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' :
      key === 'position' ? { x: 500, y: 0 } : null }
  };
  const skillCfg = []; skillCfg[15] = 1;
  const selector = {
    _rtt: [[8001, Date.now() - 1]],
    _wet: [],
    _Tet: -1,
    selectSkill: () => 8001,
    property: { get: key => key === 'type' ? 2 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const petCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => false,
    isCooldown: () => true,
    combat() { casts.push(8001); return true; }
  };
  const pet = {
    _position: { x: 0, y: 0 },
    property: { get: key => key === 'type' ? 2 : key === 'id' ? 'pet' : key === 'position' ? pet._position : null },
    getComponent: key => key === 'skill' ? selector : key === 'combat' ? petCombat :
      key === 'mover' ? { running: () => false, moveTo(x, y) { moves.push({ x, y }); } } : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'petContext' ? pet : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat', _zet: 'mover' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: true, kind: 'THIEN_QUAN' }) } },
    KVPV_DESKTOP_CONTROL: { configurable: true, writable: true, value: { scopeProfile: () => ({}) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0 } });
    combat.sync(false);
    assert.equal(moves.length, 1, 'pet must approach the boss even on a far-ring map');
    assert.equal(combat.status().approachReason.pet, 'moving_to_target');
    assert.equal(casts.length, 1, 'far-ring pet must cast while it is still moving toward the boss');
    pet._position = { x: 470, y: 0 };
    combat.sync(false);
    assert.equal(casts.length, 2, 'pet keeps casting after reaching the band');
    const status = combat.status();
    assert.equal(status.currentFarRing, true);
    assert.deepEqual(status.farRingHoldTargets, ['player', 'ride']);
    assert.equal(status.approach.farRingHold, false);
    assert.deepEqual(status.farSupportScopes, ['THIEN_QUAN', 'LINH_LUNG', 'PHU_VAN']);
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('ride and mansion skill blocks still work on an outside map', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_DESKTOP_CONTROL', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = { ride: [], mansion: [] };
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 0;
  function makeContext(kind, type) {
    const selector = {
      _Cet: true,
      get onlyCommon() { return this._Cet; },
      set onlyCommon(value) { this._Cet = !!value; },
      _rtt: [[3834, Date.now() + 60_000]],
      _wet: [],
      _Tet: -1,
      selectSkill() {
        if (this._Cet) return -1;
        for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
        return -1;
      },
      property: { get: key => key === 'type' ? type : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
    };
    return {
      property: { get: key => key === 'type' ? type : key === 'id' ? kind : null },
      getComponent: key => key === 'skill' ? selector : key === 'combat' ? {
        target: null,
        _jh: null,
        setTarget(value) { this.target = value; },
        isValidTarget: () => true,
        isValidRange: () => false,
        isCooldown: () => true,
        combat(id) { casts[kind].push(id); return true; }
      } : null,
      on() {}, off() {}
    };
  }
  const ride = makeContext('ride', 7);
  const mansion = makeContext('mansion', 12);
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'rideContext' ? ride :
      key === 'mansionContext' ? mansion : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_DESKTOP_CONTROL: { configurable: true, writable: true, value: { scopeProfile: () => ({ rideFollow: false, mansionFollow: false }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0 }, thanThu: false });
    combat.sync(false);
    assert.equal(casts.ride.length, 1, 'ride must ignore rideFollow:false on any map');
    assert.equal(casts.mansion.length, 1, 'mansion must work on any map');
    const status = combat.status();
    assert.equal(status.currentFarRing, false);
    assert.equal(status.farSupportAllMaps, true);
    assert.equal(status.rideForced, true);
    assert.equal(status.farSupportSkips, 2);
    assert.equal(status.contexts.length, 4);
    combat.configure({ farSupport: false });
    const before = casts.ride.length + casts.mansion.length;
    combat.sync(false);
    assert.equal(casts.ride.length + casts.mansion.length, before, 'opt-out must restore native range gate');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('ride lane has a bounded fast budget but keeps the animation gate', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_DESKTOP_CONTROL', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = [];
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 0;
  const selector = {
    _Cet: true,
    get onlyCommon() { return this._Cet; },
    set onlyCommon(value) { this._Cet = !!value; },
    _rtt: [[3834, Date.now() + 60_000]],
    _wet: [],
    _Tet: -1,
    selectSkill() {
      if (this._Cet) return -1;
      for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
      return -1;
    },
    property: { get: key => key === 'type' ? 7 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const rideCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => true,
    combat(id) { casts.push(id); return true; }
  };
  const ride = {
    property: { get: key => key === 'type' ? 7 : key === 'id' ? 'ride' : null },
    getComponent: key => key === 'skill' ? selector : key === 'combat' ? rideCombat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'rideContext' ? ride : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_DESKTOP_CONTROL: { configurable: true, writable: true, value: { scopeProfile: () => ({}) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    const tuned = combat.configure({
      tempo: { castsPerPoll: 1 },
      rate: { minGapMs: 1000, maxPerSec: 60, rideMaxPerSec: 2, rideMinGapMs: 0 },
      thanThu: false
    });
    assert.equal(tuned.castRate.rideMaxPerSec, 2);
    assert.equal(tuned.castRate.rideMinGapMs, 0);
    combat.sync(false);
    assert.equal(casts.length, 1, 'ride uses its own fast lane despite the global 1000ms gap');

    rideCombat._jh = { isPlaying: true };
    combat.sync(false);
    assert.equal(casts.length, 1, 'animation gate must still block a boosted ride cast');
    rideCombat._jh = null;

    combat.sync(false);
    assert.equal(casts.length, 2, 'second ride cast is allowed inside the ride budget');
    combat.sync(false);
    assert.equal(casts.length, 2, 'ride per-second cap must stop the third cast');
    assert.equal(combat.status().castRate.laneCounts.ride, 2);
    assert.equal(combat.status().castRate.windowCount, 2);
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('mansion avatar stays visible between skill casts', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 0;
  const selector = {
    _rtt: [[9001, Date.now() - 1]],
    _wet: [],
    _Tet: -1,
    selectSkill: () => 9001,
    property: { get: key => key === 'type' ? 12 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const avatar = { visible: false };
  const mansionCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => true,
    combat() { return true; }
  };
  const mansion = {
    property: { get: key => key === 'type' ? 12 : key === 'id' ? 'mansion' : key === 'avatar' ? avatar : null },
    getComponent: key => key === 'skill' ? selector : key === 'combat' ? mansionCombat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'mansionContext' ? mansion : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    assert.equal(avatar.visible, true, 'mansion avatar must be re-shown during boot while its native context exists');
    assert.equal(combat.status().mansionVisual.restored, 1);
    assert.equal(combat.status().mansionVisual.lastReason, 'visible_restored');

    assert.throws(() => combat.configure({ mansionVisual: 'yes' }), /mansionVisual must be boolean/);
    const tuned = combat.configure({ mansionVisual: false });
    assert.equal(tuned.mansionVisual.enabled, false);
    avatar.visible = false;
    combat.sync(false);
    assert.equal(avatar.visible, false, 'visual keep-alive must be opt-out configurable');
    assert.equal(combat.status().mansionVisual.lastReason, 'visual_disabled');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Tài Quyết Vạn Vật is the continuous Phúc Oa focus with a 14s self-gate', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = [];
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 1;
  const selector = {
    _Cet: true,
    get onlyCommon() { return this._Cet; },
    set onlyCommon(value) { this._Cet = !!value; },
    _rtt: [[5613, Date.now() + 18000], [5611, Date.now() + 4000], [5612, Date.now() + 10000], [5614, Date.now() + 14000]],
    _wet: [],
    _Tet: -1,
    selectSkill() {
      if (this._Cet) return -1;
      for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
      return -1;
    },
    property: { get: key => key === 'type' ? 9 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const fuwaCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => true,
    combat(id) { casts.push(id); return true; }
  };
  const fuwa = {
    property: { get: key => key === 'type' ? 9 : key === 'id' ? 'fuwa' : null },
    getComponent: key => key === 'skill' ? selector : key === 'combat' ? fuwaCombat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'fuwaContext' ? fuwa : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({ rideFollow: false }), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({
      tempo: { castsPerPoll: 1 },
      rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0 },
      phucOaBasicFocus: false,
      phucOaFocus: 5614,
      companionCooldown: false
    });
    assert.deepEqual(combat.status().phucOaFocus, { skillId: 5614, cooldownMs: 14000, readyAt: 0, casts: 0 });
    combat.sync(false);
    assert.deepEqual(casts, [5614], 'focus skill 5614 must be cast first');
    assert.equal(combat.status().lastSkillByCompanion.fuwa, 5614, 'per-companion last skill must stay on Phúc Oa');
    assert.equal(combat.status().phucOaFocus.casts, 1);
    assert.ok(combat.status().phucOaFocus.readyAt > Date.now(), 'the 14s self-gate must arm after the cast');

    combat.sync(false);
    assert.deepEqual(casts, [5614], 'the focus skill must not be spammed inside its 14s cooldown');

    combat.configure({ phucOaFocus: { skillId: 5614, cooldownMs: 0 } });
    combat.sync(false);
    assert.deepEqual(casts, [5614, 5614], 'zero cooldown override allows another focus cast');

    combat.configure({ phucOaFocus: false });
    combat.sync(false);
    assert.equal(casts.length, 3);
    assert.equal(casts[2], 5611, 'disabling focus restores the 5611..5614 rotation');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('pet basic 8012 casts continuously on a 1ms self-gate', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = [];
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 0;
  const selector = {
    _rtt: [[8012, Date.now() - 1], [8001, Date.now() - 1]],
    _wet: [],
    _Tet: -1,
    selectSkill() {
      for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
      return -1;
    },
    property: { get: key => key === 'type' ? 2 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const petCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => true,
    combat(id) { casts.push(id); return true; }
  };
  const pet = {
    property: { get: key => key === 'type' ? 2 : key === 'id' ? 'pet' : null },
    getComponent: key => key === 'skill' ? selector : key === 'combat' ? petCombat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'petContext' ? pet : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0 }, companionCooldown: false });
    assert.deepEqual(combat.status().petBasicFocus, { skillId: 8012, cooldownMs: 0, readyAt: 0, casts: 0 });
    const beforeBasicCast = Date.now();
    combat.sync(false);
    assert.deepEqual(casts, [8012], 'pet basic focus must cast 8012 first');
    assert.equal(combat.status().lastSkillByCompanion.pet, 8012);
    assert.ok(combat.status().petBasicFocus.readyAt >= beforeBasicCast, 'basic focus must stamp its post-cast gate');

    combat.sync(false);
    assert.ok(casts.every(id => id === 8012), 'the 1ms gate still keeps basic focus on 8012, never 8001');
    const beforeUnblocked = casts.length;

    combat.configure({ petBasicFocus: { skillId: 8012, cooldownMs: 0 } });
    petCombat._jh = { isPlaying: true };
    combat.sync(false);
    assert.equal(casts.length, beforeUnblocked, 'native animation gate must still block a focused basic cast');
    petCombat._jh = null;
    combat.sync(false);
    assert.ok(casts.length > beforeUnblocked, 'zero cooldown allows the next basic cast');

    const disabled = combat.configure({ petBasicFocus: false });
    assert.equal(disabled.petBasicFocus.skillId, 0);
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Phúc Oa uses the native common row as its basic focus', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = [];
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 1;
  const selector = {
    _Cet: true,
    get onlyCommon() { return this._Cet; },
    set onlyCommon(value) { this._Cet = !!value; },
    _rtt: [[5614, Date.now() + 14000]],
    _wet: [[5611, Date.now() - 1, 0]],
    _Tet: -1,
    selectSkill() {
      if (this._Cet) return -1;
      for (const row of [...this._rtt, ...this._wet]) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
      return -1;
    },
    property: { get: key => key === 'type' ? 9 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const fuwaCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => true,
    combat(id) { casts.push(id); return true; }
  };
  const fuwa = {
    property: { get: key => key === 'type' ? 9 : key === 'id' ? 'fuwa' : null },
    getComponent: key => key === 'skill' ? selector : key === 'combat' ? fuwaCombat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'fuwaContext' ? fuwa : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    const tuned = combat.configure({
      tempo: { castsPerPoll: 1 },
      rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0 },
      phucOaBasicFocus: { enabled: true, cooldownMs: 1000 },
      companionCooldown: false
    });
    assert.equal(tuned.phucOaBasicFocus.enabled, true);
    assert.equal(tuned.phucOaBasicFocus.skillId, 0, 'skill id resolves from the native common row on first cast');
    combat.sync(false);
    assert.deepEqual(casts, [5611], 'native common row must be used as Phúc Oa basic attack');
    assert.equal(combat.status().phucOaBasicFocus.skillId, 5611);
    assert.equal(combat.status().lastSkillByCompanion.fuwa, 5611);

    const focusCasts = combat.status().phucOaBasicFocus.casts;
    combat.sync(false);
    assert.deepEqual(casts, [5611], 'basic focus gate must not fall back to 5614');
    assert.equal(combat.status().phucOaBasicFocus.casts, focusCasts, 'no extra focus cast inside the gate');

    combat.configure({ phucOaBasicFocus: { cooldownMs: 0 } });
    fuwaCombat._jh = { isPlaying: true };
    combat.sync(false);
    assert.deepEqual(casts, [5611], 'animation gate must still block basic focus');
    fuwaCombat._jh = null;
    combat.sync(false);
    assert.deepEqual(casts, [5611, 5611], 'zero cooldown allows another basic cast');

    const disabled = combat.configure({ phucOaBasicFocus: false });
    assert.equal(disabled.phucOaBasicFocus.enabled, false);
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Thần Thú has its own lane and rotates only 7701/7702/7703/7708', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_DESKTOP_CONTROL', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = [];
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 0;
  const selector = {
    _Cet: true,
    get onlyCommon() { return this._Cet; },
    set onlyCommon(value) { this._Cet = !!value; },
    _rtt: [[3834, Date.now() + 60_000]],
    _wet: [],
    _Tet: -1,
    selectSkill() {
      if (this._Cet) return -1;
      for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
      return -1;
    },
    property: { get: key => key === 'type' ? 7 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const combat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => true,
    combat(id) { casts.push(id); return true; }
  };
  const ride = {
    property: { get: key => key === 'type' ? 7 : key === 'id' ? 'ride' : null },
    getComponent: key => key === 'skill' ? selector : key === 'combat' ? combat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'rideContext' ? ride : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_DESKTOP_CONTROL: { configurable: true, writable: true, value: { scopeProfile: () => ({}) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const cc = window.KVPV_COMPANION_COMBAT;
    const tuned = cc.configure({
      tempo: { castsPerPoll: 1 },
      rate: { minGapMs: 0, maxPerSec: 60, rideMinGapMs: 0, thanThuMinGapMs: 0, thanThuMaxPerSec: 0 },
      ride: false
    });
    assert.equal(tuned.sources.than_thu, true);
    assert.deepEqual(tuned.thanThuSkillOrder, [7701, 7702, 7703, 7708]);
    for (let i = 0; i < 4; i++) cc.sync(false);
    assert.deepEqual(casts, [7701, 7702, 7703, 7708]);
    const status = cc.status();
    assert.equal(status.perCompanion.than_thu, 4);
    assert.equal(status.lastSkillByCompanion.than_thu, 7708);
    assert.equal(status.perCompanion.ride, 0);
    assert.equal(status.castRate.laneCounts.than_thu, 4);
    assert.equal(status.thanThuCursor, 0);
    assert.equal(status.rideCursor, 0);
    cc.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('companion skills respect half of their catalog cooldown', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = [];
  const target = {
    property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null }
  };
  const skillCfg = []; skillCfg[15] = 0;
  const selector = {
    _rtt: [[8012, Date.now() - 1, 200]],
    _wet: [],
    _Tet: -1,
    selectSkill: () => 8012,
    property: { get: key => key === 'type' ? 2 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const petCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => true,
    combat(id) { casts.push(id); return true; }
  };
  const pet = {
    property: { get: key => key === 'type' ? 2 : key === 'id' ? 'pet' : null },
    getComponent: key => key === 'skill' ? selector : key === 'combat' ? petCombat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'petContext' ? pet : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };

  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    const tuned = combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 60, petMinGapMs: 0 } });
    assert.equal(tuned.companionCooldown.enabled, true);
    assert.equal(tuned.companionCooldown.scale, 0.05);
    assert.deepEqual(tuned.holyRelicSkills, { passive: [3021, 3031, 3041, 3051, 3061], proc: [3022, 3032] });
    combat.sync(false);
    assert.deepEqual(casts, [8012], 'first cast is allowed');
    assert.equal(combat.status().companionCooldown.lastAt[8012] > 0, true);
    combat.sync(false);
    assert.deepEqual(casts, [8012], 'second cast waits half of 200ms catalog cooldown');
    assert.ok(combat.status().companionCooldown.lastAt[8012] > 0, 'cooldown stamp must remain after blocked cast');
    combat.configure({ companionCooldown: false });
    combat.sync(false);
    assert.deepEqual(casts, [8012, 8012], 'opt-out restores immediate casts');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Thần Thú cooldown bypass skips only its own four skills', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = [];
  const target = { property: { get: key => key === 'type' ? 1 : key === 'id' ? 'mob' : null } };
  const skillCfg = []; skillCfg[15] = 0;
  const originalRows = [7701, 7702, 7703, 7708].map(id => [id, Date.now() - 1, 1000]);
  const selector = {
    _Cet: true,
    get onlyCommon() { return this._Cet; },
    set onlyCommon(value) { this._Cet = !!value; },
    _rtt: originalRows,
    _wet: [],
    selectSkill() {
      if (this._Cet) return -1;
      for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
      return -1;
    },
    property: { get: key => key === 'type' ? 7 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const rideCombat = {
    target: null,
    _jh: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => true,
    isCooldown: () => false,
    combat(id) { casts.push(id); return true; }
  };
  const ride = {
    property: { get: key => key === 'type' ? 7 : key === 'id' ? 'ride' : null },
    getComponent: type => type === 'skill' ? selector : type === 'combat' ? rideCombat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => true, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'rideContext' ? ride : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    const tuned = combat.configure({
      tempo: { castsPerPoll: 1 },
      rate: { minGapMs: 0, maxPerSec: 60, rideMaxPerSec: 0, thanThuMaxPerSec: 60, thanThuMinGapMs: 0 },
      companionCooldown: { enabled: true, scale: 0.05 },
      thanThuNoCooldown: true,
      pet: false, fuwa: false, ride: false, mansion: false, thanThu: true
    });
    assert.equal(tuned.thanThuNoCooldown, true);
    for (let i = 0; i < 5; i++) combat.sync(false);
    assert.deepEqual(casts, [7701, 7702, 7703, 7708, 7701], 'Thần Thú must recast 7701 inside its normal 1.5s gate');
    assert.equal(combat.status().perCompanion.than_thu, 5);

    combat.configure({ thanThuNoCooldown: false });
    const before = casts.length;
    for (let i = 0; i < 5; i++) combat.sync(false);
    assert.equal(casts.length, before + 4, 'the gate must block the fifth cast again when restored');
    assert.equal(combat.status().reason, 'companion_cooldown_half');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('skill package self-heals drift so every map keeps the same policy', async () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT', 'KVPV_SKILL_PACKAGE'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: { _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } } },
    _C: { _Ba: { instance: { getRole: () => null } } },
    _d: { _Yct: {} },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null },
    KVPV_SKILL_PACKAGE: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    const preset = window.KVPV_SKILL_PACKAGE;
    assert.equal(preset.status().autoApply.enabled, true);
    preset.configure({ intervalMs: 250 });

    combat.configure({ rate: { maxPerSec: 1 } });
    assert.equal(combat.status().castRate.maxPerSec, 1);
    assert.equal(preset.status().healthy, false);

    await new Promise(resolve => setTimeout(resolve, 280));
    combat.sync(true);
    assert.equal(combat.status().castRate.maxPerSec, 12, 'package must restore the global rate on every map');
    assert.ok(preset.status().autoApply.applies >= 1, 'auto-heal must record the repair');
    assert.equal(preset.status().healthy, true);
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('clone tab keeps the same modules but uses a safer cast budget', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT', 'KVPV_SKILL_PACKAGE', 'KVPV_DESKTOP_CONTROL'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: { _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } } },
    _C: { _Ba: { instance: { getRole: () => null } } },
    _d: { _Yct: {} },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV_DESKTOP_CONTROL: { status: () => ({ profileSource: 'main_fallback' }) },
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null },
    KVPV_SKILL_PACKAGE: { configurable: true, writable: true, value: null },
    KVPV_DESKTOP_CONTROL: { configurable: true, writable: true, value: window.KVPV_DESKTOP_CONTROL }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    const preset = window.KVPV_SKILL_PACKAGE;
    const status = preset.status();
    assert.equal(status.actorRole, 'clone');
    assert.equal(status.cloneSafe, true);
    assert.equal(status.tempo.castsPerPoll, 1);
    assert.equal(status.rate.maxPerSec, 5);
    assert.equal(status.rate.minGapMs, 0);
    assert.equal(status.rate.thanThuMaxPerSec, 2);
    assert.equal(status.rate.thanThuMinGapMs, 15);
    assert.equal(combat.status().castRate.maxPerSec, 5, 'clone runtime must load the known-good safe budget');
    assert.deepEqual(combat.status().sources, { pet: true, fuwa: true, ride: true, than_thu: true, cloak: true, mansion: true }, 'module set stays identical to main');
    assert.equal(combat.configure({ companionCooldown: { thanThuScale: 0.01 } }).companionCooldown.thanThuScale, 0.01);
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('explicit clone id forces CLONE_SAFE; a non-matching id keeps the normal package', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT',
    'KVPV_SKILL_PACKAGE', 'KVPV_DESKTOP_CONTROL', 'KVPV_DAILY'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const boot = cloneId => {
    const window = {
      __KVPV_OWN_ACTOR_ID: '12345',
      _Ba: { _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } } },
      _C: { _Ba: { instance: { getRole: () => null } } },
      _d: { _Yct: {} },
      _ft: { _po: { ins: { getCfgById: () => [] } } },
      KVPV_DAILY: { config: { tinhThanCloneId: cloneId } },
      KVPV_DESKTOP_CONTROL: { status: () => ({ profileSource: 'none' }) },
      setInterval: () => ({}),
      clearInterval() {}
    };
    Object.defineProperties(globalThis, {
      window: { configurable: true, writable: true, value: window },
      KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
        setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
      } } },
      KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
      KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null },
      KVPV_SKILL_PACKAGE: { configurable: true, writable: true, value: null },
      KVPV_DESKTOP_CONTROL: { configurable: true, writable: true, value: window.KVPV_DESKTOP_CONTROL },
      KVPV_DAILY: { configurable: true, writable: true, value: window.KVPV_DAILY }
    });
    initialize();
    const status = window.KVPV_SKILL_PACKAGE.status();
    window.KVPV_COMPANION_COMBAT.stop();
    return status;
  };
  try {
    const clone = boot('12345');
    assert.equal(clone.actorRole, 'clone');
    assert.equal(clone.rate.maxPerSec, 5, 'explicit clone id forces the safe budget');
    assert.equal(clone.rate.minGapMs, 0);

    const main = boot('99999');
    assert.equal(main.actorRole, 'main', 'a non-matching clone id must not downgrade the actor');
    assert.equal(main.rate.maxPerSec, 12, 'normal package stays in force');
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('explicit desktop companionRole forces CLONE_SAFE for an own profile', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT',
    'KVPV_SKILL_PACKAGE', 'KVPV_DESKTOP_CONTROL'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const boot = role => {
    const window = {
      __KVPV_OWN_ACTOR_ID: '12345',
      _Ba: { _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } } },
      _C: { _Ba: { instance: { getRole: () => null } } },
      _d: { _Yct: {} },
      _ft: { _po: { ins: { getCfgById: () => [] } } },
      KVPV_DESKTOP_CONTROL: { status: () => ({ profileSource: 'own', companionRole: role }) },
      setInterval: () => ({}),
      clearInterval() {}
    };
    Object.defineProperties(globalThis, {
      window: { configurable: true, writable: true, value: window },
      KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
        setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
      } } },
      KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
      KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null },
      KVPV_SKILL_PACKAGE: { configurable: true, writable: true, value: null },
      KVPV_DESKTOP_CONTROL: { configurable: true, writable: true, value: window.KVPV_DESKTOP_CONTROL }
    });
    initialize();
    const status = window.KVPV_SKILL_PACKAGE.status();
    window.KVPV_COMPANION_COMBAT.stop();
    return status;
  };
  try {
    const clone = boot('clone');
    assert.equal(clone.actorRole, 'clone');
    assert.equal(clone.rate.maxPerSec, 5, 'own-profile clone still gets the safe budget');
    assert.equal(clone.rate.minGapMs, 0);
    assert.equal(clone.tempo.castsPerPoll, 1);

    const main = boot('main');
    assert.equal(main.actorRole, 'main');
    assert.equal(main.rate.maxPerSec, 12);
    assert.equal(main.rate.minGapMs, 0);
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('skill package owns auto Ma Than and transform start/stop', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT', 'KVPV_SKILL_PACKAGE',
    'KVPV_TQ_MA_THAN', 'KVPV_TRANSFORM10'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const calls = { maStart: 0, maStop: [], trStart: 0, trStop: 0 };
  const maThan = {
    enabled: true,
    start() { calls.maStart++; this.enabled = true; },
    stop(reason) { calls.maStop.push(String(reason)); this.enabled = false; },
    status() { return { enabled: this.enabled, reason: 'armed' }; }
  };
  const transform = {
    enabled: true,
    start() { calls.trStart++; this.enabled = true; },
    stop() { calls.trStop++; this.enabled = false; },
    status() { return { enabled: this.enabled }; }
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: { _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } } },
    _C: { _Ba: { instance: { getRole: () => null } } },
    _d: { _Yct: {} },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV_TQ_MA_THAN: maThan,
    KVPV_TRANSFORM10: transform,
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: false, kind: 'OUTSIDE' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null },
    KVPV_SKILL_PACKAGE: { configurable: true, writable: true, value: null },
    KVPV_TQ_MA_THAN: { configurable: true, writable: true, value: maThan },
    KVPV_TRANSFORM10: { configurable: true, writable: true, value: transform }
  });

  try {
    initialize();
    const preset = window.KVPV_SKILL_PACKAGE;
    assert.equal(preset.version, '2026-11-26.31');
    assert.deepEqual(preset.maThan, { enabled: true });
    assert.deepEqual(preset.transform, { enabled: true });
    assert.doesNotMatch(preset.status().diagnosis, /sàn hỏi skill (?:500|2000)ms/, '100ms is no longer diagnosed as slow');
    assert.match(preset.diagnosis(), /actor chính: 12 cast\/s/);
    assert.equal(calls.maStart, 1, 'boot apply starts Ma Than');
    assert.equal(calls.trStart, 1, 'boot apply starts transform');
    assert.equal(preset.status().applied.maThan?.enabled, true);
    assert.equal(preset.status().applied.transform?.enabled, true);
    assert.equal(preset.drift().maThan, false);
    assert.equal(preset.drift().transform, false);

    // Another controller stopping either module is detected and re-armed even
    // when every companion field is still clean.
    maThan.enabled = false;
    transform.enabled = false;
    assert.equal(preset.drift().maThan, true);
    assert.equal(preset.drift().transform, true);
    preset.apply();
    assert.equal(maThan.enabled, true);
    assert.equal(transform.enabled, true);
    assert.equal(preset.drift().maThan, false);
    assert.equal(preset.drift().transform, false);

    const configured = preset.configure({ maThan: { enabled: false }, transform: false });
    assert.deepEqual(configured.maThan, { enabled: false });
    assert.deepEqual(configured.transform, { enabled: false });
    assert.equal(preset.status().maThan.enabled, false, 'effective package follows the runtime override');
    assert.equal(preset.status().transform.enabled, false);
    preset.apply();
    assert.equal(calls.maStop.at(-1), 'skill_package_disabled');
    assert.equal(calls.trStop, 1);
    assert.equal(maThan.enabled, false);
    assert.equal(transform.enabled, false);
    assert.equal(preset.drift().maThan, false, 'disabled state is clean after apply');
    assert.equal(preset.drift().transform, false);

    assert.throws(() => preset.configure({ maThan: 'yes' }), /boolean/);
    assert.throws(() => preset.configure({ transform: { enabled: 1 } }), /boolean/);
    window.KVPV_COMPANION_COMBAT.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('skill package keeps Trừ Tiên on basic-only instead of forcing Tuyệt Học', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_TH300', 'KVPV_COMPANION_COMBAT', 'KVPV_SKILL_PACKAGE'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const thState = {
    tqThPaceMs: 1, skillPriority: 'interleaved', tqTuyetHocVisualSpeed: 1, tqBasicVisualSpeed: 1, calls: []
  };
  const th = {
    status: () => thState,
    setTuyetHocPriority(on) { thState.skillPriority = on ? 'tuyet_hoc_first' : 'interleaved'; thState.calls.push(['priority', on]); },
    setTianQuanTuyetHoc(on) { thState.calls.push(['tuyetHoc', on]); },
    setTianQuanTuyetHocVisualSpeed(v) { thState.tqTuyetHocVisualSpeed = v; },
    setTianQuanBasicVisualSpeed(v) { thState.tqBasicVisualSpeed = v; },
    setBasicAnimationSpeed() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: { _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } } },
    _C: { _Ba: { instance: { getRole: () => null } } },
    _d: { _Yct: {} },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV_FAR_SCOPE: { status: () => ({ inside: true, kind: 'TRU_TIEN' }) },
    KVPV_TH300: th,
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: window.KVPV_FAR_SCOPE },
    KVPV_TH300: { configurable: true, writable: true, value: th },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null },
    KVPV_SKILL_PACKAGE: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const preset = window.KVPV_SKILL_PACKAGE;
    assert.equal(preset.status().tuyetHocScope, 'tru_tien_basic_only');
    assert.ok(thState.calls.some(([name, on]) => name === 'priority' && on === false), 'TH priority must be disabled on Trừ Tiên');
    assert.ok(thState.calls.some(([name, on]) => name === 'tuyetHoc' && on === false), 'Tuyệt Học mode must be disabled on Trừ Tiên');
    assert.ok(!thState.calls.some(([name, on]) => name === 'priority' && on === true), 'TH priority must never be forced on Trừ Tiên');
    assert.equal(thState.skillPriority, 'interleaved');
    window.KVPV_COMPANION_COMBAT.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('skill package restores the tower Tuyệt Học gate when only tqFive drifted', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_TH300', 'KVPV_COMPANION_COMBAT', 'KVPV_SKILL_PACKAGE'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const thState = {
    tqThPaceMs: 1, skillPriority: 'interleaved', tqTuyetHocVisualSpeed: 1, tqBasicVisualSpeed: 1, calls: [],
    tianQuanFiveBasics: { enabled: true, active: true, tuyetHocEnabled: false, tuyetHocActive: false }
  };
  const th = {
    status: () => thState,
    setTuyetHocPriority(on, pace) {
      thState.skillPriority = on ? 'tuyet_hoc_first' : 'interleaved';
      if (Number.isFinite(pace)) thState.tqThPaceMs = pace;
      thState.calls.push(['priority', on]);
    },
    setTianQuanTuyetHoc(on) {
      thState.tianQuanFiveBasics.tuyetHocEnabled = on;
      thState.tianQuanFiveBasics.tuyetHocActive = on;
      thState.calls.push(['tuyetHoc', on]);
    },
    setTianQuanFiveBasics(on) { thState.tianQuanFiveBasics.enabled = on; },
    setTianQuanTuyetHocVisualSpeed(v) { thState.tqTuyetHocVisualSpeed = v; },
    setTianQuanBasicVisualSpeed(v) { thState.tqBasicVisualSpeed = v; },
    setBasicAnimationSpeed() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: { _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } } },
    _C: { _Ba: { instance: { getRole: () => null } } },
    _d: { _Yct: {} },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV_FAR_SCOPE: { status: () => ({ inside: true, kind: 'THIEN_QUAN' }) },
    KVPV_TH300: th,
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: window.KVPV_FAR_SCOPE },
    KVPV_TH300: { configurable: true, writable: true, value: th },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null },
    KVPV_SKILL_PACKAGE: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const preset = window.KVPV_SKILL_PACKAGE;
    assert.equal(thState.tianQuanFiveBasics.tuyetHocEnabled, true, 'boot apply must open the Tuyệt Học gate');

    // Simulate another controller switching only the tower gate off while every
    // companion/visual field still matches the package (the old early return).
    thState.tianQuanFiveBasics.tuyetHocEnabled = false;
    const ccSnapshot = window.KVPV_COMPANION_COMBAT.status();
    window.KVPV_COMPANION_COMBAT = { status: () => ccSnapshot, configure() {}, stop() {} };
    assert.equal(preset.drift().tuyetHoc, true, 'tqFive flag must count as Tuyệt Học drift');
    assert.match(preset.diagnosis(), /tuyệt học đang tắt trong profile 5 skill/);
    assert.equal(preset.apply(), true);
    assert.ok(thState.calls.some(([name, on]) => name === 'tuyetHoc' && on === true), 'apply must call setTianQuanTuyetHoc(true)');
    assert.equal(thState.tianQuanFiveBasics.tuyetHocEnabled, true);
    assert.equal(thState.skillPriority, 'tuyet_hoc_first');
    assert.equal(preset.drift().tuyetHoc, false, 'restored preset must be clean again');
    assert.equal(preset.status().applied.tuyetHoc.allowsTuyetHoc, true);
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('companions cast on Thiên Quan even when native isValidTarget rejects the 310 band', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = [];
  const target = { property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null } };
  const skillCfg = []; skillCfg[15] = 0;
  const selector = {
    _rtt: [[8012, Date.now() - 1]],
    _wet: [],
    _Tet: -1,
    selectSkill: () => 8012,
    property: { get: key => key === 'type' ? 2 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const petCombat = {
    target: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => false,
    isCooldown: () => false,
    combat(id) { casts.push(id); return true; }
  };
  const pet = {
    property: { get: key => key === 'type' ? 2 : key === 'id' ? 'pet' : null },
    getComponent: type => type === 'skill' ? selector : type === 'combat' ? petCombat : null,
    on() {}, off() {}
  };
  // Player's native target gate uses the 250-unit band and rejects 310.
  const master = { target, isValidTarget: () => false, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'petContext' ? pet : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: true, kind: 'THIEN_QUAN' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 60, petMinGapMs: 0 }, companionCooldown: false });
    combat.sync(false);
    assert.deepEqual(casts, [8012], 'pet must cast on Thiên Quan despite native isValidTarget=false');
    assert.ok(combat.status().farSupportSkips > 0, 'native companion range hint must be bypassed on the far ring');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});

test('Phúc Oa rotates all four Tiên Kỹ skills on far-ring maps', () => {
  const keys = ['window', 'KVPV_V1', 'KVPV_FAR_SCOPE', 'KVPV_COMPANION_COMBAT'];
  const previous = new Map(keys.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const casts = [];
  const target = { property: { get: key => key === 'type' ? 1 : key === 'hp' ? [120, 120] : key === 'id' ? 'mob' : null } };
  const skillCfg = []; skillCfg[15] = 0;
  const selector = {
    _Cet: true,
    get onlyCommon() { return this._Cet; },
    set onlyCommon(value) { this._Cet = !!value; },
    _rtt: [5611, 5612, 5613, 5614].map(id => [id, Date.now() + 60_000, 1000]),
    _wet: [[9999, Date.now() - 1, 1000]],
    selectSkill() {
      if (this._Cet) return -1;
      for (const row of this._rtt) if (Number(row?.[1]) < Date.now()) return Number(row[0]);
      return -1;
    },
    property: { get: key => key === 'type' ? 9 : key === 'exterior' ? [0, 0, 0, 0, 0, 0] : null }
  };
  const fuwaCombat = {
    target: null,
    setTarget(value) { this.target = value; },
    isValidTarget: () => true,
    isValidRange: () => false,
    isCooldown: () => false,
    combat(id) { casts.push(id); return true; }
  };
  const fuwa = {
    property: { get: key => key === 'type' ? 9 : key === 'id' ? 'fuwa' : null },
    getComponent: type => type === 'skill' ? selector : type === 'combat' ? fuwaCombat : null,
    on() {}, off() {}
  };
  const master = { target, isValidTarget: () => false, property: { get: () => null } };
  const role = {
    property: { get: key => key === 'type' ? 4 : key === 'fuwaContext' ? fuwa : key === 'id' ? 'player' : null },
    getComponent: () => master,
    on() {}, off() {}
  };
  const window = {
    __KVPV_OWN_ACTOR_ID: '12345',
    _Ba: {
      _rJ: { _O$: { ins: { actorId: '12345', isDead: false } } },
      _Jtt: { _ant: { ins: { getCfgById: () => skillCfg } } }
    },
    _C: { _Ba: { instance: { getRole: () => role } } },
    _d: { _Yct: { _Eet: 'skill', _Het: 'combat' } },
    _ft: { _po: { ins: { getCfgById: () => [] } } },
    KVPV: { core: { scene: { combat: { claim: () => true } } } },
    setInterval: () => ({}),
    clearInterval() {}
  };
  Object.defineProperties(globalThis, {
    window: { configurable: true, writable: true, value: window },
    KVPV_V1: { configurable: true, writable: true, value: { scopeProfile: () => ({}), timers: {
      setInterval: window.setInterval.bind(window), clearInterval: window.clearInterval.bind(window)
    } } },
    KVPV_FAR_SCOPE: { configurable: true, writable: true, value: { status: () => ({ inside: true, kind: 'THIEN_QUAN' }) } },
    KVPV_COMPANION_COMBAT: { configurable: true, writable: true, value: null }
  });

  try {
    initialize();
    const combat = window.KVPV_COMPANION_COMBAT;
    combat.configure({ tempo: { castsPerPoll: 1 }, rate: { minGapMs: 0, maxPerSec: 60, fuwaMinGapMs: 0 } });
    for (let i = 0; i < 4; i++) combat.sync(false);
    assert.deepEqual(casts, [5611, 5612, 5613, 5614], 'far-ring Phúc Oa must cast all four Tiên Kỹ skills, not the common buff');
    assert.equal(combat.status().phucOaBasicFocus.farRingUsesTienKy, true);
    assert.equal(combat.status().approach.nonBlockingFarRing, true, 'far-ring companions must cast while approaching');
    combat.stop();
  } finally {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
