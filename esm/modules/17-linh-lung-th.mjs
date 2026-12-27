/* ===== KVPV SRC =====
 * Cửa điều khiển Linh Lung Tháp. KVPV_LINHLUNG_TH.
 * start(options) bắt buộc có KVPV_LINHLUNG922, gọi armTianQuan() rồi tower.start(options). Thiếu bộ vượt thì ném "Thiếu bộ vượt Linh Lung Tháp".
 * stop() tắt cờ, dừng KVPV_LINHLUNG922 và syncMap.
 * status báo scope, tower và Skill Package. Không có chế độ chờ hồi máu.
 * Khối thứ hai, nếu Skill Package đã có, bật tuyệt học, animation giữ mặc định 1, scan 1, interleaved 310.
 * Hai chỗ khác có thể gọi start khi daily đang rảnh trên map thường: 29-quest-goals.js khi nhiệm vụ chính là tầng Linh Lung, và 33-progress-planner.js khi thiếu nguyên liệu Pháp Bảo.
 * Policy (Abigail, 2026-12-17): 17 ON only arms combat while already inside Linh Lung;
 * auto-entry (replay/challenge/revisit) goes only through the 04 power gate
 * (power >= cfg[floor][6] recommended) with a logged linh_lung_power_gate reason when blocked.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + lưu cờ tắt (offStore)
 *   2. Cổng vào (questFirstGate, liveMonsters, finishingFloor, entryGate)
 *   3. Hẹn giờ + hook focus (armTimer, armFocusHook, focusOff)
 *   4. applyProfile + KVPV_LINHLUNG_TH
 *   5. Tự bật lại (autoArmBlock, autoArmGate, autoArm) + api
 */
