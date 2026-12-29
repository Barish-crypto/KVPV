/* ===== KVPV SRC =====
 * Sự kiện Thiên Thể 8 tầng.
 * Map gốc 7101, scene type 71, function 903. Model copy_eight _t8._w_t, controller _t8._Scn.
 * Vào map xong mới tính là đã vào, ACK là cảnh thật. Thưởng ACK là rank state 2, không tính một lần gọi gửi là đã nhận.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + cấu hình C + trạng thái S
 *   2. Đồng hồ + boss + dữ liệu (clock, bossRunning, data, note)
 *   3. Giữ chỗ / nhận thưởng (requestExit, release, reserve, claim)
 *   4. refreshTarget + tick
 *   5. status / stop / start + KVPV_EIGHT_FLOOR
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_EIGHT_CHEST as __getKVPV1,getKVPV_EIGHT_FLOOR as __getKVPV2,getKVPV_ENTRY_POLICY as __getKVPV3,getKVPV_EVENT_PRIORITY as __getKVPV4,getKVPV_HITRUN1 as __getKVPV5,getKVPV_TQ_SCOPE as __getKVPV6,getKVPV_V1 as __getKVPV7} from '../api.mjs';
export function call_KVPV_EIGHT_FLOOR_start(...args){const target=globalThis["KVPV_EIGHT_FLOOR"];const fn=globalThis["KVPV_EIGHT_FLOOR"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_EIGHT_FLOOR.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EIGHT_FLOOR_stop(...args){const target=globalThis["KVPV_EIGHT_FLOOR"];const fn=globalThis["KVPV_EIGHT_FLOOR"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_EIGHT_FLOOR.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EIGHT_FLOOR_status(...args){const target=globalThis["KVPV_EIGHT_FLOOR"];const fn=globalThis["KVPV_EIGHT_FLOOR"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_EIGHT_FLOOR.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EIGHT_FLOOR_sync(...args){const target=globalThis["KVPV_EIGHT_FLOOR"];const fn=globalThis["KVPV_EIGHT_FLOOR"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_EIGHT_FLOOR.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EIGHT_FLOOR__handoff(...args){const target=globalThis["KVPV_EIGHT_FLOOR"];const fn=globalThis["KVPV_EIGHT_FLOOR"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_EIGHT_FLOOR._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_11_1_0};
export {__esmLocal1 as local_clock_1};
export {__esmLocal2 as local_anonymous_31_86_2};
export {__esmLocal3 as local_model_3};
export {__esmLocal4 as local_rpc_4};
export {__esmLocal5 as local_sceneRpc_5};
export {__esmLocal6 as local_owned_6};
export {__esmLocal7 as local_data_7};
export {__esmLocal8 as local_note_8};
export {__esmLocal9 as local_release_9};
export {__esmLocal10 as local_reserve_10};
export {__esmLocal11 as local_claim_11};
export {__esmLocal12 as local_refreshTarget_12};
export {__esmLocal13 as local_tick_13};
export {__esmLocal14 as local_status_14};
export {__esmLocal15 as local_stop_15};
export {__esmLocal16 as local_start_16};
export {__esmLocal17 as local__handoff_17};
/* ---- [1] Khởi tạo + cấu hình C + trạng thái S ---- */
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,old=__getKVPV2(),carry=old?._handoff?.();old?.stop?.();

  const actor=String(W.__KVPV_OWN_ACTOR_ID||'');

  const C={enabled:true,pollMs:1000,entryRetryMs:15000,maxEntriesPerDay:8,entryTimeoutMs:25000,targetRefreshMs:10000,exitRetryMs:15000,exitMaxTries:6};

  const same=carry?.actor===actor,storage='kvpv.eightfloor.completed.'+actor;let completedDay=same?carry.completedDay:'';try{completedDay=W.localStorage?.getItem(storage)||completedDay;}catch(_){}

  const S={timer:null,phase:same&&carry.phase==='EXITING'?'EXITING':'WAITING',reason:'starting',day:same?carry.day:'',attempts:same?carry.attempts:0,entries:0,enteredAt:0,lastEntry:-Infinity,

    lastTarget:-Infinity,session:false,lease:false,stageAuto:null,claimKeys:new Set(same?carry.claimKeys:[]),claimPending:same?carry.claimPending:null,rewardConfirmed:same?carry.rewardConfirmed:0,

    lastError:'',history:[],exitAt:0,exitSentAt:0,exitTries:0,exitGaveUp:false};

  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});

  // clock() only resolves to the minute and Asia/Ho_Chi_Minh is a whole-hour
  // offset, so one Intl format per epoch-minute bucket is exact; tick/status
  // at 1Hz+ reuse it instead of formatToParts + map + fromEntries each call.
  let clockBucket=-1,clockValue=null;
