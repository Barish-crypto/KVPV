/* ===== KVPV SRC =====
 * Tiên Phủ: nhận nhiệm vụ đã xong + mốc năng động; executor cho nhiệm vụ
 * hạn giờ cfg[6]=2 (id7 Diệt Ma Binh event2, 8/9/10) khi event đang mở.
 * Panel209 nút Đến tab0 chỉ notify5409 đổi tab (client), tab1/2 mới
 * rqEtScene(2241,0)+notify5408 — executor đi thẳng đường tab1/2, giữ lease
 * scene+ui, selectTar(1,-1) event2/3 hoặc selectTar(3,gatherId) event4/5,
 * progress -> claim -> exit/release. cfg[6]=1 chỉ claim, không xây/tiêu.
 * Chấm đỏ 84 claim-only đi cùng đường thưởng. Không nâng nhà/mua/xây.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + trạng thái S + lưu / đọc
 *   2. Đọc sự kiện / cảnh / nhiệm vụ (eventIsOpen, query, sceneProof2241, taskDetail)
 *   3. Lease + thoát cảnh (acquireLeases, releaseLeases, exitScene)
 *   4. Xử lý cảnh + cổng executor (handleScene, executorGate, maybeEnter)
 *   5. goTask + tick
 *   6. start / stop / status + KVPV_XIANFU_TASKS
 */
