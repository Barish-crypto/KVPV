/* ===== KVPV SRC =====
 * Thí luyện hằng ngày. KVPV_DAILY_TRIAL.
 * Abigail 2026-12-22: thí luyện ngày đi HẾT mọi map trong roster còn lượt
 * (2051,2061,2721,2071,2081,2301,2331,2321,2311,2341), không chỉ 2-3 map.
 * Ngoại lệ này chỉ cho vào/đánh phó bản thí luyện; nâng cấp/bồi dưỡng/
 * ảo hoá bảy hệ appearance vẫn no-touch ở các module khác.
 * Abigail 2026-12-25: mở mua hết lượt càn quét thí luyện bằng KNB
 * (50 KNB/lượt live) theo đường thường; càn quét nhanh/khiêu chiến nhanh
 * bị cổng AI Trợ Lý thì KHÔNG kích hoạt AI Trợ Lý, bot đi thí luyện thường.
 * Cổ vũ KNB vẫn tắt, chi tiêu KNB mục khác vẫn cấm.
 * Nút tự cổ vũ KNB của client ở cảnh loại 4 và 10 bị tắt khi đang bật.
 * Poll 1 giây, làm mới sổ 30 giây, timeout vào 25 giây. Vào phó bản đi qua model _sst._ist và rpc _sst._Cht, có lease cảnh.
 * Ưu tiên đầu (Abigail 2026-12-21): rank 6, chỉ dưới sự kiện lớn có giờ
 * (rank 5, chờ là mất lượt); trên popup/cast/daily thường/chấm đỏ/train.
 * Đang train far-ring tự động thì thoát map để vào thí luyện; phiên
 * Linh Lung/Phù Văn người dùng bấm tay và sự kiện lớn đang giữ cảnh
 * thì không kéo ra.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Huỷ no-touch + cấu hình C, trạng thái S
 *   2. Tắt KNB inspire native + ghi nhận
 *   3. Chọn ứng viên (taskAllows, candidates, key)
 *   4. Panel phó bản + entrySnapshot
 *   5. Cuộn tìm hàng (scroll recovery, recordEntryFailure)
 *   6. Giữ chỗ / gia hạn (release, reserve, renew, busy)
 *   7. Vòng đời nhiệm vụ (refresh, finish, chooseTarget)
 *   8. Cổ vũ (cheerData, inspireReply, cheer)
 *   9. Xử lý yêu cầu chờ (processPending)
 *   10. Bước kế tiếp + tick
 *   11. status / stop / sync / start
 *   12. KVPV_DAILY_TRIAL
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_CONFIRM_POPUPS as __getKVPV1,getKVPV_DAILY_CLOCK as __getKVPV3,getKVPV_DAILY_TRIAL as __getKVPV4,getKVPV_ENTRY_POLICY as __getKVPV5,getKVPV_EQUIPMENT_TREASURE as __getKVPV6,getKVPV_EVENT_PRIORITY as __getKVPV7,getKVPV_FAR_SCOPE as __getKVPV8,getKVPV_HITRUN1 as __getKVPV9,getKVPV_PROGRESS_PLANNER as __getKVPV10,getKVPV_RED_DOT_MODULE as __getKVPV12,getKVPV_SPENDING_POLICY as __getKVPV13,getKVPV_V1 as __getKVPV14} from '../api.mjs';
export function call_KVPV_DAILY_TRIAL_start(...args){const target=globalThis["KVPV_DAILY_TRIAL"];const fn=globalThis["KVPV_DAILY_TRIAL"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_DAILY_TRIAL.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_TRIAL_stop(...args){const target=globalThis["KVPV_DAILY_TRIAL"];const fn=globalThis["KVPV_DAILY_TRIAL"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_DAILY_TRIAL.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_TRIAL_status(...args){const target=globalThis["KVPV_DAILY_TRIAL"];const fn=globalThis["KVPV_DAILY_TRIAL"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_DAILY_TRIAL.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_TRIAL_hasPriority(...args){const target=globalThis["KVPV_DAILY_TRIAL"];const fn=globalThis["KVPV_DAILY_TRIAL"]?.["hasPriority"];if(typeof fn!=='function')throw Error("KVPV_DAILY_TRIAL.hasPriority is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_TRIAL_sync(...args){const target=globalThis["KVPV_DAILY_TRIAL"];const fn=globalThis["KVPV_DAILY_TRIAL"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_DAILY_TRIAL.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_DAILY_TRIAL__handoff(...args){const target=globalThis["KVPV_DAILY_TRIAL"];const fn=globalThis["KVPV_DAILY_TRIAL"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_DAILY_TRIAL._handoff is not available");return Reflect.apply(fn,target,args);}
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
let __esmLocal43;
let __esmLocal44;
let __esmLocal45;
let __esmLocal46;
let __esmLocal47;
export {__esmLocal0 as local_anonymous_8_1_0};
export {__esmLocal1 as local_user_1};
export {__esmLocal2 as local_model_2};
export {__esmLocal3 as local_rpc_3};
export {__esmLocal4 as local_arbiter_4};
export {__esmLocal5 as local_owned_5};
export {__esmLocal6 as local_currentMap_6};
export {__esmLocal7 as local_common_7};
export {__esmLocal8 as local_day_8};
export {__esmLocal9 as local_note_9};
export {__esmLocal10 as local_row_10};
export {__esmLocal11 as local_taskAllows_11};
export {__esmLocal12 as local_candidates_12};
export {__esmLocal13 as local_anonymous_66_42_13};
export {__esmLocal14 as local_key_14};
export {__esmLocal15 as local_release_15};
export {__esmLocal16 as local_reserve_16};
export {__esmLocal17 as local_renew_17};
export {__esmLocal18 as local_busy_18};
export {__esmLocal19 as local_refresh_19};
export {__esmLocal20 as local_finish_20};
export {__esmLocal21 as local_ended_21};
export {__esmLocal22 as local_chooseTarget_22};
export {__esmLocal23 as local_cheerData_23};
export {__esmLocal24 as local_anonymous_158_38_24};
export {__esmLocal25 as local_anonymous_160_16_25};
export {__esmLocal26 as local_anonymous_162_28_26};
export {__esmLocal27 as local_anonymous_162_94_27};
export {__esmLocal28 as local_anonymous_164_64_28};
export {__esmLocal29 as local_anonymous_166_29_29};
export {__esmLocal30 as local_inspireReply_30};
export {__esmLocal31 as local_cheer_31};
export {__esmLocal32 as local_anonymous_186_51_32};
export {__esmLocal33 as local_anonymous_218_34_33};
export {__esmLocal34 as local_anonymous_228_28_34};
export {__esmLocal35 as local_anonymous_230_49_35};
export {__esmLocal36 as local_processPending_36};
export {__esmLocal37 as local_nextAction_37};
export {__esmLocal38 as local_anonymous_288_35_38};
export {__esmLocal39 as local_anonymous_290_20_39};
export {__esmLocal40 as local_hasPriority_40};
export {__esmLocal41 as local_tick_41};
export {__esmLocal42 as local_status_42};
export {__esmLocal43 as local_stop_43};
export {__esmLocal44 as local_centrallyManaged_44};
export {__esmLocal45 as local_sync_45};
export {__esmLocal46 as local_start_46};
export {__esmLocal47 as local__handoff_47};
export function initialize(){







(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,old=__getKVPV4();

  

  const previous=old?.status?.();

  const handoff=old?._handoff?.();

  old?.stop?.();

  const actor=String(W.__KVPV_OWN_ACTOR_ID||'');

  const INSPIRE_KNB_MAPS=new Set();

  const roster=[[2051,22],[2061,23],[2721,679],[2071,25],[2081,24],

    [2301,219],[2331,222],[2321,221],[2311,220],[2341,223]];
  const ALLOWED_MAPS=new Set([2051,2061,2721,2071,2081,2301,2331,2321,2311,2341]);
  const FORBIDDEN_MAPS=new Set();
  const isForbidden=id=>FORBIDDEN_MAPS.has(Number(id));
  let lastNoTouchExitAt=0;
/* ---- [1] Huỷ no-touch + cấu hình C, trạng thái S ---- */
  function cancelNoTouch(verdict){
    const inside=isForbidden(currentMap());
    if(S.pending&&(isForbidden(S.pending.id)||inside)){
      note('NO-TOUCH-CANCEL-PENDING',{id:S.pending.id,map:currentMap(),
        reason:verdict?.reason||'no_touch_scene'});
      S.pending=null;S.phase='WAITING';
    }
    if(inside||isForbidden(S.pending?.id)){
      S.reason='no_touch_scene_exit';release();
      const now=Date.now();
      if(now-lastNoTouchExitAt>=5000){lastNoTouchExitAt=now;
        try{rpc()?.rqEtScene?.(0,1);}catch(_){}}
      return true;
    }
    return false;
  }

  const C={enabled:true,paidSweep:true,pollMs:1000,refreshMs:30000,entryTimeoutMs:25000,sweepTimeoutMs:15000,
    exitRetryMs:15000,exitMaxTries:6,returnTimeoutMs:60000};

  const S={timer:null,pending:previous?.actorId===actor&&previous?.pending?{...previous.pending}:null,phase:previous?.phase??'WAITING',reason:'starting',day:handoff?.day??'',sent:new Set(handoff?.sent??[]),history:[],

    nextAt:0,lastRefresh:-Infinity,lastTarget:-Infinity,lastCopyHook:-Infinity,copyTimer:null,stageAuto:null,lease:false,

    entries:handoff?.entries??0,returns:handoff?.returns??0,sweepRequests:handoff?.sweepRequests??0,sweepConfirmed:handoff?.sweepConfirmed??0,confirmedSweepCost:handoff?.confirmedSweepCost??0,lastError:'',
    entryAttempts:{...(handoff?.entryAttempts??{})},entryNextAt:{...(handoff?.entryNextAt??{})},entryTimeouts:{...(handoff?.entryTimeouts??{})},
    lastFailure:handoff?.lastFailure??null,pendingScroll:null,lastScroll:handoff?.lastScroll??null,scrollDone:new Set(handoff?.scrollDone??[])};

  const user=__captureESMFunction((__esmLocal1=(()=>W._Ba?._rJ?._O$?.ins)),"user");

  const model=__captureESMFunction((__esmLocal2=(()=>W._Ba?._sst?._ist?.inst)),"model");

  const rpc=__captureESMFunction((__esmLocal3=(()=>W._Ba?._sst?._Cht?.inst)),"rpc");

  const knbAutoOff=new Set();

