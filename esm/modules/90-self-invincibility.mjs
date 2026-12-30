/* ===== KVPV SRC =====
 * Safe opt-in self-invincibility watchdog. KVPV_SELF_INVINCIBILITY.
 * Uses only native active skills the character actually owns, in their native
 * scene whitelist, through the real combat/selector objects. Never fakes buffs,
 * never uses GM/debug commands, never spends KNB, never casts proc rows.
 * Default: disabled.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Hằng số: SELF_INVINCIBILITY_SKILLS, thời lượng, passive
 *   2. Hàm thuần: hpPercent, scene, learned, level, candidate
 *   3. initialize + trạng thái S + status / start / stop / configure
 *   4. farRingBossPriority + tick
 *   5. KVPV_SELF_INVINCIBILITY + api
 */
/* ---- [1] Hằng số: SELF_INVINCIBILITY_SKILLS, thời lượng, passive ---- */
export const SELF_INVINCIBILITY_SKILLS = Object.freeze([
  Object.freeze({ id: 9152, scenes: Object.freeze([2163, 2165, 8002, 8003]), label: 'Vô Địch' }),
  Object.freeze({ id: 7708, scenes: Object.freeze([2691, 2692]), label: 'Thí Thần Lực' }),
  Object.freeze({ id: 7703, scenes: Object.freeze([2631]), label: 'Vô Hạn Hồi Thiên Thuật' })
]);
export const SELF_INVINCIBILITY_DURATION_MS = Object.freeze({ 9152: 3000, 7708: 8000, 7703: 5000 });
export const PASSIVE_INVINCIBILITY_IDS = Object.freeze([3008, 3529, 3536]);
const ALLOWED_IDS = new Set(SELF_INVINCIBILITY_SKILLS.map(skill => skill.id));
const DEFAULT_IDS = SELF_INVINCIBILITY_SKILLS.map(skill => skill.id);

export function call_KVPV_SELF_INVINCIBILITY_configure(...args) {
  const target = globalThis.KVPV_SELF_INVINCIBILITY;
  const fn = target?.configure;
  if (typeof fn !== 'function') throw Error('KVPV_SELF_INVINCIBILITY.configure is not available');
  return Reflect.apply(fn, target, args);
}
export function call_KVPV_SELF_INVINCIBILITY_enable(...args) {
  const target = globalThis.KVPV_SELF_INVINCIBILITY;
  const fn = target?.enable;
  if (typeof fn !== 'function') throw Error('KVPV_SELF_INVINCIBILITY.enable is not available');
  return Reflect.apply(fn, target, args);
}
export function call_KVPV_SELF_INVINCIBILITY_disable(...args) {
  const target = globalThis.KVPV_SELF_INVINCIBILITY;
  const fn = target?.disable;
  if (typeof fn !== 'function') throw Error('KVPV_SELF_INVINCIBILITY.disable is not available');
  return Reflect.apply(fn, target, args);
}
export function call_KVPV_SELF_INVINCIBILITY_request(...args) {
  const target = globalThis.KVPV_SELF_INVINCIBILITY;
  const fn = target?.request;
  if (typeof fn !== 'function') throw Error('KVPV_SELF_INVINCIBILITY.request is not available');
  return Reflect.apply(fn, target, args);
}
export function call_KVPV_SELF_INVINCIBILITY_sync(...args) {
  const target = globalThis.KVPV_SELF_INVINCIBILITY;
  const fn = target?.sync;
  if (typeof fn !== 'function') throw Error('KVPV_SELF_INVINCIBILITY.sync is not available');
  return Reflect.apply(fn, target, args);
}
export function call_KVPV_SELF_INVINCIBILITY_status(...args) {
  const target = globalThis.KVPV_SELF_INVINCIBILITY;
  const fn = target?.status;
  if (typeof fn !== 'function') throw Error('KVPV_SELF_INVINCIBILITY.status is not available');
  return Reflect.apply(fn, target, args);
}

