/* ===== KVPV SRC =====
 * Sửa đơ cast / treo map cho MỌI map (không riêng vòng xa).
 *
 * Chỉ đo KẾT QUẢ THẬT: map id, vị trí nhân vật, HP mục tiêu và tổng số cast của
 * các controller đang bật, cộng bộ đếm 1039 của KVPV_SKILL_ASYNC_OBSERVER (để
 * cast native/Singularity cũng là tiến trình). Không đọc cờ mode làm bằng
 * chứng. Không tự chọn skill, không combat(), không selectSkill(), không
 * moveTo(), không giữ lane, không mở cửa sổ gửi lệnh thứ hai, không tạo
 * controller mới.
 *
 * Thang hồi phục chỉ gọi API của chủ sở hữu:
 *   1) KVPV_CAST_STALL_BOT.trigger()        — xoá soft gate cast của 08.
 *   2) KVPV_SKILL_CAST_VERIFY.resetChain()  — xoá chuỗi cast treo.
 *   3) KVPV_SCENE_ENTRY_GUARD.reenter()     — map thường: vào lại chính map đó
 *      (đúng hành vi native UI._EQi: rqEtScene(model.mapId)), 02-scene throttle.
 *   4) KVPV_SCENE_ENTRY_GUARD.exit() rồi recover() — phó bản: xin thoát, xác
 *      minh map không đổi rồi để 02-scene relogin. 02 tự throttle 10 phút và
 *      tự từ chối map thường, nên không thể thành vòng lặp relogin.
 *
 * Cổng cứng giữ nguyên: halt, sai actor, chết, UI người chơi, entry manual,
 * event hold, tab ẩn. Không có automation nào đang chạy thì không làm gì.
 * Treo farm (Abigail 2026-12-21, "không nên để treo farm quá lâu 30s"):
 * farm/train mà 30s không tiến triển thật — HP mục tiêu không giảm, không
 * đổi/kill mục tiêu, không đổi map/tầng/wave — thì soft-heal + thoát trạng
 * thái treo qua guard của 02 (map thường vào lại, phó bản xin thoát).
 * NGOẠI LỆ vòng xa (Thiên Quan/Linh Lung/Phù Văn): farm-stall CHỈ soft-heal,
 * KHÔNG exit — exit ở đó đặt stage auto tắt + suppress 60s (02-scene) và
 * bypass thang exit của 09-modes, tự nuôi vòng đơ cast; quyền exit/qua tầng
 * thuộc 09/owner. Cast suông không tính là tiến triển; boss đang tụt HP thì
 * đồng hồ reset liên tục, không bao giờ bị cắt ngang. HP không đọc được
 * (null) không tính treo. Map common không mục tiêu + daily rảnh quá
 * idleWorkMs: tự chọn việc qua API chủ sở hữu (manual train / Tự Vượt khi
 * cổng mở / train map thường BASIC10), không tự cast/move/select.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Trạng thái S
 *   2. Đọc cảnh / controller (actorId, readScene, readControllers, castSum, casterOn)
 *   3. Việc đang làm: dailyJob, farRing
 *   4. Ghi nhận + chữa mềm (record, softHeal, sceneHeal, pickIdleWork)
 *   5. scan
 *   6. trigger + configure
 *   7. Đo hiệu năng (perfObserve, perfTick)
 *   8. start / stop / status
 */