/* ---- [2] Đồng hồ + boss + dữ liệu (clock, bossRunning, data, note) ---- */
  function clock(){const now=Date.now(),bucket=Math.floor(now/60000);
    if(bucket===clockBucket)return clockValue;
    const p=Object.fromEntries(formatter.formatToParts(new Date(now)).map(__captureESMFunction((__esmLocal2=(x=>[x.type,x.value])),"")));
    clockBucket=bucket;
    return clockValue={day:p.year+'-'+p.month+'-'+p.day,weekday:new Date(Date.UTC(+p.year,+p.month-1,+p.day)).getUTCDay(),minute:+p.hour*60+(+p.minute)};}
__esmLocal1=clock;

  const model=__captureESMFunction((__esmLocal3=(()=>W._Ba?._t8?._w_t?.ins)),"model");

  const rpc=__captureESMFunction((__esmLocal4=(()=>W._Ba?._t8?._Scn?.ins)),"rpc");

  const sceneRpc=__captureESMFunction((__esmLocal5=(()=>W._Ba?._sst?._Cht?.inst)),"sceneRpc");

  const owned=__captureESMFunction((__esmLocal6=(()=>{if(!actor)return actor;
    const id=W._Ba?._rJ?._O$?.ins?.actorId;
    return (id===actor||String(id??'')===actor)&&!W.__KVPV_UNIVERSAL_HALTED;})),"owned");

  // One HITRUN probe shape for reserve/tick/status: lite first, full fallback,
  // getter resolved once instead of twice per check.
  function bossRunning(){const h=__getKVPV5();return (h?.statusLite?.()??h?.status?.(false))?.running;}

  // lite (statusLite) skips the native rank read; every field it returns is
  // computed exactly as in the full snapshot.
  function data(lite){const c=clock(),m=model(),ba=W._Ba,id=Number(W._C?._Mn?._Cn?.currentID??ba?._$a?._yo?.ins?.intoSce?.[0]);

    const type=Number(W._ft?._po?.ins?.getCfgById?.(id)?.[7]??ba?._$a?.SceneUtil?.curScene);

    const event=ba?._sst?._ist?.inst?.getCpSceneStateByType?.(71);

    const serverTime=Number(W._Sa?.svrTime),next=Number(m?.nxtEnterTime);

    let farRing=false;try{farRing=W.KVPV_FAR_SCOPE?.status?.()?.inside===true;}catch(_){}

    return {day:c.day,scheduled:[0,1,3,5].includes(c.weekday)&&c.minute>=1260&&c.minute<1290,
      upcoming:[0,1,3,5].includes(c.weekday)&&c.minute>=1255&&c.minute<1260,
      farRing,

      ended:c.minute>=1290,map:id,type,inside:type===71,open:Number(event?.[2])===2,

      unlocked:ba?._Do?._Ho?.inst?.getFcIsOpen?.(903)===true,

      cooldownReady:!Number.isFinite(next)||next<=0||next<=(Number.isFinite(serverTime)&&serverTime>1e12?serverTime:Date.now()),
      serverTime:Number.isFinite(serverTime)?serverTime:null,nextEnterTime:Number.isFinite(next)?next:null,

      floor:Number(m?.curLayer)||null,score:m?.score??null,passed:m?.isPass===true,rank:lite?null:(m?.getRankInfo?.()??null)};}