/* ---- [2] Hàm thuần: hpPercent, scene, learned, level, candidate ---- */
export function selfInvincibilityHpPercent(actor) {
  const hp = actor?.property?.get?.('hp');
  if (Array.isArray(hp) && hp.length >= 2) {
    const current = Number(hp[0]);
    const maximum = Number(hp[1]);
    if (Number.isFinite(current) && Number.isFinite(maximum) && maximum > 0) {
      return Math.max(0, Math.min(100, current / maximum * 100));
    }
  }
  const current = Number(actor?.property?.get?.('curHp'));
  const maximum = Number(actor?.property?.get?.('maxHp'));
  if (Number.isFinite(current) && Number.isFinite(maximum) && maximum > 0) {
    return Math.max(0, Math.min(100, current / maximum * 100));
  }
  return null;
}

export function selfInvincibilityScene(W) {
  const fromScene = Number(W?._C?._Mn?._Cn?.currentID);
  if (Number.isFinite(fromScene) && fromScene > 0) return fromScene;
  const fromActor = Number(W?._Ba?._$a?._yo?.ins?.intoSce?.[0]);
  return Number.isFinite(fromActor) && fromActor > 0 ? fromActor : null;
}

export function selfInvincibilityLearned(W) {
  const native = W?._vX?.ins?.skills;
  const player = W?._Ba?._rJ?._O$?.ins?.skills;
  if (Array.isArray(native)) return native;
  if (Array.isArray(player)) return player;
  return [];
}

export function selfInvincibilityLevel(learned, id) {
  const row = Array.isArray(learned) ? learned.find(entry => Number(entry?.[0]) === Number(id)) : null;
  const level = Number(row?.[1]);
  return Number.isSafeInteger(level) && level >= 1 ? level : 0;
}

export function selfInvincibilityCandidate(W, id, scene) {
  const skillId = Number(id);
  const definition = SELF_INVINCIBILITY_SKILLS.find(item => item.id === skillId);
  if (!definition) return { ok: false, reason: 'skill_not_allowed', id: skillId };
  const learned = selfInvincibilityLearned(W);
  const level = selfInvincibilityLevel(learned, skillId);
  if (!level) return { ok: false, reason: 'not_learned', id: skillId };
  let cfg;
  try { cfg = W?._ft?._nY?.ins?.getCfgBySkillIdAndLv?.(skillId, level); } catch (_) { cfg = null; }
  if (!Array.isArray(cfg) || Number(cfg[1]) !== skillId) return { ok: false, reason: 'native_config_missing', id: skillId, level };
  if (Number(cfg[4]) !== 1) return { ok: false, reason: 'not_active_skill', id: skillId, level };
  let variety = 0;
  try { variety = Number(W?._ft?._nY?.ins?.getSkillVariety?.(skillId) || 0); } catch (_) { variety = 0; }
  if (variety !== 0) return { ok: false, reason: 'not_self_cast_variety', id: skillId, level, variety };
  const whitelist = cfg[17];
  if (Array.isArray(whitelist) && whitelist.length &&
      !whitelist.some(entry => Number(entry) === Number(scene))) {
    return { ok: false, reason: 'scene_mismatch', id: skillId, level, whitelist: whitelist.map(Number) };
  }
  const targetKind = Number(cfg[15]);
  if (targetKind !== 0 && targetKind !== 1) {
    return { ok: false, reason: 'target_kind_unsupported', id: skillId, level, targetKind };
  }
  const nativeCooldownMs = Number(cfg[6]);
  return {
    ok: true,
    id: skillId,
    level,
    targetKind,
    label: definition.label,
    nativeCooldownMs: Number.isFinite(nativeCooldownMs) && nativeCooldownMs >= 0 ? nativeCooldownMs : 0,
    whitelist: Array.isArray(whitelist) ? whitelist.map(Number) : []
  };
}

