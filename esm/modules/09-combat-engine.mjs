/* ===== KVPV SRC =====
 * Một người gửi cho người chơi. Gọi claim() và chỉ cast khi giữ lane người chơi.
 * Ngoài lúc biến thân thì dùng bộ skill chung của đoạn 08. Lúc biến thân kiểm đồng hồ KVPV_ASK_GAP_MS trước selectSkill, rồi chỉ gửi skill dạng hiện tại.
 * Không thêm người gửi thứ hai. Companion có lane riêng.
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_COMBAT_ENGINE as __getKVPV1,getKVPV_DAILY as __getKVPV2,getKVPV_ENTRY_POLICY as __getKVPV3,getKVPV_EVENT_PRIORITY as __getKVPV4,getKVPV_FAR_SCOPE as __getKVPV5,getKVPV_HITRUN1 as __getKVPV6,getKVPV_RANGE_KEEP310 as __getKVPV7,getKVPV_TQ_SCOPE as __getKVPV8,getKVPV_V1 as __getKVPV9,getKVPV_TRANSFORM10 as __getKVPV10} from '../api.mjs';
export function call_KVPV_COMBAT_ENGINE_start(...args){const target=globalThis["KVPV_COMBAT_ENGINE"];const fn=globalThis["KVPV_COMBAT_ENGINE"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_COMBAT_ENGINE.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_COMBAT_ENGINE_stop(...args){const target=globalThis["KVPV_COMBAT_ENGINE"];const fn=globalThis["KVPV_COMBAT_ENGINE"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_COMBAT_ENGINE.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_COMBAT_ENGINE_tick(...args){const target=globalThis["KVPV_COMBAT_ENGINE"];const fn=globalThis["KVPV_COMBAT_ENGINE"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_COMBAT_ENGINE.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_COMBAT_ENGINE_status(...args){const target=globalThis["KVPV_COMBAT_ENGINE"];const fn=globalThis["KVPV_COMBAT_ENGINE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_COMBAT_ENGINE.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal1 as local_position_1};
export {__esmLocal2 as local_ring_2};
export {__esmLocal3 as local_valid_3};
export {__esmLocal4 as local_far_4};
export {__esmLocal5 as local_components_5};
export {__esmLocal6 as local_state_6};
export {__esmLocal7 as local_recordReason_7};
export {__esmLocal8 as local_tick_8};
export {__esmLocal9 as local_anonymous_71_66_9};
export {__esmLocal10 as local_anonymous_72_30_10};
export {__esmLocal11 as local_anonymous_73_53_11};
export {__esmLocal12 as local_anonymous_77_51_12};
export {__esmLocal13 as local_anonymous_91_54_13};
export {__esmLocal14 as local_anonymous_92_30_14};
export {__esmLocal15 as local_anonymous_95_28_15};
export {__esmLocal16 as local_anonymous_99_57_16};
export {__esmLocal17 as local_stop_17};
export {__esmLocal18 as local_start_18};
export {__esmLocal19 as local_anonymous_137_29_19};
export function initialize(){
/* KVPV single native boss combat engine.
 * Replaces Skill Package/legacy modes in executable FULL. Single serialized sender.
 * Never overrides native cooldown, never sends RPC, respects recovery and actor.
 */