/* ---- [2] Tắt KNB inspire native + ghi nhận ---- */
  function disableNativeKnbInspire(){
    const m=model(),r=rpc();
    if(typeof m?.getAutoInspState!=='function'||typeof r?.setAutoInspState!=='function')return;
    for(const kind of [4,10]){
      if(knbAutoOff.has(kind))continue;
      const on=m.getAutoInspState(kind,2);
      if(on!==true&&on!==1)continue;
      knbAutoOff.add(kind);
      try{r.setAutoInspState([kind,2,0]);}
      catch(e){knbAutoOff.delete(kind);S.lastError=String(e?.message||e);}
    }
  }

  const arbiter=__captureESMFunction((__esmLocal4=(()=>W.KVPV?.core?.scene)),"arbiter");

  const owned=__captureESMFunction((__esmLocal5=(()=>actor&&String(user()?.actorId??'')===actor&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");

  const currentMap=__captureESMFunction((__esmLocal6=(()=>Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]))),"currentMap");

  const common=__captureESMFunction((__esmLocal7=(()=>W._Ba?._$a?.SceneUtil?.isCommonScene===true&&W._Ba?._$a?._yo?.ins?.isInMission!==true)),"common");

  const day=__captureESMFunction((__esmLocal8=(()=>__getKVPV3()?.key?.()??new Date(Date.now()+2*3600000).toISOString().slice(0,10))),"day");

  function note(event,detail){S.history.push({at:Date.now(),event,detail});if(S.history.length>80)S.history.shift();}
__esmLocal9=note;


  function row(id){return model()?.timesTab?.[id];}
__esmLocal10=row;


  function taskLockTarget(){
    const task=W._Ba?._zIt?._FIt?.ins?.taskInfo?.[0],lock=W._ft?.DungTaskLock?.ins;
    if(!lock?.isLockTask?.(task))return null;
    const target=Number(lock.getCfgByTaskId?.(task)?.[1]);
    return Number.isSafeInteger(target)&&target>0?target:null;
  }
/* ---- [3] Chọn ứng viên (taskAllows, candidates, key) ---- */
  function taskAllows(id){
    if(isForbidden(id))return false;
    const target=taskLockTarget();
    // Quest lock pointing into a forbidden dungeon never authorizes it;
    // allowed maps stay task-locked (no attempt/lease) until lock clears.
    return target===null||target===id;
  }
__esmLocal11=taskAllows;


  function candidates(){ensureDay();return roster.map(([id,feature])=>{

    const r=row(id),open=W._Ba?._Do?._Ho?.inst;

    const d={id,feature,allowed:ALLOWED_MAPS.has(id),forbidden:isForbidden(id),
      level:Number(r?.[1]),remaining:Number(r?.[6]),sweeps:Number(r?.[8]),

      spentSweeps:Number(r?.[10]),known:Array.isArray(r),

      shown:open?.getFcNdShow?.(feature)===true,featureOpen:open?.getFcIsOpen?.(feature)!==false,

      taskAllowed:taskAllows(id)};

    d.unlocked=d.shown&&d.featureOpen;

    const k=key(d,'challenge');d.attempts=Number(S.entryAttempts[k]||0);d.nextRetryAt=Number(S.entryNextAt[k]||0);d.sent=S.sent.has(k);

    d.shownNotOpen=d.shown&&!d.featureOpen;d.excludeReason=d.forbidden?'no_touch_scene':!d.allowed?'not_allowlisted':!d.known?'unknown_times_row':!d.shown?'feature_not_shown':d.shownNotOpen?'feature_shown_not_open':!d.featureOpen?'feature_closed'

      :!Number.isFinite(d.remaining)?'unknown_remaining':d.remaining<=0?'no_remaining'

      :!(Number.isSafeInteger(d.level)&&d.level>0)?'invalid_level':!d.taskAllowed?(isForbidden(taskLockTarget())?'task_locked_no_touch_scene':'task_locked')

      :d.sent?'already_sent_today':d.attempts>=3?'entry_attempt_cap'

      :Date.now()<d.nextRetryAt?'entry_backoff':null;

    return d;

  });}
__esmLocal12=candidates;


  function key(d,kind){return S.day+'/'+kind+'/'+d.id+'/'+d.level+'/'+d.remaining+'/'+d.sweeps+'/'+d.spentSweeps;}
__esmLocal14=key;

  function ensureDay(){const today=day();if(S.day===today)return;

    const rollover=!!S.day;S.day=today;

    if(rollover){S.sent.clear();S.entryAttempts={};S.entryNextAt={};S.entryTimeouts={};S.scrollDone.clear();S.pendingScroll=null;}}

/* ---- [4] Panel phó bản + entrySnapshot ---- */
  function phoBanPanel(){

    const Type=W._Ba?._B_t?._P_t;

    const direct=[Type?.instance,Type?.ins].find(p=>p&&typeof p==='object'&&p.p_ls);

    if(direct)return direct.parent&&direct.visible!==false?direct:null;

    if(typeof Type!=='function')return null;

    const manager=W._ft?._Y4n?.ins;

    for(const id of Object.keys(manager?.openTable||manager?._H$t||{})){

      const panel=manager?.getPanelById?.(Number(id))||manager?.getDialogById?.(Number(id));

      if(panel instanceof Type&&panel.p_ls&&panel.parent&&panel.visible!==false)return panel;

    }

    return null;

  }

  function entrySnapshot(d){const panel=phoBanPanel(),data=panel?.p_ls?.array||panel?.p_ls?.dataSource||panel?.p_ls?.arrs;

    return {id:d.id,level:d.level,remaining:d.remaining,sweeps:d.sweeps,map:currentMap(),common:common(),

      mission:W._Ba?._$a?._yo?.ins?.isInMission===true,dead:user()?.isDead===true,busy:busy(),

      userUiUntil:Number(W.__KVPV_USER_UI_UNTIL||0),panelOpen:!!panel,

      listIds:Array.isArray(data)?data.slice(0,20).map(r=>Number(r?.[0])):null};}

/* ---- [5] Cuộn tìm hàng (scroll recovery, recordEntryFailure) ---- */
  function queueScrollRecovery(d,attempt,reason){

    const signature=S.day+'/'+d.id+'/'+d.level+'/'+d.remaining+'/'+attempt;

    if(S.scrollDone.has(signature))return;

    S.pendingScroll={id:d.id,attempt,reason,signature,at:Date.now()};

  }

  // Bounded scroll recovery: once per failure signature, only while the
  // Pho Ban panel is open and the user is not using the UI. Deferred (not
  // dropped) while the user is active; expires after 120s.
  function tryScrollRecovery(){
    // Verify a prior scroll after a delay, only while panel still open.
    if(S.lastScroll&&S.lastScroll.verified===null&&Date.now()>=Number(S.lastScroll.verifyAfterAt||0)){
      const panel=phoBanPanel(),list=panel?.p_ls;
      if(panel&&list){const idx=list.startIndex??null;
        S.lastScroll.verified=idx!==null&&Number(idx)<=S.lastScroll.targetIndex;
        S.lastScroll.verifyStartIndex=idx;note('SCROLL-RECOVERY-VERIFY',S.lastScroll);}
      else S.lastScroll.verified=false;
    }
    const q=S.pendingScroll;if(!q)return;

    if(Date.now()-q.at>120000){note('SCROLL-RECOVERY-EXPIRED',{id:q.id,reason:q.reason});S.pendingScroll=null;return;}

    if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)||Date.now()<Number(W.__KVPV_PANEL_LOCK_UNTIL||0))return;

    const panel=phoBanPanel();if(!panel)return;

    const list=panel.p_ls,data=list.array||list.dataSource||list.arrs;

    if(!Array.isArray(data)||typeof list.scrollTo!=='function')return;

    if(S.scrollDone.has(q.signature)){S.pendingScroll=null;return;}

    const found=data.findIndex(r=>Number(r?.[0])===q.id);
    if(found<0){note('SCROLL-RECOVERY-ROW-MISSING',{id:q.id,reason:q.reason});
      S.scrollDone.add(q.signature);S.pendingScroll=null;
      S.lastScroll={at:Date.now(),id:q.id,targetIndex:null,found:false,verified:false,reason:'scroll_row_missing_no_scroll0'};
      return;}
    const target=found;

    const snap=()=>({startIndex:list.startIndex??null,scrollValue:list.scrollBar?.value??list._scrollBar?.value??null,selectedIndex:list.selectedIndex??null});

    const before=snap();list.scrollTo(target);const after=snap();

    S.scrollDone.add(q.signature);S.pendingScroll=null;

    S.lastScroll={at:Date.now(),id:q.id,targetIndex:target,found:true,reason:q.reason,before,after,verified:null,verifyAfterAt:Date.now()+1000};

    note('SCROLL-RECOVERY',S.lastScroll);

  }

  function recordEntryFailure(d,reason,attempt,nextRetryAt){

    const snapshot=entrySnapshot(d);

    S.lastFailure={at:Date.now(),reason,id:d.id,level:d.level,remaining:d.remaining,attempt,nextRetryAt,snapshot};

    note(reason,{...snapshot,attempt,nextRetryAt});

    queueScrollRecovery(d,attempt,reason);

  }


