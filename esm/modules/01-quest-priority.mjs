/* ===== KVPV SRC =====
 * Quest-first (Abigail, 2026-12-17): chưa xong nhiệm vụ thì không chạy
 * Thiên Quan/Linh Lung/Phù Văn. Module này không còn tự mở Thiên Quan để
 * farm EXP; nó chỉ báo remainingWork() cho gate và trả lại cài đặt phụ
 * (sides/director) đã lưu bởi chính sách farm cấp cũ.
 * Đọc taskInfo từ _Ba._zIt._FIt và tên từ getTaskCfgById.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + trạng thái S + BLOCK_PATTERNS
 *   2. Đọc nhiệm vụ (task, sampleExp, levelGoal, noExecutorQuest, nextDailyResetAt)
 *   3. Ưu tiên (hasPriority, blocks, pauseSides, restore)
 *   4. sync + remainingWork
 *   5. stop / start + KVPV_QUEST_PRIORITY
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_DAILY as __getKVPV2,getKVPV_ENTRY_POLICY as __getKVPV3,getKVPV_EVENT_PRIORITY as __getKVPV4,getKVPV_HITRUN1 as __getKVPV5,getKVPV_QUEST_PRIORITY as __getKVPV6,getKVPV_REBORN_GOALS as __getKVPV7,getKVPV_RED_DOT_MODULE as __getKVPV8,getKVPV_TIENVI_GOALS as __getKVPV9,getKVPV_UPGRADES as __getKVPV10,getKVPV_V1 as __getKVPV11,getKVPV_V866 as __getKVPV12} from '../api.mjs';
export function call_KVPV_QUEST_PRIORITY_start(...args){const target=globalThis["KVPV_QUEST_PRIORITY"];const fn=globalThis["KVPV_QUEST_PRIORITY"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_QUEST_PRIORITY.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUEST_PRIORITY_stop(...args){const target=globalThis["KVPV_QUEST_PRIORITY"];const fn=globalThis["KVPV_QUEST_PRIORITY"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_QUEST_PRIORITY.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUEST_PRIORITY_sync(...args){const target=globalThis["KVPV_QUEST_PRIORITY"];const fn=globalThis["KVPV_QUEST_PRIORITY"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_QUEST_PRIORITY.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUEST_PRIORITY_hasPriority(...args){const target=globalThis["KVPV_QUEST_PRIORITY"];const fn=globalThis["KVPV_QUEST_PRIORITY"]?.["hasPriority"];if(typeof fn!=='function')throw Error("KVPV_QUEST_PRIORITY.hasPriority is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUEST_PRIORITY_blocks(...args){const target=globalThis["KVPV_QUEST_PRIORITY"];const fn=globalThis["KVPV_QUEST_PRIORITY"]?.["blocks"];if(typeof fn!=='function')throw Error("KVPV_QUEST_PRIORITY.blocks is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUEST_PRIORITY_status(...args){const target=globalThis["KVPV_QUEST_PRIORITY"];const fn=globalThis["KVPV_QUEST_PRIORITY"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_QUEST_PRIORITY.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_QUEST_PRIORITY__handoff(...args){const target=globalThis["KVPV_QUEST_PRIORITY"];const fn=globalThis["KVPV_QUEST_PRIORITY"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_QUEST_PRIORITY._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_3_1_0};
export {__esmLocal1 as local_norm_1};
export {__esmLocal2 as local_owned_2};
export {__esmLocal3 as local_task_3};
export {__esmLocal4 as local_levelGoal_4};
export {__esmLocal5 as local_hasPriority_5};
export {__esmLocal6 as local_blocks_6};
export {__esmLocal7 as local_pauseSides_7};
export {__esmLocal8 as local_restore_8};
export {__esmLocal9 as local_safe_9};
export {__esmLocal10 as local_hongOpen_10};
export {__esmLocal11 as local_sync_11};
export {__esmLocal12 as local_anonymous_76_59_12};
export {__esmLocal13 as local_stop_13};
export {__esmLocal14 as local_start_14};
export {__esmLocal15 as local_status_15};
export {__esmLocal16 as local__handoff_16};
/* ---- [1] Khởi tạo + trạng thái S + BLOCK_PATTERNS ---- */
export function initialize(){


(__captureESMFunction((__esmLocal0=(() => {
  'use strict';
  const W=window,old=__getKVPV6(),carry=old?._handoff?.();old?.stop?.('reload');
  const actor=String(W.__KVPV_OWN_ACTOR_ID||'');
  const S={enabled:true,timer:null,work:carry?.actor===actor?carry.work:null,reason:'waiting_task',lastError:'',expSample:null,expPerMin:null,expReason:'exp_sample_warming'};
  const QUEST_STATES=new Set([0,1,2,3]),LEVEL_STATES=new Set([0,1,3]);
  const LEVEL_EXCLUDE_RE=/phu van|co bao|trang bi|than khi|ky nang|pet|canh|tu vi|thien phu|ngoc|cuong hoa|tien vi|thoi trang|linh thu|phuc oa|bien than|nhan cuoi|than binh|linh duc|thu cuoi/;
  const LEVEL_TITLE_RE=/(?:dat|len|tang)\s+cap\b|\bcap\s+(?:nhan vat|dat|den)|nhan vat.{0,22}cap|\b(?:level|lv)\s*\d/;
  const LEVEL_SLASH_RE=/(\d{1,4})\s*\/\s*(\d{1,4})\b/,LEVEL_CAP_RE=/(?:cap|level|lv)\s*(\d{1,4})\b/;
  const ESCORT_RE=/ho tong tien nu/;
  const BLOCK_PATTERNS={daily_trial:/thi luyen|pho ban ngay/,beast_island:/than thu dao|phuong huyet|long phach/,summon_boss:/trieu hoi.*boss|boss.*trieu hoi/,rune_boss:/phu van/};
  const NO_TOUCH_ACTIONS=new Set([219,220,221,222,679,24,25]);
  const NO_TOUCH_LOCKS=new Set([2301,2311,2321,2331,2721,2081,2071]);
  const NO_TOUCH_LABEL_RE=/than binh|thoi trang|linh duc|linh ti\b|phi phong|boi duong linh thu|boi duong ngu thu|pho ban linh thu|pho ban thu cuoi|pho server/;
  const NO_TOUCH_CTX_RE=/pho|server|hu khong|pho ban|thu cuoi|linh thu|ngu thu/;
  // Quest names repeat every tick; a one-entry memo keeps norm() off the
  // NFD/regex chain for the common same-name case. Pure function, exact hit.
  let normIn,normOut='';
  const norm=__captureESMFunction((__esmLocal1=(x=>{if(x===normIn)return normOut;normIn=x;
    return normOut=String(x||'').replace(/<[^>]*>/g,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();})),"norm");
  const owned=__captureESMFunction((__esmLocal2=(()=>actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");
/* ---- [2] Đọc nhiệm vụ (task, sampleExp, levelGoal, noExecutorQuest) ---- */
  function task(){const row=W._Ba?._zIt?._FIt?.ins?.taskInfo;if(!Array.isArray(row)||row[0]==null)return null;
    const cfg=W._ft?.__Z?.ins?.getTaskCfgById?.(row[0]);if(!cfg)return null;
    // Client taskInfo=[id,state,progress]; a level quest carries
    // progress[0]=[?,current,target] (e.g. 967/970). Title parsing alone
    // missed/misread it, so progress is the primary source.
    const prog=Array.isArray(row[2])&&Array.isArray(row[2][0])?row[2][0]:null;
    const pc=Number(prog?.[1]),pt=Number(prog?.[2]);
    return {id:String(row[0]),state:Number(row[1]),name:String(cfg[1]||''),action:Number(cfg[6]),
      progressCurrent:Number.isSafeInteger(pc)?pc:null,
      progressTarget:Number.isSafeInteger(pt)&&pt>0?pt:null};
  }
  // EXP rate from user.exp/level. Same-level delta is exact; a level-up
  // segment needs the human cfg getExp(level) total to stay exact, so
  // without it that segment is reported unknown instead of guessed.
  function sampleExp(){
    const u=W._Ba?._rJ?._O$?.ins,level=Number(u?.level),exp=Number(u?.exp),now=Date.now();
    if(!Number.isSafeInteger(level)||level<=0||!Number.isFinite(exp)||exp<0){
      S.expReason='exp_field_unavailable';return;}
    const prev=S.expSample;
    if(!prev){S.expSample={at:now,level,exp};S.expReason='exp_sample_warming';return;}
    if(now-prev.at<10000)return;
    let gained=null;
    if(level===prev.level)gained=exp-prev.exp;
    else if(level>prev.level){
      const getExp=W._ft?.__Z?.ins?.getExp;
      if(typeof getExp==='function'){
        let total=0,ok=true;
        for(let lv=prev.level;lv<level;lv++){const need=Number(getExp(lv));
          if(!Number.isFinite(need)||need<=0){ok=false;break;}total+=need;}
        if(ok)gained=(total-prev.exp)+exp;
      }
    }
    S.expSample={at:now,level,exp};
    if(gained===null||gained<0){S.expPerMin=null;S.expReason='exp_levelup_total_unknown';return;}
    S.expPerMin=Math.round(gained/((now-prev.at)/60000)*10)/10;
    S.expReason=gained===0?'exp_zero_in_sample_window':'measured_user_exp';
  }
__esmLocal3=task;

  // Optional q lets status()/blocks() share one task() snapshot per call.
  function levelGoal(q){
    const dependency=__getKVPV7()?.levelGoal?.();if(dependency)return dependency;
    if(q===undefined)q=task();
    const n=norm(q?.name);
    if(!q||!LEVEL_STATES.has(q.state)||LEVEL_EXCLUDE_RE.test(n))return null;
    const current=Number(W._Ba?._rJ?._O$?.ins?.level);
    // Progress first: 967/970 with progressCurrent==level is a level goal
    // even when the title carries no parseable level text. A kill-count
    // quest (progressCurrent != level) never matches this branch.
    if(q.progressTarget&&Number.isSafeInteger(current)&&current>0&&
       q.progressCurrent===current&&q.progressTarget>current)
      return {...q,target:q.progressTarget,current,source:'taskInfo.progress'};
    if(!LEVEL_TITLE_RE.test(n))return null;
    // "967/970" form: first number is current progress, LAST is the target.
    // Taking the first number made target=967 (already met) and no EXP ran.
    const slash=LEVEL_SLASH_RE.exec(n);
    const target=slash?Number(slash[2]):Number(LEVEL_CAP_RE.exec(n)?.[1]);
    return Number.isSafeInteger(target)&&target>0&&Number.isSafeInteger(current)&&current>0?{...q,target,current,source:'task_title'}:null;
  }
__esmLocal4=levelGoal;

  // Live 2026-12-25 18:48: quest m1539 Ho Tong Tien Nu (actionId 145,
  // progress 6/9, 0 escort attempts left today) has NO verified
  // executor, yet quest-first blocked TQ/Linh Lung/Phu Van and
  // progression indefinitely with progress frozen >3min. A quest the
  // bot cannot execute must not block work it can: defer it to the
  // next daily reset (05:00 VN) and let everything else run. No RPC
  // is invented for it; when an executor is verified, remove this.
  function noExecutorQuest(q){
    return !!q&&(String(q.id)==='1539'||
      (Number(q.action)===145&&ESCORT_RE.test(norm(q.name))));
  }
  function nextDailyResetAt(now=Date.now()){
    // 05:00 Asia/Saigon (UTC+7) strictly after now.
    const vn=new Date(now+7*3600000);
    let reset=Date.UTC(vn.getUTCFullYear(),vn.getUTCMonth(),vn.getUTCDate(),5)-7*3600000;
    if(reset<=now)reset+=86400000;
    return reset;
  }
/* ---- [3] Ưu tiên (hasPriority, blocks, pauseSides, restore) ---- */
  function hasPriority(q){if(!S.enabled||!owned())return false;
    if(q===undefined)q=task();
    return !!(q&&QUEST_STATES.has(q.state)&&!noExecutorQuest(q))||!!__getKVPV9()?.goal?.();
  }
__esmLocal5=hasPriority;

  function blocks(activity){
    if(activity==='daily_trial'){const q=task();return hasPriority(q)&&q?.state===2;}
    if(!hasPriority())return false;
    const n=norm(__getKVPV7()?.equipmentGoal?.()?.name??task()?.name);
    return !BLOCK_PATTERNS[activity]?.test(n);
  }
__esmLocal6=blocks;

  // Timed sides (enableVinhDu/enableDaoTri) stay untouched so their own
  // time-window scheduler can preempt; only untimed sides pause here.
  const pauseKeys=['enableTienDuyen','enableCrystal','enableCompose','enableTuyetHoc','enableTinhThan'];
  function pauseSides(){const c=__getKVPV2()?.config,sides=S.work?.sides;
    // Upgrade from the old level-farming policy: return the user's saved Demon King setting once.
    if(c&&sides&&'enableHongHoang' in sides){c.enableHongHoang=sides.enableHongHoang;delete sides.enableHongHoang;}
    if(c&&sides&&'enableYeuVuong' in sides){c.enableYeuVuong=sides.enableYeuVuong;delete sides.enableYeuVuong;}
    if(c)for(const key of pauseKeys){if(sides&&!(key in sides))sides[key]=c[key];c[key]=false;}}
__esmLocal7=pauseSides;

  function restore(){const w=S.work;if(!w)return;
    if(owned()){
      const stage=W._Ba?._Co?._Mo?.ins;if(stage?.auto===true)W.KVPV_STAGE_AUTO?.request?.(stage,'01-quest-priority',false,{priority:80,ttlMs:180000});
      const daily=__getKVPV2()?.config;
      if(daily){daily.enableTuVuot=w.dailyEnabled;Object.assign(daily,w.sides??{});}
      const director=__getKVPV12()?.config;
      if(director)Object.assign(director,w.director);
    }S.work=null;
  }
__esmLocal8=restore;

  const EXP_MATCH_RE=/Da gui EXP MATCH/;
  function safe(){const d=__getKVPV2()?.quickState?.(),scene=W._Ba?._$a,team=W._Ba?._cm?._q3t?.ins;
    const v866=__getKVPV12(),hitrun=__getKVPV5();
    const director=v866?.statusLite?.()??v866?.status?.(false);
    return scene?.SceneUtil?.isCommonScene===true&&scene?._yo?.ins?.isInMission!==true&&
      W._Ba?._rJ?._O$?.ins?.isDead!==true&&d?.running===true&&(d.job==='rảnh'||d.job==='ranh')&&
      !(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())?.owner&&!__getKVPV10()?.busy?.()&&
      !(hitrun?.statusLite?.()??hitrun?.status?.(false))?.running&&!team?.getHasTeams?.()&&!(Number(team?.roomId)>0)&&
      !EXP_MATCH_RE.test(String(director?.soloIdleReason||''));
  }
__esmLocal9=safe;

  function hongOpen(){
    const enabled=S.work?.sides?.enableHongHoang??__getKVPV2()?.config?.enableHongHoang;
    const state=W._Ba?._sst?._ist?.inst?.getCpSceneStateByType?.(17),m=W._Ba?._OBt?._WBt?.inst;
    return enabled===true&&Number(state?.[2])===2&&!!m&&m.getGathCountIsMax?.()===false;
  }
__esmLocal10=hongOpen;

/* ---- [4] sync + remainingWork ---- */
  function sync(){sampleExp();if(__getKVPV3()?.manual===true)return;try{
    if(!S.enabled)return;if(__getKVPV0()?.priority?.()){S.reason='private_boss_invitation_priority';return;}if(!owned()){stop();return;}
    if(__getKVPV8()?.ownsProgression?.()){restore();S.reason='red_dot_first';return;}
    // Never re-enable stage while the authoritative planner reserves an event.
    const events=__getKVPV4(),eventHold=events?.hold?.();
    if(eventHold){
      const stage=W._Ba?._Co?._Mo?.ins;
      if(stage?.auto===true)events?.yieldStage?.(eventHold);
      S.reason='yield_to_scheduled_event_'+eventHold.key;return;
    }
    // Quest-first hard rule (Abigail, 2026-12-17): an unfinished quest
    // blocks Thien Quan/Linh Lung/Phu Van, so this module must NOT start
    // TQ for EXP any more. Restore sides/director saved by the old
    // level-farming policy and leave progression to quest/daily/red-dot.
    restore();
    S.reason=hasPriority()?'quest_first_unfinished_quest':'quest_first';
  }catch(e){S.lastError=String(e);S.reason='error_no_entry_replay';}}
__esmLocal11=sync;

  // Cheap leaf for the quest-first far-ring gate: read-only, no status().
  // Model/cfg/state that cannot be proven is unknown (fail-closed), never
  // a guessed clear. Empty task row with a live model means no main quest.
  function remainingWork(){
    const at=Date.now(),items=[];
    const item=(id,label,state,reason,nextAt=null)=>items.push({id,label,state,reason,nextAt,owner:'quest'});
    const slice=(quality,unknownReason)=>({source:'quest',actor,at,ttlMs:3000,
      enabled:S.enabled,manualOff:!S.enabled,quality,unknownReason,items});
    if(!S.enabled){item('quest','Nhiệm vụ chính','excluded','manual_off');return slice('ok',null);}
    try{
      const model=W._Ba?._zIt?._FIt?.ins,row=model?.taskInfo;
      if(!model||!Array.isArray(row)){
        item('quest','Nhiệm vụ chính','unknown','task_model_missing');
        return slice('unknown','task_model_missing');
      }
      if(row[0]==null)item('quest','Nhiệm vụ chính','done','no_main_quest_row');
      else{
        const cfg=W._ft?.__Z?.ins?.getTaskCfgById?.(row[0]);
        if(!cfg){
          item('quest:'+String(row[0]),'Nhiệm vụ chính','unknown','task_cfg_missing');
          return slice('unknown','task_cfg_missing');
        }
        const state=Number(row[1]),label=String(cfg[1]||'Nhiệm vụ chính');
        if(!QUEST_STATES.has(state)){
          item('quest:'+String(row[0]),label,'unknown','task_state_invalid');
          return slice('unknown','task_state_invalid');
        }
        const goal=levelGoal();
        const action=Number(cfg[6]);
        let lockTarget=null;
        try{const lock=W._ft?.DungTaskLock?.ins;
          if(lock?.isLockTask?.(row[0]))lockTarget=Number(lock.getCfgByTaskId?.(row[0])?.[1]);}catch(_){}
        const labelNorm=norm(label);
        const noTouchQuest=(NO_TOUCH_ACTIONS.has(action)||NO_TOUCH_LOCKS.has(lockTarget)||
          (NO_TOUCH_LABEL_RE.test(labelNorm)&&NO_TOUCH_CTX_RE.test(labelNorm)));
        if(noTouchQuest)item('quest:'+String(row[0]),label,'excluded','no_touch_scene_quest');
        else if(noExecutorQuest({id:String(row[0]),action,name:label}))
          item('quest:'+String(row[0]),label,'deferred',
            'quest_no_verified_executor_wait_next_day',nextDailyResetAt(at));
        else item('quest:'+String(row[0]),label,'actionable',
          goal&&goal.current<goal.target?'quest_level_goal_unmet':'quest_state_'+state);
      }
      const tienvi=__getKVPV9()?.goal?.();
      if(tienvi)item('tienvi:'+String(tienvi.id??tienvi.target??'goal'),
        String(tienvi.name||'Tiên Vị'),'actionable','tienvi_goal');
      return slice('ok',null);
    }catch(e){
      items.length=0;item('quest','Nhiệm vụ chính','unknown','remaining_work_error');
      return slice('unknown','remaining_work_error');
    }
  }

/* ---- [5] stop / start + KVPV_QUEST_PRIORITY ---- */
  function stop(reason='manual'){S.enabled=false;if(S.timer!==null)(__getKVPV11()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;if(reason!=='reload')restore();}
__esmLocal13=stop;

  function start(){if(S.timer!==null)return;S.enabled=true;{const schedule=__getKVPV11()?.timers?.setInterval??W.setInterval;if(typeof schedule==='function')S.timer=schedule(sync,1000);}sync();}
__esmLocal14=start;

  W.KVPV_QUEST_PRIORITY=Object.freeze({start,stop,sync,hasPriority,blocks,remainingWork,
    // Farm/context gates only need priority/task/levelGoal/reason; full
    // status also probes tuVuotStatus.
    statusLite:()=>({enabled:S.enabled,priority:hasPriority(),task:task(),
      levelGoal:levelGoal(),reason:S.reason}),
    status:__captureESMFunction((__esmLocal15=(()=>{const q=task(),goal=levelGoal(q),tv=__getKVPV2()?.tuVuotStatus?.(false);
      return {enabled:S.enabled,priority:hasPriority(q),task:q,levelGoal:goal,reason:S.reason,lastError:S.lastError,allowKNB:false,
      level:goal?.current??(Number(W._Ba?._rJ?._O$?.ins?.level)||null),target:goal?.target??null,
      failStreak:Number(tv?.failStreak??tv?.failures)||0,stageBlocked:false,
      expPerMin:S.expPerMin,expPerMinReason:S.expReason,
      expSample:S.expSample?{...S.expSample}:null};})),"status"),
    _handoff:__captureESMFunction((__esmLocal16=(()=>({actor,work:S.work}))),"_handoff")});if(__getKVPV2())start();
})),""))();

}
export {getKVPV_QUEST_PRIORITY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_QUEST_PRIORITY(){return globalThis.KVPV_QUEST_PRIORITY;},
});