__esmLocal7=data;

  function note(kind){if(S.history.length>=50)S.history.shift();S.history.push({at:Date.now(),kind,phase:S.phase});}
__esmLocal8=note;

  function saveCompleted(){try{W.localStorage?.setItem(storage,completedDay);}catch(_){}}
  function clearCompleted(){completedDay='';try{W.localStorage?.removeItem(storage);}catch(_){}note('STALE-COMPLETION-CLEARED');}

  // Completed/ended exits share one send shape; the checked rpc object is the
  // one called, resolved once instead of once for typeof and once to send.
/* ---- [3] Giữ chỗ / nhận thưởng (requestExit, release, reserve, claim) ---- */
  function requestExit(time,kind){const s=sceneRpc();if(typeof s?.rqEtScene!=='function')return false;
    S.phase='EXITING';S.exitSentAt=time;S.exitTries=1;s.rqEtScene(0);note(kind);return true;}

  function release(){if(S.lease)W.KVPV?.core?.scene?.release?.('combat','thien-the-8-tang');S.lease=false;const m=W._Ba?._Co?._Mo?.ins;

    if(owned()&&S.stageAuto===true&&m?.auto===false&&!__getKVPV4()?.hold?.())W.KVPV_STAGE_AUTO?.release?.('14-eight-floor',m,true);S.stageAuto=null;S.session=false;S.exitAt=0;S.exitSentAt=0;S.exitTries=0;S.exitGaveUp=false;}
__esmLocal9=release;

  function reserve(){

    const arbiter=W.KVPV?.core?.scene,m=W._Ba?._Co?._Mo?.ins;

    if(bossRunning())return false;

    if(typeof arbiter?.acquire!=='function')return false;

    if(S.stageAuto===null)S.stageAuto=m?.auto===true;

    if(m?.auto===true)W.KVPV_STAGE_AUTO?.request?.(m,'14-eight-floor',false,{priority:80,ttlMs:180000});

    if(arbiter.acquire('combat','thien-the-8-tang')!==true){release();return false;}S.lease=true;return true;

  }
__esmLocal10=reserve;

  function claim(d){const rankState=Number(d.rank?.[2]);
    if(S.claimPending&&rankState===2){S.rewardConfirmed++;S.claimPending=null;note('REWARD-CONFIRMED');}

    if(rankState!==1)return;
    const r=rpc();if(typeof r?.getMyAwards!=='function')return;

    const key=d.day+'/'+String(d.rank?.[0])+'/'+String(d.rank?.[1]);if(S.claimKeys.has(key))return;

    S.claimKeys.add(key);S.claimPending=key;r.getMyAwards();note('REWARD-REQUEST');

  }
__esmLocal11=claim;

/* ---- [4] refreshTarget + tick ---- */
  function refreshTarget(){const m=model();if(!m||typeof m.setAutoTarget!=='function')return;

    const boss=m.getSpeBossInfo?.(),activeBoss=!!boss?.[1]&&!boss?.[3];

    let target=1;
    if(!activeBoss){const current=Number(m.getAutoTarget?.());target=current===1||current===2?current:2;}

    if(target===1)m.setFirstBoss?.(false);m.setAutoTarget(target,true);S.lastTarget=Date.now();note('NATIVE-TARGET-'+target);

  }