import {getKVPV_ENTRY_POLICY as __getKVPV0,getKVPV_RED_DOT_MODULE as __getKVPV1,getKVPV_V1 as __getKVPV2,getKVPV_XIANFU_TASKS as __getKVPV3} from '../api.mjs';
export function call_KVPV_XIANFU_TASKS_start(...args){const target=globalThis["KVPV_XIANFU_TASKS"];const fn=globalThis["KVPV_XIANFU_TASKS"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_XIANFU_TASKS.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_XIANFU_TASKS_stop(...args){const target=globalThis["KVPV_XIANFU_TASKS"];const fn=globalThis["KVPV_XIANFU_TASKS"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_XIANFU_TASKS.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_XIANFU_TASKS_tick(...args){const target=globalThis["KVPV_XIANFU_TASKS"];const fn=globalThis["KVPV_XIANFU_TASKS"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_XIANFU_TASKS.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_XIANFU_TASKS_status(...args){const target=globalThis["KVPV_XIANFU_TASKS"];const fn=globalThis["KVPV_XIANFU_TASKS"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_XIANFU_TASKS.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_XIANFU_TASKS__handoff(...args){const target=globalThis["KVPV_XIANFU_TASKS"];const fn=globalThis["KVPV_XIANFU_TASKS"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_XIANFU_TASKS._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_dateKey_1};
export {__esmLocal2 as local_model_2};
export {__esmLocal3 as local_api_3};
export {__esmLocal4 as local_cfgApi_4};
export {__esmLocal5 as local_owned_5};
export {__esmLocal6 as local_persist_6};
export {__esmLocal7 as local_restore_7};
export {__esmLocal8 as local_eventIsOpen_8};
export {__esmLocal9 as local_query_9};
export {__esmLocal10 as local_tick_10};
export {__esmLocal11 as local_anonymous_46_33_11};
export {__esmLocal12 as local_start_12};
export {__esmLocal13 as local_stop_13};
export {__esmLocal14 as local_status_14};
export {__esmLocal15 as local_anonymous_93_33_15};
export {__esmLocal16 as local__handoff_16};
/* ---- [1] Khởi tạo + trạng thái S + lưu / đọc ---- */
export function initialize(){
/* Auto-claim only verified, completed Immortal Home tasks.
 * Read task state from the native model and use the game's reward API.
 * Never start upgrades, purchases, building, or activity entry. */
(__captureESMFunction((__esmLocal0=(() => {
  'use strict';
  const W=window,old=__getKVPV3(),carry=old?._handoff?.();old?.stop?.('reload');
  const actor=String(W.__KVPV_OWN_ACTOR_ID||'');
  let kvpvVnDayStamp=-1,kvpvVnDayText='';
  const dateKey=__captureESMFunction((__esmLocal1=(()=>{const stamp=Math.floor((Date.now()+25200000)/86400000);if(stamp!==kvpvVnDayStamp){kvpvVnDayStamp=stamp;kvpvVnDayText=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());}return kvpvVnDayText;})),"dateKey");
  let day=dateKey();
  const storageKey='KVPV_XIANFU_TASKS_V1_'+actor;
  const S={enabled:true,timer:null,lastQuery:0,lastClaim:0,claims:new Map(),retryCounts:new Map(),sentAt:[],acked:0,
    reason:'waiting_model',lastError:'',exec:null,execAttempts:{},lastSelectAt:0,lastExitAt:0,lastGo:null};
  const model=__captureESMFunction((__esmLocal2=(()=>W._Ba?._Q9?._ttt?.ins)),"model");
  const api=__captureESMFunction((__esmLocal3=(()=>W._Ba?._Q9?._$dt?.ins)),"api");
  const cfgApi=__captureESMFunction((__esmLocal4=(()=>W._ft?._ubt?.ins)),"cfgApi");
  function owned(){return !!actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&
    !W.__KVPV_UNIVERSAL_HALTED&&__getKVPV0()?.manual!==true;}
__esmLocal5=owned;

  function persist(){try{sessionStorage.setItem(storageKey,JSON.stringify({day,sentAt:S.sentAt,claims:[...S.claims]}));}catch(_){}}
__esmLocal6=persist;

  function restore(){
    if(carry?.actor===actor){S.sentAt=carry.sentAt||[];S.claims=new Map(carry.claims||[]);S.acked=carry.acked||0;return;}
    try{const x=JSON.parse(sessionStorage.getItem(storageKey)||'null');
      if(x?.day===day&&Array.isArray(x.sentAt)&&Array.isArray(x.claims)){S.sentAt=x.sentAt;S.claims=new Map(x.claims);}}
    catch(_){}
  }
__esmLocal7=restore;

/* ---- [2] Đọc sự kiện / cảnh / nhiệm vụ ---- */
  function eventIsOpen(conf){
    const type=Number(conf?.[6]);
    if(type===1)return true;
    if(type===2){const eventId=Number(conf?.[3]?.[0]);
      return Number.isSafeInteger(eventId)&&eventId>0&&model()?.CheckEventIsOpen?.(eventId)===true;}
    return false;
  }
__esmLocal8=eventIsOpen;

  function query(){
    const r=api();if(!r||typeof r.getXianfuTaskList!=='function')return false;
    S.lastQuery=Date.now();r.getXianfuTaskList();return true;
  }
__esmLocal9=query;

  const FILE='86-xianfu-tasks.js';
  const currentMap=()=>Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
  function sceneProof2241(){
    const scene=W._Ba?._$a?._yo?.ins,live=Number(W._C?._Mn?._Cn?.currentID),
      into=Number(scene?.intoSce?.[0]),cur=Number(scene?.curSceneId);
    let cfgType=null;try{const cfg=W._ft?._po?.ins?.getCfgById?.(2241);
      cfgType=cfg?Number(cfg[7]):null;}catch(_){cfgType=null;}
    const ok=live===2241&&into===2241&&(cur===2241||!(cur>0))&&
      (cfgType===15||cfgType===null||Number.isNaN(cfgType));
    return {ok,live,into,cur,cfgType,
      reason:ok?'scene_proof_2241_type15':'scene_2241_proof_mismatch'};
  }
  function taskDetail(row){
    const id=Number(row?.[0]),conf=cfgApi()?.getCfgById?.(id);
    const type=Number(conf?.[6]),eventId=type===2?Number(conf?.[3]?.[0]):null;
    return {id,progress:Number(row?.[1]),state:Number(row?.[2]),
      name:typeof conf?.[2]==='string'?conf[2]:null,type,
      params:Array.isArray(conf?.[3])?conf[3].slice(0,4):null,eventId,
      eventOpen:type===2?model()?.CheckEventIsOpen?.(eventId)===true:null,
      goAction:Number(row?.[2])===1?'claim':Number(row?.[2])===2?'claimed':
        type===2?'enter_2241_variant0':type===1?'claim_only_no_build_spend':'unknown_cfg_type'};
  }
  function activityDetail(m){
    const thresholds=Array.isArray(m?.taskActivesValue)?m.taskActivesValue.map(Number):[],
      claimed=Array.isArray(m?.getDcs)?m.getDcs.slice():[],value=Number(m?.taskValue);
    const nextThreshold=thresholds.find((t,i)=>Number.isFinite(t)&&t>value&&!claimed.includes(i))??null;
    return {value:Number.isFinite(value)?value:null,thresholds,claimedIndexes:claimed,nextThreshold};
  }
/* ---- [3] Lease + thoát cảnh ---- */
  function acquireLeases(){
    const bm=W.KVPV_BOT_MANAGER;if(!bm?.acquire)return true; // offline tests
    const scene=bm.acquire('scene',FILE,30000);
    if(scene?.ok===false)return false;
    const ui=bm.acquire('ui',FILE,30000);
    if(ui?.ok===false){bm.release?.('scene',FILE);return false;}
    return true;
  }
  function releaseLeases(){
    try{W.KVPV_BOT_MANAGER?.release?.('scene',FILE);}catch(_){}
    try{W.KVPV_BOT_MANAGER?.release?.('ui',FILE);}catch(_){}
  }
  function exitScene(reason){
    const now=Date.now();
    if(now-S.lastExitAt<5000)return {ok:false,reason:'exit_throttled'};
    S.lastExitAt=now;
    const guard=W.KVPV_SCENE_ENTRY_GUARD;
    if(typeof guard?.exit==='function'){
      const r=guard.exit('xianfu:'+reason,{xianfu2241:true,map:2241});
      if(r?.ok===true)return r;
      // Fall through to native exitDungeon semantics rqEtScene(0) only
      // when proof holds; guard refusal for user_ui/manual/event stands.
      if(!['not_in_mission'].includes(String(r?.reason)))return r;
    }
    if(!sceneProof2241().ok)return {ok:false,reason:'scene_2241_proof_mismatch'};
    const controller=W._Ba?._sst?._Cht?.inst;
    if(typeof controller?.rqEtScene!=='function')return {ok:false,reason:'no_scene_controller'};
    if(typeof controller.checkEnterScene==='function'&&controller.checkEnterScene(0,false)!==true)
      return {ok:false,reason:'native_denied'};
    controller.rqEtScene(0,1);
    return {ok:true,reason,map:2241,via:'native_exitDungeon_rqEtScene0'};
  }
  function finishExec(reason){
    const exec=S.exec;S.exec=null;releaseLeases();S.reason=reason;
    S.lastGo={at:Date.now(),id:exec?.id??null,eventId:exec?.eventId??null,reason};
  }
  function gatherId(eventId){
    const m=model(),cfg=W._ft?._Gdt?.ins;
    if(typeof cfg?.getCfgByLvAndWheel!=='function')return null;
    let conf=null;try{conf=cfg.getCfgByLvAndWheel(m?.fsLv,m?.homeEvents?.[3]);}catch(_){conf=null;}
    const id=eventId===4?Number(conf?.[6]?.[1]):eventId===5?Number(conf?.[7]?.[1]):null;
    return Number.isSafeInteger(id)&&id>0?id:null;
  }
  // Inside 2241 owner. Returns true when tick is consumed.
/* ---- [4] Xử lý cảnh + cổng executor ---- */
  function handleScene(now){
    const m=model(),rows=m?.taskList;
    if(currentMap()!==2241){
      if(S.exec&&now-S.exec.enteredAt>30000){finishExec('xianfu_entry_timeout_no_scene');return true;}
      return false;
    }
    if(!S.exec){
      // Arrived without executor (manual Đến / native replay): adopt only
      // an open cfg6=2 state0 task matching homeEvents; otherwise idle-exit
      // is 93/02's job, claim-only here.
      const open=Array.isArray(rows)?rows.map(taskDetail).find(t=>t.type===2&&t.state===0&&t.eventOpen):null;
      if(!open)return false;
      if(!acquireLeases()){S.reason='xianfu_scene_lease_waiting';return true;}
      S.exec={id:open.id,eventId:open.eventId,enteredAt:now,progress:open.progress,
        progressAt:now,adopted:true,claimSentAt:0};
    }
    const exec=S.exec;acquireLeases(); // renew
    const proof=sceneProof2241();
    if(!proof.ok){
      S.reason=proof.reason;
      if(now-exec.enteredAt>30000){exitScene('proof_mismatch');finishExec('xianfu_proof_mismatch_exit');}
      return true;
    }
    const row=Array.isArray(rows)?rows.find(r=>Number(r?.[0])===exec.id):null;
    if(!row){S.reason='waiting_task_list_inside_2241';return true;}
    const task=taskDetail(row);
    if(task.progress!==exec.progress){exec.progress=task.progress;exec.progressAt=now;}
    if(task.state===2){exitScene('task_claimed');finishExec('xianfu_task_done_exit');return true;}
    if(task.state===1){
      if(!exec.claimSentAt){
        exec.claimSentAt=now;
        try{const r=api()?.getXianFuTaskAward?.([exec.id]);
          if(r===false)throw Error('native_reward_api_returned_false');
          S.reason='xianfu_progress_claim_requested';}
        catch(e){S.lastError=String(e?.message||e);S.reason='xianfu_claim_uncertain';}
      }else if(now-exec.claimSentAt>30000){
        exitScene('claim_ack_timeout');finishExec('xianfu_claim_timeout_exit');
      }else S.reason='waiting_xianfu_claim_ack_inside_2241';
      return true;
    }
    if(task.eventOpen!==true){
      exitScene('event_closed');finishExec('xianfu_event_closed_exit');return true;
    }
    if(now-exec.progressAt>180000){
      exitScene('no_progress');finishExec('xianfu_no_progress_timeout_exit');return true;
    }
    if(now-S.lastSelectAt>=3000){
      const user=W._Ba?._rJ?._O$?.ins;
      if(typeof user?.selectTar!=='function'){S.reason='waiting_selectTar_api';return true;}
      S.lastSelectAt=now;
      if(exec.eventId===2||exec.eventId===3){user.selectTar(1,-1);S.reason='xianfu_event'+exec.eventId+'_selectTar_monster';}
      else if(exec.eventId===4||exec.eventId===5){
        const gid=gatherId(exec.eventId);
        if(!gid){S.reason='xianfu_gather_id_unknown';return true;}
        user.selectTar(3,gid);S.reason='xianfu_event'+exec.eventId+'_selectTar_gather_'+gid;
      }else S.reason='xianfu_event_unhandled_'+exec.eventId;
    }
    return true;
  }
  function executorGate(){return '';}
  function maybeEnter(now,m,rows){
    const candidate=rows.map(taskDetail).find(t=>t.type===2&&t.state===0&&t.eventOpen);
    if(!candidate)return false;
    const attempts=Number(S.execAttempts[candidate.id]||0);
    if(attempts>=3){S.reason='xianfu_executor_attempt_cap';return true;}
    const gate=executorGate();
    if(gate){S.reason='xianfu_executor_deferred_'+gate;return true;}
    if(currentMap()===2241)return handleScene(now);
    const scene=W._Ba?._$a?._yo?.ins;
    if(scene?.isInMission===true){S.reason='xianfu_executor_deferred_in_mission';return true;}
    if(!acquireLeases()){S.reason='xianfu_executor_lease_waiting';return true;}
    const controller=W._Ba?._sst?._Cht?.inst;
    if(typeof controller?.rqEtScene!=='function'){
      releaseLeases();S.reason='waiting_scene_controller';return true;}
    S.execAttempts[candidate.id]=attempts+1;
    m.type=0;
    let result;try{result=controller.rqEtScene(2241,0);}catch(e){result=false;S.lastError=String(e?.message||e);}
    if(result===false){
      releaseLeases();S.reason='xianfu_entry_refused';S.lastGo={at:now,id:candidate.id,reason:S.reason};
      return true;
    }
    try{W._Sa?.notify?.event?.(5408,0);}catch(_){}
    try{if(W._j?.ins?.isOpened?.(209))W._j.ins.close(209);}catch(_){}
    S.exec={id:candidate.id,eventId:candidate.eventId,enteredAt:now,
      progress:candidate.progress,progressAt:now,adopted:false,claimSentAt:0};
    S.reason='xianfu_entered_2241_task_'+candidate.id+'_event_'+candidate.eventId;
    return true;
  }
/* ---- [5] goTask + tick ---- */
  function goTask(id){
    const m=model(),rows=m?.taskList;
    const row=Array.isArray(rows)?rows.find(r=>Number(r?.[0])===Number(id)):null;
    if(!row)return {ok:false,reason:'xianfu_task_not_found'};
    const task=taskDetail(row);
    if(task.state!==0)return {ok:false,reason:'xianfu_task_not_incomplete',task};
    if(task.type===1)return {ok:false,reason:'xianfu_daily_claim_only_no_build_spend',task};
    if(task.type!==2)return {ok:false,reason:'xianfu_unknown_cfg_type',task};
    if(!task.eventOpen)return {ok:false,reason:'xianfu_timed_event_closed',task};
    if(!owned())return {ok:false,reason:'actor_or_manual_guard',task};
    const entered=maybeEnter(Date.now(),m,rows);
    return {ok:!!S.exec,reason:S.reason,task,entered};
  }

  function tick(){
    if(!S.enabled)return;
    if(!owned()){S.reason=actor?'actor_or_manual_guard':'waiting_actor';return;}
    try{if(handleScene(Date.now()))return;}catch(e){S.lastError=String(e?.message||e);S.reason='xianfu_scene_error';return;}
    if(__getKVPV1()?.ownsProgression?.()){
      // Red84 owns claims; executor entry still needs an owner when no
      // claimable work exists, so only delegate when nothing to enter.
      const m0=model(),rows0=m0?.taskList;
      const enterable=Array.isArray(rows0)&&rows0.map(taskDetail).some(t=>t.type===2&&t.state===0&&t.eventOpen);
      const claimable=Array.isArray(rows0)&&rows0.some(r=>Number(r?.[2])===1);
      if(!enterable||claimable){S.reason='delegated_to_red_dot_module';return;}
    }
    try{
      const today=dateKey();if(today!==day){day=today;S.claims.clear();S.sentAt=[];persist();}
      const now=Date.now(),m=model(),r=api(),rows=m?.taskList;
      if(!m||!r){S.reason='waiting_xianfu_model';return;}
      if(now-S.lastQuery>=10*60*1000&&!query()){S.reason='waiting_task_api';return;}
      if(!Array.isArray(rows)){S.reason='waiting_task_list';return;}
      const sent=S.sentAt.filter(__captureESMFunction((__esmLocal11=(t=>Number.isFinite(t)&&now-t<60*60*1000)),""));S.sentAt=sent;
      if(sent.length>=15){S.reason='hourly_claim_limit';return;}
      if(now-S.lastClaim<4000){S.reason='claim_cooldown';return;}
      const config=cfgApi();if(typeof config?.getCfgById!=='function'){S.reason='waiting_task_config';return;}
      const activeRows=m.taskActivesValue,claimedRows=m.getDcs,activeValue=Number(m.taskValue);
      if(Array.isArray(activeRows)&&Array.isArray(claimedRows)&&Number.isFinite(activeValue)&&
        typeof r.getXianFuActivaAward==='function'){
        for(let index=0;index<activeRows.length;index++){
          const key='activity:'+index,threshold=Number(activeRows[index]);
          if(claimedRows.includes(index)){if(S.claims.delete(key)){S.retryCounts.delete(key);S.acked++;persist();}continue;}
          const activeLock=S.claims.get(key);
          if(activeLock&&now-Number(activeLock.at||0)>30000){
            const tries=Number(S.retryCounts.get(key)||0)+1;
            S.retryCounts.set(key,tries);S.claims.delete(key);
            if(tries>=3)continue;
          }
          if(Number.isFinite(threshold)&&threshold>0&&activeValue>=threshold&&!S.claims.has(key)&&Number(S.retryCounts.get(key)||0)<3){
            const record={status:'waiting_server_ack',at:now};
            S.claims.set(key,record);S.sentAt.push(now);S.lastClaim=now;persist();
            try{const result=r.getXianFuActivaAward([index]);
              if(result===false)throw Error('native_reward_api_returned_false');
              S.reason='activity_reward_requested_waiting_ack';}
            catch(e){record.error=String(e?.message||e);S.reason='activity_reward_uncertain';S.lastError=record.error;persist();}
            return; // One reward RPC at a time; wait for the native claimed-index list.
          }
        }
      }
      for(const row of rows){
        if(!Array.isArray(row)||row.length<3)continue;
        const id=Number(row[0]),state=Number(row[2]);
        if(!Number.isSafeInteger(id)||id<0)continue;
        const lock=S.claims.get(id);
        if(state===2){if(S.claims.delete(id)){S.retryCounts.delete(id);S.acked++;persist();}continue;}
        if(lock&&now-Number(lock.at||0)>30000){
          const tries=Number(S.retryCounts.get(id)||0)+1;
          S.retryCounts.set(id,tries);S.claims.delete(id);
          if(tries>=3)continue;
        }
        if(state===0)continue;
        if(state!==1||S.claims.has(id)||Number(S.retryCounts.get(id)||0)>=3)continue;
        const conf=config.getCfgById(id);if(!conf||!eventIsOpen(conf))continue;
        if(typeof r.getXianFuTaskAward!=='function'){S.reason='waiting_reward_api';return;}
        const record={status:'waiting_server_ack',at:now};
        S.claims.set(id,record);S.sentAt.push(now);S.lastClaim=now;persist();
        try{const result=r.getXianFuTaskAward([id]);
          if(result===false)throw Error('native_reward_api_returned_false');
          S.reason='reward_requested_waiting_ack';
        }catch(e){record.error=String(e?.message||e);S.reason='reward_request_uncertain';S.lastError=record.error;persist();}
        return; // One claim at a time; never replay an uncertain request.
      }
      if(maybeEnter(now,m,rows))return;
      const incomplete=rows.map(taskDetail).filter(t=>t.state===0);
      S.reason=incomplete.length?'xianfu_incomplete_'+incomplete.map(t=>t.id+':'+t.goAction).join(',').slice(0,120)
        :'no_verified_completed_task';
    }catch(e){S.lastError=String(e?.message||e);S.reason='error';}
  }
__esmLocal10=tick;

/* ---- [6] start / stop / status + KVPV_XIANFU_TASKS ---- */
  function start(){if(S.timer!==null)return status();S.enabled=true;
    S.timer=(__getKVPV2()?.timers?.setInterval??W.setInterval)(tick,5000);tick();return status();}
__esmLocal12=start;

  function stop(reason='manual'){S.enabled=false;S.reason=reason;S.exec=null;releaseLeases();
    if(S.timer!==null)(__getKVPV2()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}
__esmLocal13=stop;

  function status(){const m=model(),rows=m?.taskList;
    return {enabled:S.enabled,actor,reason:S.reason,trackedClaims:[...S.claims.entries()],
    sentLastHour:S.sentAt.filter(__captureESMFunction((__esmLocal15=(t=>Date.now()-t<60*60*1000)),"")).length,acked:S.acked,
    retryCounts:Object.fromEntries(S.retryCounts),lastError:S.lastError,
    activity:m?activityDetail(m):null,
    tasks:Array.isArray(rows)?rows.map(taskDetail):null,
    homeEvents:Array.isArray(m?.homeEvents)?m.homeEvents.slice(0,5):null,
    exec:S.exec?{active:true,...S.exec}:null,execAttempts:{...S.execAttempts},
    scene2241:sceneProof2241(),lastGo:S.lastGo};}
__esmLocal14=status;

  restore();
  W.KVPV_XIANFU_TASKS=Object.freeze({start,stop,tick,status,goTask,_handoff:__captureESMFunction((__esmLocal16=(()=>({actor,sentAt:S.sentAt,
    claims:[...S.claims.entries()],acked:S.acked}))),"_handoff")});
  start();
})),""))();

}
export {getKVPV_XIANFU_TASKS} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_XIANFU_TASKS(){return globalThis.KVPV_XIANFU_TASKS;},
});