/* ---- [6] Giữ chỗ / gia hạn (release, reserve, renew, busy) ---- */
  function release(){

    const a=arbiter();if(S.lease&&a?.status?.().tag==='daily-trial')a.release?.('combat');S.lease=false;

    W.KVPV_STAGE_OWNERSHIP?.release?.('daily-trial','combat');

    const stage=W._Ba?._Co?._Mo?.ins;

    if(owned()&&S.stageAuto===true&&stage?.auto===false&&!__getKVPV7()?.hold?.())W.KVPV_STAGE_AUTO?.release?.('20-daily-trial',stage,true);S.stageAuto=null;

  }
__esmLocal15=release;


  function reserve(){

    const a=arbiter(),lease=a?.status?.();

    if(!a?.acquire)return false;

    

    const ownership=W.KVPV_STAGE_OWNERSHIP;
    if(lease?.owner==='stage'&&common()&&!busy()){
      // A fresh stage-resume holder must not be stolen just because we are in
      // a common scene. Its 15s lease expires on its own; only an unowned or
      // stale stage lease may be released here.
      const holders=Array.isArray(ownership?.status?.()?.holders)?ownership.status().holders:[];
      if(holders.some(h=>h?.key==='stage-resume'&&Number(h.expiresInMs)>0))return false;
      a.release?.('stage');
    }

    else if(lease?.owner&&lease.tag!=='daily-trial')return false;

    if(ownership&&ownership.acquire?.('daily-trial','combat',30000)!==true)return false;

    const stage=W._Ba?._Co?._Mo?.ins;

    if(S.stageAuto===null)S.stageAuto=stage?.auto===true;

    if(stage?.auto===true)W.KVPV_STAGE_AUTO?.request?.(stage,'20-daily-trial',false,{priority:80,ttlMs:180000});

    if(a.acquire('combat','daily-trial')!==true){release();return false;}S.lease=true;return true;

  }