__esmLocal12=refreshTarget;

  function tick(){if(__getKVPV3()?.manual===true)return;try{

    if(!C.enabled)return;
    // Session may momentarily be unavailable while the game reconnects.
    // Wait without sending commands; never permanently disable scheduled entry.
    if(!owned()){S.reason='actor_session_unavailable';return;}

    const d=data(),time=Date.now();if(S.day!==d.day){S.day=d.day;S.attempts=0;S.claimKeys.clear();}

    const top=d.inside&&(Number(W._Ba?._$a?._yo?.ins?.intoSce?.[3])===9||d.floor===9),chestDone=__getKVPV1()?.status?.()?.doneToday===true,rankState=Number(d.rank?.[2]);

    const floorCompletion=!top&&d.passed&&Number(d.floor)>=8&&rankState===2;
    if(chestDone||floorCompletion){completedDay=d.day;saveCompleted();}

    if(d.inside){

      if(!S.session){if(!reserve()){S.reason='scene_reserved_by_other_job';return;}S.session=true;S.entries++;S.enteredAt=time;S.lastTarget=-Infinity;rpc()?.getRankInfo?.();note('ENTRY-CONFIRMED');}

      if(!S.exitGaveUp)W.KVPV?.core?.scene?.renew?.('combat');claim(d);
      // A stale local completion marker must not eject an unfinished run.
      if(!top&&completedDay===d.day&&rankState!==2)clearCompleted();

      if(S.phase==='EXITING'){

        // A refused rqEtScene(0) used to park the actor here forever: this branch
        // returned before anything re-sent it, while renew('combat') above kept
        // the lease alive, so every other module queued behind a reason that read
        // as a normal wait. Retry on a timer, then stop renewing and say so.
        if(!S.exitGaveUp){

          if(!S.exitSentAt)S.exitSentAt=time;

          else if(time-S.exitSentAt>=C.exitRetryMs){

            if((S.exitTries=(Number(S.exitTries)||0)+1)>C.exitMaxTries){S.exitGaveUp=true;note('EXIT-TIMEOUT');}

            else{S.exitSentAt=time;const s=sceneRpc();if(typeof s?.rqEtScene==='function')s.rqEtScene(0);note('EXIT-RETRY');}

          }

        }

        S.reason=S.exitGaveUp?'exit_ack_timeout':'waiting_exit_confirmation';return;

      }

      if(completedDay===d.day&&!S.claimPending&&(!top||chestDone)){S.reason='completed_and_rewarded_exit';requestExit(time,'COMPLETED-EXIT-REQUEST');return;}

      if(top&&!chestDone){S.phase='CLAIMING_CHEST';S.reason='floor9_waiting_native_chest_ack';return;}

      S.phase=d.passed?'COMPLETED':'FIGHTING';S.reason=d.passed?'server_passed_8_floors':'native_event_combat';

      if(W._Ba?._rJ?._O$?.ins?.isDead!==true&&!d.passed&&time-S.lastTarget>=C.targetRefreshMs)refreshTarget();

      if(d.ended&&!d.open){if(!S.exitAt)S.exitAt=time;if(time-S.exitAt>=35000)requestExit(time,'EXIT-REQUEST');}

      return;

    }

    if(S.session){release();S.phase='WAITING';rpc()?.getRankInfo?.();note('LEFT-EVENT');}

    if(S.phase==='ENTERING'){

      if(time-S.lastEntry<C.entryTimeoutMs){S.reason='waiting_scene_71';return;}

      release();S.phase='WAITING';S.reason='entry_not_confirmed';note('ENTRY-TIMEOUT');

    }

    const quick=__getKVPV0()?.quickState?.(),job=quick?.job;

    // Daily reports idle in Vietnamese or English depending on its controller.
    let idle=job==null;
    if(!idle){const jobText=String(job).trim().toLowerCase();idle=jobText===''||jobText==='rảnh'||jobText==='ranh'||jobText==='idle';}

    const holdKey=__getKVPV4()?.hold?.()?.key;
    if(holdKey&&holdKey!=='thien_the'){S.reason='waiting_event_hold';return;}
    claim(d);

    if(completedDay===d.day&&!d.passed&&!chestDone)clearCompleted();
    if(completedDay===d.day){S.reason='completed_and_rewarded_today';return;}

    if(!d.scheduled){S.reason='waiting_schedule_window';return;}
    if(!d.open){S.reason='waiting_server_open';return;}
    if(!d.unlocked){S.reason='waiting_function_903_unlock';return;}

    if(d.passed){S.reason='already_passed';return;}

    const farRing=d.farRing===true;
    if(!idle&&!farRing){S.reason='waiting_daily_idle:'+String(job);return;}
    if(__getKVPV6()?.inside?.()===true&&!farRing){S.reason='waiting_tq_scope';return;}
    if(bossRunning()&&!farRing){S.reason='waiting_boss_job';return;}
    if(W._Ba?._$a?.SceneUtil?.isCommonScene!==true&&!farRing){S.reason='outside_common_scene';return;}

    if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='dead';return;}

    if(W._Ba?._cm?._q3t?.ins?.getHasTeams?.()){S.reason='in_team';return;}

    if(S.attempts>=C.maxEntriesPerDay){S.reason='entry_attempt_limit_today';return;}
    if(!d.cooldownReady){S.reason='waiting_native_enter_cooldown';return;}
    if(time-S.lastEntry<C.entryRetryMs){S.reason='entry_retry_backoff';return;}

    const entryRpc=sceneRpc();
    if(typeof entryRpc?.rqEtScene!=='function'){
      S.reason='native_entry_api_unavailable';return;
    }
    if(!reserve()&&!farRing){
      S.reason='scene_denied:'+String(W.KVPV?.core?.scene?.reason?.('combat','thien-the-8-tang')??'arbiter_unavailable');
      return;
    }

    try{W.KVPV_ENTRY_LEDGER?.observe(7101,{remaining:Math.max(0,C.maxEntriesPerDay-S.attempts),source:'eight_floor_attempts'});}catch(_){}
    S.lastEntry=time;S.attempts++;S.phase='ENTERING';S.reason='waiting_scene_71';note('ENTRY-REQUEST');entryRpc.rqEtScene(7101);

  }catch(e){S.lastError=String(e?.message||e);S.reason='error';}}