/* ---- [3] initialize + trạng thái S + status / start / stop / configure ---- */
export function initialize() {
  const W = window;
  const actorId = String(W.__KVPV_OWN_ACTOR_ID || W._Ba?._rJ?._O$?.ins?.actorId || '');
  const old = W.KVPV_SELF_INVINCIBILITY;
  const previous = old?._handoff?.();
  try { old?.stop?.('reload'); } catch (_) {}
  const carry = previous?.actor === actorId ? previous : null;
  const S = {
    enabled: carry?.enabled === true,
    mode: carry?.mode === 'manual' ? 'manual' : 'low_hp',
    hpPct: Number.isFinite(Number(carry?.hpPct)) ? Math.max(1, Math.min(100, Number(carry.hpPct))) : 35,
    pollMs: Number.isSafeInteger(carry?.pollMs) ? Math.max(100, Math.min(5000, carry.pollMs)) : 500,
    cooldownMs: Number.isSafeInteger(carry?.cooldownMs) ? Math.max(1000, Math.min(120000, carry.cooldownMs)) : 1000,
    skills: Array.isArray(carry?.skills) && carry.skills.every(id => ALLOWED_IDS.has(Number(id))) && carry.skills.length
      ? [...new Set(carry.skills.map(Number))]
      : [...DEFAULT_IDS],
    timer: null,
    reason: 'disabled',
    lastSkill: null,
    lastCastAt: 0,
    lastNativeCooldownMs: 0,
    casts: 0,
    attempts: 0,
    pendingRequest: 0,
    error: ''
  };

  function liveActor() {
    const ins = W._Ba?._rJ?._O$?.ins;
    if (!actorId || String(ins?.actorId ?? '') !== actorId) return null;
    return ins;
  }

  function actorParts(actor) {
    if (!actor) return { combat: null, selector: null };
    const names = W._d?._Yct ?? {};
    const fromComponent = key => {
      const name = names[key];
      return name ? actor.getComponent?.(name) ?? null : null;
    };
    return {
      combat: fromComponent('combat') ?? actor.getComponent?.('combat') ?? null,
      selector: fromComponent('skill') ?? actor.getComponent?.('skill') ?? null
    };
  }

  function passives() {
    const learned = selfInvincibilityLearned(W);
    return PASSIVE_INVINCIBILITY_IDS.map(id => ({
      id,
      level: selfInvincibilityLevel(learned, id),
      owned: selfInvincibilityLevel(learned, id) > 0
    }));
  }

  function eligibles(scene) {
    return S.skills.map(id => selfInvincibilityCandidate(W, id, scene));
  }

  function status() {
    const actor = liveActor();
    const scene = selfInvincibilityScene(W);
    const lastDurationMs = SELF_INVINCIBILITY_DURATION_MS[S.lastSkill] ?? null;
    const effectiveCooldownMs = Math.max(S.cooldownMs, S.lastNativeCooldownMs || 0);
    const protectionGapMs = lastDurationMs == null ? null : Math.max(0, effectiveCooldownMs - lastDurationMs);
    const estimatedUptimePct = lastDurationMs == null ? null
      : Math.min(100, Math.round(lastDurationMs / Math.max(effectiveCooldownMs, lastDurationMs) * 100));
    return {
      enabled: S.enabled,
      mode: S.mode,
      hpPct: S.hpPct,
      pollMs: S.pollMs,
      cooldownMs: S.cooldownMs,
      skills: [...S.skills],
      passives: passives(),
      scene,
      hpPercent: selfInvincibilityHpPercent(actor),
      reason: S.reason,
      lastSkill: S.lastSkill,
      lastCastAt: S.lastCastAt,
      nextRetryInMs: Math.max(0, S.cooldownMs - (Date.now() - S.lastCastAt)),
      lastDurationMs,
      lastNativeCooldownMs: S.lastNativeCooldownMs,
      effectiveCooldownMs,
      protectionGapMs,
      estimatedUptimePct,
      casts: S.casts,
      attempts: S.attempts,
      pendingRequest: S.pendingRequest > Date.now(),
      eligible: eligibles(scene),
      error: S.error,
      policy: {
        disabledByDefault: true,
        hpPctIsTriggerOnly: true,
        nativeSkillsOnly: true,
        sceneWhitelistOnly: true,
        noFakedBuff: true,
        noDebugCommand: true,
        noKnbSpend: true,
        noProcCasting: true
      }
    };
  }

  function stop() {
    if (S.timer !== null) (globalThis.KVPV_V1?.timers?.clearInterval ?? W.clearInterval)?.call(globalThis, S.timer);
    S.timer = null;
    return status();
  }

  function start() {
    if (S.timer === null) {
      const setTimer = globalThis.KVPV_V1?.timers?.setInterval ?? W.setInterval;
      S.timer = setTimer?.call(globalThis, tick, S.pollMs) ?? null;
    }
    return status();
  }

  function configure(options = {}) {
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw Error('Invalid self-invincibility configuration');
    const next = { ...S };
    if (options.enabled !== undefined) {
      if (typeof options.enabled !== 'boolean') throw Error('enabled must be a boolean');
      next.enabled = options.enabled;
    }
    if (options.mode !== undefined) {
      if (!['low_hp', 'manual'].includes(options.mode)) throw Error('mode must be low_hp or manual');
      next.mode = options.mode;
    }
    if (options.hpPct !== undefined) {
      const value = Number(options.hpPct);
      if (!Number.isFinite(value) || value < 1 || value > 100) throw Error('hpPct must be between 1 and 100');
      next.hpPct = value;
    }
    if (options.pollMs !== undefined) {
      const value = Number(options.pollMs);
      if (!Number.isSafeInteger(value) || value < 100 || value > 5000) throw Error('pollMs must be between 100 and 5000');
      next.pollMs = value;
    }
    if (options.cooldownMs !== undefined) {
      const value = Number(options.cooldownMs);
      if (!Number.isSafeInteger(value) || value < 1000 || value > 120000) throw Error('cooldownMs must be between 1000 and 120000');
      next.cooldownMs = value;
    }
    if (options.skills !== undefined) {
      if (!Array.isArray(options.skills) || !options.skills.length ||
          options.skills.some(id => !ALLOWED_IDS.has(Number(id)))) throw Error('skills must use allowed native self-invincibility ids');
      next.skills = [...new Set(options.skills.map(Number))];
    }
    const restart = next.enabled !== S.enabled || next.pollMs !== S.pollMs;
    Object.assign(S, next);
    if (restart) {
      stop();
      if (S.enabled) start();
    }
    S.reason = S.enabled ? 'waiting_trigger' : 'disabled';
    return status();
  }

  function enable() { return configure({ enabled: true }); }
  function disable() { return configure({ enabled: false }); }
  function request(reason = 'manual') {
    if (!S.enabled) { S.reason = 'disabled'; return status(); }
    S.pendingRequest = Date.now() + 5000;
    S.reason = String(reason || 'manual').slice(0, 48);
    return tick();
  }

  // A high-hpPct profile turns this watchdog into a permanent self-target
  // cast. On a far ring that steals the native boss target from Skill Package/combat owner,
  // leaving the actor parked at 310 with no skill casts. Keep the actual
  // low-HP trigger (and an explicit request) intact.
  const FAR_RING_KINDS = new Set(['THIEN' + '_QUAN', 'LINH' + '_LUNG', 'PHU' + '_VAN']);
  const FAR_COMBAT_MODES = new Set(['BOSS_TH', 'BOSS_SKILL', 'BOSS_SKILL_SCAN']);
/* ---- [4] farRingBossPriority + tick ---- */
  function farRingBossPriority() {
    const scope = globalThis.KVPV_FAR_SCOPE?.status?.();
    if (!scope || scope.inside !== true || !FAR_RING_KINDS.has(String(scope.kind ?? ''))) return false;
    const mode = String((globalThis.KVPV_MODE?.statusLite?.()??globalThis.KVPV_MODE?.status?.(false))?.mode ?? 'OFF');
    return FAR_COMBAT_MODES.has(mode);
  }

  function tick() {
    if (!S.enabled) { S.reason = 'disabled'; return status(); }
    const actor = liveActor();
    if (!actor) { S.reason = 'waiting_owned_actor'; return status(); }
    const ep = globalThis.KVPV_EVENT_PRIORITY;
    const eventHold = ep?.hold?.() && ep?.tqStay?.() !== true;
    if (W.__KVPV_UNIVERSAL_HALTED === true || W.document?.hidden === true ||
        globalThis.KVPV_ENTRY_POLICY?.manual === true || eventHold) {
      S.reason = 'paused';
      return status();
    }
    if (actor.isDead === true) { S.reason = 'dead'; return status(); }
    if (Date.now() - S.lastCastAt < S.cooldownMs) { S.reason = 'watchdog_cooldown'; return status(); }
    const hpPercent = selfInvincibilityHpPercent(actor);
    const forced = S.pendingRequest > Date.now();
    if (!forced && farRingBossPriority() && (hpPercent === null || hpPercent > 35)) {
      S.reason = 'far_ring_boss_priority';
      return status();
    }
    if (!forced && (S.mode !== 'low_hp' || hpPercent === null || hpPercent > S.hpPct)) {
      S.reason = 'waiting_low_hp';
      return status();
    }
    const scene = selfInvincibilityScene(W);
    if (!Number.isFinite(scene)) { S.reason = 'waiting_scene'; return status(); }
    const { combat, selector } = actorParts(actor);
    if (typeof combat?.combat !== 'function' || typeof selector?._f7t !== 'function') {
      S.reason = 'native_combat_unavailable';
      return status();
    }
    const _lane=W.KVPV?.core?.scene?.combat;
    if(typeof _lane?.claim==='function'&&_lane.claim('90-self-invincibility',95)!==true){S.reason='player_lane_busy';return status();}
    try{
    for (const candidate of eligibles(scene)) {
      if (!candidate.ok) continue;
      let selected;
      try { selected = Number(selector._f7t.call(selector, [[candidate.id, 0, 0]], [], 1)); }
      catch (error) { S.error = String(error?.message ?? error); S.reason = 'native_selection_error'; continue; }
      if (selected !== candidate.id) continue;
      if (candidate.targetKind === 1) {
        if (typeof combat.setTarget !== 'function') continue;
        try { combat.setTarget(actor, 1); } catch (error) { S.error = String(error?.message ?? error); continue; }
        if (combat.target !== actor || combat.isValidTarget?.(1) === false) continue;
      } else if (combat.isValidTarget?.(0) === false) continue;
      S.attempts++;
      try {
        combat.combat(candidate.id, 0, candidate.targetKind);
        S.pendingRequest = 0;
        S.lastSkill = candidate.id;
        S.lastNativeCooldownMs = candidate.nativeCooldownMs;
        S.lastCastAt = Date.now();
        S.casts++;
        S.reason = 'native_cast_requested';
        S.error = '';
        return status();
      } catch (error) {
        S.error = String(error?.message ?? error);
        S.reason = 'native_cast_error';
      }
    }
    S.reason = 'no_eligible_skill';
    }finally{_lane?.withdraw?.('90-self-invincibility');}
    return status();
  }

/* ---- [5] KVPV_SELF_INVINCIBILITY + api ---- */
  W.KVPV_SELF_INVINCIBILITY = Object.freeze({
    configure,
    enable,
    disable,
    request,
    sync: tick,
    status,
    stop,
    _handoff: () => ({
      actor: actorId,
      enabled: S.enabled,
      mode: S.mode,
      hpPct: S.hpPct,
      pollMs: S.pollMs,
      cooldownMs: S.cooldownMs,
      skills: [...S.skills]
    })
  });
  if (S.enabled) start();
}

export const api = Object.freeze({
  get KVPV_SELF_INVINCIBILITY() { return globalThis.KVPV_SELF_INVINCIBILITY; }
});
export {getKVPV_SELF_INVINCIBILITY} from '../api.mjs';
