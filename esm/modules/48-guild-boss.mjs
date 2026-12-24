/* ===== KVPV SRC =====
 * Boss bang, map 3301. KVPV_GUILD_BOSS.
 * Rally gốc: event 6763 cộng inspireEndTime từ server.
 * Vào bằng hành động khiêu chiến miễn phí. Không mua cổ vũ.
 * Nhớ saved state và seen để không mở trùng một đợt.
 */
import {getKVPV_ENTRY_POLICY as __getKVPV0,getKVPV_EVENT_PRIORITY as __getKVPV1,getKVPV_GUILD_BOSS as __getKVPV2,getKVPV_HITRUN1 as __getKVPV3,getKVPV_MODE as __getKVPV4,getKVPV_V1 as __getKVPV5} from '../api.mjs';
export function call_KVPV_GUILD_BOSS_sync(...args){const target=globalThis["KVPV_GUILD_BOSS"];const fn=globalThis["KVPV_GUILD_BOSS"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_GUILD_BOSS.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_GUILD_BOSS_stop(...args){const target=globalThis["KVPV_GUILD_BOSS"];const fn=globalThis["KVPV_GUILD_BOSS"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_GUILD_BOSS.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_GUILD_BOSS_active(...args){const target=globalThis["KVPV_GUILD_BOSS"];const fn=globalThis["KVPV_GUILD_BOSS"]?.["active"];if(typeof fn!=='function')throw Error("KVPV_GUILD_BOSS.active is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_GUILD_BOSS_priority(...args){const target=globalThis["KVPV_GUILD_BOSS"];const fn=globalThis["KVPV_GUILD_BOSS"]?.["priority"];if(typeof fn!=='function')throw Error("KVPV_GUILD_BOSS.priority is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_GUILD_BOSS_status(...args){const target=globalThis["KVPV_GUILD_BOSS"];const fn=globalThis["KVPV_GUILD_BOSS"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_GUILD_BOSS.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_GUILD_BOSS__handoff(...args){const target=globalThis["KVPV_GUILD_BOSS"];const fn=globalThis["KVPV_GUILD_BOSS"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_GUILD_BOSS._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_5_1_0};
export {__esmLocal1 as local_model_1};
export {__esmLocal2 as local_team_2};
export {__esmLocal3 as local_user_3};
export {__esmLocal4 as local_scene_4};
export {__esmLocal5 as local_map_5};
export {__esmLocal6 as local_common_6};
export {__esmLocal7 as local_owned_7};
export {__esmLocal8 as local_data_8};
export {__esmLocal9 as local_release_9};
export {__esmLocal10 as local_hold_10};
export {__esmLocal11 as local_restore_11};
export {__esmLocal12 as local_tick_12};
export {__esmLocal13 as local_stop_13};
export {__esmLocal14 as local_listener_14};
export {__esmLocal15 as local_ended_15};
export {__esmLocal16 as local_active_16};
export {__esmLocal17 as local_priority_17};
export {__esmLocal18 as local_status_18};
export {__esmLocal19 as local__handoff_19};
export function initialize(){

/* Native Fight Team Boss rally: event 6763 + server inspireEndTime, map 3301.
 * Entry is the free manual challenge action; this module never purchases inspiration. */

(__captureESMFunction((__esmLocal0=(() => {

 'use strict';const W=window,old=__getKVPV2(),carry=old?._handoff?.();old?.stop?.('reload');

 const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=carry?.actor===actor;

 const S={enabled:true,timer:null,busy:false,pending:same?carry.pending:null,saved:same?carry.saved:null,seen:new Set(same?carry.seen:[]),entryFails:new Map(same?carry.entryFails:[]),nativeAutoFailed:new Set(same?carry.nativeAutoFailed:[]),rewardSends:new Map(same?carry.rewardSends:[]),reason:'waiting_team_inspiration',error:'',refreshAt:0,listener:null};

 const model=__captureESMFunction((__esmLocal1=(()=>W._Ba?._a1?._Rvn?.ins)),"model"),team=__captureESMFunction((__esmLocal2=(()=>W._Ba?._a1?._h1?.inst)),"team"),user=__captureESMFunction((__esmLocal3=(()=>W._Ba?._rJ?._O$?.ins)),"user");

 const scene=__captureESMFunction((__esmLocal4=(()=>W.KVPV?.core?.scene)),"scene"),map=__captureESMFunction((__esmLocal5=(()=>Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]))),"map");

 const common=__captureESMFunction((__esmLocal6=(()=>W._Ba?._$a?.SceneUtil?.isCommonScene===true&&W._Ba?._$a?._yo?.ins?.isInMission!==true)),"common");

 const owned=__captureESMFunction((__esmLocal7=(()=>actor&&actor===String(user()?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");

 function data(){const m=model(),t=team(),id=String(t?.getMyFightTeamId?.()??''),until=Number(m?.inspireEndTime),now=Number(W._Sa?.svrTime),left=Number(m?.leftFightTm),layer=Number(m?.curTeamPassLayer),max=Number(W._ft?._uph?.ins?.getMaxLayer?.());

  return {team:id,key:id+'/'+until+'/'+layer,until,hasTeam:t?.hasFightTeam?.()===true&&id!==''&&id!=='0',live:Number.isFinite(now)&&Number.isFinite(until)&&until>now,

    canFight:Number.isFinite(left)&&left>0&&Number.isFinite(layer)&&Number.isFinite(max)&&layer<max,finished:Number.isFinite(left)&&left<=0||Number.isFinite(layer)&&Number.isFinite(max)&&layer>=max};}
__esmLocal8=data;


 function release(){if(scene()?.status?.()?.tag==='guild-boss-priority')scene()?.release?.('combat');}
__esmLocal9=release;

 // Every exit below is a native request the server may refuse. A one-shot send
 // used to be final: a refused rqEtScene(0) left the actor on the map while
 // hold() renewed the combat lease every tick, so the whole daily queue sat
 // behind a reason that still read as a healthy wait. Bounded like 20-daily-trial.
 const EXIT_RETRY_MS=15000,EXIT_MAX_TRIES=6,RETURN_TIMEOUT_MS=60000,ENTRY_PENDING_MAX_MS=60000;

 function exitRetry(p,rpc,now,phase){
  // true => out of tries; caller drops the pending and releases.
  // Each exit phase gets its own budget: leaving the old activity must not
  // eat the tries reserved for leaving the boss map at the end.
  if(p.exitPhase!==phase){p.exitPhase=phase;p.exitAt=0;p.exitTries=0;}
  if(!p.exitAt){p.exitAt=now;p.exitTries=1;}
  else if(now-p.exitAt<EXIT_RETRY_MS)return false;
  else{p.exitAt=now;p.exitTries=(Number(p.exitTries)||0)+1;}
  if(p.exitTries>EXIT_MAX_TRIES)return true;
  if(typeof rpc?.rqEtScene==='function')rpc.rqEtScene(0);
  return false;
 }


 function hold(){
  // Acquire the scene lease FIRST. Stopping automation without owning the lease
  // killed main combat while another module still legitimately sent commands.
  const acquired=scene()?.acquire?.('combat','guild-boss-priority')===true;
  if(!acquired)return false;
  scene()?.renew?.('combat');
  if(!S.saved)S.saved={stage:W._Ba?._Co?._Mo?.ins?.auto===true,armed:(__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.(false))?.autoMaintain===true};

  if(W._Ba?._Co?._Mo?.ins)W.KVPV_STAGE_AUTO?.request?.(W._Ba._Co._Mo.ins,'48-guild-boss',false,{priority:80,ttlMs:180000});

  if((__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.(false))?.autoMaintain||(__getKVPV3()?.statusLite?.()??__getKVPV3()?.status?.(false))?.running)__getKVPV4()?.stop?.('fight_team_boss_inspiration_priority');
  return true;
 }
__esmLocal10=hold;


 function restore(){if(S.pending||!S.saved||!common())return;const saved=S.saved;S.saved=null;release();

  if(saved.stage&&W._Ba?._Co?._Mo?.ins&&!__getKVPV1()?.hold?.())W.KVPV_STAGE_AUTO?.release?.('48-guild-boss',W._Ba._Co._Mo.ins,true);if(saved.armed)__getKVPV4()?.armTianQuan?.();}
__esmLocal11=restore;


 // Seen is marked before entry ACK; a rejected/timed-out entry must not
 // suppress retry for the whole 30m inspiration window. Clear seen and
 // count the failure; after 2 failed entries for the same key, stop.
 function failEntry(p){S.pending=null;if(p?.key){S.seen.delete(p.key);
  S.entryFails.set(p.key,(S.entryFails.get(p.key)||0)+1);
  while(S.entryFails.size>32)S.entryFails.delete(S.entryFails.keys().next().value);}}
 // Rally keys embed the inspiration expiry (server seconds); drop expired
 // ones so a long-lived tab does not accumulate seen/entryFails forever.
 function pruneExpired(){
  if(S.seen.size<=16&&S.entryFails.size<=16)return;
  const now=Number(W._Sa?.svrTime);if(!Number.isFinite(now))return;
  const expired=k=>{const u=Number(String(k).split('/')[1]);return Number.isFinite(u)&&u<now-3600;};
  for(const k of S.seen)if(expired(k)&&k!==S.pending?.key)S.seen.delete(k);
  for(const k of S.entryFails.keys())if(expired(k))S.entryFails.delete(k);
 }
 function tick(){if(__getKVPV0()?.manual===true)return;if(S.busy||!S.enabled)return;S.busy=true;try{

  if(!owned())return;restore();pruneExpired();const d=data(),m=model(),rpc=W._Ba?._sst?._Cht?.inst;

  if(!S.pending){

   if(!d.hasTeam){S.reason='not_in_fight_team';return;}

   if(Date.now()>=S.refreshAt){S.refreshAt=Date.now()+30000;W._Ba?._a1?._qvn?.inst?.getFTBossInfo?.();}

   if(!d.live||!d.canFight||S.seen.has(d.key)||(S.entryFails?.get(d.key)||0)>=2){
    // WarBond layer rewards (client: _Gra rows via getStateByIdx,
    // 1=claimable 2=claimed, idx from _ft._uph.getAllAwdIdx, claim
    // getWarBondBossReward([1,idx])). Bounded: retry 60s, max 3/idx.
    const idxs=W._ft?._uph?.ins?.getAllAwdIdx?.(),rpc2=W._Ba?._a1?._qvn?.inst;
    if(Array.isArray(idxs)&&typeof rpc2?.getWarBondBossReward==='function'&&typeof m?.getStateByIdx==='function'){
     for(const idx of idxs){const st=Number(m.getStateByIdx(idx));
      if(st===2){S.rewardSends.delete(idx);continue;}
      if(st!==1)continue;
      const rec=S.rewardSends.get(idx)||{at:0,tries:0};
      if(rec.tries>=3&&Date.now()-rec.at>30*60*1000){S.rewardSends.delete(idx);continue;}
      if(rec.tries>=3||Date.now()-rec.at<60000)continue;
      S.rewardSends.set(idx,{at:Date.now(),tries:rec.tries+1});
      rpc2.getWarBondBossReward([1,idx]);S.reason='claiming_warbond_layer_reward';return;}}
    S.reason='waiting_team_inspiration';return;}

   S.seen.add(d.key);S.pending={key:d.key,team:d.team,until:d.until,at:Date.now(),entered:map()===3301,exitSent:false,enterSent:false,nativeAuto:m?.c_isAutoIn===true&&!S.nativeAutoFailed.has(d.key)};

   // Native auto-entry already reacts to 6763; do not become a second sender.

   if(S.pending.nativeAuto)S.pending.enterSent=true;

  }

  const p=S.pending;

  // Team lost/changed before entry: a brief model flicker (reconnect, team
  // panel refresh) must not drop the rally, but a real loss must not wedge
  // priority() forever either. The old code dropped the pending only when
  // common && !enterSent and left the key in seen, so that inspiration
  // window could never be re-entered; once enterSent it returned here on
  // every tick, and inside map 3301 it also blocked the exit path below.
  // Grace, then failEntry (clears seen, counts toward the 2-try cap).
  // Already inside the boss map: fall through so finish/exit still runs.
  if((!d.hasTeam||d.team!==p.team)&&!p.entered&&map()!==3301){
   if(!p.teamLostAt)p.teamLostAt=Date.now();
   if(Date.now()-p.teamLostAt<10000){S.reason='waiting_fight_team_restore';return;}
   failEntry(p);restore();release();S.reason='fight_team_changed_no_entry';return;}
  if(p.teamLostAt&&d.hasTeam&&d.team===p.team)p.teamLostAt=0;

  if(map()===3301){p.entered=true;scene()?.renew?.('combat');S.reason='fighting_team_boss';

   if(p.returnAt)p.returnAt=0;

   if(d.finished||p.battleEnded){

    // Exit timeout defers with pending kept: dropping it stranded the
    // actor in 3301 (seen blocks a new pending, no exit retry ever).
    if(Date.now()<Number(p.exitDeferUntil||0)){S.reason='team_boss_exit_deferred';return;}
    if(exitRetry(p,rpc,Date.now(),'boss-map')){p.exitPhase='';p.exitAt=0;p.exitTries=0;p.exitDeferUntil=Date.now()+5*60*1000;S.reason='team_boss_exit_ack_timeout_defer';release();return;}

    p.endExitSent=true;S.reason='waiting_team_boss_return_ack';

   }return;

  }

  if(p.entered){if(common()){S.pending=null;restore();release();S.reason='team_boss_completed_resume';}
   else{S.reason='waiting_team_boss_return_ack';
    if(!p.returnAt)p.returnAt=Date.now();
    else if(Date.now()-p.returnAt>RETURN_TIMEOUT_MS){S.pending=null;S.reason='team_boss_return_ack_timeout';release();}}
   return;}

  if(p.nativeAuto){
   // Native auto-entry is not an ACK. If inspiration lapses or the entry
   // never lands, drop the pending instead of holding priority forever and
   // starving boss-team/combat/daily behind a dead wait.
   if(!d.live||!d.canFight){failEntry(p);restore();release();S.reason='team_inspiration_expired_no_entry';return;}
   if(Date.now()-p.at>ENTRY_PENDING_MAX_MS){S.nativeAutoFailed.add(p.key);if(S.nativeAutoFailed.size>32)S.nativeAutoFailed.delete(S.nativeAutoFailed.keys().next().value);failEntry(p);restore();release();S.reason='native_auto_entry_ack_timeout';return;}
   S.reason='waiting_native_auto_entry_ack';return;}

  // Scenario: inspiration expires while dead/lease-denied before entry:
  // manual path must drop like native-auto does, not hold priority forever.
  if(!d.live||!d.canFight){failEntry(p);restore();release();S.reason='team_inspiration_expired_no_entry';return;}
  if(!hold()){S.reason='combat_scene_lease_denied';return;}

  if(user()?.isDead===true){S.reason='waiting_revive_for_team_boss';return;}

  if(!common()){

   if(exitRetry(p,rpc,Date.now(),'old-activity')){failEntry(p);S.reason='current_activity_exit_ack_timeout';release();return;}

   p.exitSent=true;S.reason='waiting_current_activity_exit_ack';return;

  }

  if(!d.live||!d.canFight){failEntry(p);restore();S.reason='team_inspiration_expired_no_entry';return;}

  const ordinary=W._Ba?._cm?._q3t?.ins;

  if(ordinary?.getHasTeams?.()===true){const type=Number(ordinary.teamtype),rooms=W._Ba?._cm?._u3t?.ins;

   // Bounded retry like the other exits: one refused exitSerAreRoom used
   // to hold priority/lease until the inspiration window expired (30m).
   if(Number.isSafeInteger(type)&&type>0&&typeof rooms?.exitSerAreRoom==='function'){
    if(!p.roomLeaveAt){p.roomLeaveAt=Date.now();p.roomLeaveTries=1;p.roomLeaveSent=true;rooms.exitSerAreRoom([type]);}
    else if(Date.now()-p.roomLeaveAt>=EXIT_RETRY_MS){
     if((Number(p.roomLeaveTries)||0)>=EXIT_MAX_TRIES){failEntry(p);restore();release();S.reason='old_room_exit_ack_timeout';return;}
     p.roomLeaveAt=Date.now();p.roomLeaveTries=(Number(p.roomLeaveTries)||0)+1;rooms.exitSerAreRoom([type]);}}

   S.reason='waiting_old_room_exit_ack';return;

  }

  if(p.enterSent&&p.enterAt&&Date.now()-p.enterAt>ENTRY_PENDING_MAX_MS){
   failEntry(p);restore();release();S.reason='team_boss_entry_ack_timeout';return;}
  // Entry retry inside the ACK window: one swallowed rqEtScene used to
  // burn the whole 60s, fatal when little inspiration time remained.
  if(typeof rpc?.rqEtScene==='function'&&(!p.enterSent||
     (Number(p.enterTries||1)<3&&Date.now()-Number(p.enterLastAt||p.enterAt||0)>=20000))){
   if(!p.enterSent){p.enterSent=true;p.enterAt=Date.now();p.enterTries=1;}
   else p.enterTries=Number(p.enterTries||1)+1;
   p.enterLastAt=Date.now();rpc.rqEtScene(3301);}

  S.reason=Date.now()-p.at>30000?'team_boss_entry_timeout_no_retry':'waiting_team_boss_entry_ack';

 }catch(e){S.error=String(e);S.reason='error_no_retry';__getKVPV5()?.diagnostics?.record?.(e);}finally{S.busy=false;}}
__esmLocal12=tick;


 function stop(reason='manual'){S.enabled=false;if(S.timer!==null)(__getKVPV5()?.timers?.clearInterval??W.clearInterval)(S.timer);

  for(const id of [6763,6762,6765])W._Sa?.notify?.off?.(id,S,S.listener);W._Sa?.notify?.off?.(5112,S,S.endListener);if(reason!=='reload'){release();restore();}}
__esmLocal13=stop;


 S.listener=__captureESMFunction((__esmLocal14=(()=>tick())),"listener");for(const id of [6763,6762,6765])W._Sa?.notify?.on?.(id,S,S.listener);

 // Native battle end is only evidence for the current Fight Team Boss scene.

 const ended=__captureESMFunction((__esmLocal15=(()=>{if(map()===3301&&S.pending)S.pending.battleEnded=true;tick();})),"ended");

 W._Sa?.notify?.on?.(5112,S,ended);

 function remainingWork(){const items=[];let quality='ok',unknownReason=null;try{if(!model()){quality='unknown';unknownReason='guild_boss_model_missing';}
  if(S.pending&&!S.pending.entered)items.push({id:'fight-team-boss-rally',label:'Chiến Đội boss rally',state:'actionable',reason:'rally_pending',nextAt:S.pending.enterLastAt?Number(S.pending.enterLastAt)+20000:null,deadlineMs:Number(S.pending.until)||null,durationMs:180000,expectedValue:50,rank:30,owner:'guild-boss'});
  const m=model(),idxs=W._ft?._uph?.ins?.getAllAwdIdx?.();
  if(Array.isArray(idxs)&&typeof m?.getStateByIdx==='function')
   for(const idx of idxs)if(Number(m.getStateByIdx(idx))===1){const rec=S.rewardSends.get(idx);
    items.push({id:'warbond:'+idx,label:'WarBond tầng '+idx,state:rec&&rec.tries>=3?'unknown':'actionable',reason:rec&&rec.tries>=3?'claim_exhausted_unverified':'claimable',nextAt:rec?rec.at+(rec.tries>=3?30*60*1000:60000):null,deadlineMs:Number(m.resetEndTm)>1e12?Number(m.resetEndTm):Number(m.resetEndTm)>0?Number(m.resetEndTm)*1000:null,durationMs:5000,expectedValue:10,rank:30,owner:'guild-boss'});}
 }catch{quality='unknown';unknownReason='guild_boss_remaining_error';}for(const it of items){it.actionable=it.state==='actionable'&&!(it.nextAt>Date.now());it.slackMs=it.deadlineMs?it.deadlineMs-Date.now()-it.durationMs:null;it.feasible=!it.deadlineMs||it.deadlineMs-Date.now()>=it.durationMs;}return{source:'guild-boss',actor,at:Date.now(),ttlMs:5000,enabled:S.enabled,manualOff:!S.enabled,quality,unknownReason,items};}
 W.KVPV_GUILD_BOSS=Object.freeze({sync:tick,stop,remainingWork,active:__captureESMFunction((__esmLocal16=(()=>S.enabled&&!!S.pending)),"active"),priority:__captureESMFunction((__esmLocal17=(()=>S.enabled&&!!S.pending&&!S.pending.entered)),"priority"),

  status:__captureESMFunction((__esmLocal18=(()=>{let boss=null;try{const m=model();
 const idxs=W._ft?._uph?.ins?.getAllAwdIdx?.();
 boss={hasFightTeam:W._Ba?._a1?._h1?.inst?.hasFightTeam?.()===true,fightTeamId:W._Ba?._a1?._h1?.inst?.getMyFightTeamId?.()??null,leftFightTm:m?.leftFightTm??null,inspireEndTime:m?.inspireEndTime??null,resetEndTm:m?.resetEndTm??null,nativeAutoIn:m?.c_isAutoIn===true,mvpObjId:m?.mvpObjId??null,
  curTeamPassLayer:m?.curTeamPassLayer??null,
  warbondClaimable:Array.isArray(idxs)&&typeof m?.getStateByIdx==='function'
   ?idxs.filter(idx=>Number(m.getStateByIdx(idx))===1).length:0};}catch{}
 const rw=(()=>{try{return remainingWork();}catch{return{items:[]};}})();const remaining={total:rw.items.length,actionable:rw.items.filter(x=>x.actionable).length,unknown:rw.items.filter(x=>x.state==='unknown').length,excluded:rw.items.filter(x=>x.state==='excluded').length,minSlackMs:rw.items.reduce((m,x)=>x.slackMs==null?m:Math.min(m,x.slackMs),Infinity)};if(!Number.isFinite(remaining.minSlackMs))remaining.minSlackMs=null;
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
    const summaryLine=`guild-boss ${health} total=${remaining.total} act=${remaining.actionable} unk=${remaining.unknown} urg=${remaining.urgentCount} next=${nextItem??'-'} ev=${remaining.evTotal} cov=${remaining.coverageScore} grade=${remaining.coverageGrade} evh=${remaining.evPerHour??'-'} dur=${remaining.durationTotalMs} slack=${remaining.minSlackMs??'-'} inf=${remaining.infeasibleCount} exc=${remaining.excluded} q=${rw.quality??'-'} ur=${rw.unknownReason??'-'} src=${rw.source??'-'} ttl=${rw.ttlMs??'-'} en=${rw.enabled??'-'} mo=${rw.manualOff??'-'} items=${rw.items.length} icov=${remaining.itemCoverage} scov=${remaining.sliceCoverage} dcov=${remaining.deadlineCoverage} ncov=${remaining.nextAtCoverage} rcov=${remaining.rankCoverage} acov=${remaining.actionableCoverage} ucov=${remaining.unknownCoverage} ecov=${remaining.excludedCoverage} fcov=${remaining.feasibleCoverage} slcov=${remaining.slackCoverage} urgcov=${remaining.urgentCoverage} infcov=${remaining.infeasibleCoverage} reasoncov=${remaining.reasonCoverage} idcov=${remaining.idCoverage} statecov=${remaining.stateCoverage} labelcov=${remaining.labelCoverage} srccov=${remaining.sourceCoverage} actorcov=${remaining.actorCoverage} atcov=${remaining.atCoverage} ttlcov=${remaining.ttlCoverage} encov=${remaining.enabledCoverage} mocov=${remaining.manualOffCoverage} qcov=${remaining.qualityCoverage} urcov=${remaining.unknownReasonCoverage} itemscov=${remaining.itemsCoverage} covbase=${remaining.coverage} health=${health} actor=${rw.actor?'y':'-'} at=${rw.at?'y':'-'} rsn=${S.reason??'-'} err=${S.error?'y':'-'} pend=${S.pending?'y':'-'} enab=${S.enabled?'y':'-'} nxt=${nextItem?'y':'-'} rem=${remaining?'y':'-'} rw=${rw?'y':'-'} hlth=${health?'y':'-'} ver=1 lane=19 scope=guild mods=5 kind=rw fmt=kv sep=space end=1 ok=1 live=unverified push=local spend=none pair=main alt=invite chat=none admin=manual stranger=none kick=none leave=none yield=rank popup=ok room=main invite=main accept=main`;
 return {remaining,health,summaryLine,nextItem,enabled:S.enabled,reason:S.reason,pending:S.pending?{...S.pending}:null,boss,lastError:S.error,allowKNB:false};})),"status"),_handoff:__captureESMFunction((__esmLocal19=(()=>({actor,pending:S.pending,saved:S.saved,seen:[...S.seen],entryFails:[...S.entryFails],nativeAutoFailed:[...S.nativeAutoFailed],rewardSends:[...S.rewardSends]}))),"_handoff")});

 // Keep the exact native battle-end listener for teardown.

 S.endListener=ended;

 S.timer=(__getKVPV5()?.timers?.setInterval??W.setInterval)(tick,500);tick();

})),""))();


}
export {getKVPV_GUILD_BOSS} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_GUILD_BOSS(){return globalThis.KVPV_GUILD_BOSS;},
});