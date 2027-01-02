/* ===== KVPV SRC =====
 * Hàng đợi hành động cũ KVPV_PARALLEL_ACTIONS.
 * Mỗi hàm một pending riêng, không dùng chung một hàng ACK. Tài nguyên đã có giữ batch ACK và UID của chính nó.
 * Chấm đỏ mới không đăng ký thêm ở đây. Catalog và handler nằm ở 01-red-dot-module.js.
 * Không chạy plugin trả phí chưa xác minh. Đổi actor thì bỏ handoff cũ.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Trạng thái S + rewardPolicy
 *   2. Khóa panel UI (openPanelIds, publishPanelLockIds, extendUserUi, panelLockTick)
 *   3. Hook native (hook, noTouch, canCapture)
 *   4. Bọc module khác (wrapV8, wrapUpgrades, watchGlobal)
 *   5. Được chạy trực tiếp khi PvE (canDirectDuringPve)
 *   6. Bối cảnh + bằng chứng (context, evidence, dayKey, observe)
 *   7. Điều phối (dispatch, legacy)
 *   8. Lý do giữ + tick
 *   9. stop / start
 *   10. remainingWork + KVPV_PARALLEL_ACTIONS
 */
import {getKVPV_APPEARANCE_AUTO as __getKVPV0,getKVPV_BG_RESOURCES as __getKVPV1,getKVPV_CONFIRM_POPUPS as __getKVPV2,getKVPV_CONTEXT_BRAIN as __getKVPV3,getKVPV_DAILY as __getKVPV4,getKVPV_FABAO_TREASURE as __getKVPV5,getKVPV_MATERIAL_RESERVE as __getKVPV7,getKVPV_PARALLEL_ACTIONS as __getKVPV8,getKVPV_REBORN_EXECUTORS as __getKVPV9,getKVPV_RED_DOT as __getKVPV10,getKVPV_RED_DOT_MODULE as __getKVPV11,getKVPV_SEASON_REWARDS as __getKVPV12,getKVPV_SKILL_REWARDS as __getKVPV13,getKVPV_UPGRADES as __getKVPV14,getKVPV_V1 as __getKVPV15,getKVPV_V8 as __getKVPV16} from '../api.mjs';
export function call_KVPV_PARALLEL_ACTIONS_start(...args){const target=globalThis["KVPV_PARALLEL_ACTIONS"];const fn=globalThis["KVPV_PARALLEL_ACTIONS"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_PARALLEL_ACTIONS.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PARALLEL_ACTIONS_stop(...args){const target=globalThis["KVPV_PARALLEL_ACTIONS"];const fn=globalThis["KVPV_PARALLEL_ACTIONS"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_PARALLEL_ACTIONS.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PARALLEL_ACTIONS_sync(...args){const target=globalThis["KVPV_PARALLEL_ACTIONS"];const fn=globalThis["KVPV_PARALLEL_ACTIONS"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_PARALLEL_ACTIONS.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PARALLEL_ACTIONS_canDirectDuringPve(...args){const target=globalThis["KVPV_PARALLEL_ACTIONS"];const fn=globalThis["KVPV_PARALLEL_ACTIONS"]?.["canDirectDuringPve"];if(typeof fn!=='function')throw Error("KVPV_PARALLEL_ACTIONS.canDirectDuringPve is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PARALLEL_ACTIONS_legacyBusy(...args){const target=globalThis["KVPV_PARALLEL_ACTIONS"];const fn=globalThis["KVPV_PARALLEL_ACTIONS"]?.["legacyBusy"];if(typeof fn!=='function')throw Error("KVPV_PARALLEL_ACTIONS.legacyBusy is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PARALLEL_ACTIONS_status(...args){const target=globalThis["KVPV_PARALLEL_ACTIONS"];const fn=globalThis["KVPV_PARALLEL_ACTIONS"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_PARALLEL_ACTIONS.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PARALLEL_ACTIONS__handoff(...args){const target=globalThis["KVPV_PARALLEL_ACTIONS"];const fn=globalThis["KVPV_PARALLEL_ACTIONS"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_PARALLEL_ACTIONS._handoff is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
function __captureESMMethod(receiver,key,kind){
  let owner=receiver;
  while(owner!==null&&(typeof owner==="object"||typeof owner==="function")&&!Object.prototype.hasOwnProperty.call(owner,key))owner=Object.getPrototypeOf(owner);
  if(owner===null)return undefined;
  const descriptor=Object.getOwnPropertyDescriptor(owner,key);
  return kind==="get"?descriptor.get:kind==="set"?descriptor.set:descriptor.value;
}
let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
let __esmLocal3;
let __esmLocal4;
let __esmLocal5;
let __esmLocal6;
let __esmLocal7;
let __esmLocal8;
let __esmLocal9;
let __esmLocal10;
let __esmLocal11;
let __esmLocal12;
let __esmLocal13;
let __esmLocal14;
let __esmLocal15;
let __esmLocal16;
let __esmLocal17;
let __esmLocal18;
let __esmLocal19;
let __esmLocal20;
let __esmLocal21;
let __esmLocal22;
let __esmLocal23;
let __esmLocal24;
let __esmLocal25;
let __esmLocal26;
let __esmLocal27;
let __esmLocal28;
let __esmLocal29;
let __esmLocal30;
let __esmLocal31;
let __esmLocal32;
let __esmLocal33;
let __esmLocal34;
let __esmLocal35;
let __esmLocal36;
let __esmLocal37;
let __esmLocal38;
let __esmLocal39;
let __esmLocal40;
let __esmLocal41;
let __esmLocal42;
export {__esmLocal0 as local_anonymous_6_1_0};
export {__esmLocal1 as local_owned_1};
export {__esmLocal2 as local_reserve_2};
export {__esmLocal3 as local_rewardPolicy_3};
export {__esmLocal4 as local_userInput_4};
export {__esmLocal5 as local_anonymous_45_17_5};
export {__esmLocal6 as local_hook_6};
export {__esmLocal7 as local_anonymous_49_96_7};
export {__esmLocal8 as local_canCapture_8};
export {__esmLocal9 as local_wrapV8_9};
export {__esmLocal10 as local_anonymous_62_24_10};
export {__esmLocal11 as local_anonymous_73_22_11};
export {__esmLocal12 as local_anonymous_80_23_12};
export {__esmLocal13 as local_anonymous_82_56_13};
export {__esmLocal14 as local_anonymous_82_135_14};
export {__esmLocal15 as local_wrapUpgrades_15};
export {__esmLocal16 as local_anonymous_95_20_16};
export {__esmLocal17 as local_watchGlobal_17};
export {__esmLocal18 as local_get_18};
export {__esmLocal19 as local_set_19};
export {__esmLocal20 as local_anonymous_110_17_20};
export {__esmLocal21 as local_canDirectDuringPve_21};
export {__esmLocal22 as local_context_22};
export {__esmLocal23 as local_evidence_23};
export {__esmLocal24 as local_observe_24};
export {__esmLocal25 as local_dispatch_25};
export {__esmLocal26 as local_anonymous_191_44_26};
export {__esmLocal27 as local_probe_27};
export {__esmLocal28 as local_anonymous_201_102_28};
export {__esmLocal29 as local_legacy_29};
export {__esmLocal30 as local_anonymous_214_69_30};
export {__esmLocal31 as local_tick_31};
export {__esmLocal32 as local_priority_32};
export {__esmLocal33 as local_anonymous_259_46_33};
export {__esmLocal34 as local_anonymous_261_57_34};
export {__esmLocal35 as local_isolatedProvide_35};
export {__esmLocal36 as local_stop_36};
export {__esmLocal37 as local_start_37};
export {__esmLocal38 as local_legacyBusy_38};
export {__esmLocal39 as local_get_independent_39};
export {__esmLocal40 as local_status_40};
export {__esmLocal41 as local_anonymous_298_34_41};
export {__esmLocal42 as local__handoff_42};
export function initialize(){

/* Independent verified actions. Red-dot catalog and handlers: src/01-red-dot-module.js. Capture native plugin callbacks at registration;
 * one pending per function, no shared ACK queue. Existing resources keep their
 * own batch ACK/UID protections. No premium/unverified plugin is executed here. */

(__captureESMFunction((__esmLocal0=(() => {
  
  'use strict';
  
  const W = window, old = __getKVPV8(), carry = old?._handoff?.(); old?.stop?.('reload');
  
  const actor = String(W.__KVPV_OWN_ACTOR_ID || ''), same = carry?.actor === actor;
  
/* ---- [1] Trạng thái S + rewardPolicy ---- */
  const S = {
    enabled: false, manualOffAt: 0, timer: null, taken: same ? carry.taken : false, busy: false,
    
    definitions: new Map(same ? carry.definitions : []), pending: new Map(same ? carry.pending : []),
    
    hooks: [], v8: null, upgrades: null, legacyBlocked: false, reason: 'waiting_core', sent: same ? carry.sent : 0, confirmed: same ? carry.confirmed : 0, lastError: '',
    retryDay: 0, retryCounts: new Map(), expired: 0,
    panelLock: { baseline: null, lockedIds: [], since: 0, lastInputAt: 0, preOpen: null, preOpenAt: 0 }
  };
  
  const owned = __captureESMFunction((__esmLocal1=(() => actor && actor === String(W._Ba?._rJ?._O$?.ins?.actorId ?? '') && !W.__KVPV_UNIVERSAL_HALTED)),"owned");
  
  const rewardSources = new Set(['dailyExpedition', 'limitedExpedition', 'expeditionMilestone']);
  const NO_TOUCH_MAPS = new Set([2301, 2311, 2321, 2331, 2721, 2081, 2071]);
  const NO_TOUCH_FEATURES = new Set([219, 220, 221, 222, 679, 24, 25]);
  const NO_TOUCH_NAME = /than binh|thoi trang|linh duc|linh ti\b|phi phong|boi duong linh thu|boi duong ngu thu|pho ban linh thu|pho ban thu cuoi|pho server (?:linh thu|thu cuoi|ngu thu)/;
  const DIACRITICS = /[\u0300-\u036f]/g, D_STROKE = /đ/gi;
  const CAPTURE_SPEND = new Set(['none', 'materials', undefined]);
  const BLOCKED_STEPS = new Set(['entering', 'exiting', 'matching', 'result']);
  const IDLE_JOBS = new Set(['rảnh', 'ranh']);
  const RW_SIGNATURE = /^[a-z0-9_-]{1,32}$/i;
  const RW_UNKNOWN = /missing|unavailable|unknown|waiting_model|waiting_rpc|no_model|no_rpc/i;
  const reserve = __captureESMFunction((__esmLocal2=(() => __getKVPV7()?.active === true)),"reserve");
  
  function rewardPolicy(d) {
    if (rewardSources.has(d.id) && d.kind === 'claim' && d.spend === 'none' && d.verified === true) {
      
      d.background = true; d.directDuringPve = true; if (d.id !== 'expeditionMilestone') d.claimGroup = 'expedition_task';
      
    } return d;
  }
__esmLocal3=rewardPolicy;

  
  for (const d of S.definitions.values()) rewardPolicy(d);
  
  // Trusted user input temporarily owns UI; pending ACK observation continues.
  
  const userInput = __captureESMFunction((__esmLocal4=(e => {
    if (!e?.isTrusted) return;
    const now = Date.now();
    if (e.type === 'pointerdown') {
      const marker = W.__KVPV_SELF_CLICK;
      if (marker && now - Number(marker.at || 0) < 1000 &&
          Math.abs(Number(e.clientX) - Number(marker.x)) < 4 &&
          Math.abs(Number(e.clientY) - Number(marker.y)) < 4) {
        delete W.__KVPV_SELF_CLICK;
        return;
      }
    }
    W.__KVPV_USER_UI_UNTIL = now + 5000;
    // Lane 20 round 33: keydown (WASD) owns UI but is not a
    // purchase click -- only pointerdown arms manual exempt.
    if (e.type === 'pointerdown' && (e.button === 0 || e.button === undefined)) W.__KVPV_LAST_TRUSTED_INPUT_AT = now;
    S.panelLock.lastInputAt = now;
    panelLockTick();
  })),"userInput");

  // Panel lock (Abigail live 2026-12-17): the 5s user-UI window expired
  // while she was still reading an open panel, farm kept the scene, and
  // the eventual transition closed her panel. A non-HUD panel opened
  // shortly after trusted input now extends __KVPV_USER_UI_UNTIL (the
  // mechanism every module already checks) for as long as it stays open,
  // capped at 10min, plus 2s grace after it closes. HUD is identified by
  // baseline: ids already open while the user is quiet. Panels the bot
  // opens while the user is quiet enter the baseline (bot UI work is
  // lease-protected instead); a bot panel opening within 15s of a user
  // click can false-lock, bounded by the cap and released on close.
  const PANEL_LOCK_CAP_MS = 600000, PANEL_LOCK_GRACE_MS = 2000, PANEL_LOCK_INPUT_MS = 15000;
/* ---- [2] Khóa panel UI (openPanelIds, extendUserUi, panelLockTick) ---- */
  function openPanelIds() {
    try {
      const ui = W._ft?._Y4n?.ins; if (!ui) return null;
      const ids = [];
      for (const raw of Object.keys(ui.openTable ?? ui._H$t ?? {})) {
        const id = Number(raw);
        if (!Number.isSafeInteger(id) || ui.isOpened?.(id) !== true) continue;
        const p = ui.getPanelById?.(id) || ui.getDialogById?.(id);
        if (p && p.parent && p.visible !== false && p.destroyed !== true) ids.push(id);
      }
      return ids;
    } catch (_) { return null; }
  }
  // Cheap locked-panel signal for 11 manual TQ: '' = stale grace after
  // the panel closed, non-empty = a locked panel is really open.
  function publishPanelLockIds() {
    try { W.__KVPV_PANEL_LOCK_IDS = S.panelLock.lockedIds.join(','); } catch (_) { }
  }
  function extendUserUi(now, ms) {
    W.__KVPV_PANEL_LOCK_UNTIL = now + ms;
    W.__KVPV_USER_UI_UNTIL = Math.max(Number(W.__KVPV_USER_UI_UNTIL || 0), now + ms);
  }
  function panelLockTick() {
    try {
      const now = Date.now(), ids = openPanelIds(); if (!ids) { publishPanelLockIds(); return; }
      const L = S.panelLock, open = new Set(ids);
      if (L.lockedIds.length) {
        const still = L.lockedIds.filter(id => open.has(id));
        if (still.length) {
          L.lockedIds = still;
          // Trusted input renews the cap: a user actively reading for
          // >10min must not lose the lock mid-panel.
          if (now - L.lastInputAt <= PANEL_LOCK_INPUT_MS) L.since = Math.max(L.since, L.lastInputAt);
          if (now - L.since < PANEL_LOCK_CAP_MS) extendUserUi(now, 6000);
          publishPanelLockIds(); return;
        }
        L.lockedIds = []; L.since = 0; L.baseline = ids;
        extendUserUi(now, PANEL_LOCK_GRACE_MS);
        publishPanelLockIds(); return;
      }
      if (L.baseline === null) { L.baseline = ids; L.preOpen = ids; L.preOpenAt = now; publishPanelLockIds(); return; }
      // Pre-open panel (bot reload while user panel open): it entered the
      // baseline unproven. Input before a quiet confirmation locks it;
      // 15s quiet confirms it as HUD/bot baseline.
      if (L.preOpen?.length && now - L.preOpenAt > PANEL_LOCK_INPUT_MS &&
          L.lastInputAt <= L.preOpenAt) L.preOpen = [];
      const baseline = new Set(L.baseline);
      const fresh = ids.filter(id => !baseline.has(id));
      const preOpenFresh = L.preOpen?.filter(id => open.has(id)) || [];
      // Input handler ticks immediately, before the clicked panel opens:
      // locking preOpen then would lock HUD baseline. Wait 1s for a fresh
      // panel to appear; only then lock the pre-open panel itself.
      const lockIds = fresh.length ? fresh :
        (now - L.lastInputAt <= PANEL_LOCK_INPUT_MS && now - L.lastInputAt >= 1000 ? preOpenFresh : []);
      if (lockIds.length && now - L.lastInputAt <= PANEL_LOCK_INPUT_MS) {
        L.lockedIds = lockIds; L.since = now; L.preOpen = [];
        extendUserUi(now, 6000);
        publishPanelLockIds(); return;
      }
      if (now - L.lastInputAt > PANEL_LOCK_INPUT_MS) L.baseline = ids;
      publishPanelLockIds();
    } catch (_) { }
  }
  
  for (const type of ['pointerdown', 'keydown']) {
    
    W.document?.addEventListener?.(type, userInput, true);
    
    S.hooks.push(__captureESMFunction((__esmLocal5=(() => W.document?.removeEventListener?.(type, userInput, true))),""));
    
  }
  
/* ---- [3] Hook native (hook, noTouch, canCapture) ---- */
  function hook(object, key, fn) { const original = object[key]; object[key] = fn; S.hooks.push(__captureESMFunction((__esmLocal7=(() => { if (object[key] === fn) object[key] = original; })),"")); return original; }
__esmLocal6=hook;

  
  // Hard policy: appearance-auto owns the seven no-touch systems; parallel
  // dispatch must never run its definitions even if a stale toggle enabled
  // them. They stay catalog-only in the red-dot module.
  const noTouchCache = new WeakMap();
  function noTouch(d) {
    if (!d || typeof d !== 'object') return false;
    const map = d.map ?? d.mapId ?? d.sceneId, feature = d.feature ?? d.fc ?? d.actionId, name = d.name ?? d.label;
    const hit = noTouchCache.get(d);
    if (hit && hit.id === d.id && hit.map === map && hit.feature === feature && hit.name === name) return hit.result;
    let result = String(d.id ?? '').startsWith('appearance_auto_') ||
      NO_TOUCH_MAPS.has(Number(map)) || NO_TOUCH_FEATURES.has(Number(feature));
    if (!result) {
      const n = String(name ?? '').normalize('NFD')
        .replace(DIACRITICS, '').replace(D_STROKE, 'd').toLowerCase();
      result = NO_TOUCH_NAME.test(n);
    }
    noTouchCache.set(d, { id: d.id, map, feature, name, result });
    return result;
  }

  function canCapture(d) {
    return d && !noTouch(d) && d.verified === true && CAPTURE_SPEND.has(d.spend) &&
      (d.kind === 'claim' || d.kind === 'work') && !(d.kind === 'claim' && d.spend === 'materials') &&
      typeof d.probe === 'function' && typeof d.run === 'function';
  }
__esmLocal8=canCapture;

  
  function wrapV8(v) {
    if (!v?.register || S.v8?.object === v) return; S.v8 = { object: v, provide: v.provide, toggle: v.toggle, report: v.report };
    
    const register = v.register, toggle = v.toggle, provide = v.provide, report = v.report;
    
    hook(v, 'register', __captureESMFunction((__esmLocal10=(function (d) {
      let result, error; try { result = register.call(v, d); } catch (e) { error = e; }
      
      if ((!error || /Trung module ID|already exists/i.test(String(error))) && canCapture(d)) {
        
        S.definitions.set(d.id, rewardPolicy({ ...d, enabled: d.enabled === true })); toggle.call(v, d.id, false);
        
      } if (error) throw error; return result;
      
    })),""));
    
    hook(v, 'toggle', __captureESMFunction((__esmLocal11=(function (id, on) {
      const d = S.definitions.get(id);
      
      if (d) { toggle.call(v, id, false); d.enabled = !!on; return d.enabled; } return toggle.call(v, id, on);
      
    })),""));
    
    hook(v, 'provide', __captureESMFunction((__esmLocal12=(function (mode) { return S.enabled && S.taken ? null : provide.call(v, mode); })),""));
    
    if (typeof report === 'function') hook(v, 'report', __captureESMFunction((__esmLocal13=(function () { const r = report.call(v); return { ...r, plugins: r.plugins?.map(__captureESMFunction((__esmLocal14=(p => { const d = S.definitions.get(p.id); return d ? { ...p, enabled: d.enabled, redIds: d.redIds ?? [] } : p; })),"")) }; })),""));
    
    // Definitions carried across reload remain disabled in the original queue.
    
    for (const d of S.definitions.values()) try { toggle.call(v, d.id, false); } catch (_) { }
    
  }
__esmLocal9=wrapV8;

  
/* ---- [4] Bọc module khác (wrapV8, wrapUpgrades, watchGlobal) ---- */
  function wrapUpgrades(u) {
    if (!u?.busy || S.upgrades?.object === u) return;
    
    const busy = u.busy; S.upgrades = { object: u, busy };
    
    hook(u, 'busy', __captureESMFunction((__esmLocal16=(() => S.enabled && S.taken ? false : busy.call(u))),""));
    
  }
__esmLocal15=wrapUpgrades;

  
  function watchGlobal(key, wrap) {
    const descriptor = Object.getOwnPropertyDescriptor(W, key);
    
    if (descriptor && !descriptor.configurable) { wrap(W[key]); return; }
    
    let value = W[key]; wrap(value);
    
    const get = __captureESMFunction((__esmLocal18=(() => value)),"get"), set = __captureESMFunction((__esmLocal19=(next => { value = next; wrap(next); })),"set");
    
    Object.defineProperty(W, key, { configurable: true, enumerable: descriptor?.enumerable ?? true, get, set });
    
    S.hooks.push(__captureESMFunction((__esmLocal20=(() => { if (Object.getOwnPropertyDescriptor(W, key)?.get === get) Object.defineProperty(W, key, { configurable: true, enumerable: true, writable: true, value }); })),""));
    
  }
__esmLocal17=watchGlobal;

  
  let directFrame, quickFrame, activityFrame;
  
/* ---- [5] Được chạy trực tiếp khi PvE (canDirectDuringPve) ---- */
  // 03 quickState in red-dot-only mode: running=!!dailyTimer (false),
  // owner='red-dot'. Requiring running && owner!=='red-dot' made every
  // captured definition dead; progression is active in either mode.
  const progressionActive = q => !!q && (q.running === true || q.owner === 'red-dot');

  function canDirectDuringPve(q = __getKVPV4()?.quickState?.()) {

    if (!progressionActive(q) || BLOCKED_STEPS.has(q.step)) return false;
    if (W._Ba?._rJ?._O$?.ins?.isDead === true) return false;

    // One activity snapshot per tick, like directFrame below: dispatch
    // asks this once per definition.
    if (S.busy && activityFrame === undefined) activityFrame = __getKVPV3()?.activity?.().direct === true;
    if ((S.busy ? activityFrame : __getKVPV3()?.activity?.().direct === true)) return true;

    if (q.step === 'fighting') return true;

    if (!IDLE_JOBS.has(q.job) || W._Ba?._$a?._yo?.ins?.isInMission !== true) return false;
    
    const lease = (W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.());
    
    return false;
    
  }
__esmLocal21=canDirectDuringPve;

  
/* ---- [6] Bối cảnh + bằng chứng (context, evidence, dayKey, observe) ---- */
  function context(d) {
    // quickState is a per-tick snapshot: dispatch asks once per definition.
    if (S.busy && quickFrame === undefined) quickFrame = __getKVPV4()?.quickState?.();
    const q = S.busy ? quickFrame : __getKVPV4()?.quickState?.();
    if (!progressionActive(q)) return false;

    if (BLOCKED_STEPS.has(q.step)) return false;

    if (d.background === true && d.directDuringPve === true && canDirectDuringPve(q)) return true;

    if (IDLE_JOBS.has(q.job)) return W._Ba?._$a?.SceneUtil?.isCommonScene === true && W._Ba?._$a?._yo?.ins?.isInMission !== true;
    
    return d.background === true && q.step === 'fighting' && __getKVPV14()?.config?.backgroundJobs?.includes(q.job) === true;
    
  }
__esmLocal22=context;

  
  function evidence(id) {
    
    if (id === 'reborn_cobao_step') return __getKVPV9()?.status?.()?.cobao?.confirmed;
    
    if (id === 'reborn_arena_fight') return __getKVPV9()?.status?.()?.arena?.confirmed;
    
    if (id === 'season_completed_tasks') return __getKVPV12()?.status?.()?.confirmed;
    
    if (id === 'skill_handbook_rewards') return __getKVPV13()?.status?.()?.confirmed;
    
    if (id === 'fabao_treasure_keys') return __getKVPV5()?.status?.()?.confirmed;
    
    if (String(id).startsWith('appearance_auto_')) return __getKVPV0()?.status?.()?.confirmed;
    
    return undefined;
    
  }
__esmLocal23=evidence;

  
  // VN (UTC+7) day number; only ever compared for equality, never displayed.
  function dayKey(now) { return Math.floor((now + 25200000) / 86400000); }
  function observe() {
    const now = Date.now(), today = dayKey(now);
    if (S.retryDay !== today) { S.retryDay = today; S.retryCounts.clear(); }
    for (const [id, p] of S.pending) {
      try {
        const after = p.probe(), confirmed = evidence(id), nativeAck = Number.isFinite(p.evidence) && Number.isFinite(confirmed) && confirmed > p.evidence;

        if (nativeAck || after !== null && after !== undefined && String(after) !== p.before) {

          S.pending.delete(id); S.confirmed++; S.retryCounts.delete(id); p.done?.();

          if (p.legacy && p.restoreEnabled && !S.definitions.has(id)) S.v8?.toggle.call(S.v8.object, id, true);

        } else if (now - p.at > 600000) {
          // Pending TTL: silent server reject must not kill the function
          // until tab reload. Expire after 10min; dispatch re-probes ready
          // before any resend, and retry cap below bounds the day.
          S.pending.delete(id); S.expired++;
          S.retryCounts.set(id, (S.retryCounts.get(id) || 0) + 1);
        } else if (now - p.at > 30000) p.reason = 'waiting_ack_no_retry';

      } catch (e) { p.reason = 'probe_error_no_retry'; p.error = String(e); }
    }
  }
__esmLocal24=observe;

  
/* ---- [7] Điều phối (dispatch, legacy) ---- */
  function dispatch(d, reserved) {
    if (reserved && d.spend === 'materials') return;
    if (noTouch(d) || !d.enabled || S.pending.has(d.id) || !context(d)) return;
    if ((S.retryCounts.get(d.id) || 0) >= 3) return; // expired-pending retry cap

    if (d.claimGroup) for (const [id, p] of S.pending)
      if ((p.claimGroup ?? S.definitions.get(id)?.claimGroup) === d.claimGroup) return;
    
    const state = d.probe(); if (state?.ready !== true || state.signature == null) return;
    
    const p = {
      claimGroup: d.claimGroup, before: String(state.signature), evidence: evidence(d.id), at: Date.now(), reason: 'waiting_server',
      
      probe: __captureESMFunction((__esmLocal27=(() => d.probe()?.signature)),"probe")
    }; S.pending.set(d.id, p); S.sent++;
    
    try { const result = d.run(state); if (result && typeof result.catch === 'function') result.catch(__captureESMFunction((__esmLocal28=(e => { p.reason = 'send_error_no_retry'; p.error = String(e); })),"")); }
    
    catch (e) { p.reason = 'send_error_no_retry'; p.error = String(e); S.lastError = String(e); }
    
  }
__esmLocal25=dispatch;

  
  function legacy(reserved) {
    const v = S.v8; if (S.legacyBlocked || !v?.provide || !v.report) return;

    // One report snapshot per call, indexed by action name (null = duplicate
    // name, which the old per-action filter also refused). Pending only
    // grows inside this loop, so a toggled plugin cannot be re-provided
    // and read back with a stale enabled flag.
    let byName = null;
    for (const mode of (reserved ? ['claim'] : ['claim', 'work'])) for (let i = 0; i < 64; i++) {

      const action = v.provide.call(v.object, mode); if (!action) break;

      if (!byName) {
        byName = new Map();
        for (const plugin of v.report.call(v.object).plugins ?? []) {
          const key = 'V8 ' + plugin.name;
          byName.set(key, byName.has(key) ? null : plugin);
        }
      }
      const d = byName.get(action.what); if (!d) break;
      if (noTouch(d) || d.verified !== true || d.spend === 'premium' || reserved && d.spend === 'materials') break; if (S.definitions.has(d.id) || S.pending.has(d.id)) break;
      
      const p = { legacy: true, restoreEnabled: d.enabled, before: String(action.before), at: Date.now(), reason: 'waiting_server', probe: action.probe, done: action.done };
      
      S.pending.set(d.id, p); v.toggle.call(v.object, d.id, false); S.sent++;
      
      try { action.run(); } catch (e) { p.reason = 'send_error_no_retry'; p.error = String(e); }
      
    }
    
  }
__esmLocal29=legacy;

  
  // Parallel arbitration (Abigail, 2026-12-16): background claims may run
  // beside PvE combat (context/directDuringPve), but new dispatch yields to
  // timed-event holds and to whoever holds the scene lease. Pending ACK
  // observation above the gate keeps running so sent work is never starved.
/* ---- [8] Lý do giữ + tick ---- */
  function holdReason() {
    const eventHold = W.KVPV_EVENT_PRIORITY?.hold?.();
    if (eventHold) return 'event_priority_' + (eventHold.mode || 'auto') + '_' + String(eventHold.key || 'scheduled');
    const boat = (W.KVPV_DRAGON_BOAT_AUTO?.statusLite?.()??W.KVPV_DRAGON_BOAT_AUTO?.status?.());
    if (boat?.withinHours === true && boat?.phase !== 'done') return 'event_priority_dragon_boat';
    const leaseGate = W.KVPV_BOT_MANAGER?.canRun?.('01-parallel-actions.js', 'scene');
    if (leaseGate && leaseGate.ok === false) return leaseGate.reason;
    const uiGate = W.KVPV_BOT_MANAGER?.canRun?.('01-parallel-actions.js', 'ui');
    if (uiGate && uiGate.ok === false) return uiGate.reason;
    return '';
  }

  function tick() {
    // Panel protection runs even while parallel dispatch is held/disabled;
    // it only extends the user-UI window, never dispatches anything.
    panelLockTick();
    if (!S.enabled || S.busy) return; S.busy = true; directFrame = quickFrame = activityFrame = undefined; try {

      if (!owned()) { stop(); return; }
      wrapV8(__getKVPV16()); wrapUpgrades(__getKVPV14());
      
      if (!S.v8) { S.reason = 'waiting_core'; return; }
      
      if (!S.taken) { if (S.upgrades?.busy.call(S.upgrades.object)) { S.reason = 'finishing_previous_shared_request'; return; } S.taken = true; }
      
      // One reserve snapshot for the whole tick (config, dispatch, legacy,
      // run/reason below all read the same value).
      const reserved = reserve();
      const u = __getKVPV14()?.config;

      if (u && !reserved) {
        u.checkMs = 1000; u.backgroundGapMs = 1000; u.noActivityNearEvents = false;

        if (u.maxRequestsPerHour) for (const k of Object.keys(u.maxRequestsPerHour)) u.maxRequestsPerHour[k] = 3600;
      }

      const resources = __getKVPV1()?.config; if (resources && !reserved) resources.minBetweenMs = 0;
      
      observe();

      const hold = holdReason();
      if (hold) { S.reason = hold; return; }
      if (Date.now() < Number(W.__KVPV_USER_UI_UNTIL || 0)) { S.reason = 'user_using_ui'; return; }
      
      if (__getKVPV2()?.beforeTask?.() === true) { S.reason = 'priority_popup'; return; }
      const uiLease = W.KVPV_BOT_MANAGER?.acquire?.('ui', '01-parallel-actions.js', 2500);
      if (uiLease && uiLease.ok === false) { S.reason = uiLease.reason; return; }
      
      if (S.v8.object.config?.enabled !== false && S.v8.object.config?.autoExecuteVerified !== false) {

        // Priority is 0..3 (red-dot 2 + claim 1): one bucketing pass keeps
        // the old stable-sort order without recomputing priority per compare.
        const activeRedIds = new Set(__getKVPV10()?.activeIds?.() ?? []);
        const buckets = [[], [], [], []];
        for (const d of S.definitions.values())
          buckets[(d.redIds?.some(id => activeRedIds.has(id)) ? 2 : 0) + (d.kind === 'claim' ? 1 : 0)].push(d);
        for (let rank = 3; rank >= 0; rank--)
          for (const d of buckets[rank]) try { dispatch(d, reserved); } catch (e) { S.lastError = String(e); }

        try { legacy(reserved); } catch (e) { if (e instanceof RangeError || /Maximum call stack/.test(String(e))) { S.legacyBlocked = true; S.lastError = 'Legacy provider recursion isolated'; } else throw e; }

      }
      
      // The legacy core retains native providers and per-request ACK. Poll promptly
      
      // instead of its old 2s/4s timers. Per-function busy flags still prevent spam.
      
      if (S.legacyBlocked && S.v8.object.provide !== S.v8.isolatedProvide) { S.v8.isolatedProvide ??= __captureESMFunction((__esmLocal35=(() => null)),"isolatedProvide"); S.v8.object.provide = S.v8.isolatedProvide; }
      
      if (!reserved) { __getKVPV14()?.run?.(); __getKVPV1()?.tick?.(); }
      S.reason = reserved ? 'materials_reserved_for_so_tai' : 'independent_functions';
      
    } catch (e) { S.lastError = String(e?.stack ?? e); S.reason = 'error'; } finally { S.busy = false; }
  }
__esmLocal31=tick;

  
/* ---- [9] stop / start ---- */
  function stop(reason) {
    // A stop observed while owned and not halted is the manual/profile-off
    // proof remainingWork() needs; reload and actor-mismatch stops do not
    // count (mismatch also fails owned()).
    if (reason !== 'reload' && owned() && !W.__KVPV_UNIVERSAL_HALTED) S.manualOffAt = Date.now();
    S.enabled = false; if (S.timer !== null) (__getKVPV15()?.timers?.clearInterval ?? W.clearInterval)(S.timer); S.timer = null;
    // Restore what tick() mutated: captured definitions go back to the legacy
    // queue with their enabled flag, pending ACKs are dropped, taken clears
    // so a later start() re-arbitrates instead of assuming ownership.
    try{for(const d of S.definitions.values())S.v8?.toggle?.call(S.v8.object,d.id,d.enabled===true);}catch(_){}
    S.pending.clear(); S.taken=false; S.reason='stopped';
    S.panelLock.lockedIds=[]; S.panelLock.since=0; delete W.__KVPV_PANEL_LOCK_UNTIL; delete W.__KVPV_PANEL_LOCK_IDS;
    for (const undo of S.hooks.reverse()) undo(); S.hooks = [];
  }
__esmLocal36=stop;

  
  function start() {
    S.manualOffAt = 0;
    if (S.enabled && S.timer !== null) return true;
    S.enabled = true; S.reason = 'parallel_actions_on';
    if (S.timer === null) S.timer = (__getKVPV15()?.timers?.setInterval ?? W.setInterval)(tick, 1000);
    tick();
    return true;
  }
__esmLocal37=start;

  
  // KVPV_V8/KVPV_UPGRADES have no provider module (see 05-event-manager):
  // tick() sat in waiting_core forever and registrants (28/31/34/38) could
  // never register. Publish a minimal registry so captured definitions
  // dispatch here; provide() stays null so there is no legacy second
  // sender and no-touch definitions remain inert. A real provider
  // installed later replaces it through watchGlobal.
  if (!W.KVPV_V8?.register || !W.KVPV_V8?.toggle) {
    const registry = new Map();
    W.KVPV_V8 = {
      __kvpvParallelFallback: true,
      config: {enabled: true, autoExecuteVerified: true},
      register(d) {
        if (!d?.id) throw Error('module id required');
        if (registry.has(d.id)) throw Error('Trung module ID ' + d.id);
        registry.set(d.id, {...d});
        return true;
      },
      toggle(id, on) { const d = registry.get(id); if (!d) return false; d.enabled = !!on; return d.enabled; },
      provide: () => null,
      report: () => ({plugins: [...registry.values()].map(d => ({
        id: d.id, name: d.name, enabled: d.enabled === true, verified: d.verified === true,
        spend: d.spend, kind: d.kind, redIds: d.redIds ?? []}))}),
    };
  }
  // Deliberately no KVPV_UPGRADES fallback: 05-event-manager treats
  // V8+UPGRADES presence as the legacy queue returning and would revive
  // its legacy IIFEs on re-init. Parallel runs without upgrades instead.
  watchGlobal('KVPV_V8', wrapV8); watchGlobal('KVPV_UPGRADES', wrapUpgrades);
  
  // Cheap quest-first leaf (Abigail, 2026-12-17): maintained definitions/
  // pending/retry state only, no status() and no V8 report() rescan.
  // Probe results are cached 1s (the dispatch cadence) so repeated gate
  // reads do not re-probe every definition. Slice contract: {source,
  // actor,at,ttlMs,enabled,manualOff,quality,unknownReason,items:[{id,
  // label,state,reason,nextAt,owner}]}; manualOff=true only when stop()
  // was observed while owned and not halted, null = disabled unproven.
  // Probe not-ready is deferred with a recheck nextAt when the probe
  // reports a known idle reason, unknown when it errors or reports
  // missing model/RPC/data — never done, since the definition may become
  // ready later. Legacy V8 queue actions are not enumerated (provide()
  // would consume them); only captured definitions and pending (including
  // legacy pending) are reported, and a blocked legacy provider is
  // surfaced as unknown instead of a false clear.
  const rwProbeCache = new Map();
/* ---- [10] remainingWork + KVPV_PARALLEL_ACTIONS ---- */
  function rwNextRetryDay(now) {
    const shifted = now + 7 * 3600000;
    return Math.floor(shifted / 86400000) * 86400000 + 86400000 - 7 * 3600000;
  }
  function remainingWork() {
    const now = Date.now();
    const gateReason = W.__KVPV_UNIVERSAL_HALTED ? 'universal_halted' : !owned() ? 'actor_not_owned' : null;
    const manualOff = S.enabled ? false : !gateReason && S.manualOffAt > 0 ? true : null;
    const item = (id, label, state, reason, nextAt = null) =>
      ({ id: String(id), label: String(label || id), state, reason, nextAt, owner: 'parallel' });
    const base = { source: 'parallel', actor, at: now, ttlMs: 5000, enabled: S.enabled, manualOff };
    if (gateReason) return {
      ...base, quality: 'unknown', unknownReason: gateReason,
      items: [item('parallel', 'Hành động song song', 'unknown', gateReason)]
    };
    const items = [], seen = new Set(), retryFresh = S.retryDay === dayKey(now); let reserved;
    for (const d of S.definitions.values()) {
      if (items.length >= 256) {
        items.push(item('parallel_truncated', 'Hành động song song (còn nữa)', 'unknown', 'parallel_items_truncated'));
        break;
      }
      seen.add(d.id);
      const label = d.name || d.id;
      if (noTouch(d)) { items.push(item(d.id, label, 'excluded', 'no_touch')); continue; }
      const pending = S.pending.get(d.id);
      if (pending) { items.push(item(d.id, label, 'actionable', pending.reason || 'waiting_server')); continue; }
      if (d.enabled !== true) { items.push(item(d.id, label, 'excluded', 'definition_disabled')); continue; }
      if (manualOff === true) { items.push(item(d.id, label, 'excluded', 'manual_off')); continue; }
      if (!S.enabled) { items.push(item(d.id, label, 'unknown', 'parallel_disabled_unproven')); continue; }
      if (d.verified !== true) { items.push(item(d.id, label, 'unknown', 'unverified_definition')); continue; }
      if (d.spend === 'premium') { items.push(item(d.id, label, 'excluded', 'spend_premium')); continue; }
      if (!CAPTURE_SPEND.has(d.spend)) { items.push(item(d.id, label, 'unknown', 'spend_unclassified')); continue; }
      if (d.kind !== 'claim' && d.kind !== 'work') { items.push(item(d.id, label, 'unknown', 'definition_kind_unclassified')); continue; }
      if (retryFresh && (S.retryCounts.get(d.id) || 0) >= 3) {
        items.push(item(d.id, label, 'deferred', 'retry_cap', rwNextRetryDay(now))); continue;
      }
      if (typeof d.probe !== 'function') { items.push(item(d.id, label, 'unknown', 'probe_unavailable')); continue; }
      let cached = rwProbeCache.get(d.id);
      if (!cached || cached.probe !== d.probe || now - cached.at >= 1000) {
        try { cached = { at: now, probe: d.probe, state: d.probe(), error: null }; }
        catch (e) { cached = { at: now, probe: d.probe, state: null, error: String(e?.message || e) }; }
        if (rwProbeCache.size > 256) rwProbeCache.clear();
        rwProbeCache.set(d.id, cached);
      }
      if (cached.error) { items.push(item(d.id, label, 'unknown', 'probe_error')); continue; }
      const state = cached.state;
      if (!state || typeof state !== 'object' || typeof state.ready !== 'boolean') {
        items.push(item(d.id, label, 'unknown', 'probe_state_unclassified')); continue;
      }
      if (state.ready === true) {
        if (state.signature == null) items.push(item(d.id, label, 'unknown', 'probe_ready_without_signature'));
        else if (d.spend === 'materials' && (reserved ??= reserve())) items.push(item(d.id, label, 'deferred', 'materials_reserved', now + 60000));
        else items.push(item(d.id, label, 'actionable', 'probe_ready'));
        continue;
      }
      const signature = typeof state.signature === 'string' && RW_SIGNATURE.test(state.signature)
        ? state.signature : '';
      const reason = String(state.reason || signature || 'probe_not_ready').slice(0, 80);
      if (RW_UNKNOWN.test(reason))
        items.push(item(d.id, label, 'unknown', reason));
      else items.push(item(d.id, label, 'deferred',
        reason === 'probe_not_ready' ? reason : 'probe_not_ready:' + reason,
        Number(state.nextAt) > now ? Number(state.nextAt) : now + 60000));
    }
    for (const [id, pending] of S.pending)
      if (!seen.has(id)) items.push(item(id, id, 'actionable', pending.reason || 'waiting_server'));
    let quality = 'ok', unknownReason = null;
    if (!S.enabled && manualOff !== true) { quality = 'unknown'; unknownReason = 'parallel_disabled_unproven'; }
    else if (S.enabled && !S.v8) { quality = 'unknown'; unknownReason = 'parallel_waiting_core'; }
    else if (S.legacyBlocked)
      items.push(item('parallel_legacy', 'Hàng đợi legacy', 'unknown', 'legacy_provider_blocked'));
    if (!items.length) items.push(quality !== 'ok'
      ? item('parallel', 'Hành động song song', 'unknown', unknownReason)
      : manualOff === true
        ? item('parallel', 'Hành động song song', 'excluded', 'manual_off')
        : item('parallel', 'Hành động song song', 'done', 'no_parallel_definitions'));
    return { ...base, quality, unknownReason, items };
  }

  W.KVPV_PARALLEL_ACTIONS = Object.freeze({
    start, stop, sync: tick, canDirectDuringPve, remainingWork, legacyBusy: __captureESMFunction((__esmLocal38=(() => S.upgrades ? S.upgrades.busy.call(S.upgrades.object) : false)),"legacyBusy"), get independent() {
__esmLocal39=__captureESMMethod(this,"independent","get");
 return S.enabled && S.taken; },
    
    status: __captureESMFunction((__esmLocal40=(() => ({
      enabled: S.enabled, actor, sharedQueue: false, pollMs: 1000, reason: S.reason, sent: S.sent, confirmed: S.confirmed,
      
      redDots: __getKVPV11()?.status?.().redDots ?? [],
      
      pending: [...S.pending].map(__captureESMFunction((__esmLocal41=(([id, p]) => ({ id, at: p.at, reason: p.reason, error: p.error ?? '' }))),"")), lastError: S.lastError, allowKNB: false,
      panelLock: { lockedIds: [...S.panelLock.lockedIds], since: S.panelLock.since || null,
        capMs: PANEL_LOCK_CAP_MS, graceMs: PANEL_LOCK_GRACE_MS,
        until: Number(W.__KVPV_PANEL_LOCK_UNTIL || 0) || null }
    }))),"status"),
    
    _handoff: __captureESMFunction((__esmLocal42=(() => ({ actor, taken: S.taken, definitions: [...S.definitions], pending: [...S.pending], sent: S.sent, confirmed: S.confirmed }))),"_handoff")
  });
  
})),""))();


}
export {getKVPV_PARALLEL_ACTIONS} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_PARALLEL_ACTIONS(){return globalThis.KVPV_PARALLEL_ACTIONS;},
});