__esmLocal16=reserve;


  function renew(){const a=arbiter();if(a?.status?.().tag==='daily-trial')a.renew?.('combat');}
__esmLocal17=renew;


  function busy(){

    if((__getKVPV9()?.statusLite?.()??__getKVPV9()?.status?.(false))?.running)return 'boss_running';

    if(__getKVPV8()?.inside?.()===true)return 'far_map_running';

    return null;

  }
__esmLocal18=busy;


/* ---- [7] Vòng đời nhiệm vụ (refresh, finish, chooseTarget) ---- */
  function refresh(){if(Date.now()-S.lastRefresh<C.refreshMs||typeof rpc()?.getCpTimes!=='function')return;

    S.lastRefresh=Date.now();rpc().getCpTimes();}
__esmLocal19=refresh;


  function finish(reason){note(reason,S.pending?.id);S.pending=null;S.phase='WAITING';S.reason=reason;S.nextAt=Date.now()+1500;}
__esmLocal20=finish;


  

  function ended(){if(cancelNoTouch())return;const p=S.pending;if(p?.kind==='challenge'&&p.entered&&currentMap()===p.id){p.resultAt=Date.now();note('NATIVE-BATTLE-END',p.id);}}
  function copyTimes(){if(!C.enabled)return;const at=Date.now();if(at-S.lastCopyHook<250)return;S.lastCopyHook=at;const later=W.setTimeout;if(typeof later==='function')S.copyTimer=later(()=>{S.copyTimer=null;tick();});}