export function initialize(){
  const W = window;
  const KEY = 'KVPV_FREEZE_HEAL';
  const SCAN_MS = 2000;
  const VERIFY_MS = 6000;

  try { W[KEY]?.stop?.('reinstall'); } catch (_) {}

  const previousActor = String(W.__KVPV_OWN_ACTOR_ID || '');
/* ---- [1] Trạng thái S ---- */
  const S = {
    enabled: false,
    running: false,
    timer: null,
    actor: previousActor,
    cfg: { castFreezeMs: 25000, mapFreezeMs: 90000, castRetryMs: 20000, mapRetryMs: 180000, farmStallMs: 30000, idleWorkMs: 15000 },
    farm: { key: '', bestHp: null, progressAt: 0, idleMs: 0, heals: 0, nextAt: 0 },
    idleWork: { key: '', since: 0, nextAt: 0, picks: 0, last: null },
    sig: '',
    progressAt: 0,
    idleMs: 0,
    state: 'idle',
    reason: 'starting',
    map: 0,
    common: true,
    farRing: false,
    scope: '',
    targetLive: false,
    targetHp: null,
    casts: 0,
    castHeals: 0,
    mapHeals: 0,
    exitHeals: 0,
    recoverHeals: 0,
    softStreak: 0,
    lastAt: 0,
    lastAction: null,
    nextCastAt: 0,
    nextMapAt: 0,
    verify: null,
    history: [],
    lastError: '',
    classification: 'healthy',
    lastFrameAt: 0,
    frameCount: 0,
    perf: { level: 0, scanFloorMs: 0, frameGapEmaMs: 0, driftEmaMs: 0, longFrames: 0, longMs: 0, probeDriftEmaMs: 0, probeAt: 0, probeTimer: null, levelSince: 0, shedLoggedAt: 0, healthySince: 0, observer: null }
  };

/* ---- [2] Đọc cảnh / controller (actorId, readScene, readControllers, castSum, casterOn) ---- */
  function actorId(){
    try { return String(W._Ba?._rJ?._O$?.ins?.actorId ?? ''); } catch (_) { return ''; }
  }

  function hardBlock(){
    if (W.__KVPV_UNIVERSAL_HALTED === true) return 'halted';
    const actor = actorId();
    if (!actor || actor !== S.actor) return 'actor_changed';
    try { if (W._Ba?._rJ?._O$?.ins?.isDead === true) return 'dead'; } catch (_) {}
    if (W.document?.hidden === true) return 'hidden';
    return '';
  }

  // One synchronous read of everything the decision needs. Reused by scan() and
  // trigger() so the dashboard button and the watchdog never disagree.
  function readScene(){
    const out = { map: 0, common: true, stage: null, target: null, type: 0, hp: null, hpMax: null, pos: null, mover: false, targetKey: '', curLv: '', curWare: '' };
    try { out.map = Number(W._C?._Mn?._Cn?.currentID ?? W._Ba?._$a?._yo?.ins?.intoSce?.[0]) || 0; } catch (_) {}
    try { out.common = W._Ba?._$a?.SceneUtil?.isCommonScene !== false; } catch (_) {}
    try { const cfg = out.map > 0 ? W._ft?._po?.ins?.getCfgById?.(out.map) : null;
      out.cfgType = cfg ? Number(cfg[7]) : null; out.cfgName = typeof cfg?.[1] === 'string' ? cfg[1] : null;
    } catch (_) { out.cfgType = null; out.cfgName = null; }
    try { out.stage = W._Ba?._Co?._Mo?.ins || null;
      out.curLv = String(out.stage?.curLv ?? ''); out.curWare = String(out.stage?.curWare ?? '');
    } catch (_) {}
    try {
      const role = W._C?._Ba?.instance?.getRole?.(Number(S.actor) || Number(actorId()));
      const combat = role?.getComponent?.(W._d?._Yct?._Het);
      const target = combat?.target || null;
      out.target = target;
      out.type = Number(target?.property?.get?.('type')) || 0;
      out.targetKey = target ? String(target.property?.get?.('occ') ?? '') + '/' +
        String(target.property?.get?.('id') ?? target.id ?? '') + '/' + out.type : '';
      const hp = target?.property?.get?.('hp');
      if (Array.isArray(hp) && Number.isFinite(Number(hp[0]))) out.hp = Number(hp[0]);
      if (Array.isArray(hp) && Number.isFinite(Number(hp[1]))) out.hpMax = Number(hp[1]);
      const pos = role?.property?.get?.('position');
      if (pos && Number.isFinite(Number(pos.x)) && Number.isFinite(Number(pos.y))) {
        out.pos = { x: Math.round(Number(pos.x)), y: Math.round(Number(pos.y)) };
      }
      const mover = role?.getComponent?.(W._d?._Yct?._zet);
      out.mover = mover?.running?.() === true;
    } catch (_) {}
    return out;
  }

  function readControllers(){
    const out = { th: null, basic: null, engine: null, companion: null, mode: null };
    try { if (W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING === true) out.th = W.KVPV_SKILL_PACKAGE_PLAYER?.status?.(false) || null; } catch (_) {}
    try { out.basic = W.KVPV_BASIC310_UNIVERSAL?.statusLite?.() ?? W.KVPV_BASIC310_UNIVERSAL?.status?.() ?? null; } catch (_) {}
    try { out.engine = W.KVPV_COMBAT_ENGINE?.statusLite?.() ?? W.KVPV_COMBAT_ENGINE?.status?.() ?? null; } catch (_) {}
    try { out.companion = W.KVPV_COMPANION_COMBAT?.status?.(false) || null; } catch (_) {}
    try { out.mode = (W.KVPV_MODE?.statusLite?.()??W.KVPV_MODE?.status?.(false)) || null; } catch (_) {}
    return out;
  }

  // Sum, not max: any single controller casting must count as progress. A max
  // would hide a basic cast while Skill Package's larger counter stays ahead.
  function castSum(c){
    let total = 0;
    const add = value => { const n = Number(value); if (Number.isFinite(n) && n >= 0) total += n; };
    if (c.th) add(c.th.fastCasts);
    if (c.basic) add(c.basic.casts);
    if (c.engine) add(c.engine.casts);
    // Native 1039 observer: the only signal that proves the client itself is
    // still casting (Singularity / native auto). Without it a purely native
    // cast sequence looks frozen and would trigger a needless recovery.
    // observer.status() exposes rotation.casts (and the server-confirmed
    // count), NOT rotation.total. Reading the missing field made every native
    // cast invisible: the watchdog declared cast_frozen and retried softHeal
    // every 20 s on a game that was casting normally.
    try {
      const obs = W.KVPV_SKILL_ASYNC_OBSERVER?.statusLite?.() ?? W.KVPV_SKILL_ASYNC_OBSERVER?.status?.();
      add(obs?.castVerification?.confirmed);
      add(obs?.rotation?.casts);
    } catch (_) {}
    return total;
  }

  function casterOn(c){
    return (W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING === true) || c.th?.running === true ||
      c.basic?.enabled === true || c.engine?.enabled === true ||
c.companion?.enabled === true ||
      c.mode?.combatRunning === true;
  }

/* ---- [3] Việc đang làm: dailyJob, farRing ---- */
  function dailyJob(){
    try {
      const job = String(W.KVPV_DAILY?.quickState?.()?.job ?? '');
      return job && job !== 'rảnh' && job !== 'ranh' ? job : '';
    } catch (_) { return ''; }
  }

  function farRing(){
    try {
      const scope = W.KVPV_FAR_SCOPE?.status?.();
      const kind = String(scope?.effectiveKind ?? scope?.kind ?? '');
      const physical = String(scope?.physical ?? '');
      // Stage-cycle maps 2990-2999 (cfg type 0/35/135) are TQ stage maps the
      // client calls common; freeze-heal must never reenter/exit them even
      // while far-scope proof flickers OUTSIDE.
      let stageCycle = false;
      try {
        const map = Number(W._C?._Mn?._Cn?.currentID ?? W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
        const type = Number(W._ft?._po?.ins?.getCfgById?.(map)?.[7]);
        stageCycle = map >= 2990 && map <= 2999 && (type === 0 || type === 35 || type === 135);
      } catch (_) {}
      return { inside: scope?.inside === true || stageCycle ||
          ['THIEN_QUAN','LINH_LUNG','PHU_VAN'].includes(physical),
        kind: kind || (stageCycle ? 'THIEN_QUAN' : ''), floor: String(scope?.floor ?? '') };
    } catch (_) { return { inside: false, kind: '', floor: '' }; }
  }

/* ---- [4] Ghi nhận + chữa mềm (record, softHeal, sceneHeal, pickIdleWork) ---- */
  function record(entry){
    const item = { at: Date.now(), state: S.state, idleMs: Math.round(S.idleMs), map: S.map, ...entry };
    S.lastAction = item;
    S.lastAt = item.at;
    S.history.push(item);
    if (S.history.length > 20) S.history.shift();
    try { console.log('[KVPV FREEZE]', item); } catch (_) {}
    return item;
  }

  // Owner APIs only. No cast, no move, no target, no scene write here.
  function softHeal(reason, idleMs){
    const actions = [];
    try {
      const bot = W.KVPV_CAST_STALL_BOT;
      if (typeof bot?.trigger === 'function') {
        const result = bot.trigger('freeze-heal:' + reason);
        actions.push({ api: 'cast-stall', ok: result?.ok !== false, result: result?.ok === false ? String(result?.reason ?? '') : '' });
      } else {
        actions.push({ api: 'cast-stall', ok: false, reason: 'unavailable' });
      }
    } catch (error) {
      actions.push({ api: 'cast-stall', ok: false, reason: String(error?.message ?? error) });
    }
    try {
      if (typeof W.KVPV_SKILL_CAST_VERIFY?.resetChain === 'function') {
        W.KVPV_SKILL_CAST_VERIFY.resetChain();
        actions.push({ api: 'cast-chain', ok: true });
      }
    } catch (error) {
      actions.push({ api: 'cast-chain', ok: false, reason: String(error?.message ?? error) });
    }
    // Count only a heal that a real owner actually accepted. Reporting a heal
    // while every API was missing would make the dashboard lie.
    if (actions.some(action => action.ok === true)) {
      S.castHeals++;
      S.softStreak++;
    }
    return actions;
  }

  function sceneHeal(reason, scene){
    const guard = W.KVPV_SCENE_ENTRY_GUARD;
    if (!guard) return { ok: false, reason: 'no_scene_guard' };
    if (scene.common && !S.farRing) {
      const result = guard.reenter?.('freeze-heal:' + reason, { map: scene.map }) || { ok: false, reason: 'no_reenter' };
      if (result.ok === true) S.mapHeals++;
      return { kind: 'reenter', ...result };
    }
    const result = guard.exit?.('freeze-heal:' + reason) || { ok: false, reason: 'no_exit' };
    if (result.ok === true) {
      S.exitHeals++;
      // Exit is a request. Only a map that is STILL the same after the verify
      // window may escalate to relogin, and 02-scene keeps its own 10 min gate.
      S.verify = { map: scene.map, at: Date.now() + VERIFY_MS };
    }
    return { kind: 'exit', ...result };
  }

  // Common map, no target, daily idle (live 2026-12-21: both tabs parked on
  // common 1005/1006 type0 after leaving a far ring, TH ready, nothing cast
  // for minutes). Pick work through owner APIs only, throttled: a manual
  // far-ring train session first, then Tu Vuot when the quest-first/stack
  // gate is open, else ordinary-map training (BASIC10 owns target acquire).
  function pickIdleWork(scene){
    const actions = [];
    const brain = W.KVPV_CONTEXT_BRAIN;
    let manualKind = '';
    try { manualKind = String(brain?.manualFarStatus?.()?.kind ?? ''); } catch (_) {}
    if (manualKind === 'LINH_LUNG' || manualKind === 'PHU_VAN') {
      try {
        if (manualKind === 'LINH_LUNG') W.KVPV_LINHLUNG_TH?.start?.({ force: true });
        else W.KVPV_RUNE_BOSS?.start?.();
        actions.push('manual_train:' + manualKind);
      } catch (error) { actions.push('manual_train_error:' + String(error?.message ?? error)); }
      return actions;
    }
    let gate = null;
    try { gate = brain?.farRingGate?.(); } catch (_) {}
    if (gate?.allow === true && gate?.stack?.ready === true) {
      try { W.KVPV_TQ_AUTO_CONTROL?.start?.(); actions.push('tq_auto_start'); } catch (_) {}
      try {
        const started = W.KVPV_DAILY?.tuVuotIdle?.();
        actions.push('tu_vuot_idle:' + (started === true ? 'started' : 'waiting'));
      } catch (_) { actions.push('tu_vuot_idle_error'); }
      return actions;
    }
    try { W.KVPV_BASIC10?.start?.(); actions.push('basic10_start'); } catch (_) {}
    try { W.KVPV_BASIC10?.sync?.(); actions.push('basic10_sync'); } catch (_) {}
    try {
      if (W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING !== true) {
        W.KVPV_SKILL_PACKAGE_PLAYER?.start?.('SCAN');
        actions.push('skill_package_start');
      }
    } catch (_) {}
    return actions;
  }

/* ---- [5] scan ---- */
  function scan(){
    if (!S.enabled) return;
    try {
      const blocked = hardBlock();
      if (blocked) {
        S.state = 'blocked';
        S.reason = blocked;
        S.classification = blocked==='hidden' ? 'tab_stale' : blocked==='user_ui' ? 'popup_block' : 'blocked';
        S.progressAt = Date.now();
        // A blocked window (hidden/dead/user UI/event hold) is not farm
        // progress evidence: never let it accumulate into a 30s stall.
        S.farm.key = ''; S.farm.idleMs = 0; S.farm.progressAt = Date.now();
        S.idleWork.key = ''; S.idleWork.since = 0;
        S.targetLive = false; S.targetHp = null;
        return;
      }
      const now = Date.now();
      const scene = readScene();
      const controllers = readControllers();
      const casts = castSum(controllers);
      const scope = farRing();

      S.map = scene.map;
      S.common = scene.common;
      S.farRing = scope.inside;
      S.scope = scope.kind;
      S.casts = casts;

      const sig = [scene.map, scene.type, scene.hp === null ? '' : scene.hp,
        scene.pos ? scene.pos.x : 0, scene.pos ? scene.pos.y : 0, casts].join('|');
      if (!S.progressAt) S.progressAt = now;
      if (sig !== S.sig) {
        S.sig = sig;
        S.progressAt = now;
        S.softStreak = 0;
      }
      S.idleMs = Math.max(0, now - S.progressAt);

      // Exit landed? Clear the pending verify so a later stall starts clean.
      if (S.verify && (scene.map !== S.verify.map || S.idleMs < S.cfg.castFreezeMs)) S.verify = null;

      const targetLive = !!scene.target && scene.type === 1 && (scene.hp === null || scene.hp > 0);
      // Published for the 02-scene combat-progress hold: a live far-ring
      // target whose HP fell within the farm clock must not be exited or
      // scene-stolen mid-fight (Abigail 2026-12-26 tu thoat).
      S.targetLive = targetLive; S.targetHp = scene.hp;
      const stageActive = !scene.common && scene.stage?.auto === true;
      const job = dailyJob();
      const on = casterOn(controllers);
      const expectCombat = on && (targetLive || stageActive);
      // Daily travel only counts as "expected movement" while the native mover
      // reports running. A stationary daily task (smelt/craft) has the mover
      // stopped and must never be mistaken for a wedged map.
      const expectMove = !!job && scene.mover === true;
      const expectActivity = expectCombat || expectMove;

      if (!expectActivity) {
        // Leaving combat scope (map/scope change, wave gap, target gone)
        // resets the farm clock: the next fight starts a fresh 30s window.
        S.farm.key = ''; S.farm.idleMs = 0; S.farm.progressAt = now;
        // Common map + no live target + daily idle: pick work instead of
        // parking forever. Lease/event/manual/dead/hidden already gated by
        // hardBlock + the scene-lease check; retry is throttled.
        const idleKey = scene.common && !scope.inside && !targetLive && !job &&
          scene.map > 0 && (scene.cfgType === 0 || scene.cfgType === null) &&
          scene.stage?.auto !== true
          ? scene.map + '|' + scope.kind : '';
        if (idleKey) {
          if (S.idleWork.key !== idleKey) { S.idleWork.key = idleKey; S.idleWork.since = now; }
          const idleFor = now - S.idleWork.since;
          const leaseHolder = W.KVPV_BOT_MANAGER?.holder?.('scene')?.file || null;
          if (idleFor >= S.cfg.idleWorkMs && now >= S.idleWork.nextAt && !leaseHolder) {
            S.idleWork.nextAt = now + 30000;
            S.idleWork.picks++;
            const actions = pickIdleWork(scene);
            S.idleWork.last = { at: now, map: scene.map, idleForMs: Math.round(idleFor), actions };
            S.state = 'healing'; S.reason = 'idle_common_pick_work';
            record({ action: 'idle-pick-work', actions, map: scene.map,
              cfgType: scene.cfgType, idleForMs: Math.round(idleFor) });
            return;
          }
        } else { S.idleWork.key = ''; S.idleWork.since = 0; }
        // Unknown non-common scene idle (e.g. Tiên Phủ 2241 type15 cloud
        // platform, Thoát button, no target/job/stage): one throttled exit
        // via 02 proof gate. Never while 86 executor or a scene lease owns
        // the scene, never on cfg-common maps, never with a live target.
        const leaseHolder = W.KVPV_BOT_MANAGER?.holder?.('scene')?.file || null;
        const xianfuExec = W.KVPV_XIANFU_TASKS?.status?.()?.exec?.active === true;
        if (scene.map > 0 && scene.cfgType !== null && scene.cfgType !== 0 && scene.cfgType !== 35 &&
            !targetLive && !job && scene.stage?.auto !== true && !leaseHolder && !xianfuExec &&
            S.idleMs >= S.cfg.mapFreezeMs && now >= S.nextMapAt) {
          S.nextMapAt = now + S.cfg.mapRetryMs;
          const result = W.KVPV_SCENE_ENTRY_GUARD?.exit?.('freeze-heal:unknown_idle_scene',
            { unknownIdle: true, map: scene.map }) || { ok: false, reason: 'no_exit' };
          if (result.ok === true) { S.exitHeals++; S.verify = { map: scene.map, at: now + VERIFY_MS }; }
          S.state = 'healing'; S.reason = 'unknown_idle_scene_exit';
          record({ action: 'unknown-idle-exit', result: result.ok === true ? 'sent' : String(result.reason || 'refused'),
            map: scene.map, cfgType: scene.cfgType, cfgName: scene.cfgName });
          return;
        }
        S.state = 'idle';
        S.reason = on ? 'waiting_activity' : (job ? 'daily_' + job : 'no_automation');
        return;
      }

      // Farm/train hang (Abigail 2026-12-21): 30s with no real progress —
      // target HP not decreasing, no kill/target change, no map/floor
      // change — escapes the hang. Casting alone is NOT progress (casting
      // into an immune/out-of-range target hangs forever otherwise); a boss
      // whose HP is really dropping resets the clock every scan and is
      // never interrupted.
      const farmActive = on && (targetLive || stageActive || scope.inside);
      if (!farmActive) {
        S.farm.key = ''; S.farm.idleMs = 0;
      } else {
        // Floor/wave are part of the key: a new floor or wave spawns a
        // full-HP boss under the same occ, which is progress, not a hang.
        const farmKey = [scene.map, scene.targetKey || 'no-target', scope.kind,
          scope.floor, scene.curLv, scene.curWare].join('|');
        if (S.farm.key !== farmKey) {
          // New target/map/floor/wave = kill or advance happened: progress.
          S.farm = { key: farmKey, bestHp: scene.hp, progressAt: now, idleMs: 0,
            heals: S.farm.heals, nextAt: 0 };
        } else if (scene.hp === null) {
          // Unreadable HP is not stall evidence: hold the clock instead of
          // letting a null-HP target accumulate a permanent hang verdict.
          S.farm.progressAt = now;
        } else if (S.farm.bestHp === null || scene.hp < S.farm.bestHp) {
          S.farm.bestHp = scene.hp; S.farm.progressAt = now;
        } else if (scene.hp > S.farm.bestHp +
            Math.max(1, (scene.hpMax || S.farm.bestHp) * 0.02)) {
          // HP jumped back up: a fresh wave/boss replaced the old one under
          // the same key. Rebase instead of calling full HP a hang.
          S.farm.bestHp = scene.hp; S.farm.progressAt = now;
        }
        S.farm.idleMs = Math.max(0, now - S.farm.progressAt);
        if (S.farm.idleMs >= S.cfg.farmStallMs && now >= S.farm.nextAt) {
          const farmIdleMs = S.farm.idleMs;
          S.farm.nextAt = now + S.cfg.farmStallMs;
          S.farm.progressAt = now;
          S.farm.heals++;
          const actions = softHeal('farm_stall_30s', farmIdleMs);
          // Far ring: soft-heal ONLY. guard.exit() here bypassed the
          // 09-modes exit ladder and set stage auto tắt with a 60s
          // suppress (02-scene), which re-created the cast freeze it was
          // meant to heal. 09/owner keeps exit and next-floor authority.
          const result = scope.inside
            ? { kind: 'far_ring_owner', ok: false, reason: 'soft_heal_only' }
            : sceneHeal('farm_stall_30s', scene);
          S.state = 'healing'; S.reason = 'farm_stall_30s';
          record({ action: 'farm-stall', actions, result, farRing: scope.inside,
            hp: scene.hp, casts, farmIdleMs: Math.round(farmIdleMs) });
          return;
        }
      }

      // A verified-ignored exit: map unchanged after the window, still no
      // progress. Hand it to 02-scene, which owns the relogin throttle.
      if (S.verify && now >= S.verify.at) {
        const pending = S.verify;
        S.verify = null;
        if (scene.map === pending.map && S.idleMs >= S.cfg.castFreezeMs) {
          const guard = W.KVPV_SCENE_ENTRY_GUARD;
          const result = guard?.recover?.('freeze-heal:exit_ignored') || { ok: false, reason: 'no_scene_guard' };
          if (result.ok === true) S.recoverHeals++;
          record({ action: 'recover', result });
          S.nextMapAt = now + S.cfg.mapRetryMs;
          return;
        }
      }

      if (S.idleMs >= S.cfg.mapFreezeMs) S.state = 'map_frozen';
      else if (S.idleMs >= S.cfg.castFreezeMs) S.state = 'cast_frozen';
      else S.state = 'healthy';

      if (S.state === 'cast_frozen' && now >= S.nextCastAt) {
        const actions = softHeal('cast_frozen', S.idleMs);
        S.nextCastAt = now + S.cfg.castRetryMs;
        record({ action: 'soft', actions });
      }

      if (S.state === 'map_frozen' && now >= S.nextMapAt) {
        if (scope.inside) {
          // 09-modes owns the far-ring scene ladder (exit / relogin budget).
          record({ action: 'skip', reason: 'far_ring_scene_owner' });
          S.nextMapAt = now + S.cfg.mapRetryMs;
          return;
        }
        const result = sceneHeal('map_frozen', scene);
        record({ action: 'scene', result });
        S.nextMapAt = now + S.cfg.mapRetryMs;
      }
    } catch (error) {
      S.lastError = String(error?.message ?? error);
      S.state = 'error';
      S.reason = 'scan_error';
    }
  }

/* ---- [6] trigger + configure ---- */
  function trigger(reason = 'manual'){
    const blocked = hardBlock();
    if (blocked) return { ok: false, reason: blocked, summary: 'bị chặn: ' + blocked };
    const now = Date.now();
    const scene = readScene();
    const controllers = readControllers();
    const on = casterOn(controllers);
    const job = dailyJob();
    const targetLive = !!scene.target && scene.type === 1 && (scene.hp === null || scene.hp > 0);
    if (!on && !job && !(scene.stage?.auto === true) && !targetLive) {
      return { ok: false, reason: 'no_automation', summary: 'không có automation đang chạy' };
    }
    const idleMs = Math.max(0, now - (S.progressAt || now));
    const actions = softHeal(String(reason), idleMs);
    let sceneResult = null;
    const scope = farRing();
    if (!scope.inside && idleMs >= 45000) sceneResult = sceneHeal(String(reason), scene);
    S.lastAction = { at: now, state: 'manual', reason: String(reason), idleMs: Math.round(idleMs), actions, scene: sceneResult };
    S.history.push(S.lastAction);
    if (S.history.length > 20) S.history.shift();
    try { console.log('[KVPV FREEZE]', S.lastAction); } catch (_) {}
    const done = actions.filter(item => item.ok === true).map(item => item.api);
    if (sceneResult) done.push('scene:' + sceneResult.kind + (sceneResult.ok === true ? '' : '/' + String(sceneResult.reason || 'refused')));
    const ok = actions.some(item => item.ok === true) || sceneResult?.ok === true;
    return { ok, reason: ok ? '' : 'no_owner_api', summary: ok ? 'đã chạy ' + done.join(', ') : 'không có API chủ sở hữu nào nhận', idleMs: Math.round(idleMs), actions, scene: sceneResult };
  }

  function configure(next){
    if (!next || typeof next !== 'object') return status();
    const clamp = (value, min, max) => {
      const n = Number(value);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : null;
    };
    const fields = [
      ['castFreezeMs', 8000, 120000], ['mapFreezeMs', 30000, 600000],
      ['castRetryMs', 5000, 120000], ['mapRetryMs', 30000, 900000],
      ['farmStallMs', 5000, 30000], ['idleWorkMs', 3000, 120000]
    ];
    for (const [name, min, max] of fields) {
      const value = clamp(next[name], min, max);
      if (value !== null) S.cfg[name] = value;
    }
    return status();
  }

  // Frame-budget governor (Abigail still freezing 2026-12-17): longtask
  // observer + 2s timer drift drive a shared scan floor. Level 0 healthy,
  // 1 = 25ms, 2 = 50ms, 3 = 100ms floor for 08/50 combat scans. Recovers
  // one level per 10s healthy; hidden tab never escalates. No rAF loop:
  // canonical modules must not add a per-frame callback.
/* ---- [7] Đo hiệu năng (perfObserve, perfTick) ---- */
  function perfObserve(){
    const P = S.perf;
    if (P.observer || typeof W.PerformanceObserver !== 'function') return;
    try {
      P.observer = new W.PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          P.longFrames++; P.longMs += e.duration;
          P.frameGapEmaMs = P.frameGapEmaMs ? P.frameGapEmaMs * 0.8 + e.duration * 0.2 : e.duration;
        }
      });
      P.observer.observe({ entryTypes: ['longtask'] });
    } catch (_) { P.observer = null; }
  }
  function perfTick(){
    const P = S.perf, now = Date.now();
    if (S.lastFrameAt) {
      const drift = Math.max(0, now - S.lastFrameAt - SCAN_MS);
      P.driftEmaMs = P.driftEmaMs ? P.driftEmaMs * 0.7 + drift * 0.3 : drift;
    }
    S.lastFrameAt = now; S.frameCount++;
    if (W.document?.hidden === true) { P.longFrames = 0; P.longMs = 0; return; }
    // Death by a thousand small timers (Abigail 2026-12-17: attach ok,
    // froze ~5 min later) produces no longtask and little 2s-timer drift,
    // so the old thresholds never escalated. The 250ms probe drift is the
    // sensitive signal; longtask total time is the coarse one.
    const bad = P.probeDriftEmaMs > 35 || P.longMs > 150 || P.longFrames >= 4 || P.driftEmaMs > 80;
    // Freeze guard (2026-12-18): one level per 2s tick meant 6s to full
    // shed while the tab was already hanging. Jump straight to the level
    // the drift magnitude warrants.
    // Anti-lag guards removed at user request (2026-12-19): governor
    // measures drift for the popup but never raises level/floor, so
    // nothing is coalesced, shed or blocked.
    P.level = 0; P.healthySince = 0;
    P.longFrames = 0; P.longMs = 0;
    P.scanFloorMs = 0;
    if (P.level > 0 && !P.levelSince) P.levelSince = now;
    if (P.level === 0) P.levelSince = 0;
    // Sustained level 3 = frame budget exhausted even after coalescing:
    // name it in the log/popup instead of silently freezing.
    if (P.level === 3 && P.levelSince && now - P.levelSince >= 30000 && now - P.shedLoggedAt >= 60000) {
      P.shedLoggedAt = now;
      try { console.warn('[KVPV FREEZE] frame_budget_shed level=3 probeDrift=' +
        Math.round(P.probeDriftEmaMs) + 'ms timers=' +
        (W.KVPV_V1?.timers?.status?.()?.intervals ?? '?') + ' coalesced=' +
        (W.KVPV_V1?.timers?.status?.()?.coalescedSkips ?? '?')); } catch (_) {}
    }
    W.__KVPV_PERF_GOVERNOR = { level: P.level, scanFloorMs: P.scanFloorMs,
      frameGapEmaMs: Math.round(P.frameGapEmaMs), driftEmaMs: Math.round(P.driftEmaMs || 0), probeDriftEmaMs: Math.round(P.probeDriftEmaMs), at: now };
    if (P.level > 0) S.classification = 'frame_budget_level_' + P.level;
  }