__esmLocal13=tick;

  // One data() snapshot per status call (was two, incl. a second getRankInfo
  // just to read .day for doneToday).
/* ---- [5] status / stop / start + KVPV_EIGHT_FLOOR ---- */
  function status(){const d=data();return {...d,enabled:C.enabled,phase:S.phase,reason:S.reason,entryAttempts:S.attempts,exitTries:S.exitTries,exitGaveUp:S.exitGaveUp,
      actorMatches:!!owned(),timerActive:S.timer!==null,
      dailyJob:__getKVPV0()?.quickState?.()?.job??null,
      commonScene:W._Ba?._$a?.SceneUtil?.isCommonScene===true,
      manualPolicy:__getKVPV3()?.manual===true,
      inTeam:!!W._Ba?._cm?._q3t?.ins?.getHasTeams?.(),
      bossRunning:bossRunning()===true,

    completedDay,doneToday:completedDay===d.day,confirmedEntries:S.entries,rewardPending:!!S.claimPending,rewardConfirmed:S.rewardConfirmed,lastError:S.lastError,history:S.history.slice()};}
__esmLocal14=status;

  function stop(){C.enabled=false;if(S.timer!=null){(__getKVPV7()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}release();S.phase='OFF';S.reason='stopped';return {enabled:false};}
__esmLocal15=stop;

  function start(){C.enabled=true;if(S.timer==null){const schedule=__getKVPV7()?.timers?.setInterval??W.setInterval;if(typeof schedule==='function')S.timer=schedule(tick,C.pollMs);}tick();return status();}
__esmLocal16=start;

  W.KVPV_EIGHT_FLOOR=Object.freeze({start,stop,status,
    // Daily readiness only needs schedule flags, so lite data() skips the
    // native rank read and status() extras (quickState/team/boss probes).
    statusLite(){const d=data(true);return {enabled:C.enabled,scheduled:d.scheduled,upcoming:d.upcoming,farRing:d.farRing,
      open:d.open,unlocked:d.unlocked,inside:d.inside,passed:d.passed,
      cooldownReady:d.cooldownReady,doneToday:completedDay===d.day};},
    sync:tick,_handoff:__captureESMFunction((__esmLocal17=(()=>({actor,completedDay,day:S.day,attempts:S.attempts,phase:S.phase,claimKeys:[...S.claimKeys],claimPending:S.claimPending,rewardConfirmed:S.rewardConfirmed}))),"_handoff")});start();

})),""))();

}
export {getKVPV_EIGHT_FLOOR} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_EIGHT_FLOOR(){return globalThis.KVPV_EIGHT_FLOOR;},
});