__esmLocal21=ended;


  function chooseTarget(){if(isForbidden(currentMap()))return;if(Date.now()-S.lastTarget<3000)return;

    const me=W._C?._Ba?.instance?.getRole?.(Number(actor)),combat=me?.getComponent?.(W._d?._Yct?._Het);

    if(combat?.isValidTarget?.()===true)return;

    if(typeof user()?.selectTar==='function'){S.lastTarget=Date.now();user().selectTar(1,-1);}

  }
__esmLocal22=chooseTarget;


  

  

/* ---- [8] Cổ vũ (cheerData, inspireReply, cheer) ---- */
  function cheerData(){

    const rows=model()?.insp,raw=[W._ft?._gY?.ins?.getCfgById?.(10304)?.[2],W._ft?._gY?.ins?.getCfgById?.(10305)?.[2]];

    if(!Array.isArray(rows)||raw.some(__captureESMFunction((__esmLocal24=(r=>!Array.isArray(r)||!Number.isFinite(Number(r[0]))||Number(r[0])<0||!Number.isSafeInteger(Number(r[2]))||Number(r[2])<0||Number(r[2])>100)),"")))return null;

    if(raw.some(__captureESMFunction((__esmLocal25=(r=>!Number.isFinite(Number(r[1]))||Number(r[1])<=0)),"")))return null;

    const total=rows.reduce(__captureESMFunction((__esmLocal26=((sum,r)=>sum+(Number(r?.[2])||0))),""),0),maximum=Math.round(raw.reduce(__captureESMFunction((__esmLocal27=((n,r)=>n+100*Number(r[1])*Number(r[2]))),""),0));

    return {percent:Math.round(total*100),maximum,types:raw.map(__captureESMFunction((__esmLocal28=((r,i)=>({type:i+1,cost:Number(r[0]),limit:Number(r[2]),

      count:Number(rows.find(__captureESMFunction((__esmLocal29=(row=>Number(row?.[0])===i+1)),""))?.[1]??0),balance:Number(i===0?user()?.copper:user()?.ingot)}))),""))};

  }
__esmLocal23=cheerData;


  function inspireReply(){const p=S.pending;if(p?.kind==='challenge'&&p.entered&&currentMap()===p.id&&p.cheer?.pending)

    p.cheer.pending.reply=Number(model()?.inspState?.[0]);}
__esmLocal30=inspireReply;


  function cheer(p){
    if(isForbidden(p?.id)||isForbidden(currentMap()))return;
    const c=p.cheer||(p.cheer={pending:null,blocked:false,blockedTypes:[],requests:0,confirmed:0,reason:'waiting_data'}),d=cheerData(),now=Date.now();

    if(p.resultAt!=null){c.reason='battle_ended';return;}

    if(__getKVPV0()?.priority?.()){c.reason='yield_private_boss_invitation';return;}

    if(!d){c.reason='waiting_native_inspire_data';return;}

    if(c.pending){

      const pending=c.pending,current=d.types.find(__captureESMFunction((__esmLocal32=(t=>t.type===pending.type)),""));

      if(current?.count>pending.count){c.confirmed++;c.blocked=false;if(pending.type===2)c.confirmedKNBCost=(c.confirmedKNBCost||0)+pending.cost;else c.confirmedCoinCost=(c.confirmedCoinCost||0)+pending.cost;c.pending=null;note('INSPIRE-CONFIRMED',{map:p.id,type:pending.type,cost:pending.cost,percent:d.percent});}

      else if(pending.reply!=null&&pending.reply!==0){c.blockedTypes.push(pending.type);c.pending=null;c.reason='native_inspire_error:'+pending.reply;}

      else if(now-pending.at>=8000){c.blocked=true;c.reason='inspire_ack_timeout';return;}

      else{c.reason='waiting_inspire_ack';return;}

    }

    if(d.percent>=d.maximum){c.reason='inspire_full';return;}

    if(c.blocked)return;

    if(typeof rpc()?.rqInsp!=='function'){c.reason='missing_inspire_api';return;}

    const knbAllowed=__getKVPV13()?.allowKNB===true&&INSPIRE_KNB_MAPS.has(Number(p.id));

    // A visible native auto-inspire panel is already a sender. Let it own the

    // sequence instead of issuing a second request from this controller.

    const manager=W._ft?._Y4n?.ins,classes=[[W._Ba?._sst?._Rqn,4],[W._Ba?._dat?._PYn,10]];

    for(const id of Object.keys(manager?.openTable||manager?._H$t||{})){

      const panel=manager?.getPanelById?.(Number(id))||manager?.getDialogById?.(Number(id));

      for(const [Type,kind]of classes)if(typeof Type==='function'&&panel instanceof Type&&panel.parent&&panel.visible!==false&&panel._jqn===Type.prototype._jqn){

        const active=d.types.some(__captureESMFunction((__esmLocal33=(t=>(t.type===1||knbAllowed)&&!c.blockedTypes.includes(t.type)&&t.count<t.limit&&t.balance>=t.cost&&

          [true,1].includes(model()?.getAutoInspState?.(kind,t.type)))),""));

        if(active){c.reason='native_auto_inspire_owner';return;}

      }

    }

    const type=d.types.find(__captureESMFunction((__esmLocal34=(t=>(t.type===1||knbAllowed)&&!c.blockedTypes.includes(t.type)&&Number.isSafeInteger(t.count)&&t.count>=0&&t.count<t.limit&&Number.isFinite(t.balance)&&t.balance>=t.cost)),""));

    if(!type){c.reason=!knbAllowed&&d.types.some(__captureESMFunction((__esmLocal35=(t=>t.type===2&&t.count<t.limit)),""))?'knb_inspire_not_authorized_for_map':'inspire_limit_or_insufficient_balance';return;}

    c.pending={type:type.type,count:type.count,percent:d.percent,at:now,cost:type.cost};c.requests++;c.reason='inspire_request_sent';

    note('INSPIRE-REQUEST',{map:p.id,type:type.type,cost:type.cost});rpc().rqInsp(type.type);

  }
__esmLocal31=cheer;