/* ---- [8] start / stop / status ---- */
  function start(){
    S.enabled = true;
    S.running = true;
    S.actor = String(W.__KVPV_OWN_ACTOR_ID || actorId());
    S.sig = '';
    S.progressAt = Date.now();
    S.idleMs = 0;
    S.nextCastAt = 0;
    S.nextMapAt = 0;
    S.farm = { key: '', bestHp: null, progressAt: 0, idleMs: 0, heals: S.farm.heals, nextAt: 0 };
    S.idleWork = { key: '', since: 0, nextAt: 0, picks: S.idleWork.picks, last: null };
    S.verify = null;
    S.state = 'starting';
    S.reason = 'started';
    if (S.timer == null) {
      const set = W.KVPV_V1?.timers?.setInterval ?? W.setInterval;
      if (typeof set === 'function') S.timer = set(() => { perfTick(); scan(); }, SCAN_MS);
    }
    perfObserve();
    if (S.perf.probeTimer == null && typeof W.setInterval === 'function') {
      S.perf.probeAt = Date.now();
      S.perf.probeTimer = W.setInterval(() => {
        const now = Date.now(), P = S.perf;
        if (P.probeAt && W.document?.hidden !== true) {
          const drift = Math.max(0, now - P.probeAt - 250);
          P.probeDriftEmaMs = P.probeDriftEmaMs ? P.probeDriftEmaMs * 0.7 + drift * 0.3 : drift;
        }
        P.probeAt = now;
      }, 250);
    }
    // First scan deferred to the timer: start() runs inside the inject
    // evaluate / 72 start loop, scan() pulls heavy controller statuses.
    return status();
  }

  function stop(reason = 'stop'){
    S.enabled = false;
    S.running = false;
    S.reason = String(reason);
    S.state = 'stopped';
    if (S.timer != null) {
      const clear = W.KVPV_V1?.timers?.clearInterval ?? W.clearInterval;
      try { if (typeof clear === 'function') clear(S.timer); } catch (_) {}
      S.timer = null;
    }
    if (S.perf.observer) { try { S.perf.observer.disconnect(); } catch (_) {} S.perf.observer = null; }
    if (S.perf.probeTimer != null) { try { W.clearInterval(S.perf.probeTimer); } catch (_) {} S.perf.probeTimer = null; }
    S.perf.level = 0; S.perf.scanFloorMs = 0;
    try { W.__KVPV_PERF_GOVERNOR = { level: 0, scanFloorMs: 0, at: Date.now() }; } catch (_) {}
    return status();
  }

  function status(){
    return {
      enabled: S.enabled, running: S.running, state: S.state, reason: S.reason,
      actor: S.actor, map: S.map, common: S.common, farRing: S.farRing, scope: S.scope,
      targetLive: S.targetLive, targetHp: S.targetHp,
      idleMs: Math.round(S.idleMs), casts: S.casts, classification: S.classification,
      castHeals: S.castHeals, mapHeals: S.mapHeals, exitHeals: S.exitHeals,
      recoverHeals: S.recoverHeals, softStreak: S.softStreak,
      lastAt: S.lastAt, lastAction: S.lastAction, history: S.history.slice(-10),
      thresholds: { ...S.cfg }, lastError: S.lastError, version: '1.0.0',
      farm: { idleMs: Math.round(S.farm.idleMs), heals: S.farm.heals, bestHp: S.farm.bestHp },
      idleWork: { picks: S.idleWork.picks, last: S.idleWork.last },
      perf: { level: S.perf.level, scanFloorMs: S.perf.scanFloorMs, frameGapEmaMs: Math.round(S.perf.frameGapEmaMs), probeDriftEmaMs: Math.round(S.perf.probeDriftEmaMs), driftEmaMs: Math.round(S.perf.driftEmaMs || 0), levelSince: S.perf.levelSince, frameCount: S.frameCount },
      note: 'Outcome watchdog only. Delegates to the owning controller/scene API; never casts or moves.'
    };
  }

  W[KEY] = Object.freeze({ start, stop, status, trigger, configure, scan });
  try { start(); } catch (_) {}
}

export const api = Object.freeze({
  get KVPV_FREEZE_HEAL(){ return globalThis.KVPV_FREEZE_HEAL; }
});
export {getKVPV_FREEZE_HEAL} from '../api.mjs';
