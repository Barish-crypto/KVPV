/* ===== KVPV SRC =====
 * Tiên Tôn theo nút gốc. KVPV_TIEN_TON_AUTO, poll thích ứng: 250ms trong cửa 19:30-19:45, tối đa 30 giây ngoài cửa và thức đúng đầu cửa.
 * Cửa phút trong ngày: windowStart 1170 tới windowEnd 1185, giờ Việt Nam, tức 19:30 đến 19:45.
 * Model _Xit._nst, rpc _Xit._hst. Đọc điểm ttiScore và trạng thái cảnh type 16.
 * Client panel 203: _U4i chỉ đảo model.atMatch (Ghép tự động), _G4i =
 * checkEnterScene(2171) && _n_i() && rpc.rqBeginMatch() (Ghép), _n_i =
 * scene type16 [2]===2 && ttiScore[3]!==0. Gọi thẳng hai native đó, không
 * phụ thuộc panel 203 đang mở (panel đóng/mở hụt từng kẹt openKey cả cửa).
 * Nhận mốc joinAwardStates[1]===1 qua rpc.getTtiJoinAward(index).
 * Sai actor thì không cài. Không mua lượt.
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_HITRUN1 as __getKVPV1,getKVPV_TIEN_TON_AUTO as __getKVPV2,getKVPV_V1 as __getKVPV3} from '../api.mjs';
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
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
export {__esmLocal0 as local_anonymous_1_1_0};
export {__esmLocal1 as local_model_1};
export {__esmLocal2 as local_rpc_2};
export {__esmLocal3 as local_manager_3};
export {__esmLocal4 as local_owned_4};
export {__esmLocal5 as local_clock_5};
export {__esmLocal6 as local_anonymous_11_85_6};
export {__esmLocal7 as local_data_7};
export {__esmLocal8 as local_note_8};
export {__esmLocal9 as local_disableAuto_9};
export {__esmLocal10 as local_tick_10};
export {__esmLocal11 as local_status_11};
export {__esmLocal12 as local_stop_12};
export {__esmLocal13 as local_start_13};
export {__esmLocal14 as local_history_14};
export {__esmLocal15 as local_anonymous_54_100_15};
export {__esmLocal16 as local__handoff_16};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
 'use strict';
 const W=window,NS=W.KVPV||(W.KVPV={}),actor=String(W.__KVPV_OWN_ACTOR_ID||'');
 const old=__getKVPV2(),carry=old?._handoff?.();old?.stop?.(true);if(NS.tienTon!==old)NS.tienTon?.stop?.();
 // No boot-time actor return: actorId may load after initialize;
 // tick() guards owned() and recovers when it resolves.
 const same=carry?.actor===actor,C={enabled:true,pollMs:250,idlePollMs:30000,windowStart:1170,windowEnd:1185};
 const S={timer:null,reason:'waiting_window',lastError:'',ownedAuto:same?carry.ownedAuto:false,openKey:same?carry.openKey:null,enableKey:same?carry.enableKey:null,queueKey:same?carry.queueKey:null,queueAt:same?carry.queueAt:0,queueAttempts:same?carry.queueAttempts:0,queueBackoffUntil:same?carry.queueBackoffUntil??0:0,claimKey:same?carry.claimKey:null,claimAt:same?carry.claimAt:0,claimAttempts:same?carry.claimAttempts:0,claimBackoff:same?carry.claimBackoff??0:0,claims:same?carry.claims:0,refreshDay:same?carry.refreshDay:null,refreshAt:same?carry.refreshAt??0:0,panelOpens:same?carry.panelOpens:0,autoEnables:same?carry.autoEnables:0,
   matchStuckKey:same?carry.matchStuckKey??null:null,matchStuckAt:same?carry.matchStuckAt??0:0,matchStuckRetries:same?carry.matchStuckRetries??0:0,matchStuckUntil:same?carry.matchStuckUntil??0:0,matchRestarts:same?carry.matchRestarts??0:0,
   history:same?carry.history.slice(-30):[],clockCache:null,clockCacheAt:0,nextDelayMs:C.idlePollMs};
 const model=__captureESMFunction((__esmLocal1=(()=>W._Ba?._Xit?._nst?.inst)),"model"),rpc=__captureESMFunction((__esmLocal2=(()=>W._Ba?._Xit?._hst?.inst)),"rpc"),manager=__captureESMFunction((__esmLocal3=(()=>W._ft?._Y4n?.ins)),"manager");
 const owned=__captureESMFunction((__esmLocal4=(()=>!W.__KVPV_UNIVERSAL_HALTED&&String(W._Ba?._rJ?._O$?.ins?.actorId??'')===actor)),"owned");
 const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
 function clock(){const now=Date.now(),sv=Number(W._Sa?.svrTime),base=Number.isFinite(sv)&&sv>1e12&&Math.abs(sv-now)<=12*3600000?sv:now;if(S.clockCache&&now-S.clockCacheAt<900)return S.clockCache;const p=Object.fromEntries(formatter.formatToParts(new Date(base)).map(__captureESMFunction((__esmLocal6=(x=>[x.type,x.value])),"")));S.clockCache={day:p.year+'-'+p.month+'-'+p.day,minute:Number(p.hour)*60+Number(p.minute)};S.clockCacheAt=now;return S.clockCache;}
 // Wake precisely at 19:30 instead of quantizing to a fixed 1s poll all day:
 // inside the 15-minute window poll fast (250ms) so match/claim ACKs and the
 // grey-to-enabled Ghép transition are seen within ~125ms on average;
 // outside, sleep up to 30s but never past the window start.
 function nextDelay(){try{const c=clock();if(c.minute>=C.windowStart&&c.minute<C.windowEnd)return C.pollMs;
   if(c.minute<C.windowStart){const mins=C.windowStart-c.minute;return mins<=1?250:Math.min(C.idlePollMs,mins*60000);}
   return C.idlePollMs;}catch(_){return C.idlePollMs;}}
 function scheduleNext(){if(!C.enabled||S.timer!==null)return;S.nextDelayMs=nextDelay();
   S.timer=(__getKVPV3()?.timers?.setTimeout??W.setTimeout)(()=>{S.timer=null;tick();scheduleNext();},S.nextDelayMs);}
__esmLocal5=clock;

 function data(){const c=clock(),m=model(),score=m?.ttiScore,event=W._Ba?._sst?._ist?.inst?.getCpSceneStateByType?.(16),map=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);return {day:c.day,withinHours:c.minute>=C.windowStart&&c.minute<C.windowEnd,open:Number(event?.[2])===2,rest:Array.isArray(score)&&Number.isFinite(Number(score[3]))?Number(score[3]):null,participated:Number(m?.times?.[0])||0,autoNative:m?.atMatch===true,map,arena:map===2171||W._Ba?._$a?._yo?.ins?.isInArena===true,matching:Number(W._Ba?._cm?._vJ?.ins?.matState),common:W._Ba?._$a?.SceneUtil?.isCommonScene===true};}
__esmLocal7=data;

 function note(kind){S.history.push({at:Date.now(),kind});if(S.history.length>40)S.history.shift();}
__esmLocal8=note;

 function claimReadyAward(d){
  const states=model()?.joinAwardStates;
  if(S.claimKey){
   const index=Number(S.claimKey.split('/').pop()),state=states?.[index];
   if(Array.isArray(state)&&Number(state[1])!==1){
    S.claimKey=null;S.claimAt=0;S.claimAttempts=0;S.claims++;note('award_claim_acknowledged');return true;
   }
   if(Date.now()-S.claimAt<15000){S.reason='waiting_award_claim_ack';return true;}
   if(S.claimAttempts>=3){
    // Do not let one unacknowledged claim block matching/auto-enable forever.
    S.claimKey=null;S.claimAt=0;S.claimAttempts=0;S.claimBackoff=Date.now()+300000; // 5min: 15s re-claimed 3x/min all window
    S.reason='award_claim_retry_limit_backoff';return false;
   }
  }else{
   const index=Array.isArray(states)?states.findIndex((state)=>Number(state?.[1])===1):-1;
   if(index<0)return false;
   if(Date.now()<Number(S.claimBackoff||0))return false;
   S.claimKey=d.day+'/'+index;S.claimAttempts=0;
  }
  const index=Number(S.claimKey.split('/').pop()),claimRpc=rpc();
  if(typeof claimRpc?.getTtiJoinAward!=='function'){S.claimKey=null;S.claimAt=0;S.claimAttempts=0;S.claimBackoff=Date.now()+60000;S.reason='native_award_claim_unavailable_backoff';return false;} // never block matching on a missing claim RPC
  S.claimAt=Date.now();S.claimAttempts++;
  claimRpc.getTtiJoinAward(index);
  S.reason='native_award_claim_requested';note('award_claim_requested_'+index);
  return true;
 }
 function disableAuto(){if(S.ownedAuto&&owned()&&model()?.atMatch===true){model().atMatch=false;note('native_auto_disabled');}S.ownedAuto=false;}
__esmLocal9=disableAuto;

 function tick(){if(!C.enabled)return;try{
  if(!owned()){S.reason='actor_changed';return;}
  if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='waiting_revive';return;} // dead: queue/claim sends only burn attempts
  const d=data(),daily=__getKVPV0(),q=daily?.quickState?.(),key=d.day+'/'+d.rest+'/'+d.participated;
  if(daily?.config?.enableTienTonAuto===false||NS.events?.config?.enabled===false||W.KVPV_ENTRY_POLICY?.manual===true){disableAuto();S.reason='daily_or_event_disabled';return;}
  if(S.refreshDay!==d.day){
   S.claimKey=null;S.claimAt=0;S.claimAttempts=0;S.claimBackoff=0;
   if(typeof rpc()?.getTti==='function'){S.refreshDay=d.day;S.refreshAt=Date.now();rpc().getTti();note('native_info_requested');return;}
  }else if(d.withinHours&&Date.now()-S.refreshAt>=60000&&typeof rpc()?.getTti==='function'){
   // Milestone states/attempts must not go stale mid-window if a notify is
   // missed; one read-only refresh a minute, matching continues next tick.
   S.refreshAt=Date.now();rpc().getTti();note('native_info_refreshed');
  }
  if(claimReadyAward(d))return;
  if(!d.withinHours){disableAuto();S.reason='outside_1930_1945';return;}
  if(!d.open){disableAuto();S.reason='waiting_server_open';return;}
  if(d.rest===null){S.reason='waiting_server_attempts';return;}
  if(d.rest<=0){disableAuto();S.reason='attempts_exhausted';return;}
  if(d.arena){S.reason='native_fight_in_progress';return;}
  if(!d.common){S.reason='waiting_common_map';return;}
  const holdKey=W.KVPV_EVENT_PRIORITY?.hold?.()?.key;
  if(holdKey&&holdKey!=='tien_ton'){S.reason='waiting_event_hold';return;}
  // Only a timed-event job owns the scene; an untimed daily job (smelt,
  // quest, ...) must not block the whole 15-minute window.
  if(q?.running===true&&['honghoang','vinhdu','daotri','tula','dinhcao','tientuyen','lanhdia'].includes(String(q.job))){S.reason='waiting_daily_job_'+q.job;return;}
  if((__getKVPV1()?.statusLite?.()??__getKVPV1()?.status?.(false))?.running===true){S.reason='waiting_current_combat';return;}
  if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='waiting_user_ui';return;}
  const reserve=NS.timeline?.reservation?.({atMs:Date.now(),flags:daily?.config||{},excludeKeys:['tien_ton'],forTask:'long'});
  if(reserve&&!(reserve.key==='vinh_du'&&reserve.phase==='upcoming')){S.reason='reserved_'+reserve.key;return;}
  // Native auto can sit in matState=1 without a fresh rqBeginMatch(). The
  // user fixes it by toggling Ghép tự động off/on. Client _U4i is exactly
  // atMatch=!atMatch and _G4i ends in rpc.rqBeginMatch(), so do that
  // directly: bounded, once per 20s, max 3, then a 60s backoff that resets
  // the counter instead of latching for the rest of the window.
  if(d.matching===0||d.matching===1){
    if(d.matching===1&&model()?.atMatch===true){
      const now=Date.now();
      if(S.matchStuckKey!==key){S.matchStuckKey=key;S.matchStuckAt=now;S.matchStuckRetries=0;}
      if(now-S.matchStuckAt>=20000&&now>=Number(S.matchStuckUntil||0)&&typeof rpc()?.rqBeginMatch==='function'){
        if(S.matchStuckRetries>=3){S.matchStuckRetries=0;S.matchStuckAt=now;S.matchStuckUntil=now+60000;S.reason='native_match_restart_backoff';return;}
        S.matchStuckRetries++;S.matchStuckAt=now;S.matchStuckUntil=now+20000;
        model().atMatch=false;model().atMatch=true;S.ownedAuto=true;
        // Cancel the stale queue first (client close path calls
        // rqcelMatch); re-begin alone can be ignored while queued.
        if(typeof rpc()?.rqcelMatch==='function'){try{rpc().rqcelMatch();}catch(_){}}
        rpc().rqBeginMatch();
        S.matchRestarts++;note('native_match_restarted');S.reason='native_match_restarted';return;
      }
    }else{S.matchStuckKey=null;S.matchStuckAt=0;}
    S.reason='native_matching_in_progress';return;
  }
  S.matchStuckKey=null;S.matchStuckAt=0;
  const entry=W._Ba?._sst?._Cht?.inst;if(typeof entry?.checkEnterScene!=='function'||!entry.checkEnterScene(2171,false)){S.reason='native_entry_denied';return;}
  // Ghép tự động first (native _U4i effect), then Ghép (native _G4i tail).
  // No panel 203: a closed/failed panel used to latch openKey and the whole
  // window passed without one match request.
  if(model()?.atMatch!==true){
   if(!model()){S.reason='waiting_native_model';return;}
   model().atMatch=true;
   if(model()?.atMatch===true){S.ownedAuto=true;S.enableKey=key;S.autoEnables++;note('native_auto_enabled');}
   else{S.ownedAuto=false;S.reason='native_auto_not_enabled';return;}
  }
  if(S.queueKey!==key){S.queueKey=key;S.queueAt=0;S.queueAttempts=0;S.queueBackoffUntil=0;}
  if(Date.now()<S.queueBackoffUntil){S.reason='native_match_backoff';return;}
  if(S.queueAt&&Date.now()-S.queueAt<15000){S.reason='waiting_native_match_ack';return;}
  if(S.queueAttempts>=3){
   // Bounded retry, not a permanent latch: cool down 60s, then try again
   // while the window is still open.
   S.queueAttempts=0;S.queueAt=0;S.queueBackoffUntil=Date.now()+60000;
   S.reason='native_match_backoff';note('native_match_backoff');return;
  }
  if(typeof rpc()?.rqBeginMatch!=='function'){S.reason='native_match_rpc_unavailable';return;}
  S.queueAt=Date.now();S.queueAttempts++;
  rpc().rqBeginMatch();
  S.reason='native_match_requested';note('native_match_requested');
 }catch(e){S.lastError=String(e.message||e).slice(0,300);S.reason='error';}}
__esmLocal10=tick;

 function status(){let d=null;try{d=data();}catch(_){}return {version:'1.0.0',actor,enabled:C.enabled,timerActive:S.timer!==null,reason:S.reason,lastError:S.lastError,ownedAuto:S.ownedAuto,challengeLeft:d?.rest??null,autoNative:d?.autoNative??false,withinHours:d?.withinHours??false,serverOpen:d?.open??false,map:d?.map??null,queueAttempts:S.queueAttempts,queuePending:!!S.queueAt&&Date.now()-S.queueAt<15000,queueBackoffMs:Math.max(0,S.queueBackoffUntil-Date.now()),matchRestarts:S.matchRestarts,matchStuckRetries:S.matchStuckRetries,matchStuckMs:S.matchStuckAt?Date.now()-S.matchStuckAt:0,claimPending:!!S.claimKey,claimAttempts:S.claimAttempts,claimBackoff:S.claimBackoff,claims:S.claims,panelOpens:S.panelOpens,autoEnables:S.autoEnables,panelId:203,mapId:2171,allowPurchase:false,pollMs:C.pollMs,idlePollMs:C.idlePollMs,nextDelayMs:S.nextDelayMs,dailyTimerRunning:__getKVPV0()?.quickState?.()?.running===true};}
__esmLocal11=status;

 function stop(preserveNative=false){C.enabled=false;if(S.timer!==null){(__getKVPV3()?.timers?.clearTimeout??W.clearTimeout)(S.timer);S.timer=null;}if(!preserveNative)disableAuto();S.reason=preserveNative?'reloading':'stopped';return status();}
__esmLocal12=stop;

 function start(){C.enabled=true;if(S.timer!==null){(__getKVPV3()?.timers?.clearTimeout??W.clearTimeout)(S.timer);S.timer=null;}tick();scheduleNext();return status();}
__esmLocal13=start;

 const api=Object.freeze({version:'1.0.0',config:C,start,stop,tick,status,
  statusLite(){let d=null;try{d=data();}catch(_){}
    return {enabled:C.enabled,withinHours:d?.withinHours??false,challengeLeft:d?.rest??null};},history:__captureESMFunction((__esmLocal14=(()=>S.history.map(__captureESMFunction((__esmLocal15=(x=>({...x}))),"")))),"history"),_handoff:__captureESMFunction((__esmLocal16=(()=>({actor,enabled:C.enabled,ownedAuto:S.ownedAuto,openKey:S.openKey,enableKey:S.enableKey,queueKey:S.queueKey,queueAt:S.queueAt,queueAttempts:S.queueAttempts,queueBackoffUntil:S.queueBackoffUntil,refreshAt:S.refreshAt,matchStuckKey:S.matchStuckKey,matchStuckAt:S.matchStuckAt,matchStuckRetries:S.matchStuckRetries,matchStuckUntil:S.matchStuckUntil,matchRestarts:S.matchRestarts,claimKey:S.claimKey,claimAt:S.claimAt,claimAttempts:S.claimAttempts,claimBackoff:S.claimBackoff,claims:S.claims,refreshDay:S.refreshDay,panelOpens:S.panelOpens,autoEnables:S.autoEnables,history:S.history.slice()}))),"_handoff")});
 W.KVPV_TIEN_TON_AUTO=api;NS.tienTon=api;
 // Tự chạy như 75: cửa giờ/actor/opt-out nằm trong tick; không phụ thuộc
 // timer daily legacy (boot red-dot-only dừng timer đó). Ngoài cửa chỉ ngủ.
 tick();scheduleNext();
})),""))();

}
export {getKVPV_TIEN_TON_AUTO} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_TIEN_TON_AUTO(){return globalThis.KVPV_TIEN_TON_AUTO;},
});