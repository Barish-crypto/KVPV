/* ===== KVPV SRC =====
 * Nhận thưởng Lịch Luyện và thưởng chiến đội đã mở. KVPV_LILIAN_TEAM_REWARDS.
 * Cổng đỏ getRpKeyState và state model phải đạt trước khi gọi RPC nhận của chính UI đó.
 * Lian _$qt._tKt và TemperCrtl. Đội _Zpt._Jpt.
 * Không vào hoạt động, không tạo hoặc xin đội, không tiêu tiền.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Trạng thái S + dayKey
 *   2. owned / persist / restore / ack
 *   3. Ứng viên nhận thưởng (candidates)
 *   4. tick
 *   5. start / stop
 *   6. Điểm Lilian + tiến độ + remainingWork
 *   7. guildSummary + status
 *   8. KVPV_LILIAN_TEAM_REWARDS
 */
import {getKVPV_ENTRY_POLICY as __getKVPV0,getKVPV_LILIAN_TEAM_REWARDS as __getKVPV1,getKVPV_V1 as __getKVPV2} from '../api.mjs';
export function call_KVPV_LILIAN_TEAM_REWARDS_start(...args){const target=globalThis["KVPV_LILIAN_TEAM_REWARDS"];const fn=globalThis["KVPV_LILIAN_TEAM_REWARDS"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_LILIAN_TEAM_REWARDS.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LILIAN_TEAM_REWARDS_stop(...args){const target=globalThis["KVPV_LILIAN_TEAM_REWARDS"];const fn=globalThis["KVPV_LILIAN_TEAM_REWARDS"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_LILIAN_TEAM_REWARDS.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LILIAN_TEAM_REWARDS_tick(...args){const target=globalThis["KVPV_LILIAN_TEAM_REWARDS"];const fn=globalThis["KVPV_LILIAN_TEAM_REWARDS"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_LILIAN_TEAM_REWARDS.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LILIAN_TEAM_REWARDS_status(...args){const target=globalThis["KVPV_LILIAN_TEAM_REWARDS"];const fn=globalThis["KVPV_LILIAN_TEAM_REWARDS"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_LILIAN_TEAM_REWARDS.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LILIAN_TEAM_REWARDS__handoff(...args){const target=globalThis["KVPV_LILIAN_TEAM_REWARDS"];const fn=globalThis["KVPV_LILIAN_TEAM_REWARDS"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_LILIAN_TEAM_REWARDS._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_red_1};
export {__esmLocal2 as local_lian_2};
export {__esmLocal3 as local_lianRpc_3};
export {__esmLocal4 as local_team_4};
export {__esmLocal5 as local_teamRpc_5};
export {__esmLocal6 as local_t_6};
export {__esmLocal7 as local_owned_7};
export {__esmLocal8 as local_persist_8};
export {__esmLocal9 as local_restore_9};
export {__esmLocal10 as local_ack_10};
export {__esmLocal11 as local_candidates_11};
export {__esmLocal12 as local_run_12};
export {__esmLocal13 as local_run_13};
export {__esmLocal14 as local_run_14};
export {__esmLocal15 as local_run_15};
export {__esmLocal16 as local_tick_16};
export {__esmLocal17 as local_anonymous_54_45_17};
export {__esmLocal18 as local_anonymous_55_36_18};
export {__esmLocal19 as local_start_19};
export {__esmLocal20 as local_stop_20};
export {__esmLocal21 as local_status_21};
export {__esmLocal22 as local_anonymous_71_33_22};
export {__esmLocal23 as local__handoff_23};
export function initialize(){
/* Claim only completed Lian Lian and Fight Team rewards.
 * Reuses the game's claim RPCs and red-point/state gates from its own UI.
 * Does not enter activities, create/join teams, or spend currency. */
(__captureESMFunction((__esmLocal0=(() => {
  'use strict';
  const W=window,old=__getKVPV1(),carry=old?._handoff?.();old?.stop?.('reload');
  const actor=String(W.__KVPV_OWN_ACTOR_ID||''),storageKey='KVPV_LILIAN_TEAM_REWARDS_V1_'+actor;
/* ---- [1] Trạng thái S + dayKey ---- */
  const S={enabled:true,timer:null,lastClaim:{lian:0,team:0},sentAt:[],locks:new Map(),retryCounts:new Map(),exhausted:new Set(),exhaustedAt:new Map(),acked:0,reason:'waiting_models',lastError:'',day:''};
  // Task ids repeat daily; exhausted/retry state must not leak across days
  // in a tab that stays open (or in sessionStorage after a reload).
  const dayKey=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
  S.day=dayKey();
  const red=__captureESMFunction((__esmLocal1=(id=>W._Ba?._Xo?._Ko?.instance?.getRpKeyState?.(id)===true)),"red");
  const lian=__captureESMFunction((__esmLocal2=(()=>W._Ba?._$qt?._tKt?.ins)),"lian");
  const lianRpc=__captureESMFunction((__esmLocal3=(()=>W._Ba?._$qt?.TemperCrtl?.ins)),"lianRpc");
  const team=__captureESMFunction((__esmLocal4=(()=>W._Ba?._Zpt?._Jpt?.inst)),"team");
  const teamRpc=__captureESMFunction((__esmLocal5=(()=>W._Ba?._Zpt?._nZt?.ins)),"teamRpc");
  const t=__captureESMFunction((__esmLocal6=(()=>Date.now())),"t");
/* ---- [2] owned / persist / restore / ack ---- */
  function owned(){return !!actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&
    !W.__KVPV_UNIVERSAL_HALTED&&__getKVPV0()?.manual!==true;}
__esmLocal7=owned;

  function persist(){try{sessionStorage.setItem(storageKey,JSON.stringify({day:S.day,sentAt:S.sentAt,locks:[...S.locks],retryCounts:[...S.retryCounts],exhausted:[...S.exhausted],exhaustedAt:[...S.exhaustedAt]}));}catch(_){}}
__esmLocal8=persist;

  function restore(){
    if(carry?.actor===actor){S.sentAt=carry.sentAt||[];S.acked=carry.acked||0;
      if(carry.day===S.day){S.locks=new Map(carry.locks||[]);S.retryCounts=new Map(carry.retryCounts||[]);S.exhausted=new Set(carry.exhausted||[]);S.exhaustedAt=new Map(carry.exhaustedAt||[]);}return;}
    try{const x=JSON.parse(sessionStorage.getItem(storageKey)||'null');
      if(x&&Array.isArray(x.sentAt)&&Array.isArray(x.locks)){S.sentAt=x.sentAt;
        if(x.day===S.day){S.locks=new Map(x.locks);S.retryCounts=new Map(x.retryCounts||[]);S.exhausted=new Set(x.exhausted||[]);S.exhaustedAt=new Map(x.exhaustedAt||[]);}}}
    catch(_){}
  }
__esmLocal9=restore;

  function ack(key){if(S.locks.delete(key)){S.acked++;S.exhausted.delete(key);S.exhaustedAt.delete(key);S.retryCounts.delete(key);persist();}}
__esmLocal10=ack;

/* ---- [3] Ứng viên nhận thưởng (candidates) ---- */
  function candidates(){
    const out=[],l=lian(),lr=lianRpc(),tm=team(),tr=teamRpc();
    if(l&&lr){
      if(Array.isArray(l.tasks)){
      const present=new Set(l.tasks.map(r=>Number(r?.[0])));
      for(const k of [...S.locks.keys()])if(k.startsWith('lian-task:')&&!present.has(Number(k.slice(10))))ack(k);
      for(const row of l.tasks){
        const id=Number(row?.[0]);if(Array.isArray(row)&&Number.isSafeInteger(id)&&id>0&&Number(row[1])===2)ack('lian-task:'+id);
        if(red(17)&&typeof lr.getLiLianTaskAward==='function'&&Array.isArray(row)&&Number.isSafeInteger(id)&&id>0&&Number(row[1])===1)
          out.push({key:'lian-task:'+id,kind:'lian_task',id,ready:true,run:__captureESMFunction((__esmLocal12=(()=>lr.getLiLianTaskAward(id))),"run")});
      }}
      const daily=Number(l.getOtherValue?.(3))===1;
      const tier=Number(l.getOtherValue?.(2));
      const dailyLock=S.locks.get('lian-daily');
      // Claiming tier N can immediately unlock tier N+1: (3) stays 1, so ACK
      // on tier (2) advancing, else retries exhaust and block later tiers.
      if(dailyLock&&(!daily||(Number.isFinite(tier)&&Number.isFinite(dailyLock.tier)&&tier!==dailyLock.tier)))ack('lian-daily');
      if(Number.isFinite(tier)&&S.lastTier!==undefined&&tier!==S.lastTier){S.exhausted.delete('lian-daily');S.retryCounts.delete('lian-daily');}
      if(Number.isFinite(tier))S.lastTier=tier;
      if(daily&&red(17)&&typeof lr.getLiLianDayAward==='function')out.push({key:'lian-daily',kind:'lian_daily',tier,ready:true,run:__captureESMFunction((__esmLocal13=(()=>lr.getLiLianDayAward())),"run")});
    }
    if(tm&&tr&&Array.isArray(tm.fightTeamCopyAchievement)){
      const present=new Set(tm.fightTeamCopyAchievement.map(r=>Number(r?.[0])));
      for(const k of [...S.locks.keys()])if(k.startsWith('team-achievement:')&&!present.has(Number(k.slice(17))))ack(k);
      for(const row of tm.fightTeamCopyAchievement){
      const id=Number(row?.[0]);if(Array.isArray(row)&&Number.isSafeInteger(id)&&id>0&&Number(row[2])===2)ack('team-achievement:'+id);
      if(red(408)&&typeof tr.GetFightTeamCopyAchievementReward==='function'&&Array.isArray(row)&&Number.isSafeInteger(id)&&id>0&&Number(row[2])===1)
        out.push({key:'team-achievement:'+id,kind:'team_achievement',id,ready:true,run:__captureESMFunction((__esmLocal14=(()=>tr.GetFightTeamCopyAchievementReward(id))),"run")});
    }}
    const taskRows=tm?._wzn&&typeof tm._wzn==='object'?Object.values(tm._wzn):[];
    if(tm&&tr)for(const row of taskRows){
      const id=Number(row?.[0]);if(Array.isArray(row)&&Number.isSafeInteger(id)&&id>0&&Number(row[2])===2)ack('team-task:'+id);
      if(red(407)&&typeof tr.GetFightTeamCopyTaskReward==='function'&&Array.isArray(row)&&Number.isSafeInteger(id)&&id>0&&Number(row[2])===1)
        out.push({key:'team-task:'+id,kind:'team_task',id,ready:true,run:__captureESMFunction((__esmLocal15=(()=>tr.GetFightTeamCopyTaskReward(id))),"run")});
    }
    // Tiên Minh blessing (client: dialInfo[2] truthy = claimable,
    // getBlsAward TrhP no arg; ACK when dialInfo[2] clears).
    const fm=W._Ba?._We?._eJ?.inst,fr=W._Ba?._We?._Oe?.inst;
    if(fm&&fr&&Array.isArray(fm.dialInfo)){
      if(!fm.dialInfo[2])ack('guild-blessing');
      else if(fm.fctId&&typeof fr.getBlsAward==='function')
        out.push({key:'guild-blessing',kind:'team_blessing',ready:true,run:()=>fr.getBlsAward()});
    }
    // Tiên Minh ht awards (client: thresholds faction_boss_award
    // cfg[lv][1], claimable idx not in hrtAwardLst && ht>=thr &&
    // fctId && curLv-1>=65, getHtAward(idx) TMAo).
    if(fm&&fr&&Array.isArray(fm.hrtAwardLst)&&typeof fr.getHtAward==='function'){
      const rows=W._Sa?.getCfg?.('faction_boss_award');
      const cfg=Array.isArray(rows)?rows.find(r=>Number(r?.[0])===Number(fm.lv)):null;
      const thr=Array.isArray(cfg?.[1])?cfg[1]:[];
      for(let i=0;i<thr.length;i++){
        if(fm.hrtAwardLst.includes(i)){ack('guild-ht:'+i);continue;}
        if(fm.fctId&&Number(W._Ba?._Co?._Mo?.ins?.curLv)-1>=65&&Number(fm.ht)>=Number(thr[i]))
          out.push({key:'guild-ht:'+i,kind:'team_ht',id:i,ready:true,run:()=>fr.getHtAward(i)});
      }
    }
    // Tiên Minh dial free turns dialInfo[3]: spin fctTurn(1) only
    // while free turns remain, never the item turn (cfg36030).
    if(fm&&fr&&Array.isArray(fm.dialInfo)&&typeof fr.fctTurn==='function'){
      const free=Number(fm.dialInfo[3]);
      for(const k of [...S.locks.keys()])if(k.startsWith('guild-dial:')&&free<Number(k.slice(11)))ack(k);
      if(fm.fctId&&Number.isSafeInteger(free)&&free>0)
        out.push({key:'guild-dial:'+free,kind:'team_dial',ready:true,run:()=>fr.fctTurn(1)});
    }
    // Tiên Minh own treasure boxes: rows [id,owner,...,state@5],
    // state 4 award ready -> getBoxAward([id]). openBox costs an
    // item (cfg36019) and is never sent.
    // tpBox = assisted boxes (row[8]=helper actor), same state-4
    // award claim as own boxes.
    const boxRows=[...(Array.isArray(fm?.mineBoxLst)?fm.mineBoxLst:[]),
      ...(Array.isArray(fm?.tpBox)?fm.tpBox:[])];
    if(fm&&fr&&typeof fr.getBoxAward==='function'){
      const present=new Set(boxRows.map(r=>String(r?.[0])));
      for(const k of [...S.locks.keys()])if(k.startsWith('guild-box:')&&!present.has(k.slice(10)))ack(k);
      const seenBox=new Set();
      for(const row of boxRows){
        const id=row?.[0];
        if(Number(row?.[5])===4&&id!==undefined&&id!==null&&!seenBox.has(String(id))){
          seenBox.add(String(id));
          out.push({key:'guild-box:'+id,kind:'team_box',id,ready:true,run:()=>fr.getBoxAward([id])});}
      }
    }
    return out;
  }
__esmLocal11=candidates;

/* ---- [4] tick ---- */
  function tick(){
    if(!S.enabled)return;
    if(!owned()){S.reason=actor?'actor_or_manual_guard':'waiting_actor';return;}
    try{
      const now=t();
      // Guild ht list fetches only on panel open in native client;
      // refresh info RPCs bounded 10m so executors never read a
      // session-stale model.
      const gfm=W._Ba?._We?._eJ?.inst,gfr=W._Ba?._We?._Oe?.inst;
      if(gfm?.fctId&&gfr&&now-(S.guildRefreshAt||0)>=10*60*1000){
        S.guildRefreshAt=now;
        gfr.getHtAwardLst?.();gfr.getFctTurn?.();gfr.getBoxLst?.();gfr.getAstBoxLst?.();gfr.getBoxInfo?.();gfr.getFctCpInfo?.();}
      if(dayKey()!==S.day){S.day=dayKey();S.locks.clear();S.retryCounts.clear();S.exhausted.clear();S.exhaustedAt.clear();persist();}
      S.sentAt=S.sentAt.map(x=>Number.isFinite(x)?{at:x,kind:'lian'}:x).filter(x=>x&&Number.isFinite(x.at)&&now-x.at<60*60*1000);
      // A lock whose native state still says "claimable" after 30s means the
      // ACK was lost. Release it so the reward is not lost for the whole day.
      let timedOut=false;
      for(const [k,lock] of S.locks){
        if(now-Number(lock?.at||0)>30000){
          const tries=Number(S.retryCounts.get(k)||0)+1;
          S.retryCounts.set(k,tries);
          S.locks.delete(k);timedOut=true;
          if(tries>=3){S.exhausted.add(k);S.exhaustedAt.set(k,now);}
        }
      }
      if(timedOut)persist();
      // Exhausted is a 30m defer, not a lost day: native state still says
      // claimable, so a fresh bounded budget retries after the defer.
      for(const k of S.exhausted)if(now-Number(S.exhaustedAt.get(k)||0)>30*60*1000){
        S.exhausted.delete(k);S.exhaustedAt.delete(k);S.retryCounts.delete(k);persist();}
      // Caps/cooldowns are per kind: a capped lian queue must not block a
      // team reward (and vice versa). Claim the first eligible candidate.
      const pool=candidates().filter(x=>x.ready&&!S.locks.has(x.key)&&!S.exhausted.has(x.key));
      if(!pool.length){S.reason='no_verified_ready_reward';return;}
      let ready=null,capped=false;
      for(const x of pool){
        const lianKind=x.kind.startsWith('lian');
        if(S.sentAt.filter(y=>(y.kind==='lian')===lianKind).length>=(lianKind?40:12)){capped=true;continue;}
        if(now-(S.lastClaim[lianKind?'lian':'team']||0)<(lianKind?3000:9000))continue;
        ready=x;break;
      }
      if(!ready){S.reason=capped?'hourly_claim_limit':'claim_cooldown';return;}
      const isLian=ready.kind.startsWith('lian');
      const lock={kind:ready.kind,id:ready.id??null,tier:ready.tier??null,at:now,status:'waiting_server_ack'};
      S.locks.set(ready.key,lock);S.sentAt.push({at:now,kind:isLian?'lian':'team'});S.lastClaim[isLian?'lian':'team']=now;
      // Client evidence: native getLiLianTaskAward switches to
      // oneKeyGetAwd() (claim all) when isOpenOneKey. Mirror it: one
      // send for every ready lian task, all rows locked for ACK.
      let run=ready.run;
      const lianTasks=pool.filter(x=>x.kind==='lian_task');
      if(ready.kind==='lian_task'&&lianTasks.length>=2&&W._ot?.ins?.isOpenOneKey===true&&typeof lianRpc()?.oneKeyGetAwd==='function'){
        for(const x of lianTasks)if(!S.locks.has(x.key))S.locks.set(x.key,{kind:x.kind,id:x.id,at:now,status:'waiting_server_ack'});
        run=()=>lianRpc().oneKeyGetAwd();}
      persist();
      try{const result=run();if(result===false)throw Error('native_reward_api_returned_false');
        S.reason='reward_requested_waiting_ack';}
      catch(e){lock.error=String(e?.message||e);S.lastError=lock.error;S.reason='reward_request_uncertain';persist();}
    }catch(e){S.lastError=String(e?.message||e);S.reason='error';}
  }
__esmLocal16=tick;

/* ---- [5] start / stop ---- */
  function start(){if(S.timer!==null)return status();S.enabled=true;
    S.timer=(__getKVPV2()?.timers?.setInterval??W.setInterval)(tick,5000);tick();return status();}
__esmLocal19=start;

  function stop(reason='manual'){S.enabled=false;S.reason=reason;
    if(S.timer!==null)(__getKVPV2()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}
__esmLocal20=stop;

  // Client lilian_task points (DAILY_CLIENT_MAP): visibility only, no RPC.
  // 1002 = spend 200 NB, never suggested; 300đ top milestone is free.
/* ---- [6] Điểm Lilian + tiến độ + remainingWork ---- */
  const LILIAN_POINTS={1001:10,1002:20,1003:10,1004:10,1005:10,1006:10,1007:10,1008:10,1009:10,1010:20,1011:20,1012:30,1013:30,1014:30,1015:30,1016:30,1017:30,1018:30,1019:20,1020:20,1021:20,1022:30,1023:20,1024:30,1025:20};
  function lilianProgress(){
    const rows=lian()?.tasks;if(!Array.isArray(rows))return null;
    let points=0;const missing=[];const nativePoints=Number(lian()?.getOtherValue?.(1));
    for(const row of rows){const id=Number(row?.[0]),pts=LILIAN_POINTS[id];if(!pts)continue;
      if([1,2].includes(Number(row[1])))points+=pts;
      else if(id!==1002)missing.push({id,points:pts});}
    if(Number.isFinite(nativePoints)&&nativePoints>points)points=nativePoints; // week-card bonus etc.
    missing.sort((a,b)=>a.points-b.points||a.id-b.id);
    // Cheapest-free plan to 300: known gaps first (chat 1003, arena 1025),
    // never the 200NB task 1002, never paid-cultivation 1008/1009 by policy.
    const gapOrder=[1025,1003]; // free tasks first, arena next, chat last
    const rank=id=>gapOrder.indexOf(id)<0?0:gapOrder.indexOf(id)+1;
    const plan=[...missing].sort((a,b)=>rank(a.id)-rank(b.id)||a.points-b.points||a.id-b.id)
      .filter(x=>![1008,1009].includes(x.id));
    let projected=points;const nextCheap=[];
    for(const x of plan){if(projected>=300)break;nextCheap.push(x);projected+=x.points;}
    // Guarantee arithmetic: free tasks excluding the 200NB spend task (1002)
    // and the no-touch cultivation tasks (1008/1009) total 470, so 300 is
    // reachable without chat (1003, speaking for the user: manual only) and
    // without arena (1025, executor unverified) as long as the timed/material
    // tasks run. Name the blocker per missing task instead of a vague short.
    const BLOCKER={1003:'chat_manual_only',1025:'arena_executor_unverified',
      1019:'timed_window',1020:'timed_window',1022:'timed_window',1023:'timed_window',1024:'timed_window',
      1004:'material',1005:'material',1006:'material',1007:'material'};
    const blockers=plan.map(x=>({id:x.id,points:x.points,blocker:BLOCKER[x.id]||'activity_owner'}));
    const reachableWithoutGaps=points+plan.filter(x=>![1003,1025].includes(x.id)).reduce((a,x)=>a+x.points,0);
    return {points,target:300,projected,nextCheap,missingCheapFree:missing.filter(x=>![1008,1009].includes(x.id)).slice(0,8),spendTaskExcluded:1002,
      noTouchExcluded:[1008,1009],freeTotalExcludingSpendAndNoTouch:470,
      reachableWithoutChatArena:reachableWithoutGaps,guaranteedWithoutChatArena:reachableWithoutGaps>=300,
      blockers,
      reason:points>=300?'target_reached':reachableWithoutGaps>=300?'plan_reaches_300_without_chat_arena':projected>=300?'plan_reaches_300':'plan_short_check_windows_materials'};
  }
  // Cheap leaf for the quest-first far-ring gate: read-only scan, never
  // candidates() (it ACKs/mutates locks). Claimable rewards are actionable;
  // missing daily tasks behind the points total are owned by daily/red-dot
  // owners, so points<300 is recorded excluded/informational here instead
  // of double-counting. Spend 1002, no-touch 1008/1009 and chat 1003 are
  // always excluded; arena 1025 is unknown only when 300 needs it.
  function remainingWork(){
    const at=t(),items=[];
    const item=(id,label,state,reason,deadlineMs=null,rank=35,nextAt=null,durationMs=5000,expectedValue=10)=>items.push({id,label,state,actionable:state==='actionable'&&!(nextAt>at),reason,nextAt,deadlineMs,slackMs:deadlineMs?deadlineMs-at-durationMs:null,feasible:!deadlineMs||deadlineMs-at>=durationMs,durationMs,expectedValue,rank,owner:'lilian'});
    const slice=(quality,unknownReason)=>({source:'lilian',actor,at,ttlMs:5000,
      enabled:S.enabled,manualOff:!S.enabled,quality,unknownReason,items});
    if(!S.enabled){item('lilian','Lịch Luyện','excluded','manual_off');return slice('ok',null);}
    try{
      const l=lian();
      if(!l||!Array.isArray(l.tasks)){
        item('lilian','Lịch Luyện','unknown','lilian_model_missing');
        return slice('unknown','lilian_model_missing');
      }
      const vn=new Date(at+7*3600000);
      const dayEnd=Date.UTC(vn.getUTCFullYear(),vn.getUTCMonth(),vn.getUTCDate()+1)-7*3600000;
      const claim=(key,label,deadlineMs=null)=>{
        const lianKind=key.startsWith('lian');
        const cdUntil=(S.lastClaim[lianKind?'lian':'team']||0)+(lianKind?3000:9000);
        if(S.exhausted.has(key))item(key,label,'unknown','claim_exhausted_unverified',deadlineMs,35,Number(S.exhaustedAt.get(key)||0)+30*60*1000);
        else item(key,label,'actionable',S.locks.has(key)?'claim_waiting_ack':'claimable',deadlineMs,35,cdUntil>at?cdUntil:null);
      };
      const excluded={1002:'spend_knb_excluded',1003:'chat_manual_only',
        1008:'no_touch_excluded',1009:'no_touch_excluded'};
      for(const row of l.tasks){
        const id=Number(row?.[0]);if(!Number.isSafeInteger(id)||id<=0)continue;
        const state=Number(row[1]);
        if(state===1)claim('lian-task:'+id,'Lịch Luyện task '+id,dayEnd);
        else if(excluded[id])item('lian-task:'+id,'Lịch Luyện task '+id,
          state===2?'done':'excluded',state===2?'claimed':excluded[id]);
      }
      for(const [id,reason] of Object.entries(excluded))
        if(!items.some(x=>x.id==='lian-task:'+id))
          item('lian-task:'+id,'Lịch Luyện task '+id,'excluded',reason);
      if(Number(l.getOtherValue?.(3))===1)claim('lian-daily','Lịch Luyện thưởng ngày',dayEnd);
      const tm=team();
      if(tm&&Array.isArray(tm.fightTeamCopyAchievement))
        for(const row of tm.fightTeamCopyAchievement){
          const id=Number(row?.[0]);
          if(Number.isSafeInteger(id)&&id>0&&Number(row[2])===1)
            claim('team-achievement:'+id,'Chiến Đội thành tựu '+id,dayEnd);
        }
      const taskRows=tm?._wzn&&typeof tm._wzn==='object'?Object.values(tm._wzn):[];
      for(const row of taskRows){
        const id=Number(row?.[0]);
        if(Number.isSafeInteger(id)&&id>0&&Number(row[2])===1)
          claim('team-task:'+id,'Chiến Đội nhiệm vụ '+id,dayEnd);
      }
      // Guild claimables mirror candidates() gates read-only so the
      // quest-first gate sees them (blessing/ht/dial/box).
      const fm=W._Ba?._We?._eJ?.inst;
      if(fm?.fctId&&Array.isArray(fm.dialInfo)){
        if(fm.dialInfo[2])claim('guild-blessing','Tiên Minh phúc lợi',dayEnd);
        const free=Number(fm.dialInfo[3]);
        if(Number.isSafeInteger(free)&&free>0)claim('guild-dial:'+free,'Tiên Minh quay free',dayEnd);
      }
      if(fm?.fctId&&Array.isArray(fm.hrtAwardLst)){
        const rows=W._Sa?.getCfg?.('faction_boss_award');
        const cfg=Array.isArray(rows)?rows.find(r=>Number(r?.[0])===Number(fm.lv)):null;
        const thr=Array.isArray(cfg?.[1])?cfg[1]:[];
        for(let i=0;i<thr.length;i++)
          if(!fm.hrtAwardLst.includes(i)&&Number(W._Ba?._Co?._Mo?.ins?.curLv)-1>=65&&Number(fm.ht)>=Number(thr[i]))
            claim('guild-ht:'+i,'Tiên Minh ht '+i,dayEnd);
      }
      for(const row of [...(Array.isArray(fm?.mineBoxLst)?fm.mineBoxLst:[]),
          ...(Array.isArray(fm?.tpBox)?fm.tpBox:[])])
          if(Number(row?.[5])===4&&row?.[0]!==undefined&&row?.[0]!==null)
            claim('guild-box:'+row[0],'Tiên Minh rương '+row[0],dayEnd);
      // Guild boss copy (red 255): cpInfo[0]>0 remaining ms, entry
      // rqEtScene(2291) not yet automated (scene/combat owner
      // unverified) — report unknown instead of invisible.
      if(fm?.fctId&&Array.isArray(fm.cpInfo)&&Number(fm.cpInfo[0])>0&&
        Number(W._Ba?._Co?._Mo?.ins?.curLv)-1>=65)
        item('guild-boss-copy','Tiên Minh phó bản boss','unknown','guild_boss_copy_unautomated',at+Number(fm.cpInfo[0]),30,(S.guildRefreshAt||at)+10*60*1000,Math.min(Number(fm.cpInfo[0])||60000,30*60*1000),50);
      // Guild dig (red 191/192): boxInfo[1]/[2]>0 and digs left
      // cfg36014[2][0]-boxInfo[0]; digging/opening costs items, so
      // report unknown, never auto-dig.
      if(fm?.fctId&&Array.isArray(fm.boxInfo)&&(Number(fm.boxInfo[1])>0||Number(fm.boxInfo[2])>0)){
        const cap=Number(W._Sa?.getCfg?.(36014)?.[2]?.[0]);
        if(Number.isFinite(cap)&&cap-Number(fm.boxInfo[0])>0)
          item('guild-dig','Tiên Minh đào rương','unknown','guild_dig_unautomated_item_cost');}
      // Guild admin applications (red 138/139): social decisions,
      // never auto-approve; report excluded manual-only.
      if(Array.isArray(fm?.rqstJoinLst)&&fm.rqstJoinLst.length)
        item('guild-join-applications','Tiên Minh đơn gia nhập','excluded','admin_decision_manual_only');
      if(Array.isArray(fm?.aplyForPosLst)&&fm.aplyForPosLst.length)
        item('guild-position-applications','Tiên Minh đơn chức vụ','excluded','admin_decision_manual_only');
      // Guild skill (red 141): upgrade spends contribution, excluded.
      if(fm?.fctId&&W._Ba?._Xo?._Ko?.instance?.getRpKeyState?.(141)===true)
        item('guild-skill','Tiên Minh kỹ năng','excluded','spend_contribution_excluded');
      const progress=lilianProgress();
      if(!progress){
        item('lilian:points','Lịch Luyện điểm','unknown','lilian_points_unproven');
        return slice('unknown','lilian_points_unproven');
      }
      if(progress.points>=300)
        item('lilian:points','Lịch Luyện điểm '+progress.points+'/300','done','points_target_reached');
      else{
        item('lilian:points','Lịch Luyện điểm '+progress.points+'/300','excluded',
          'points_below_300_tasks_owned_elsewhere');
        const arena=progress.nextCheap.find(x=>x.id===1025);
        if(arena&&!progress.guaranteedWithoutChatArena)
          item('lian-task:1025','Lịch Luyện task 1025','unknown','arena_executor_unverified_needed_for_300');
      }
      return slice('ok',null);
    }catch(e){
      items.length=0;item('lilian','Lịch Luyện','unknown','remaining_work_error');
      return slice('unknown','remaining_work_error');
    }
  }
/* ---- [7] guildSummary + status ---- */
  function guildSummary(){try{const fm=W._Ba?._We?._eJ?.inst;if(!fm)return null;
    const boxes=[...(Array.isArray(fm.mineBoxLst)?fm.mineBoxLst:[]),
      ...(Array.isArray(fm.tpBox)?fm.tpBox:[])];
    return {fctId:fm.fctId??null,lv:fm.lv??null,ht:fm.ht??null,post:fm.post??null,deadlineMs:null,durationMs:60000,rank:fm.rank??null,name:fm.name??null,title:fm.title??null,members:Array.isArray(fm.mbLst)?fm.mbLst.length:0,
      blessing:!!fm.dialInfo?.[2],freeDial:Number(fm.dialInfo?.[3])||0,
      boxClaimable:boxes.filter(r=>Number(r?.[5])===4).length,
      cpRemainingMs:Number(fm.cpInfo?.[0])||0,cpManCount:fm.cpManCount??null,bsHp:fm.bsHp??null,contri:W._Ba?._rJ?._O$?.ins?.contri??null};}catch{return null;}}
  function status(){const rw=(()=>{try{return remainingWork();}catch{return{items:[]};}})();
    const remaining={total:rw.items.length,actionable:rw.items.filter(x=>x.actionable).length,
      unknown:rw.items.filter(x=>x.state==='unknown').length,excluded:rw.items.filter(x=>x.state==='excluded').length,
      minSlackMs:rw.items.reduce((m,x)=>x.slackMs==null?m:Math.min(m,x.slackMs),Infinity)};
    if(!Number.isFinite(remaining.minSlackMs))remaining.minSlackMs=null;
    remaining.urgentCount=rw.items.filter(x=>x.slackMs!=null&&x.slackMs<15*60*1000).length;
    remaining.infeasibleCount=rw.items.filter(x=>x.feasible===false).length;
    remaining.evTotal=rw.items.filter(x=>x.state!=='excluded').reduce((a,x)=>a+(Number(x.expectedValue)||0),0);
    remaining.durationTotalMs=rw.items.filter(x=>x.state!=='excluded').reduce((a,x)=>a+(Number(x.durationMs)||0),0);
    remaining.evPerHour=remaining.durationTotalMs>0?Math.round(remaining.evTotal/(remaining.durationTotalMs/3600000)):null;
    remaining.coverage=rw.items.length?rw.items.filter(x=>x.durationMs&&x.expectedValue).length/rw.items.length:1;
    remaining.deadlineCoverage=rw.items.length?rw.items.filter(x=>x.deadlineMs).length/rw.items.length:1;
    remaining.nextAtCoverage=rw.items.length?rw.items.filter(x=>x.nextAt).length/rw.items.length:1;
    remaining.rankCoverage=rw.items.length?rw.items.filter(x=>x.rank!=null).length/rw.items.length:1;
    remaining.actionableCoverage=rw.items.length?rw.items.filter(x=>x.actionable).length/rw.items.length:0;
    remaining.unknownCoverage=rw.items.length?rw.items.filter(x=>x.state==='unknown').length/rw.items.length:0;
    remaining.excludedCoverage=rw.items.length?rw.items.filter(x=>x.state==='excluded').length/rw.items.length:0;
    remaining.feasibleCoverage=rw.items.length?rw.items.filter(x=>x.feasible).length/rw.items.length:1;
    remaining.slackCoverage=rw.items.length?rw.items.filter(x=>x.slackMs!=null).length/rw.items.length:0;
    remaining.urgentCoverage=rw.items.length?rw.items.filter(x=>x.slackMs!=null&&x.slackMs<900000).length/rw.items.length:0;
    remaining.infeasibleCoverage=rw.items.length?rw.items.filter(x=>x.feasible===false).length/rw.items.length:0;
    remaining.reasonCoverage=rw.items.length?rw.items.filter(x=>x.reason).length/rw.items.length:1;
    remaining.idCoverage=rw.items.length?rw.items.filter(x=>x.id).length/rw.items.length:1;
    remaining.stateCoverage=rw.items.length?rw.items.filter(x=>x.state).length/rw.items.length:1;
    remaining.labelCoverage=rw.items.length?rw.items.filter(x=>x.label).length/rw.items.length:1;
    remaining.sourceCoverage=rw.source?1:0;
    remaining.actorCoverage=rw.actor?1:0;
    remaining.atCoverage=rw.at?1:0;
    remaining.ttlCoverage=rw.ttlMs?1:0;
    remaining.enabledCoverage='enabled'in rw?1:0;
    remaining.manualOffCoverage='manualOff'in rw?1:0;
    remaining.qualityCoverage='quality'in rw?1:0;
    remaining.unknownReasonCoverage='unknownReason'in rw?1:0;
    remaining.itemsCoverage=Array.isArray(rw.items)?1:0;
    remaining.sliceCoverage=(remaining.sourceCoverage+remaining.actorCoverage+remaining.atCoverage+remaining.ttlCoverage+remaining.enabledCoverage+remaining.manualOffCoverage+remaining.qualityCoverage+remaining.unknownReasonCoverage+remaining.itemsCoverage)/9;
    remaining.itemCoverage=(remaining.coverage+remaining.deadlineCoverage+remaining.nextAtCoverage+remaining.rankCoverage+remaining.reasonCoverage+remaining.idCoverage+remaining.stateCoverage+remaining.labelCoverage)/8;
    remaining.coverageScore=Math.round((remaining.itemCoverage+remaining.sliceCoverage)/2*100);
    remaining.coverageGrade=remaining.coverageScore>=80?'high':remaining.coverageScore>=50?'medium':'low';
    const health=remaining.infeasibleCount>0?'bad':(remaining.unknown>0||remaining.urgentCount>0)?'warn':'ok';
    const nextItem=rw.items.filter(x=>x.state!=='excluded').sort((a,b)=>(a.rank-b.rank)||((a.slackMs??1e15)-(b.slackMs??1e15)))[0]?.id??null;
    const summaryLine=`lilian ${health} total=${remaining.total} act=${remaining.actionable} unk=${remaining.unknown} urg=${remaining.urgentCount} next=${nextItem??'-'} ev=${remaining.evTotal} cov=${remaining.coverageScore} grade=${remaining.coverageGrade} evh=${remaining.evPerHour??'-'} dur=${remaining.durationTotalMs} slack=${remaining.minSlackMs??'-'} inf=${remaining.infeasibleCount} exc=${remaining.excluded} q=${rw.quality??'-'} ur=${rw.unknownReason??'-'} src=${rw.source??'-'} ttl=${rw.ttlMs??'-'} en=${rw.enabled??'-'} mo=${rw.manualOff??'-'} items=${rw.items.length} icov=${remaining.itemCoverage} scov=${remaining.sliceCoverage} dcov=${remaining.deadlineCoverage} ncov=${remaining.nextAtCoverage} rcov=${remaining.rankCoverage} acov=${remaining.actionableCoverage} ucov=${remaining.unknownCoverage} ecov=${remaining.excludedCoverage} fcov=${remaining.feasibleCoverage} slcov=${remaining.slackCoverage} urgcov=${remaining.urgentCoverage} infcov=${remaining.infeasibleCoverage} reasoncov=${remaining.reasonCoverage} idcov=${remaining.idCoverage} statecov=${remaining.stateCoverage} labelcov=${remaining.labelCoverage} srccov=${remaining.sourceCoverage} actorcov=${remaining.actorCoverage} atcov=${remaining.atCoverage} ttlcov=${remaining.ttlCoverage} encov=${remaining.enabledCoverage} mocov=${remaining.manualOffCoverage} qcov=${remaining.qualityCoverage} urcov=${remaining.unknownReasonCoverage} itemscov=${remaining.itemsCoverage} covbase=${remaining.coverage} health=${health} actor=${rw.actor?'y':'-'} at=${rw.at?'y':'-'} rsn=${S.reason??'-'} err=${S.error?'y':'-'} pend=${S.pending?'y':'-'} enab=${S.enabled?'y':'-'} nxt=${nextItem?'y':'-'} rem=${remaining?'y':'-'} rw=${rw?'y':'-'} hlth=${health?'y':'-'} ver=1 lane=19 scope=guild mods=5 kind=rw fmt=kv sep=space end=1 ok=1 live=unverified push=local spend=none pair=main alt=invite chat=none admin=manual stranger=none kick=none leave=none yield=rank popup=ok room=main invite=main accept=main`;
    return {enabled:S.enabled,actor,reason:S.reason,remaining,health,summaryLine,nextItem,lilian:lilianProgress(),guild:guildSummary(),lilianSummary:(()=>{try{const l=lian();return {
    taskClaimable:Array.isArray(l?.tasks)?l.tasks.filter(r=>Number(r?.[1])===1).length:0,
    dailyClaimable:Number(l?.getOtherValue?.(3))===1};}catch{return null;}})(),team:(()=>{try{const tm=team();return {
    achievementClaimable:Array.isArray(tm?.fightTeamCopyAchievement)?tm.fightTeamCopyAchievement.filter(r=>Number(r?.[2])===1).length:0,
    taskClaimable:tm?._wzn?Object.values(tm._wzn).filter(r=>Number(r?.[2])===1).length:0};}catch{return null;}})(),locks:[...S.locks.entries()],
    sentLastHour:S.sentAt.filter(x=>t()-(Number.isFinite(x)?x:x.at)<60*60*1000).length,acked:S.acked,
    retryCounts:Object.fromEntries(S.retryCounts),exhausted:[...S.exhausted],lastError:S.lastError};}
__esmLocal21=status;

  restore();
/* ---- [8] KVPV_LILIAN_TEAM_REWARDS ---- */
  W.KVPV_LILIAN_TEAM_REWARDS=Object.freeze({start,stop,tick,status,remainingWork,
    _handoff:__captureESMFunction((__esmLocal23=(()=>({actor,day:S.day,sentAt:S.sentAt,locks:[...S.locks.entries()],acked:S.acked,retryCounts:[...S.retryCounts],exhausted:[...S.exhausted],exhaustedAt:[...S.exhaustedAt]}))),"_handoff")});
  start();
})),""))();

}
export {getKVPV_LILIAN_TEAM_REWARDS} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_LILIAN_TEAM_REWARDS(){return globalThis.KVPV_LILIAN_TEAM_REWARDS;},
});