(__captureESMFunction((__esmLocal0=(()=>{
 'use strict';
 const W=window,old=__getKVPV1();old?.stop?.();
 const actor=String(W.__KVPV_OWN_ACTOR_ID??'');
 const catalog=W.KVPV_SKILL_CATALOG;
 const askGap=()=>{const n=Number(W.KVPV_ASK_GAP_MS??50);return Number.isFinite(n)&&n>=1&&n<=5000?n:50;};
 const numberIds=list=>{const out=[];for(const v of list)out.push(Number(v));return out;};
 const basicIds=numberIds(catalog?.basicIds??[8001,8002,8003,8004,8005,8007,8008,8009,8006]);
 const activeIds=numberIds(catalog?.activeIds??[1001,1002,1003,1004,1005,1006,1007,1008]);
 const ids=[];{const seen=new Set();
  for(const list of [basicIds,activeIds])for(const id of list)
   if(!seen.has(id)){seen.add(id);ids.push(id);}}
 // Catalog-derived manual-cast roster. Native selection, readiness, range and
 // cooldown still decide whether any of these skills may actually be offered.
 const confirmedRanged=new Set(activeIds);
 const rangedKinds=new Set(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN','EXPEDITION']);
 // Cast acceptance is wider than standing settle: goal is exactly 305 and
 // movement corrects beyond 0.5, while casts may continue at 300..310 during
 // that correction instead of freezing.
 const ringGoal=305,ringTolerance=5,moveFactor=5;
 function ringGoalFor(kind){
  const explicit=Number(W.KVPV_FAR_STANDOFF?.goalFor?.(kind));
  if(Number.isFinite(explicit)&&explicit>0)return explicit;
  if(kind==='THIEN'+'_QUAN'||kind==='LINH'+'_LUNG'||kind==='PHU'+'_VAN')return ringGoal;
  return ringGoal;
 }
 const MOVE={obj:null,base:null,applied:null};
 // FAR_SCOPE.status() probed several times per tick; 25ms memo like 08.
 let scopeMemoAt=-1,scopeMemo=null;
 function scopeStatus(){
  const now=Date.now();
  if(now-scopeMemoAt<25)return scopeMemo;
  scopeMemo=__getKVPV5()?.status?.()??null;scopeMemoAt=now;
  return scopeMemo;
 }
 const position=__captureESMFunction((__esmLocal1=(o=>{const p=o?.property?.get?.('position'),x=Number(p?.x),y=Number(p?.y);return p&&p.x!=null&&p.y!=null&&p.x!==''&&p.y!==''&&Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;})),"position");
 function ring(target,scope=scopeStatus()){const kind=scope?.kind;
  if(!rangedKinds.has(kind))return {needed:false,ok:true,distance:null};
  const a=position(components().a),b=position(target);
  if(!scope?.inside||!a||!b)return {needed:true,ok:false,distance:null};
  const distance=Math.hypot(a.x-b.x,a.y-b.y);
  // Holy proc approach is ordinary-map only; far rings stay at 305.
  const tagGoal=rangedKinds.has(kind)&&kind!=='EXPEDITION'?NaN:Number(W.KVPV_COMBO_POLICY?.holyProcTagGoal?.(distance));
  let goal=Number.isFinite(tagGoal)&&tagGoal>0?tagGoal:ringGoalFor(kind);
  if(kind==='EXPEDITION'&&!Number.isFinite(tagGoal)){
   goal=Number(__getKVPV5()?.expeditionCastDistance?.(target));
   if(!Number.isFinite(goal)||goal<=0)return {needed:true,ok:false,distance,goal:null};
  }
  return {needed:true,ok:Math.abs(distance-goal)<=ringTolerance,distance,goal,
    mode:Number.isFinite(tagGoal)&&tagGoal>0?'holy_proc_tag':'ring'};
 }
__esmLocal2=ring;

 const S={enabled:false,armed:false,busy:false,timer:null,timerMs:10,lastTimerTickAt:null,schedulerLagMs:0,casts:0,checks:0,lastSkill:null,reason:'off',error:'',cursor:0,sweep:{cursor:0,basicCursor:0,basicStreak:0,weave:false,lastAt:-Infinity,pending:null},lastTargetSearchAt:0,targetSearches:0,reasonCounts:Object.create(null),lastCastAt:0,lastCooldown:null,lastCooldownAt:0,lastTargetType:null,knownSkillIds:[],filteredCloseSkillIds:[],lastNativeSelectedSkill:null,lastNativeSelectionPreview:null,nativeSelectionWaitMs:null,confirmedRangedAvailable:[],ringDistance:null,ringReady:false,ringGoal:null,lastRange:null,moveBase:null,moveApplied:null,_knownBeforeCache:null,_skillRowsVersion:0,_selectionKnownCache:null,_selectionVersion:0};
 const fastPollReasons=new Set(['native_cast_requested','native_selection_boundary','native_selection_changed','no_native_ready_skill','native_skill_not_enabled','filtered_close_range_skill']);
 // native_cast_requested is intentionally polled at 16ms by the explicit branch
 // below (post-cast ask gate), so it is not an "immediate" reason here.
 const immediatePollReasons=new Set(['native_selection_changed']);
 const basicFastPollReasons=new Set([...fastPollReasons,'native_cooldown','native_cooldown_unknown']);
 // These states cannot cast on the next tick; polling them at 10ms only burns
 // wakeups while the actor is outside a verified boss scope or yielding.
 const idlePollReasons=new Set(['armed','dead','waiting_actor','waiting_timer_api','waiting_native_components',
   'waiting_native_boss_target','stopped','yield_priority','yield_recovery','yield_tower_owner',
   'non_monster_target','honghoang_combat_paused']);
 const basicSkillIds=new Set(basicIds);
 const targetPollReasons=new Set(['waiting_native_boss_target','native_cooldown','native_cooldown_unknown','native_out_of_range','waiting_distance_305','waiting_expedition_cast_distance']);
 const valid=__captureESMFunction((__esmLocal3=(()=>actor!==''&&String(W._Ba?._rJ?._O$?.ins?.actorId??'')===actor&&W.__KVPV_UNIVERSAL_HALTED!==true)),"valid");
 const hongHoang=__captureESMFunction((()=>{
  const map=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
  return Number(W._Ba?._$a?.SceneUtil?.curScene)===17||
   Number(W._ft?._po?.ins?.getCfgById?.(map)?.[7])===17;
 }),"hongHoang");
 const far=__captureESMFunction((__esmLocal4=((scope=scopeStatus())=>{
  const x=(__getKVPV5()??__getKVPV8());
  if(scope?.inside===true&&scope.kind==='EXPEDITION'){
   const role=W._C?._Ba?.instance?.getRole?.(Number(actor));
   const target=role?.getComponent?.(W._d?._Yct?._Het)?.target;
   if(x?.expeditionFinalBoss?.(target)!==true&&!x?.expeditionFinalTarget?.()){S.reason='expedition_waiting_final_boss';return false;}
  }
  return !hongHoang()&&x?.inside?.()===true&&scope?.kind!=='TRU_TIEN';
 })),"far");
 const components=__captureESMFunction((__esmLocal5=(()=>{
  const a=W._C?._Ba?.instance?.getRole?.(Number(actor));
  const c=W._d?._Yct;
  return {a,skill:a?.getComponent?.(c?._Eet),combat:a?.getComponent?.(c?._Het)};
 })),"components");
 function copyList(list){const out=[];
  if(list&&typeof list[Symbol.iterator]==='function')
   for(const v of list)out.push(v);return out;}
 function concatRows(a,b){const out=copyList(a);
  if(b&&typeof b[Symbol.iterator]==='function')
   for(const v of b)out.push(v);return out;}
 function hasId(list,id){if(Array.isArray(list))
  for(const v of list)if(v===id)return true;return false;}
 function dedupeList(list){const seen=new Set(),out=[];
  for(const v of list)if(!seen.has(v)){seen.add(v);out.push(v);}return out;}
 function copyObj(obj){const out={};
  if(obj&&typeof obj==='object')for(const k in obj)out[k]=obj[k];return out;}
 function activeTransformSkillIds(rows){
  const transform=__getKVPV10();
  if(transform?.isEnabled?.()!==true||transform.transformed?.()!==true)return [];
  const modelIds=new Set();
  for(const skill of (transform.skills?.()??[])){const id=Number(skill?.id);if(Number.isSafeInteger(id)&&id>0)modelIds.add(id);}
  const out=new Set();
  for(const row of rows){if(!Array.isArray(row))continue;const id=Number(row[0]);
   if(modelIds.has(id)&&transform.has?.(id)===true)out.add(id);}
  return copyList(out);
 }
 // Mirror the client selector without mutating cooldown rows before allowlist checks.
 function previewNativeSelection(skill){
  if(skill.property?.get?.('type')==4){
   // Peek the server-forced queue head directly: the native
   // skillIdIsPlayBySer getter SHIFTs the queue, so a preview read would
   // consume a forced skill that may never be cast.
   const forced=W._Ba?._rJ?._O$?.ins?._$$?.[0];
   if(forced)return {id:Number(forced),rows:concatRows(skill._rtt,skill._wet),forced:true};
  }
  let ready=skill._rtt??[],common=skill._wet??[],mode=1;
  const transform=W._Ba?._s3?._ZJ?.ins;
  if(transform&&transform.curShowId!=0&&skill._Net==0){
   const transforming=transform.getTransformingSkills();
   ready=transforming?.skills??[];common=transforming?.comSkills??[];mode=2;
  }else if(skill._Net==3)mode=3;
  else if(skill._Net==4)mode=4;
  else if(skill._Net==7)mode=5;
  const now=Date.now();
  // One shared rows array per preview: callers only read it, and building
  // [...ready,...common] at every return allocated several arrays per tick.
  const allRows=concatRows(ready,common);
  let id=-1,nextReady=null,nextReadyAt=null;
  if(!skill._Cet)for(const row of ready){
   const readyAt=Number(row?.[1]);
   if(readyAt<now){id=Number(row[0]);break;}
   if(nextReady===null&&Number.isFinite(readyAt)&&readyAt<=now+25){nextReady=Number(row[0]);nextReadyAt=readyAt;}
  }
  if(id===-1&&common.length){
   let index;
   if(skill._Tet===-1){
    const exterior=skill.property?.get?.('exterior');
    index=mode!==1||exterior?.[5]>0?0:1;
    const row=common[index];
    if(row){
     const readyAt=Number(row?.[1]);
     if(readyAt<now)id=Number(row[0]);
     else if(Number.isFinite(readyAt)&&readyAt<=now+25)return {id:Number(row[0]),rows:allRows,boundary:true,waitMs:Math.max(0,readyAt-now)};
    }
   }else{
    index=(skill._Tet+1)%common.length;
    if(mode===1&&index===0)index=skill.property?.get?.('exterior')?.[5]>0?0:1;
    id=Number(common[index]?.[0]??-1);
   }
  }
  if(id===-1&&nextReady!==null)return {id:nextReady,rows:allRows,boundary:true,waitMs:Math.max(0,nextReadyAt-now)};
  let selectedRow=null;for(const row of allRows)
   if(Number(row?.[0])===id){selectedRow=row;break;}
  const selectedReadyAt=Number(selectedRow?.[1]);
  const boundary=Number.isFinite(selectedReadyAt)&&selectedReadyAt>now&&selectedReadyAt<=now+25;
  return {id,rows:allRows,boundary,waitMs:boundary?selectedReadyAt-now:null};
 }
 function restoreMove(){
  try{if(MOVE.obj&&MOVE.obj.speed===MOVE.applied)MOVE.obj.speed=MOVE.base;}
  catch(error){S.error=String(error?.message??error);S.reason='movement_restore_error';}
  finally{MOVE.obj=null;MOVE.base=null;MOVE.applied=null;S.moveBase=null;S.moveApplied=null;}
 }
 function applyMove(role){
  const mover=role?.getComponent?.(W._d?._Yct?._zet);
  if(!mover||!Number.isFinite(Number(mover.speed))||Number(mover.speed)<=0){restoreMove();return false;}
  const shared=W.KVPV_EXPERIMENTAL_BOOST?.status?.();
  if(shared?.active===true&&shared.movementApplied===true){restoreMove();return true;}
  if(MOVE.obj!==mover){restoreMove();MOVE.obj=mover;MOVE.base=Number(mover.speed);MOVE.applied=MOVE.base*moveFactor;}
  else if(mover.speed!==MOVE.applied){MOVE.base=Number(mover.speed);MOVE.applied=MOVE.base*moveFactor;}
  mover.speed=MOVE.applied;S.moveBase=MOVE.base;S.moveApplied=MOVE.applied;return true;
 }
 function canBoostMove(role){
  return S.enabled&&valid()&&W._Ba?._rJ?._O$?.ins?.isDead!==true&&
   role!==null&&role!==undefined&&role===components().a;
 }
 function state(){return {enabled:S.enabled,armed:S.armed,busy:S.busy,actor,casts:S.casts,checks:S.checks,lastSkill:S.lastSkill,reason:S.reason,error:S.error,singleSender:true,legacyModes:false,pollIntervalMs:S.timerMs,askGapMs:askGap(),schedulerLagMs:S.schedulerLagMs,targetSearches:S.targetSearches,lastCastAt:S.lastCastAt,lastCooldown:S.lastCooldown,lastCooldownAt:S.lastCooldownAt,lastTargetType:S.lastTargetType,knownSkillIds:copyList(S.knownSkillIds),filteredCloseSkillIds:copyList(S.filteredCloseSkillIds),lastNativeSelectedSkill:S.lastNativeSelectedSkill,lastNativeSelectionPreview:S.lastNativeSelectionPreview,nativeSelectionWaitMs:S.nativeSelectionWaitMs,confirmedRangedAvailable:copyList(S.confirmedRangedAvailable),ringDistance:S.ringDistance,ringReady:S.ringReady,ringGoal:Number.isFinite(S.ringGoal)?S.ringGoal:ringGoal,ringTolerance,lastRange:S.lastRange,movementSpeed:{factor:moveFactor,active:MOVE.obj!==null,base:S.moveBase,applied:MOVE.applied,clientSide:true,serverAcceptedUnverified:true},reasonCounts:copyObj(S.reasonCounts)};}
__esmLocal6=state;

 function recordReason(){S.reasonCounts[S.reason]=(S.reasonCounts[S.reason]||0)+1;
  // Error streak drives poll backoff below; any clean reason resets it.
  if(S.reason==='error'||S.reason==='movement_boost_error')S.errorStreak=(Number(S.errorStreak)||0)+1;
  else S.errorStreak=0;}
__esmLocal7=recordReason;

 function pollInterval(){
  // A persistently throwing tick must not rethrow every 10ms poll:
  // escalate 1s->30s cap while the error streak lasts.
  if(S.reason==='error'||S.reason==='movement_boost_error')
   return Math.min(30000,1000*2**Math.min(Math.max((Number(S.errorStreak)||1)-1,0),5));
  if(idlePollReasons.has(S.reason))return 100;
  if(basicSkillIds.has(S.lastSkill)&&basicFastPollReasons.has(S.reason))return 1;
  if(S.reason==='native_cast_requested'||S.reason==='ask_gap'||S.reason==='waiting_ready_skill_thuong_or_tuyet_hoc')return 10;
  if(immediatePollReasons.has(S.reason))return 1;
  if(S.reason==='native_selection_boundary'&&Number.isFinite(S.nativeSelectionWaitMs))
   return Math.max(1,Math.min(4,Math.ceil(S.nativeSelectionWaitMs*0.75-Math.min(4,S.schedulerLagMs))));
  return fastPollReasons.has(S.reason)?4:targetPollReasons.has(S.reason)?4:10;
 }
 function observeTimer(ms){
  const now=Date.now();
  if(S.lastTimerTickAt!==null){
   const elapsed=Math.max(0,now-S.lastTimerTickAt);
   const sample=Math.min(8,Math.max(0,elapsed-ms));
   S.schedulerLagMs=S.schedulerLagMs*0.75+sample*0.25;
  }
  S.lastTimerTickAt=now;
 }
 function schedule(ms){
  if(S.timer!==null&&S.timerMs===ms)return;
  if(S.timer!==null)(__getKVPV9()?.timers?.clearInterval??W.clearInterval)(S.timer);
  S.timerMs=ms;S.lastTimerTickAt=null;
  S.timer=(__getKVPV9()?.timers?.setInterval??W.setInterval)(()=>{observeTimer(ms);void tick();},ms);
 }

 async function tick(){
  if(S.busy)return;
  if(!S.enabled){restoreMove();return;}
  // Actor mismatch pauses in place: keep the watcher timer at idle poll,
  // cast/move for nobody, resume on the owned actor without a reload. A
  // genuinely different actor latches __KVPV_UNIVERSAL_HALTED, so valid()
  // stays false and this engine never runs on that actor.
  if(!valid()){restoreMove();S.reason='waiting_actor';schedule(pollInterval());return;}
  let moveRole=null,movementOwner=false;
  S.busy=true;
  S.nativeSelectionWaitMs=null;
  try{
   const scope=scopeStatus();
   const comp=components();
   moveRole=comp.a;
   // Movement boost is a client-only helper for whoever walks the boss ring.
   // It must be independent of the combat lane: while 08/Skill Package owns casting,
   // this engine still owns movement and the actor needs the speed to close
   // the 310 band. Gate it on the movement lane only.
   if(hongHoang()){restoreMove();S.reason='honghoang_combat_paused';return;}
   if(!far(scope)){
    const daily=__getKVPV2()?.quickState?.();
    // Daily scene 10 (Yeu Vuong) uses native encounter combat; do not steal its skill sender.
    S.reason=scope?.inside===true&&scope.kind==='EXPEDITION'?'expedition_waiting_final_boss':
      daily?.running===true&&daily?.job==='yeuvuong'&&daily?.step==='fighting'&&Number(daily?.scene)===10
       ? 'daily_yeuvuong_native_combat' : 'outside_boss_scope';
    return;
   }
   if(__getKVPV3()?.manual===true||__getKVPV4()?.hold?.()||__getKVPV0()?.priority?.()===true){S.reason='yield_priority';return;}
   if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='dead';return;}
   // Claim movement before yielding the skill sender. Skill Package/08 can cast while
   // this lane keeps the client walk-speed boost applied.
   if(canBoostMove(moveRole)&&W.KVPV?.core?.scene?.combat?.claim?.('09-combat-engine',60,'speed')===true){
    movementOwner=applyMove(moveRole);
   }else restoreMove();
   if((W.KVPV_SKILL_PACKAGE_PLAYER?.statusLite?.()??W.KVPV_SKILL_PACKAGE_PLAYER?.status?.(false))?.running===true){S.reason='yield_tower_owner';return;}
   const recovery=(__getKVPV6()?.statusLite?.()??__getKVPV6()?.status?.(false));
   if(recovery?.running===true&&recovery.phase!=='FIGHT'){S.reason='yield_recovery';return;}
   const {a,skill,combat}=comp;
   if(!a||!skill||typeof combat?.combat!=='function'){S.reason='waiting_native_components';return;}
   let nativeTarget=combat.target;
   if(scope?.kind==='EXPEDITION'&&__getKVPV5()?.expeditionFinalBoss?.(nativeTarget)!==true){
    const boss=__getKVPV5()?.expeditionFinalTarget?.();
    if(boss&&boss!==nativeTarget&&typeof combat.setTarget==='function'){combat.setTarget(boss);
     // Native setTarget silently keeps the old target when testTarget
     // rejects; only the read-back counts, never the intended boss.
     nativeTarget=combat.target;}
   }
   const rawType=nativeTarget?.property?.get?.('type');
   const type=rawType==null?NaN:Number(rawType);
   S.lastTargetType=Number.isFinite(type)?type:null;
   const hpNow=nativeTarget?.property?.get?.('hp');
   const expeditionBoss=__getKVPV5()?.expeditionFinalBoss?.(nativeTarget)===true;
   const stale=!nativeTarget||(!expeditionBoss&&type===4)||(Array.isArray(hpNow)&&hpNow[0]!==null&&hpNow[0]!==''&&Number(hpNow[0])<=0);
   if(stale){
     const now=Date.now();
     if(scope?.kind!=='EXPEDITION'&&now-S.lastTargetSearchAt>=1000&&typeof W._Ba?._rJ?._O$?.ins?.selectTar==='function'){
       S.lastTargetSearchAt=now;W._Ba._rJ._O$.ins.selectTar(1,-1);S.targetSearches++;
     }
     S.reason='waiting_native_boss_target';return;
   }
   if(!Number.isFinite(type)||(!expeditionBoss&&type!==1&&type!==0)){S.reason='non_monster_target';return;}
   if(scope?.kind==='EXPEDITION'){
    const gate=ring(nativeTarget,scope);
    S.ringDistance=gate.distance;S.ringReady=gate.ok;if(Number.isFinite(gate.goal))S.ringGoal=gate.goal;
    if(gate.needed&&!gate.ok){S.reason='waiting_expedition_cast_distance';return;}
   }
   if(W.KVPV?.core?.scene?.combat?.claim?.('09-combat-engine',70)!==true){S.reason='combat_dispatch_wait';return;}
   const firstRing=ring(nativeTarget,scope);
   S.ringDistance=firstRing.distance;S.ringReady=firstRing.ok;if(Number.isFinite(firstRing.goal))S.ringGoal=firstRing.goal;
   if(firstRing.needed&&!firstRing.ok){S.reason=scope?.kind==='EXPEDITION'?'waiting_expedition_cast_distance':'waiting_distance_305';return;}
   // Inspect native selection before interpreting the shared range gate.
   // isValidRange() has no skill-id parameter; false may concern selected melee skill 1001.
   const knownBefore=S._knownBeforeCache;
   // Fingerprint over every row id: length+firstReady went stale when a
   // skill id changed at row 2+ with the same lengths, leaving
   // knownSkillIds/confirmedRangedAvailable describing the old roster.
   let fingerprint='';
   for(const r of (skill._rtt??[]))fingerprint+=(fingerprint?',':'')+Number(r?.[0]??0);
   fingerprint+='|';let firstWet=true;
   for(const r of (skill._wet??[])){fingerprint+=(firstWet?'':',')+Number(r?.[0]??0);firstWet=false;}
   if(!knownBefore||knownBefore.fingerprint!==fingerprint){
     const set=new Set(),skillIdOf=x=>Number(x[0]);
     for(const row of (skill._rtt??[]))if(Array.isArray(row))set.add(skillIdOf(row));
     for(const row of (skill._wet??[]))if(Array.isArray(row))set.add(skillIdOf(row));
     S._knownBeforeCache={fingerprint,set};
   }
   const knownSet=S._knownBeforeCache.set;
   S.knownSkillIds=[];S.confirmedRangedAvailable=[];
   for(const id of ids)if(knownSet.has(id)){S.knownSkillIds.push(id);
     if(confirmedRanged.has(id))S.confirmedRangedAvailable.push(id);}
   const rangeResult=typeof combat.isValidRange==='function'?combat.isValidRange():null;
   S.lastRange=rangeResult;
   if(rangeResult===false){S.reason='native_out_of_range';return;}
   const cooldownResult=typeof combat.isCooldown==='function'?combat.isCooldown():null;
   S.lastCooldown=cooldownResult;S.lastCooldownAt=Date.now();
   const target=combat.target;
   const hp=target?.property?.get?.('hp');
   if(Array.isArray(hp)&&hp[0]!==null&&hp[0]!==''&&Number(hp[0])<=0){S.reason='target_dead';return;}
   // Keep the selector preview and combat call in the same synchronous pass.
   // We only allow one native selection attempt after the final target/range/cooldown checks.
   if(!S.enabled||!valid()||combat.target!==target)return;
   if(!far()||__getKVPV3()?.manual===true||__getKVPV4()?.hold?.()||
      __getKVPV0()?.priority?.()===true){
     S.reason='yield_changed_priority';return;
   }
   if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='dead';return;}
   const recoveryNow=(__getKVPV6()?.statusLite?.()??__getKVPV6()?.status?.(false));
   if(recoveryNow?.running===true&&recoveryNow.phase!=='FIGHT'){S.reason='yield_recovery';return;}
   const rawTypeNow=target?.property?.get?.('type');
   const typeNow=rawTypeNow==null?NaN:Number(rawTypeNow);
   const hpNowFinal=target?.property?.get?.('hp');
   if(!Number.isFinite(typeNow)||(__getKVPV5()?.expeditionFinalBoss?.(target)!==true&&typeNow!==0&&typeNow!==1)||
     (Array.isArray(hpNowFinal)&&hpNowFinal[0]!==null&&hpNowFinal[0]!==''&&Number(hpNowFinal[0])<=0)){S.reason='target_changed_or_dead';return;}
   const finalRing=ring(target);
   S.ringDistance=finalRing.distance;S.ringReady=finalRing.ok;if(Number.isFinite(finalRing.goal))S.ringGoal=finalRing.goal;
   if(finalRing.needed&&!finalRing.ok){S.reason=scope?.kind==='EXPEDITION'?'waiting_expedition_cast_distance':'waiting_distance_305';return;}
   // isValidRange() was asked a second time here. Nothing between the two calls
   // can change it: the first result already returned on false, ring() only reads
   // positions and no selector/cast runs in between. One native call per tick.
   const cooldownFinal=typeof combat.isCooldown==='function'?combat.isCooldown():null;
   S.lastCooldown=cooldownFinal;S.lastCooldownAt=Date.now();
   const form=W._Ba?._s3?._ZJ?.ins;
   const transforming=!!(form&&form.curShowId!=0&&skill._Net==0);
   if(!transforming){
    if(Date.now()-S.lastCastAt<askGap()){S.reason='ask_gap';return;}
    const chosen=Number(W.KVPV_MAP_SKILL_SWEEP?.(skill,S.sweep)??-1);
    if(chosen<=0){S.reason='waiting_ready_skill_thuong_or_tuyet_hoc';return;}
    if(W.KVPV_MAP_SKILL_SWEEP_COMMIT?.(S.sweep,chosen)!==true){S.reason='sweep_not_committed';return;}
    if(combat.target!==target){W.KVPV_MAP_SKILL_SWEEP_ABORT?.(chosen);S.reason='target_changed_after_commit';return;}
    S.checks++;S.lastNativeSelectedSkill=chosen;S.lastNativeSelectionPreview=chosen;
    if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(chosen,target,combat,'09-combat-engine');else combat.combat(chosen);W.KVPV_MAP_SKILL_SWEEP_CASTED?.(chosen);W.KVPV_GAP_SKILL_RETREAT?.(a,target,chosen);W.KVPV_COMBO_POLICY?.holyProcTagCast?.();S.lastSkill=chosen;S.casts++;S.lastCastAt=Date.now();S.reason='native_cast_requested';
    return;
   }
   if(cooldownFinal!==false){S.reason=cooldownFinal===true?'native_cooldown':'native_cooldown_unknown';return;}
   if(Date.now()-Number(W.KVPV_PLAYER_ASK_AT??-Infinity)<askGap()){S.reason='ask_gap';return;}
   const selection=previewNativeSelection(skill);
   // Cache known skills from selection rows to avoid per-tick Set creation
   const known=S._selectionKnownCache;
   // Fingerprint over every row id so a rotation cannot reuse a stale set.
   let selFingerprint='';
   for(const r of selection.rows)selFingerprint+=(selFingerprint?',':'')+Number(r?.[0]??0);
   if(!known||known.fingerprint!==selFingerprint){
     const set=new Set(),rowIdOf=x=>Number(x[0]);
     for(const row of selection.rows)if(Array.isArray(row))set.add(rowIdOf(row));
     S._selectionKnownCache={fingerprint:selFingerprint,set};
   }
   const selectionKnownSet=S._selectionKnownCache.set;
   const transformIds=activeTransformSkillIds(selection.rows);
   // Without a transform skill the union is just the fixed module list; skip the
   // per-dispatch Set + spread on that common path.
   const enabledIds=transformIds.length?dedupeList(concatRows(ids,transformIds)):ids;
   S.knownSkillIds=[];
   for(const id of enabledIds)if(selectionKnownSet.has(id))S.knownSkillIds.push(id);
   S.lastNativeSelectionPreview=Number.isSafeInteger(selection.id)?selection.id:null;
   const kind=scopeStatus()?.kind;
   const strictlyRanged=rangedKinds.has(kind);
   S.filteredCloseSkillIds=[];
   if(strictlyRanged)for(const id of S.knownSkillIds)
     if(!confirmedRanged.has(id)&&!hasId(transformIds,id))S.filteredCloseSkillIds.push(id);
   if(selection.boundary){S.nativeSelectionWaitMs=selection.waitMs;S.reason='native_selection_boundary';return;}
   if(!Number.isSafeInteger(selection.id)||selection.id<=0){S.reason='no_native_ready_skill';return;}
   if(!hasId(enabledIds,selection.id)){S.reason='native_skill_not_enabled';return;}
   if(!selection.forced&&!selectionKnownSet.has(selection.id)){S.reason='no_native_ready_skill';return;}
   if(strictlyRanged&&!confirmedRanged.has(selection.id)&&!hasId(transformIds,selection.id)){S.reason='filtered_close_range_skill';return;}
   if(Date.now()-Number(W.KVPV_PLAYER_ASK_AT??-Infinity)<askGap()){S.reason='ask_gap';return;}
   W.KVPV_PLAYER_ASK_AT=Date.now();W.KVPV_PLAYER_ASK_OPEN=true;
   let nativeId=-1;
   try{nativeId=Number(skill.selectSkill?.());}
   finally{W.KVPV_PLAYER_ASK_OPEN=false;}
   S.lastNativeSelectedSkill=nativeId||null;
   if(nativeId!==selection.id){S.reason='native_selection_changed';return;}
   const chosen=hasId(ordered,nativeId)?nativeId:null;
   if(!chosen){S.reason='no_native_ready_skill';return;}
   if(strictlyRanged&&!confirmedRanged.has(chosen)&&!hasId(transformIds,chosen)){S.reason='filtered_close_range_skill';return;}
   S.checks++;
   if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(chosen,target,combat,'09-combat-engine-transform');else combat.combat(chosen);W.KVPV_COMBO_POLICY?.holyProcTagCast?.();S.lastSkill=chosen;S.casts++;S.lastCastAt=Date.now();S.reason='native_cast_requested';
  }catch(e){S.reason='error';S.error=String(e?.message??e);}
  finally{
   try{if(!movementOwner||!canBoostMove(moveRole))restoreMove();}
   catch(error){S.error=String(error?.message??error);S.reason='movement_boost_error';restoreMove();}
   recordReason();S.busy=false;if(S.enabled&&S.timer!==null)schedule(pollInterval());
  }
 }
__esmLocal8=tick;

 function stop(){S.enabled=false;S.armed=false;restoreMove();
  if(S.timer!==null){const owner=__getKVPV9()?.timers?.clearInterval?__getKVPV9().timers:W;owner?.clearInterval?.(S.timer);S.timer=null;}S.timerMs=16;S.lastTimerTickAt=null;S.schedulerLagMs=0;
  S.reason='stopped';return state();}
__esmLocal17=stop;

 function start(){S.armed=true;
  if(typeof W.setInterval!=='function'){S.reason='waiting_timer_api';return state();}
  // Arm the watcher even before the actor reads back (early init / frame
  // reload): tick() pauses on waiting_actor and self-resumes, instead of
  // start() returning timerless and staying dead until reload.
 S.enabled=true;S.reason=valid()?'armed':'waiting_actor';schedule(pollInterval());
 void tick();return state();}
__esmLocal18=start;

 // Cheap poll surface: state() slices knownSkillIds/confirmedRanged and
 // spreads reasonCounts on every call.
 function statusLite(){return {enabled:S.enabled,armed:S.armed,reason:S.reason,
  casts:S.casts,lastSkill:S.lastSkill,error:S.error};}
 W.KVPV_COMBAT_ENGINE=Object.freeze({start,stop,tick,status:state,statusLite,skillIds:copyList(ids)});
 // Startup is timerless in preflight; in the real game, arm once and wait for boss scope.
 start();
})),""))();
}
export {getKVPV_COMBAT_ENGINE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_COMBAT_ENGINE(){return globalThis.KVPV_COMBAT_ENGINE;},
});