import {getKVPV_FAR_SCOPE as __getKVPV0,getKVPV_LINHLUNG922 as __getKVPV1,getKVPV_MODE as __getKVPV3,getKVPV_SKILL_PACKAGE_PLAYER as __getKVPV4,getKVPV_V1 as __getKVPV5} from '../api.mjs';
export function call_KVPV_LINHLUNG_TH_start(...args){const target=globalThis["KVPV_LINHLUNG_TH"];const fn=globalThis["KVPV_LINHLUNG_TH"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_LINHLUNG_TH.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LINHLUNG_TH_stop(...args){const target=globalThis["KVPV_LINHLUNG_TH"];const fn=globalThis["KVPV_LINHLUNG_TH"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_LINHLUNG_TH.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LINHLUNG_TH_status(...args){const target=globalThis["KVPV_LINHLUNG_TH"];const fn=globalThis["KVPV_LINHLUNG_TH"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_LINHLUNG_TH.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_6_1_0};
export {__esmLocal1 as local_get_enabled_1};
export {__esmLocal2 as local_start_2};
export {__esmLocal3 as local_stop_3};
export {__esmLocal4 as local_status_4};
export {__esmLocal5 as local_anonymous_32_1_5};
/* ---- [1] Khởi tạo + lưu cờ tắt (offStore) ---- */
export function initialize(){
  const old=globalThis.KVPV_LINHLUNG_TH;try{old?.stop?.(true);}catch(e){try{globalThis.KVPV_INIT_ERRORS['17-linh-lung-th.js:oldStop']=String(e?.message??e);}catch(_){}}





(__captureESMFunction((__esmLocal0=(() => {

  const W=window,OFF_KEY='kvpv.linhlung.off.';
  // Persisted manual-stop latch: off only when explicitly stopped ('1').
  // Default is enabled so autoArm / quest-goals / progress-planner can run.
  function offStore(){return OFF_KEY+String(W.__KVPV_OWN_ACTOR_ID||'');}
  function readOff(){try{return W.localStorage?.getItem?.(offStore())==='1';}catch(_){return false;}}
  function writeOff(on){try{W.localStorage?.setItem?.(offStore(),on?'1':'0');}catch(_){}}
  let enabled=false,manualStopped=readOff(),lastAutoAt=0,lastAutoScope='',focusPaused=false,lastAutoBlocked='',timer=null,focusHook=null;
  // Quest-first: start() may install (timer/hook/module ON) but must not
  // start the tower (entry/replay/challenge/next floor) while quest/task/
  // daily/free red/mail is unfinished. Already inside with a live target:
  // arm combat only to finish the current floor, never restart the tower.
  let questFirstDeferred=false,questFirstReason='',questFirstLogAt=0,questFirstWanted=false;
  // Manual-only (Abigail, 2026-12-21): Linh Lung chỉ bật khi bấm nút
  // overlay (phiên manualFar ở 43). Mọi đường tự động (autoArm trong map,
  // quest-goals, progress-planner, map radar) gọi start() đều bị từ chối.
  function manualSession(){
    try{return W.KVPV_CONTEXT_BRAIN?.manualFarStatus?.()?.kinds?.includes('LINH'+'_LUNG');}
    catch(_){return false;}
  }
/* ---- [2] Cổng vào (questFirstGate, liveMonsters, finishingFloor, entryGate) ---- */
  function questFirstGate(){
    let g=null;try{g=W.KVPV_CONTEXT_BRAIN?.farRingGate?.({kind:'LINH'+'_LUNG'});}catch(_){g=null;}
        questFirstDeferred=false;questFirstReason='';
    return {allow:true,decision:'clear',reason:String(g?.reason||'quest_first_clear')};
  }
  function liveMonsters(){
    const mo=W._Ba?._$a?._yo?.ins?.monsters;
    return mo?(Array.isArray(mo)?mo.length:Object.keys(mo).length):0;
  }
  function finishingFloor(){
    const scope=W.KVPV_FAR_SCOPE?.status?.();
    return String(scope?.kind??'')==='LINH'+'_LUNG'&&scope?.inside===true&&liveMonsters()>0;
  }
  const schedule=__getKVPV5()?.timers?.setInterval??W.setInterval;
  const clearSchedule=__getKVPV5()?.timers?.clearInterval??W.clearInterval;
/* ---- [3] Hẹn giờ + hook focus (armTimer, armFocusHook, focusOff) ---- */
  function armTimer(){if(timer!=null||typeof schedule!=='function')return;timer=schedule(()=>{autoArm();
    if(questFirstWanted&&!manualStopped&&questFirstGate().allow){
      questFirstWanted=false;
      try{W.KVPV_LINHLUNG_TH.start();}catch(e){lastAutoBlocked='start_error';}
    }},250);}
  function stopTimer(){if(timer==null)return;try{clearSchedule?.(timer);}finally{timer=null;}}
  function armFocusHook(){
    if(focusHook!=null)return;
    const hooks=Array.isArray(W.__KVPV_TQ_FOCUS_ON_HOOKS)?W.__KVPV_TQ_FOCUS_ON_HOOKS:(W.__KVPV_TQ_FOCUS_ON_HOOKS=[]);
    focusHook=()=>{
      if(focusOff())return;
      if(focusPaused){focusPaused=false;enabled=true;}
      // Focus off used to skip the one-shot profile block entirely. Reapply the
      // verified 310 interleaved profile when Linh Lung becomes available again.
      applyProfile();
    };
    focusHook.__kvpvLinhLung=true;for(let i=hooks.length-1;i>=0;i--)if(hooks[i]?.__kvpvLinhLung)hooks.splice(i,1);if(hooks.indexOf(focusHook)<0)hooks.push(focusHook); // lane11 r19
  }
  function stopFocusHook(){
    if(focusHook==null)return;
    const hooks=Array.isArray(W.__KVPV_TQ_FOCUS_ON_HOOKS)?W.__KVPV_TQ_FOCUS_ON_HOOKS:[];
    const index=hooks.indexOf(focusHook);
    if(index>=0)hooks.splice(index,1);
    focusHook=null;
  }
  function focusOff(){return W.KVPV_TQ_FOCUS?.blocks?.('LINH'+'_LUNG')===true;}
  function farStandoffGoal(){
    return Number(W.KVPV_FAR_STANDOFF?.goalFor?.('LINH'+'_LUNG')??(W.__KVPV_FAR_STANDOFF_OFF===true?240:310));
  }
/* ---- [4] applyProfile + KVPV_LINHLUNG_TH ---- */
  function applyProfile(){
    if(focusOff()||!__getKVPV4())return true;
    if(!questFirstGate().allow&&!finishingFloor())return true;
    const scope=W.KVPV_FAR_SCOPE?.status?.();
    if(scope?.inside!==true||String(scope?.kind??'')!=='LINH'+'_LUNG')return true;
    if(!manualSession())return true; // manual-only: không arm profile khi chưa bấm overlay
    const applied=W.KVPV_SKILL_PACKAGE?.applyToScope?.('LINH'+'_LUNG',farStandoffGoal());
    return applied?.applied!==false;
  }
  W.__KVPV_LINHLUNG_APPLY_PROFILE=applyProfile;
  function entryGate(){
    const t=(__getKVPV1()?.statusLite?.()??__getKVPV1()?.status?.(false)),g=t?.powerGate||null;
    return {power:t?.power??g?.power??null,recommended:t?.replayRecommended??g?.recommended??null,
      ratio:t?.ratio??g?.ratio??null,
      entryDecision:t?.entryDecision??(g?.blocked?'blocked_power_gate':'unknown'),
      reason:t?.entryReason??g?.reason??lastAutoBlocked??''};
  }

  W.KVPV_LINHLUNG_TH=Object.freeze({

    get enabled(){
__esmLocal1=__captureESMMethod(this,"enabled","get");
return enabled;},

    start(options={}){
__esmLocal2=__captureESMMethod(this,"start","init");
if(!manualSession()&&options?.manualOverlay!==true){
        enabled=false;questFirstWanted=false;
        lastAutoBlocked='manual_overlay_required';
        return W.KVPV_LINHLUNG_TH?.status?.();
      }
armTimer();armFocusHook();
if(focusOff()){
        if(focusPaused===false)focusPaused=enabled;
        enabled=false;
        return W.KVPV_LINHLUNG_TH?.status?.();
      }
      // Off until the user asks for it again: every auto path (autoArm, quest
      // goals, progress planner, map radar) goes through here and is refused,
      // so nothing can re-enter Linh Lung on its own.
      if(manualStopped&&options?.force!==true){lastAutoBlocked='disabled_until_requested';return W.KVPV_LINHLUNG_TH?.status?.();}
      const qf=questFirstGate();
      if(!qf.allow){
        // Install only: module stays ON, timer/hook armed, tower not started.
        enabled=true;manualStopped=false;focusPaused=false;writeOff(false);
        questFirstWanted=true;lastAutoBlocked=qf.reason;
        if(finishingFloor()){applyProfile();__getKVPV3()?.armTianQuan?.();}
        return W.KVPV_LINHLUNG_TH?.status?.();
      }
      questFirstWanted=false;
const tower=__getKVPV1();

      if(!tower?.start)throw Error('Thiếu bộ vượt Linh Lung Tháp');
      // Entry decision is logged here; the actual rqEtScene gate is in 04
      // (sendFloor/revisit). Tower still starts so reward claims/monitoring
      // run, but under-recommended power cannot auto-enter.
      const gate=entryGate();
      if(gate.entryDecision==='blocked_power_gate'){
        lastAutoBlocked='linh_lung_power_gate';
        console.warn('[KVPV LINH LUNG] linh_lung_power_gate power='+gate.power+
          ' recommended='+gate.recommended+' ratio='+(gate.ratio===null?'unknown':Number(gate.ratio).toFixed(3))+
          ' entry blocked; 17 arms combat in-map only');
      }

      enabled=true;manualStopped=false;focusPaused=false;writeOff(false);
      __getKVPV3().armTianQuan();return tower.start(options);},

    stop(teardown){
__esmLocal3=__captureESMMethod(this,"stop","init");
      stopTimer();stopFocusHook();enabled=false;manualStopped=true;questFirstWanted=false;
      // A real stop latches off across reloads; the re-init teardown must not,
      // otherwise every extension reload would silently disable the tower.
      if(teardown!==true)writeOff(true);
      const result=__getKVPV1()?.stop?.('Dừng vượt Linh Lung Tuyệt Học');__getKVPV3()?.syncMap?.();return result;},

    status(){
__esmLocal4=__captureESMMethod(this,"status","init");
const gate=entryGate();
return {enabled,manualStopped,disabled:manualStopped,offKey:offStore(),focusPaused,focusOff:focusOff(),scope:__getKVPV0()?.status?.(),tower:__getKVPV1()?.status?.(false),
      power:gate.power,recommended:gate.recommended,ratio:gate.ratio,
      entryDecision:questFirstDeferred?'blocked_quest_first':gate.entryDecision,
      questFirstDeferred,questFirstReason:questFirstReason||null,
      reason:questFirstReason||gate.reason||lastAutoBlocked,lastReason:questFirstReason||lastAutoBlocked||gate.reason,
      burst30s:(W.KVPV_COMBO_POLICY?.statusLite?.()??W.KVPV_COMBO_POLICY?.status?.())?.burst30s??null,autoArmed:lastAutoAt>0,autoArmBlocked:lastAutoBlocked,
      combat:__getKVPV4()?.status?.(false)};}

  });
  if(focusOff()){focusPaused=enabled;enabled=false;}

  // Quest goals only start this module for one specific main quest. Entering
  // Linh Lung by another route left Skill Package/HitRun disarmed while companions
  // still attacked, so the main character looked frozen. Auto-arm on map entry
  // unless the user explicitly stopped the tower.
/* ---- [5] Tự bật lại (autoArmBlock, autoArmGate, autoArm) + api ---- */
  function autoArmBlock(reason){lastAutoBlocked=reason;return reason;}
  // Force-all activation means this timer runs on every actor. It must not
  // arm Linh Lung while another task, event, manual UI or far-ring scope owns
  // the same actor; otherwise the tower caster and the task fight over the
  // native target and the actor stands on the ring with no casts.
  function autoArmGate(){
    if(!manualSession())return autoArmBlock('manual_overlay_required');
    const qf=questFirstGate();
    if(!qf.allow&&!finishingFloor())return autoArmBlock(qf.reason);
    if(focusOff())return autoArmBlock('tq_focus');
    if(manualStopped)return autoArmBlock('manual_stopped');
    if(W.KVPV_ENTRY_POLICY?.manual===true)return autoArmBlock('manual_entry_policy');
    if(W.KVPV_EVENT_PRIORITY?.hold?.())return autoArmBlock('event_hold');
    const actor=String(W.__KVPV_OWN_ACTOR_ID||'');
    if(actor&&actor!==String(W._Ba?._rJ?._O$?.ins?.actorId??''))return autoArmBlock('actor_mismatch');
    if(W.__KVPV_UNIVERSAL_HALTED===true)return autoArmBlock('halted');
    if(W._Ba?._rJ?._O$?.ins?.isDead===true)return autoArmBlock('dead');
    if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return autoArmBlock('manual_ui');
    const lease=(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.());
    const scopeNow=W.KVPV_FAR_SCOPE?.status?.();
    const fightingHere=String(scopeNow?.kind??'')==='LINH'+'_LUNG'&&scopeNow?.inside===true;
    // A daily resume lease must not block the caster that is already on this
    // map. Outside the tower the same lease still wins.
    if(!fightingHere&&(lease?.owner==='stage'||lease?.owner==='daily'||
       (lease?.owner==='combat'&&String(lease.tag??'')==='daily-trial')))return autoArmBlock('scene_lease_'+String(lease?.owner??''));
    return null;
  }
  function autoArm(){
    const scope=W.KVPV_FAR_SCOPE?.status?.(),kind=String(scope?.kind??'');
    if(kind!=='LINH'+'_LUNG'){lastAutoBlocked='outside_linh_lung';return;}
    const blocked=autoArmGate();
    if(blocked)return;
    const key=kind+'/'+String(scope?.current??'')+'/'+String(scope?.floor??'');
    if(key===lastAutoScope&&Date.now()-lastAutoAt<2000){lastAutoBlocked='same_scope';return;}
    const towerActive=(W.KVPV_LINHLUNG922?.statusLite?.()??W.KVPV_LINHLUNG922?.status?.(false))?.active===true;
    const mode=String((W.KVPV_MODE?.statusLite?.()??W.KVPV_MODE?.status?.(false))?.mode??'OFF');
    if(towerActive&&mode!=='OFF'){lastAutoBlocked='tower_active';return;}
    if(Date.now()-lastAutoAt<500){lastAutoBlocked='auto_cooldown';return;}
    lastAutoScope=key;lastAutoAt=Date.now();lastAutoBlocked='';
    try{W.KVPV_LINHLUNG_TH.start();}catch(e){lastAutoBlocked='start_error';}
  }
  armTimer();armFocusHook();autoArm();

})),""))();



(__captureESMFunction((__esmLocal5=(() => {
  // The profile setup is shared with the focus-restore hook so turning TQ
  // focus off cannot leave Linh Lung at a generic interleaved goal.
  if(window.__KVPV_LINHLUNG_APPLY_PROFILE?.()!==true&&
     window.KVPV_TQ_FOCUS?.blocks?.('LINH'+'_LUNG')!==true)
    throw Error('Linh Lung full basic profile unavailable');
})),""))();

}
export {getKVPV_LINHLUNG_TH} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_LINHLUNG_TH(){return globalThis.KVPV_LINHLUNG_TH;},
});