/* ---- [9] Xử lý yêu cầu chờ (processPending) ---- */
  function processPending(){if(cancelNoTouch())return;const p=S.pending,r=row(p.id),now=Date.now();renew();

    if(p.kind==='sweep'){

      if(Array.isArray(r)&&(Number(r[8])<p.beforeSweeps||Number(r[10])>p.beforeSpent)){

        S.sweepConfirmed++;S.confirmedSweepCost+=p.cost;finish('SWEEP-CONFIRMED');return;

      }

      if(now-p.at>C.sweepTimeoutMs){finish('SWEEP-ACK-TIMEOUT');release();return;}

      S.phase='WAIT_SWEEP_ACK';S.reason='waiting_server_sweep_count';return;

    }

    if(currentMap()===p.id){

      if(p.returnAt)p.returnAt=0;

      if(!p.entered){p.entered=true;S.entries++;note('ENTRY-CONFIRMED',p.id);if(p.key)delete S.entryNextAt[p.key];}

      S.phase='FIGHT';S.reason=user()?.isDead===true?'waiting_native_revive_or_exit':'native_dungeon_combat';

      if(user()?.isDead!==true){cheer(p);chooseTarget();}

      if(p.resultAt!=null&&now-p.resultAt>=2000&&!p.exitSent){p.exitSent=true;p.exitAt=now;p.exitTries=1;rpc()?.rqEtScene?.(0);note('NATIVE-EXIT-REQUEST',p.id);}

      else if(p.exitSent&&now-(p.exitAt||0)>=C.exitRetryMs){

        // The single request above used to be the last word. When the native
        // rqEtScene(0) was missing or refused, this branch returned on every
        // tick with phase FIGHT / reason native_dungeon_combat, renew() kept the
        // combat lease alive, and the whole daily queue sat behind it until F5.
        // Same defect already fixed in 23-beast-island; bound it here too.
        if((p.exitTries=(Number(p.exitTries)||0)+1)<=C.exitMaxTries){p.exitAt=now;rpc()?.rqEtScene?.(0);note('NATIVE-EXIT-RETRY',{id:p.id,try:p.exitTries});}

        else{finish('EXIT-ACK-TIMEOUT');release();return;}

      }

      return;

    }

    if(p.entered){

      if(!common()){

        S.phase='WAIT_RETURN';S.reason='waiting_common_scene';

        if(!p.returnAt)p.returnAt=now;

        else if(now-p.returnAt>C.returnTimeoutMs){finish('RETURN-ACK-TIMEOUT');release();return;}

        return;

      }

      S.returns++;finish('RETURN-CONFIRMED');refresh();return;

    }

    if(now-p.at>C.entryTimeoutMs){

      const d={id:p.id,level:p.level,remaining:Number(row(p.id)?.[6]),sweeps:p.beforeSweeps,spentSweeps:p.beforeSpent};

      const k=p.key||key(d,'challenge'),attempt=Number(p.attempt||S.entryAttempts[k]||1);

      const timeouts=(S.entryTimeouts[k]=Number(S.entryTimeouts[k]||0)+1);

      // First ACK timeout unburns the sent key and retries after 30s; a
      // repeat timeout (or the attempt cap) keeps it burned for the day.
      const retry=timeouts===1&&attempt<3;

      if(retry){S.sent.delete(k);S.entryNextAt[k]=now+30000;}else S.entryNextAt[k]=0;

      recordEntryFailure(d,'entry_ack_timeout',attempt,retry?S.entryNextAt[k]:0);

      finish(retry?'ENTRY-ACK-TIMEOUT-RETRY-30S':'ENTRY-ACK-TIMEOUT');release();return;

    }

    S.phase='WAIT_ENTRY';S.reason='waiting_native_scene_ack';

  }
__esmLocal36=processPending;


  

/* ---- [10] Bước kế tiếp + tick ---- */
  function nextAction(){

    const requestedRaw=__getKVPV10()?.materialDungeon?.()??__getKVPV6()?.materialDungeon?.();
    const requested=ALLOWED_MAPS.has(Number(requestedRaw))?Number(requestedRaw):null;

    const annotated=candidates().map(d=>requested&&d.id!==requested&&!d.excludeReason?{...d,excludeReason:'not_requested_material_dungeon'}:d);

    const list=annotated.filter(d=>d.allowed&&!d.forbidden&&d.known&&d.unlocked&&d.taskAllowed&&Number.isSafeInteger(d.level)&&d.level>0);

    let d=annotated.find(x=>x.allowed&&!x.forbidden&&!x.excludeReason),kind='challenge',cost=0;

    if(!d&&C.paidSweep){

      kind='sweep';

      for(const candidate of list){

        if(!(candidate.sweeps>0)||S.sent.has(key(candidate,kind)))continue;

        const value=Number(W._Ba?._B_t?._KLt?.ins?.getNum?.(candidate.id,candidate.spentSweeps,Number(row(candidate.id)?.[7]))?.[0]);

        if(!Number.isFinite(value)||value<0||!Number.isFinite(Number(user()?.ingot))||Number(user().ingot)<value)continue;

        d=candidate;cost=value;break;

      }

    }

    const first=annotated.find(x=>x.remaining>0&&x.excludeReason)||annotated.find(x=>x.excludeReason)||null;

    return {d,kind,cost,firstExcluded:first?{id:first.id,excludeReason:first.excludeReason,remaining:first.remaining,attempts:first.attempts,nextRetryAt:first.nextRetryAt}:null};

  }
