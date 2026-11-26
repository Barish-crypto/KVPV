/* ===== KVPV SRC =====
 * Tự đưa nhân vật vào thế đánh Thiên Quan.
 * Cấu hình skill gom về kiểu Phù Văn: scan 1 ms, animation basic 99, interleaved theo scope, burst tắt.
 * Vẫn giữ cổng desktop control và KVPV_TQ_POSITION_ONLY: đứng 306 (TQ), heal=false.
 * Bộ theo dõi map quyết định lúc thật sự start. Không tự bịa đường vào ải.
 */
import {getKVPV_MODE as __getKVPV2,getKVPV_TH300 as __getKVPV3,getKVPV_V1 as __getKVPV9} from '../api.mjs';
import {TU_VUOT_WAVE_GATE,tuVuotWaveReady} from './03-daily-core.mjs';
export function call_KVPV_TQ_AUTO_CONTROL_start(...args){const target=globalThis["KVPV_TQ_AUTO_CONTROL"];const fn=globalThis["KVPV_TQ_AUTO_CONTROL"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_TQ_AUTO_CONTROL.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_AUTO_CONTROL_stop(...args){const target=globalThis["KVPV_TQ_AUTO_CONTROL"];const fn=globalThis["KVPV_TQ_AUTO_CONTROL"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_TQ_AUTO_CONTROL.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_TQ_AUTO_CONTROL_status(...args){const target=globalThis["KVPV_TQ_AUTO_CONTROL"];const fn=globalThis["KVPV_TQ_AUTO_CONTROL"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_TQ_AUTO_CONTROL.status is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
let __esmLocal0;
export {__esmLocal0 as local_anonymous_5_1_0};
export function initialize(){
/* Tian Quan automation is installed only through the local desktop control. */
(__captureESMFunction((__esmLocal0=(() => {
  const W=window;
  const STAGE_KIND='THIEN'+'_QUAN';
  // Shared scope-aware goal. Thiên Quan stands off at 306; Linh Lung / Phù Văn
  // use 307; the explicit melee opt-in still collapses everything to 240.
  // Delegate to the single source in 00-far-scope so all controllers agree.
  // When no scope is live yet, this TQ-only module falls back to its own kind
  // so KVPV_TQ_POSITION_ONLY/interleaved are deterministically 306.
  function farStandoffGoal(kind){
    const scopeKind=String(kind??W.KVPV_FAR_SCOPE?.status?.()?.kind??STAGE_KIND);
    if(W.__KVPV_FAR_STANDOFF_OFF===true)return 240;
    return Number(W.KVPV_FAR_STANDOFF?.goalFor?.(scopeKind)??
      (scopeKind===STAGE_KIND?306:307));
  }
  W.KVPV_TQ_SINGLE_STRONGEST_TH=false;
  W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:false,distance:farStandoffGoal(),heal:false});
  let requested=false;
  const autoVuot={pressed:0,entries:0,lastAt:0,lastReason:'idle',ware:null,ready:false,nativeAuto:false};
  function stageWave(){
    const m=W._Ba?._Co?._Mo?.ins;
    if(!m)return {m:null,wave:NaN,needed:NaN};
    let cfg=null;
    try{cfg=W._ft?._h$?.ins?.getCfgByLv?.(m.curLv);}catch(_){}
    return {m,wave:Number(m.curWare),needed:Number(cfg?.[2])};
  }
  // TQ entry is the same verified native stage-auto flag used by Daily. The
  // old tick only worked after the actor was already inside Thiên Quan, so a
  // tab that had never entered the map waited forever. From the common scene,
  // press it here with the same 3-wave gate, event/manual locks and stage
  // lease arbitration before touching m.auto.
  function enterFromCommon(scope){
    if(String(scope?.kind??'')!=='OUTSIDE'||scope?.inside===true)return false;
    const {m,wave,needed}=stageWave();
    if(!m){autoVuot.lastReason='no_stage_model';return false;}
    autoVuot.ware=Number.isFinite(wave)?wave:null;
    autoVuot.nativeAuto=m.auto===true;
    if(autoVuot.nativeAuto){autoVuot.lastReason='native_auto_on';return false;}
    if(W.KVPV_DAILY?.tuVuotCanRun?.()===false){autoVuot.lastReason='daily_tu_vuot_disabled';return false;}
    if(W.KVPV_EVENT_PRIORITY?.hold?.()){autoVuot.lastReason='event_hold';return false;}
    if(W.KVPV_ENTRY_POLICY?.manual===true){autoVuot.lastReason='manual_entry_policy';return false;}
    if(W._Ba?._rJ?._O$?.ins?.isDead===true||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){
      autoVuot.lastReason='waiting_user_or_revive';return false;
    }
    autoVuot.ready=tuVuotWaveReady(wave,needed);
    if(!autoVuot.ready){autoVuot.lastReason='waiting_3_waves';return false;}
    const scene=W.KVPV?.core?.scene;
    if(scene?.can?.('stage')===false){autoVuot.lastReason='scene_busy';return false;}
    if(scene?.acquire?.('stage','tq-auto-entry')===false){autoVuot.lastReason='scene_lease_denied';return false;}
    try{m.auto=true;}
    catch(error){scene?.release?.('stage');autoVuot.lastReason='native_write_error';return false;}
    autoVuot.entries++;autoVuot.lastAt=Date.now();autoVuot.nativeAuto=true;
    autoVuot.lastReason='entry_pressed';return true;
  }
  function autoVuotTick(){
    autoVuot.lastReason='idle';autoVuot.ready=false;
    if(!requested||W.__KVPV_UNIVERSAL_HALTED===true){autoVuot.lastReason='tq_not_requested';return;}
    const scope=W.KVPV_FAR_SCOPE?.status?.();
    if(scope?.inside!==true){
      if(enterFromCommon(scope))return;
      if(autoVuot.lastReason==='idle')autoVuot.lastReason='not_tian_quan';return;
    }
    if(scope?.kind!==STAGE_KIND){autoVuot.lastReason='not_tian_quan';return;}
    const {m,wave,needed}=stageWave();
    if(!m){autoVuot.lastReason='no_stage_model';return;}
    autoVuot.ware=Number.isFinite(wave)?wave:null;
    autoVuot.nativeAuto=m.auto===true;
    if(autoVuot.nativeAuto){autoVuot.lastReason='native_auto_on';return;}
    autoVuot.ready=tuVuotWaveReady(wave,needed);
    if(!autoVuot.ready){autoVuot.lastReason='waiting_3_waves';return;}
    if(W.KVPV_EVENT_PRIORITY?.hold?.()){autoVuot.lastReason='event_hold';return;}
    const scene=W.KVPV?.core?.scene;
    if(scene?.can?.('stage')===false){autoVuot.lastReason='scene_busy';return;}
    if(scene?.acquire?.('stage','tq-auto-vuot')===false){autoVuot.lastReason='scene_lease_denied';return;}
    try{m.auto=true;}
    catch(error){scene?.release?.('stage');autoVuot.lastReason='native_write_error';return;}
    autoVuot.pressed++;autoVuot.lastAt=Date.now();autoVuot.nativeAuto=true;
    autoVuot.lastReason='pressed';
  }
  const control=Object.freeze({
    start(){
      requested=true;
      W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:true,distance:farStandoffGoal(),heal:false});
      try{
      const th=__getKVPV3();
      const profile=th?.setTianQuanFiveBasics?.(true,0);
      if(profile?.available===false||profile?.enabled===false)throw Error('Thiên Quan full basic profile unavailable');
      th?.setTianQuanMpackExtras?.(true);
      // Trừ Tiên accepts only catalog basics; forcing Tuyệt Học there makes
      // the server reject casts. Keep the rest of the far-map profile intact.
      if(String(W.KVPV_FAR_SCOPE?.status?.()?.kind??'')==='TRU_TIEN'){
        th?.setTuyetHocPriority?.(false);
        th?.setTianQuanTuyetHoc?.(false);
      }else{
        th?.setTianQuanTuyetHoc?.(true);
        th?.setTuyetHocPriority?.(true,1);
      }
      th?.setTianQuanTuyetHocVisualSpeed?.(1);
      th?.setTianQuanBasicVisualSpeed?.(1);
      th?.setBasicAnimationSpeed?.(1);
      th?.setScanInterval?.(1);
      th?.setInterleaved?.(true,farStandoffGoal());
      th?.setBurst?.(false);
        __getKVPV2().armTianQuan();
        autoVuotTick();
      }catch(e){__getKVPV9()?.diagnostics?.record?.(e);console?.warn?.('[KVPV V1] Auto Thiên Quan:',String(e));throw e;}
    },
    stop(){
      requested=false;autoVuot.ready=false;autoVuot.lastReason='tq_not_requested';
      W.KVPV_TQ_POSITION_ONLY=Object.freeze({enabled:false,distance:farStandoffGoal(),heal:false});
      const mode=__getKVPV2();
      if(typeof mode?.stop!=='function')throw Error('KVPV_MODE.stop is unavailable');
      return mode.stop('desktop_control_disabled');
    },
    status(){
      return {requested,goal:farStandoffGoal(),waveGate:TU_VUOT_WAVE_GATE,
        ware:autoVuot.ware,ready:autoVuot.ready,nativeAuto:autoVuot.nativeAuto,
        presses:autoVuot.pressed,entries:autoVuot.entries,lastPressAt:autoVuot.lastAt,
        reason:autoVuot.lastReason};
    }
  });
  // KVPV_MODE.stop() clears the 250 ms map watcher (scopedMode + mapTimer).
  // syncMap() calls it on a session/actor change, a map/floor change, death and
  // scheduled-event yields. The desktop profile still marks this module as ON,
  // so nothing else calls start() again and all three far rings stay idle.
  // Re-arm those internal stops; an explicit user/control stop must stay off.
  const REARM_SCOPES=Object.freeze([STAGE_KIND,'LINH'+'_LUNG','PHU'+'_VAN']);
  const REARM_STOP=[
    /^yield_to_scheduled_event_/,
    /^Actor\/session changed$/,
    /^Đổi phạm vi\/map\/tầng$/,
    /^Chết: chờ hồi sinh/
  ];
  const MANUAL_STOP=/^(?:desktop_control_disabled|Người dùng dừng combat mode|Tru Tien:)/;
  const REARM_COOLDOWN_MS=2000;
  // Shared with 72-desktop-control.mjs (modeNeedsRestart): one internal STOP
  // must re-arm the far ring once, not once per timer. Both writers use this
  // single stamp; a manual stop is still blocked by MANUAL_STOP below.
  const lastRearmAt=()=>Number(W.__KVPV_FAR_MODE_REARM_AT||0);
  function internalStop(detail){
    const text=String(detail??'');
    if(MANUAL_STOP.test(text))return false;
    return REARM_STOP.some(pattern=>pattern.test(text));
  }
  function rearmAfterInternalStop(){
    try{
      if(!requested||W.__KVPV_UNIVERSAL_HALTED)return;
      if(Date.now()-lastRearmAt()<REARM_COOLDOWN_MS)return;
      const scope=W.KVPV_FAR_SCOPE?.status?.();
      if(!REARM_SCOPES.includes(String(scope?.kind??''))||scope?.inside!==true)return;
      const actor=String(W._Ba?._rJ?._O$?.ins?.actorId??'');
      if(!actor||actor!==String(W.__KVPV_OWN_ACTOR_ID??''))return;
      if(W._Ba?._rJ?._O$?.ins?.isDead===true||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return;
      const mode=__getKVPV2()?.status?.(false);
      if(!mode||String(mode.mode??'OFF')!=='OFF'||mode.pendingTianQuanMode||mode.autoMaintain)return;
      if(mode.actorValid===false)return;
      const history=Array.isArray(mode.history)?mode.history:[];
      const lastStop=[...history].reverse().find(entry=>entry?.event==='STOP');
      if(!internalStop(lastStop?.detail))return;
      if(W.KVPV_EVENT_PRIORITY?.hold?.())return;
      W.__KVPV_FAR_MODE_REARM_AT=Date.now();
      control.start();
    }catch(e){__getKVPV9()?.diagnostics?.record?.(e);}
  }
  const schedule=W.KVPV_V1?.timers?.setInterval??W.setInterval;
  if(typeof schedule==='function')schedule(()=>{rearmAfterInternalStop();autoVuotTick();},1000);
  W.KVPV_TQ_AUTO_CONTROL=control;
})),""))();

}
export {getKVPV_TQ_AUTO_CONTROL,getKVPV_TQ_POSITION_ONLY} from '../api.mjs';
export {getKVPV_TQ_SINGLE_STRONGEST_TH} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TQ_AUTO_CONTROL(){return globalThis.KVPV_TQ_AUTO_CONTROL;},
  get KVPV_TQ_POSITION_ONLY(){return globalThis.KVPV_TQ_POSITION_ONLY;},
  get KVPV_TQ_SINGLE_STRONGEST_TH(){return globalThis.KVPV_TQ_SINGLE_STRONGEST_TH;},
});