__esmLocal37=nextAction;


  // Client rqEtScene false is often temporary (team / mission / bag
  // fusion tip / 20s send throttle), not a daily refusal. Classify
  // BEFORE sending so temporary states never burn the attempt cap.
  // Unknown classification (models missing) defers 21s, also no cap.
  // Only a clear-preflight false counts toward the 3/day cap.
  function entryPreflight(){return {state:'clear',reason:'guard_removed'};}
  // conflict() probes this on every scene check; candidates() maps the
  // whole roster. Memoize briefly - priority flips are not sub-100ms events.
  let hasPriorityMemo={at:0,value:false};
  function hasPriority(){const nowMs=Date.now();
    if(nowMs-hasPriorityMemo.at<100)return hasPriorityMemo.value;
    const value=hasPriorityCompute();hasPriorityMemo={at:nowMs,value};return value;}
  function hasPriorityCompute(){if(__getKVPV5()?.manual===true)return false;try{


    if(!C.enabled||!owned()||user()?.isDead===true)return false;
    // A timed big event (rank 5) holding the scene stays above trial.
    try{if(__getKVPV7()?.hold?.())return false;}catch(_){}
    // Manual Linh Lung/Phu Van overlay session is the user's click: do
    // not claim priority over it. Auto far-ring train yields (tick exits).
    try{if(W.KVPV_CONTEXT_BRAIN?.manualFarStatus?.()?.kind)return false;}catch(_){}

    if(isForbidden(currentMap())||isForbidden(S.pending?.id))return false;
    return !!S.pending||!!nextAction().d;

  }catch(e){S.lastError=String(e?.message||e);return false;}}
__esmLocal40=hasPriority;


  let lastCentralSync=0;
  function tick(){if(__getKVPV5()?.manual===true)return;try{
    if(cancelNoTouch())return;
    if(__getKVPV1()?.beforeTask?.()===true){S.reason='priority_agree_popup';return;}

    if(!C.enabled||!owned()){stop();return;}

    disableNativeKnbInspire();

    ensureDay();

    if(S.pending){processPending();return;}


    if(user()?.isDead===true){S.reason='dead';release();return;}

    if(!common()){
      // Trial first: leave auto far-ring train (Thien Quan) to enter.
      // Never yank a manual overlay session or a big-event hold.
      let manualKind=null,eventHold=null;
      try{manualKind=W.KVPV_CONTEXT_BRAIN?.manualFarStatus?.()?.kind;}catch(_){}
      try{eventHold=__getKVPV7()?.hold?.();}catch(_){}
      if(__getKVPV8()?.inside?.()===true&&!manualKind&&!eventHold&&nextAction().d){
        S.phase='WAITING';S.reason='daily_trial_first_exit_train';
        const nowMs=Date.now();
        if(nowMs-(S.lastTrainExitAt||0)>=2500){S.lastTrainExitAt=nowMs;
          try{const sc=W._Ba?._$a;sc?._Gr?.ins?.exitDungeon?.call(sc._Gr.ins);
            note('DAILY-TRIAL-FIRST-EXIT-TRAIN',{map:currentMap()});}catch(e){S.lastError=String(e?.message||e);}}
        release();return;
      }
      S.reason='other_scene';release();return;}


    if(Date.now()<S.nextAt)return;

    tryScrollRecovery();

    refresh();

    const {d,kind,cost,firstExcluded}=nextAction();

    if(!d){S.phase='WAITING';S.reason=firstExcluded?'no_available_challenge:'+firstExcluded.id+':'+firstExcluded.excludeReason:'no_available_challenge_or_affordable_sweep';release();return;}

    const native=rpc();if(typeof native?.rqEtScene!=='function'||kind==='sweep'&&typeof native.swpCpy!=='function'){S.reason='missing_native_api';release();return;}

    const preflight={state:'clear'};
    if(!reserve()){S.reason='scene_reserved';return;}

    const requestKey=key(d,kind);

    const attempt=Number(S.entryAttempts[requestKey]||0)+1;

    note(kind==='sweep'?'SWEEP-REQUEST':'CHALLENGE-REQUEST',{id:d.id,level:d.level,costKNB:cost,confirmedSweepCostKNB:S.confirmedSweepCost,attempt});

    // Client rqEtScene returns true only when the request was actually
    // sent; false is a silent native refusal (scene check, fusion tip or
    // send throttle). Only a true return burns the sent key / pending.
    let sentOk=false,sendError='';

    S.lastEntrySendAt=Date.now();
    W.__KVPV_DAILY_TRIAL_ENTRY={id:d.id,until:Date.now()+30000};
    if(kind==='sweep')W.__KVPV_DAILY_TRIAL_SWEEP={map:d.id,cost,until:Date.now()+30000};
    try{sentOk=kind==='sweep'?native.swpCpy(d.id)!==false:(d.id===2051||d.id===2061)?native.rqEtScene(d.id):native.rqEtScene(d.id,d.level);if(kind==='sweep')S.sweepRequests++;}

    catch(e){sendError=String(e?.message||e);S.lastError=sendError;}
    if(sentOk!==true)delete W.__KVPV_DAILY_TRIAL_ENTRY;

    if(sentOk!==true&&preflight.state!=='clear'){
      // Unknown classification: defer 21s (past the client 20s throttle),
      // do not burn the daily attempt cap.
      const nextRetryAt=Date.now()+21000;
      S.entryNextAt[requestKey]=nextRetryAt;
      recordEntryFailure(d,'entry_refused_unknown_defer21',attempt-1,nextRetryAt);
      S.phase='WAITING';S.reason='entry_refused_unknown_defer21';
      S.nextAt=Date.now()+3000;release();return;
    }
    if(sentOk!==true){
      S.entryAttempts[requestKey]=attempt;
      const nextRetryAt=attempt>=3?0:Date.now()+(attempt===1?30000:120000);

      S.entryNextAt[requestKey]=nextRetryAt;

      recordEntryFailure(d,sendError?'entry_send_error':'entry_refused_native',attempt,nextRetryAt);

      S.phase='WAITING';S.reason=attempt>=3?'entry_attempt_cap:'+d.id:(sendError?'entry_send_error':'entry_refused_native');

      S.nextAt=Date.now()+3000;release();return;

    }

    S.entryAttempts[requestKey]=attempt;
    S.sent.add(requestKey);delete S.entryNextAt[requestKey];

    S.pending={kind,id:d.id,level:d.level,at:Date.now(),entered:false,beforeSweeps:d.sweeps,beforeSpent:d.spentSweeps,cost,key:requestKey,attempt};

    S.phase=kind==='sweep'?'WAIT_SWEEP_ACK':'WAIT_ENTRY';S.reason=kind==='sweep'?'sweep_request_sent_cost_'+cost+'_knb':'request_sent_not_yet_confirmed';

  }catch(e){S.lastError=String(e?.message||e);S.reason='error';if(!S.pending)release();}}
__esmLocal41=tick;


/* ---- [11] status / stop / sync / start ---- */
  function status(){const planned=nextAction(),dungeons=candidates();return {enabled:C.enabled,paidSweep:C.paidSweep,priority:'first_below_big_timed_events',actorId:actor,phase:S.phase,reason:S.reason,

    inFlight:!!S.pending,pending:S.pending?JSON.parse(JSON.stringify(S.pending)):null,inspire:cheerData(),inspireEnabledMaps:[],knbInspireAllowed:false,entries:S.entries,returns:S.returns,

    sweepRequests:S.sweepRequests,sweepConfirmed:S.sweepConfirmed,confirmedSweepCost:S.confirmedSweepCost,

    lastError:S.lastError,lastFailure:S.lastFailure,entryAttempts:{...S.entryAttempts},entryNextAt:{...S.entryNextAt},

    lastScroll:S.lastScroll,pendingScroll:S.pendingScroll?{...S.pendingScroll}:null,

    nextAction:planned.d?{kind:planned.kind,id:planned.d.id,level:planned.d.level,cost:planned.cost}:null,firstExcluded:planned.firstExcluded,dungeons,remainingMaps:dungeons.filter(d=>d.remaining>0).length,remainingTotal:dungeons.reduce((a,d)=>a+(Number.isFinite(d.remaining)&&d.remaining>0?d.remaining:0),0),history:S.history.slice(),

    allowedMaps:[...ALLOWED_MAPS],forbiddenMaps:[...FORBIDDEN_MAPS],
    note:'Paid trial sweep ON (Abigail 2026-12-25, normal path only, no AI assistant activation); KNB inspire off. Daily trial enters every roster map with attempts left (Abigail 2026-12-22); appearance upgrade/breeding stays no-touch elsewhere. Copper inspire can still be used.'};}
__esmLocal42=status;


  function stop(){C.enabled=false;if(S.timer!=null){(__getKVPV14()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}if(S.copyTimer!=null){(__getKVPV14()?.timers?.clearTimeout??W.clearTimeout)(S.copyTimer);S.copyTimer=null;}

    W._Sa?.notify?.off?.(5112,S,ended);W._Sa?.notify?.off?.(5108,S,inspireReply);W._Sa?.notify?.off?.(5110,S,copyTimes);release();return {enabled:false,inFlight:!!S.pending};}
__esmLocal43=stop;


  function centrallyManaged(){return __getKVPV12()?.ownsProgression?.()===true;}
__esmLocal44=centrallyManaged;

  function sync(){const now=Date.now();if(now-lastCentralSync<C.pollMs)return status();lastCentralSync=now;tick();return status();}
__esmLocal45=sync;

  function start(){C.enabled=true;disableNativeKnbInspire();W._Sa?.notify?.off?.(5112,S,ended);W._Sa?.notify?.on?.(5112,S,ended);W._Sa?.notify?.off?.(5108,S,inspireReply);W._Sa?.notify?.on?.(5108,S,inspireReply);W._Sa?.notify?.off?.(5110,S,copyTimes);W._Sa?.notify?.on?.(5110,S,copyTimes);

    if(!__getKVPV5()?.manual&&S.pending&&!S.lease)reserve();

    if(centrallyManaged()){
      if(S.timer!=null){(__getKVPV14()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}
      sync();
    }else{
      if(S.timer==null)S.timer=(__getKVPV14()?.timers?.setInterval??W.setInterval)(tick,C.pollMs);
      tick();
    }
    return status();}
__esmLocal46=start;


/* ---- [12] KVPV_DAILY_TRIAL ---- */
  W.KVPV_DAILY_TRIAL=Object.freeze({start,stop,status,hasPriority,sync,cancelNoTouch,
    // Full status also builds candidates() + cheerData(); probes only need
    // inFlight/phase/nextAction.
    statusLite(){const planned=nextAction(),remainingMaps=candidates().filter(d=>d.remaining>0).length;return {enabled:C.enabled,phase:S.phase,remainingMaps,summary:`trial remaining=${remainingMaps} next=${planned.d?.id??'none'} phase=${S.phase} reason=${S.reason}`,
      reason:S.reason,inFlight:!!S.pending,pending:S.pending?{id:S.pending.id,kind:S.pending.kind}:null,
      knbInspireAllowed:false,
      nextAction:planned.d?{kind:planned.kind,id:planned.d.id,level:planned.d.level,cost:planned.cost}:null,nextActionId:planned.d?.id??null,
      firstExcluded:planned.firstExcluded};},

    _handoff:__captureESMFunction((__esmLocal47=(()=>({day:S.day,sent:[...S.sent],entries:S.entries,returns:S.returns,sweepRequests:S.sweepRequests,sweepConfirmed:S.sweepConfirmed,confirmedSweepCost:S.confirmedSweepCost,entryAttempts:{...S.entryAttempts},entryNextAt:{...S.entryNextAt},entryTimeouts:{...S.entryTimeouts},lastFailure:S.lastFailure,lastScroll:S.lastScroll,scrollDone:[...S.scrollDone].slice(-50)}))),"_handoff")});start();

})),""))();


}
export {getKVPV_DAILY_TRIAL} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_DAILY_TRIAL(){return globalThis.KVPV_DAILY_TRIAL;},
});