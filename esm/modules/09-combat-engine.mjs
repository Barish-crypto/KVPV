/* ===== KVPV SRC =====
 * Một người gửi cho người chơi. Gọi claim() và chỉ cast khi giữ lane người chơi.
 * Ngoài lúc biến thân thì dùng bộ skill chung của đoạn 08. Lúc biến thân kiểm đồng hồ KVPV_ASK_GAP_MS trước selectSkill, rồi chỉ gửi skill dạng hiện tại.
 * Không thêm người gửi thứ hai. Companion có lane riêng.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Helper nhỏ + đọc native
 *   2. Vòng 310: ringGoalFor, MOVE, scopeStatus, ring
 *   3. Trạng thái S + sao chép dữ liệu
 *   4. Skill biến thân + preview native
 *   5. Di chuyển: restoreMove, applyMove, canBoostMove
 *   6. state + recordReason + pollInterval
 *   7. Hẹn giờ + tick
 *   8. stop / start / statusLite + KVPV_COMBAT_ENGINE
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_COMBAT_ENGINE as __getKVPV1,getKVPV_DAILY as __getKVPV2,getKVPV_ENTRY_POLICY as __getKVPV3,getKVPV_EVENT_PRIORITY as __getKVPV4,getKVPV_FAR_SCOPE as __getKVPV5,getKVPV_HITRUN1 as __getKVPV6,getKVPV_TQ_SCOPE as __getKVPV8,getKVPV_V1 as __getKVPV9,getKVPV_TRANSFORM10 as __getKVPV10} from '../api.mjs';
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
 const numOf=v=>Number(v);
 const strRaw=v=>String(v);
 const isArr=v=>Array.isArray(v);
 const isFn=v=>typeof v==='function';
 const isObj=v=>typeof v==='object';
 const lenOf=v=>v?.length??0;
/* ---- [1] Helper nhỏ + đọc native ---- */
 const pushTo=(list,v)=>list.push(v);
 const nowMs=()=>Date.now();
 const distXY=(x1,y1,x2,y2)=>Math.hypot(x1-x2,y1-y2);
 const minNum=(a,b)=>Math.min(a,b);
 const maxNum=(a,b)=>Math.max(a,b);
 const absNum=v=>Math.abs(v);
 const ceilNum=v=>Math.ceil(v);
 const isFiniteNum=v=>Number.isFinite(v);
 const newSet=v=>new Set(v);
 const hasIn=(set,v)=>set.has(v);
 const addToSet=(set,v)=>set.add(v);
 const isSafeInt=v=>Number.isSafeInteger(v);
 const freezeObj=v=>Object.freeze(v);
 const clearTimer=t=>(__getKVPV9()?.timers?.clearInterval??W.clearInterval)(t);
 const setTimer=(fn,ms)=>(__getKVPV9()?.timers?.setInterval??W.setInterval)(fn,ms);
 const setPlus=(set,...vals)=>{const out=newSet(set);for(const v of vals)addToSet(out,v);return out;};
 const errStr=e=>strRaw(e?.message??e);
 const hasTimer=()=>isFn(W.setInterval);
 const combatIns=()=>W._Ba?._rJ?._O$?.ins;
 const actorDead=()=>combatIns()?.isDead===true;
 const liveActorId=()=>strRaw(combatIns()?.actorId??'');
 const halted=()=>W.__KVPV_UNIVERSAL_HALTED===true;
 const ownActorId=()=>strRaw(W.__KVPV_OWN_ACTOR_ID??'');
 const intoSceneMap=()=>numOf(W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
 const liveMapRaw=()=>W._C?._Mn?._Cn?.currentID;
 const sceneUtil=()=>W._Ba?._$a?.SceneUtil;
 const mapCfgType=id=>numOf(W._ft?._po?.ins?.getCfgById?.(id)?.[7]);
 const farGoalRaw=kind=>numOf(W.KVPV_FAR_STANDOFF?.goalFor?.(kind));
 // Far-ring identity survives a scope flicker (effectiveKind/physical); the
 // cast band is the shared 00-far-scope geometry [goal-0.5, goal+7].
 const farKindOf=sc=>strRaw(sc?.effectiveKind??sc?.kind??'');
 const farSettleEps=()=>{const n=numOf(W.KVPV_FAR_STANDOFF?.settleEpsilon);return isFiniteNum(n)&&n>=0&&n<=2?n:0.5;};
 const farCastBand=()=>{const n=numOf(W.KVPV_FAR_STANDOFF?.castBand);return isFiniteNum(n)&&n>=0&&n<=20?n:7;};
 const playerAskAt=()=>numOf(W.KVPV_PLAYER_ASK_AT??-Infinity);
 const skillPkgRunning=()=>{const p=W.KVPV_SKILL_PACKAGE_PLAYER;return (p?.statusLite?.()??p?.status?.(false))?.running===true;};
 const recoveryStatus=()=>{const r=__getKVPV6();return r?.statusLite?.()??r?.status?.(false);};
 const comboPolicy=()=>W.KVPV_COMBO_POLICY;
 const castVerify=()=>W.KVPV_SKILL_CAST_VERIFY;
 const sweepCommit=(a,b)=>W.KVPV_MAP_SKILL_SWEEP_COMMIT?.(a,b)===true;
 const sweepAbort=a=>W.KVPV_MAP_SKILL_SWEEP_ABORT?.(a);
 const sweepCasted=a=>W.KVPV_MAP_SKILL_SWEEP_CASTED?.(a);
 const gapRetreat=(a,b,c)=>W.KVPV_GAP_SKILL_RETREAT?.(a,b,c);
 const nullObj=()=>Object.create(null);
 const actor=ownActorId();
 const catalog=W.KVPV_SKILL_CATALOG;
 const askGap=()=>{const n=numOf(W.KVPV_ASK_GAP_MS??50);return isFiniteNum(n)&&n>=1&&n<=5000?n:50;};
 const numberIds=list=>{const out=[];for(const v of list)pushTo(out,numOf(v));return out;};
 const basicIds=numberIds(catalog?.basicIds??[8001,8002,8003,8004,8005,8007,8008,8009,8006]);
 const activeIds=numberIds(catalog?.activeIds??[1001,1002,1003,1004,1005,1006,1007,1008]);
 const ids=[];{const seen=newSet();
  for(const list of [basicIds,activeIds])for(const id of list)
   if(!hasIn(seen,id)){addToSet(seen,id);pushTo(ids,id);}}
 // Catalog-derived manual-cast roster. Native selection, readiness, range and
 // cooldown still decide whether any of these skills may actually be offered.
 const confirmedRanged=newSet(activeIds);
 const rangedKinds=newSet(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN','EXPEDITION']);
 // Cast acceptance is wider than standing settle: goal is exactly 310 and
 // movement corrects beyond 0.5, while casts may continue at 300..310 during
 // that correction instead of freezing.
 const ringGoal=310,ringTolerance=5,moveFactor=5;
/* ---- [2] Vòng 310: ringGoalFor, MOVE, scopeStatus, ring ---- */
 function ringGoalFor(kind){
  const explicit=farGoalRaw(kind);
  return isFiniteNum(explicit)&&explicit>0?explicit:ringGoal;
 }
 const MOVE={obj:null,base:null,applied:null};
 // FAR_SCOPE.status() probed several times per tick; 25ms memo like 08.
 let scopeMemoAt=-1,scopeMemo=null;
 function scopeStatus(){
  const now=nowMs();
  if(now-scopeMemoAt<25)return scopeMemo;
  scopeMemo=__getKVPV5()?.status?.()??null;scopeMemoAt=now;
  return scopeMemo;
 }
 const position=__captureESMFunction((__esmLocal1=(o=>{const p=o?.property?.get?.('position'),x=numOf(p?.x),y=numOf(p?.y);return p&&p.x!=null&&p.y!=null&&p.x!==''&&p.y!==''&&isFiniteNum(x)&&isFiniteNum(y)?{x,y}:null;})),"position");
 function ring(target,scope=scopeStatus(),actorRole){const kind=farKindOf(scope);
  if(!hasIn(rangedKinds,kind))return {needed:false,ok:true,distance:null};
  const a=position(actorRole===undefined?components().a:actorRole),b=position(target);
  if(!(scope?.inside===true||scope?.physical)||!a||!b)return {needed:true,ok:false,distance:null};
  const distance=distXY(a.x,a.y,b.x,b.y);
  // Holy proc approach is ordinary-map only; far rings stay at 310.
  const tagGoal=kind!=='EXPEDITION'?NaN:numOf(comboPolicy()?.holyProcTagGoal?.(distance));
  let goal=isFiniteNum(tagGoal)&&tagGoal>0?tagGoal:ringGoalFor(kind);
  if(kind==='EXPEDITION'&&!isFiniteNum(tagGoal)){
   goal=numOf(__getKVPV5()?.expeditionCastDistance?.(target));
   if(!isFiniteNum(goal)||goal<=0)return {needed:true,ok:false,distance,goal:null};
  }
  // Far rings share 08's cast band [goal-0.5, goal+7]; the old ±5 tolerance
  // refused casts at 315.5..317 that the skill package allows and accepted
  // 305..309.4 where it refuses. EXPEDITION keeps its own ±5 tolerance.
  const farRing=kind!=='EXPEDITION';
  const ok=farRing?distance>=goal-farSettleEps()&&distance<=goal+farCastBand():absNum(distance-goal)<=ringTolerance;
  return {needed:true,ok,distance,goal,
    mode:isFiniteNum(tagGoal)&&tagGoal>0?'holy_proc_tag':'ring'};
 }
__esmLocal2=ring;

/* ---- [3] Trạng thái S + sao chép dữ liệu ---- */
 const S={enabled:false,armed:false,busy:false,timer:null,timerMs:10,lastTimerTickAt:null,schedulerLagMs:0,casts:0,checks:0,lastSkill:null,reason:'off',error:'',cursor:0,sweep:{cursor:0,basicCursor:0,basicStreak:0,weave:false,lastAt:-Infinity,pending:null},lastTargetSearchAt:0,targetSearches:0,reasonCounts:nullObj(),lastCastAt:0,lastCooldown:null,lastCooldownAt:0,lastTargetType:null,knownSkillIds:[],filteredCloseSkillIds:[],lastNativeSelectedSkill:null,lastNativeSelectionPreview:null,nativeSelectionWaitMs:null,confirmedRangedAvailable:[],ringDistance:null,ringReady:false,ringGoal:null,lastRange:null,moveBase:null,moveApplied:null,errorStreak:0,_knownBeforeCache:null,_skillRowsVersion:0,_selectionKnownCache:null,_selectionVersion:0};
 const fastPollReasons=newSet(['native_cast_requested','native_selection_boundary','native_selection_changed','no_native_ready_skill','native_skill_not_enabled','filtered_close_range_skill']);
 // native_cast_requested is intentionally polled at 16ms by the explicit branch
 // below (post-cast ask gate), so it is not an "immediate" reason here.
 const immediatePollReasons=newSet(['native_selection_changed']);
 const basicFastPollReasons=setPlus(fastPollReasons,'native_cooldown','native_cooldown_unknown');
 // These states cannot cast on the next tick; polling them at 10ms only burns
 // wakeups while the actor is outside a verified boss scope or yielding.
 const idlePollReasons=newSet(['armed','dead','waiting_actor','waiting_timer_api','waiting_native_components',
   'waiting_native_boss_target','stopped','yield_priority','yield_recovery','yield_tower_owner',
   'non_monster_target','honghoang_combat_paused']);
 const basicSkillIds=newSet(basicIds);
 const targetPollReasons=newSet(['waiting_native_boss_target','native_cooldown','native_cooldown_unknown','native_out_of_range','waiting_distance_305','waiting_expedition_cast_distance']);
 const valid=__captureESMFunction((__esmLocal3=(()=>actor!==''&&liveActorId()===actor&&!halted())),"valid");
 const hongHoang=__captureESMFunction((()=>{
  const map=numOf(liveMapRaw()??intoSceneMap());
  return numOf(sceneUtil()?.curScene)===17||
   mapCfgType(map)===17;
 }),"hongHoang");
 const far=__captureESMFunction((__esmLocal4=((scope=scopeStatus(),hongKnown)=>{
  const x=(__getKVPV5()??__getKVPV8());
  if(scope?.inside===true&&scope.kind==='EXPEDITION'){
   const role=W._C?._Ba?.instance?.getRole?.(numOf(actor));
   const target=role?.getComponent?.(W._d?._Yct?._Het)?.target;
   if(x?.expeditionFinalBoss?.(target)!==true&&!x?.expeditionFinalTarget?.()){S.reason='expedition_waiting_final_boss';return false;}
  }
  return !(hongKnown===undefined?hongHoang():hongKnown)&&x?.inside?.()===true&&scope?.kind!=='TRU_TIEN';
 })),"far");
 const components=__captureESMFunction((__esmLocal5=(()=>{
  const a=W._C?._Ba?.instance?.getRole?.(numOf(actor));
  const c=W._d?._Yct;
  return {a,skill:a?.getComponent?.(c?._Eet),combat:a?.getComponent?.(c?._Het)};
 })),"components");
 function copyList(list){const out=[];
  if(list&&isFn(list[Symbol.iterator]))
   for(const v of list)pushTo(out,v);return out;}
 function concatRows(a,b){const out=copyList(a);
  if(b&&isFn(b[Symbol.iterator]))
   for(const v of b)pushTo(out,v);return out;}
 function hasId(list,id){if(isArr(list))
  for(const v of list)if(v===id)return true;return false;}
 // Known-skill set cache keyed by every row id, compared elementwise:
 // building a fingerprint string each 1-4ms tick was pure allocation, and
 // a length+first-row key went stale when an id changed at row 2+.
 function rowIdSet(cache,a,b){
  const cached=cache?.ids;let i=0,match=cached!==undefined;
  for(let li=0;li<2;li++){const list=li?b:a;if(!list)continue;
   for(const r of list){const id=numOf(r?.[0]??0);
    if(match&&(i>=cached.length||(cached[i]!==id&&(cached[i]===cached[i]||id===id))))match=false;i++;}}
  if(match&&i===cached.length)return cache;
  const rowIds=[],set=newSet();
  for(let li=0;li<2;li++){const list=li?b:a;if(!list)continue;
   for(const r of list){pushTo(rowIds,numOf(r?.[0]??0));
    if(isArr(r))addToSet(set,numOf(r[0]));}}
  return {ids:rowIds,set};
 }
 function copyObj(obj){const out={};
  if(obj&&isObj(obj))for(const k in obj)out[k]=obj[k];return out;}
/* ---- [4] Skill biến thân + preview native ---- */
 function activeTransformSkillIds(rows){
  const transform=__getKVPV10();
  if(transform?.isEnabled?.()!==true||transform.transformed?.()!==true)return [];
  const modelIds=newSet();
  for(const skill of (transform.skills?.()??[])){const id=numOf(skill?.id);if(isSafeInt(id)&&id>0)addToSet(modelIds,id);}
  const out=newSet();
  for(const row of rows){if(!isArr(row))continue;const id=numOf(row[0]);
   if(hasIn(modelIds,id)&&transform.has?.(id)===true)addToSet(out,id);}
  return copyList(out);
 }
 // Mirror the client selector without mutating cooldown rows before allowlist checks.
 function previewNativeSelection(skill){
  if(skill.property?.get?.('type')==4){
   // Peek the server-forced queue head directly: the native
   // skillIdIsPlayBySer getter SHIFTs the queue, so a preview read would
   // consume a forced skill that may never be cast.
   const forced=combatIns()?._$$?.[0];
   if(forced)return {id:numOf(forced),rows:concatRows(skill._rtt,skill._wet),forced:true};
  }
  let ready=skill._rtt??[],common=skill._wet??[],mode=1;
  const transform=W._Ba?._s3?._ZJ?.ins;
  if(transform&&transform.curShowId!=0&&skill._Net==0){
   const transforming=transform.getTransformingSkills();
   ready=transforming?.skills??[];common=transforming?.comSkills??[];mode=2;
  }else if(skill._Net==3)mode=3;
  else if(skill._Net==4)mode=4;
  else if(skill._Net==7)mode=5;
  const now=nowMs();
  // One shared rows array per preview: callers only read it, and building
  // [...ready,...common] at every return allocated several arrays per tick.
  const allRows=concatRows(ready,common);
  let id=-1,nextReady=null,nextReadyAt=null;
  if(!skill._Cet)for(const row of ready){
   const readyAt=numOf(row?.[1]);
   if(readyAt<now){id=numOf(row[0]);break;}
   if(nextReady===null&&isFiniteNum(readyAt)&&readyAt<=now+25){nextReady=numOf(row[0]);nextReadyAt=readyAt;}
  }
  if(id===-1&&lenOf(common)){
   let index;
   if(skill._Tet===-1){
    const exterior=skill.property?.get?.('exterior');
    index=mode!==1||exterior?.[5]>0?0:1;
    const row=common[index];
    if(row){
     const readyAt=numOf(row?.[1]);
     if(readyAt<now)id=numOf(row[0]);
     else if(isFiniteNum(readyAt)&&readyAt<=now+25)return {id:numOf(row[0]),rows:allRows,boundary:true,waitMs:maxNum(0,readyAt-now)};
    }
   }else{
    index=(skill._Tet+1)%lenOf(common);
    if(mode===1&&index===0)index=skill.property?.get?.('exterior')?.[5]>0?0:1;
    id=numOf(common[index]?.[0]??-1);
   }
  }
  if(id===-1&&nextReady!==null)return {id:nextReady,rows:allRows,boundary:true,waitMs:maxNum(0,nextReadyAt-now)};
  let selectedRow=null;for(const row of allRows)
   if(numOf(row?.[0])===id){selectedRow=row;break;}
  const selectedReadyAt=numOf(selectedRow?.[1]);
  const boundary=isFiniteNum(selectedReadyAt)&&selectedReadyAt>now&&selectedReadyAt<=now+25;
  return {id,rows:allRows,boundary,waitMs:boundary?selectedReadyAt-now:null};
 }
/* ---- [5] Di chuyển: restoreMove, applyMove, canBoostMove ---- */
 function restoreMove(){
  try{if(MOVE.obj&&MOVE.obj.speed===MOVE.applied)MOVE.obj.speed=MOVE.base;}
  catch(error){S.error=errStr(error);S.reason='movement_restore_error';}
  finally{MOVE.obj=null;MOVE.base=null;MOVE.applied=null;S.moveBase=null;S.moveApplied=null;}
 }
 function applyMove(role){
  const mover=role?.getComponent?.(W._d?._Yct?._zet);
  const speed=numOf(mover?.speed);
  if(!mover||!isFiniteNum(speed)||speed<=0){restoreMove();return false;}
  const shared=W.KVPV_EXPERIMENTAL_BOOST?.status?.();
  if(shared?.active===true&&shared.movementApplied===true){restoreMove();return true;}
  if(MOVE.obj!==mover){restoreMove();MOVE.obj=mover;MOVE.base=speed;MOVE.applied=MOVE.base*moveFactor;}
  else if(mover.speed!==MOVE.applied){MOVE.base=speed;MOVE.applied=MOVE.base*moveFactor;}
  mover.speed=MOVE.applied;S.moveBase=MOVE.base;S.moveApplied=MOVE.applied;return true;
 }
 // role is the actor role tick already resolved via components(); identity
 // against a fresh probe would only re-walk getRole/getComponent per tick.
 function canBoostMove(role){
  return S.enabled&&valid()&&!actorDead()&&role!==null&&role!==undefined;
 }
/* ---- [6] state + recordReason + pollInterval ---- */
 function state(){return {enabled:S.enabled,armed:S.armed,busy:S.busy,actor,casts:S.casts,checks:S.checks,lastSkill:S.lastSkill,reason:S.reason,error:S.error,singleSender:true,legacyModes:false,pollIntervalMs:S.timerMs,askGapMs:askGap(),schedulerLagMs:S.schedulerLagMs,targetSearches:S.targetSearches,lastCastAt:S.lastCastAt,lastCooldown:S.lastCooldown,lastCooldownAt:S.lastCooldownAt,lastTargetType:S.lastTargetType,knownSkillIds:copyList(S.knownSkillIds),filteredCloseSkillIds:copyList(S.filteredCloseSkillIds),lastNativeSelectedSkill:S.lastNativeSelectedSkill,lastNativeSelectionPreview:S.lastNativeSelectionPreview,nativeSelectionWaitMs:S.nativeSelectionWaitMs,confirmedRangedAvailable:copyList(S.confirmedRangedAvailable),ringDistance:S.ringDistance,ringReady:S.ringReady,ringGoal:isFiniteNum(S.ringGoal)?S.ringGoal:ringGoal,ringTolerance,lastRange:S.lastRange,movementSpeed:{factor:moveFactor,active:MOVE.obj!==null,base:S.moveBase,applied:MOVE.applied,clientSide:true,serverAcceptedUnverified:true},reasonCounts:copyObj(S.reasonCounts)};}
__esmLocal6=state;

 function recordReason(){S.reasonCounts[S.reason]=(S.reasonCounts[S.reason]||0)+1;
  // Error streak drives poll backoff below; any clean reason resets it.
  if(S.reason==='error'||S.reason==='movement_boost_error')S.errorStreak=(numOf(S.errorStreak)||0)+1;
  else S.errorStreak=0;}
__esmLocal7=recordReason;

 function pollInterval(){
  // A persistently throwing tick must not rethrow every 10ms poll:
  // escalate 1s->30s cap while the error streak lasts.
  if(S.reason==='error'||S.reason==='movement_boost_error')
   return minNum(30000,1000*2**minNum(maxNum((numOf(S.errorStreak)||1)-1,0),5));
  if(hasIn(idlePollReasons,S.reason))return 100;
  if(hasIn(basicSkillIds,S.lastSkill)&&hasIn(basicFastPollReasons,S.reason))return 1;
  if(S.reason==='native_cast_requested'||S.reason==='ask_gap'||S.reason==='waiting_ready_skill_thuong_or_tuyet_hoc')return 10;
  if(hasIn(immediatePollReasons,S.reason))return 1;
  if(S.reason==='native_selection_boundary'&&isFiniteNum(S.nativeSelectionWaitMs))
   return maxNum(1,minNum(4,ceilNum(S.nativeSelectionWaitMs*0.75-minNum(4,S.schedulerLagMs))));
  return hasIn(fastPollReasons,S.reason)?4:hasIn(targetPollReasons,S.reason)?4:10;
 }
/* ---- [7] Hẹn giờ + tick ---- */
 function observeTimer(ms){
  const now=nowMs();
  if(S.lastTimerTickAt!==null){
   const elapsed=maxNum(0,now-S.lastTimerTickAt);
   const sample=minNum(8,maxNum(0,elapsed-ms));
   S.schedulerLagMs=S.schedulerLagMs*0.75+sample*0.25;
  }
  S.lastTimerTickAt=now;
 }
 function schedule(ms){
  if(S.timer!==null&&S.timerMs===ms)return;
  if(S.timer!==null)clearTimer(S.timer);
  S.timerMs=ms;S.lastTimerTickAt=null;
  S.timer=setTimer(()=>{observeTimer(ms);void tick();},ms);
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
   const hong=hongHoang();
   if(hong){restoreMove();S.reason='honghoang_combat_paused';return;}
   if(!far(scope,hong)){
    const daily=__getKVPV2()?.quickState?.();
    // Daily scene 10 (Yeu Vuong) uses native encounter combat; do not steal its skill sender.
    S.reason=scope?.inside===true&&scope.kind==='EXPEDITION'?'expedition_waiting_final_boss':
      daily?.running===true&&daily?.job==='yeuvuong'&&daily?.step==='fighting'&&numOf(daily?.scene)===10
       ? 'daily_yeuvuong_native_combat' : 'outside_boss_scope';
    return;
   }
   if(__getKVPV3()?.manual===true||(__getKVPV4()?.hold?.()&&__getKVPV4()?.tqStay?.()!==true)||__getKVPV0()?.priority?.()===true){S.reason='yield_priority';return;}
   if(actorDead()){S.reason='dead';return;}
   // Claim movement before yielding the skill sender. Skill Package/08 can cast while
   // this lane keeps the client walk-speed boost applied.
   if(canBoostMove(moveRole)&&W.KVPV?.core?.scene?.combat?.claim?.('09-combat-engine',60,'speed')===true){
    movementOwner=applyMove(moveRole);
   }else restoreMove();
   if(skillPkgRunning()){S.reason='yield_tower_owner';return;}
   const recovery=recoveryStatus();
   if(recovery?.running===true&&recovery.phase!=='FIGHT'){S.reason='yield_recovery';return;}
   const {a,skill,combat}=comp;
   if(!a||!skill||!isFn(combat?.combat)){S.reason='waiting_native_components';return;}
   const farScope=__getKVPV5();
   let nativeTarget=combat.target;
   if(scope?.kind==='EXPEDITION'&&farScope?.expeditionFinalBoss?.(nativeTarget)!==true){
    const boss=farScope?.expeditionFinalTarget?.();
    if(boss&&boss!==nativeTarget&&isFn(combat.setTarget)){combat.setTarget(boss);
     // Native setTarget silently keeps the old target when testTarget
     // rejects; only the read-back counts, never the intended boss.
     nativeTarget=combat.target;}
   }
   const rawType=nativeTarget?.property?.get?.('type');
   const type=rawType==null?NaN:numOf(rawType);
   S.lastTargetType=isFiniteNum(type)?type:null;
   const hpNow=nativeTarget?.property?.get?.('hp');
   const expeditionBoss=farScope?.expeditionFinalBoss?.(nativeTarget)===true;
   const stale=!nativeTarget||(!expeditionBoss&&type===4)||(isArr(hpNow)&&hpNow[0]!==null&&hpNow[0]!==''&&numOf(hpNow[0])<=0);
   if(stale){
     const now=nowMs();
     if(scope?.kind!=='EXPEDITION'&&now-S.lastTargetSearchAt>=1000&&isFn(combatIns()?.selectTar)){
       S.lastTargetSearchAt=now;combatIns().selectTar(1,-1);S.targetSearches++;
     }
     S.reason='waiting_native_boss_target';return;
   }
   if(!isFiniteNum(type)||(!expeditionBoss&&type!==1&&type!==0)){S.reason='non_monster_target';return;}
   let firstRing=null;
   if(scope?.kind==='EXPEDITION'){
    firstRing=ring(nativeTarget,scope,a);
    S.ringDistance=firstRing.distance;S.ringReady=firstRing.ok;if(isFiniteNum(firstRing.goal))S.ringGoal=firstRing.goal;
    if(firstRing.needed&&!firstRing.ok){S.reason='waiting_expedition_cast_distance';return;}
   }
   if(W.KVPV?.core?.scene?.combat?.claim?.('09-combat-engine',70)!==true){S.reason='combat_dispatch_wait';return;}
   if(!firstRing)firstRing=ring(nativeTarget,scope,a);
   S.ringDistance=firstRing.distance;S.ringReady=firstRing.ok;if(isFiniteNum(firstRing.goal))S.ringGoal=firstRing.goal;
   if(firstRing.needed&&!firstRing.ok){S.reason=scope?.kind==='EXPEDITION'?'waiting_expedition_cast_distance':'waiting_distance_305';return;}
   // Inspect native selection before interpreting the shared range gate.
   // isValidRange() has no skill-id parameter; false may concern selected melee skill 1001.
   S._knownBeforeCache=rowIdSet(S._knownBeforeCache,skill._rtt??[],skill._wet??[]);
   const knownSet=S._knownBeforeCache.set;
   S.knownSkillIds.length=0;S.confirmedRangedAvailable.length=0;
   for(const id of ids)if(hasIn(knownSet,id)){pushTo(S.knownSkillIds,id);
     if(hasIn(confirmedRanged,id))pushTo(S.confirmedRangedAvailable,id);}
   const rangeResult=isFn(combat.isValidRange)?combat.isValidRange():null;
   S.lastRange=rangeResult;
   if(rangeResult===false){S.reason='native_out_of_range';return;}
   const cooldownResult=isFn(combat.isCooldown)?combat.isCooldown():null;
   S.lastCooldown=cooldownResult;S.lastCooldownAt=nowMs();
   const target=combat.target;
   const hp=target?.property?.get?.('hp');
   if(isArr(hp)&&hp[0]!==null&&hp[0]!==''&&numOf(hp[0])<=0){S.reason='target_dead';return;}
   // Keep the selector preview and combat call in the same synchronous pass.
   // We only allow one native selection attempt after the final target/range/cooldown checks.
   if(!S.enabled||!valid()||combat.target!==target)return;
   if(!far()||__getKVPV3()?.manual===true||(__getKVPV4()?.hold?.()&&__getKVPV4()?.tqStay?.()!==true)||
      __getKVPV0()?.priority?.()===true){
     S.reason='yield_changed_priority';return;
   }
   if(actorDead()){S.reason='dead';return;}
   const recoveryNow=recoveryStatus();
   if(recoveryNow?.running===true&&recoveryNow.phase!=='FIGHT'){S.reason='yield_recovery';return;}
   const rawTypeNow=target?.property?.get?.('type');
   const typeNow=rawTypeNow==null?NaN:numOf(rawTypeNow);
   const hpNowFinal=target?.property?.get?.('hp');
   if(!isFiniteNum(typeNow)||(farScope?.expeditionFinalBoss?.(target)!==true&&typeNow!==0&&typeNow!==1)||
     (isArr(hpNowFinal)&&hpNowFinal[0]!==null&&hpNowFinal[0]!==''&&numOf(hpNowFinal[0])<=0)){S.reason='target_changed_or_dead';return;}
   const finalRing=ring(target,scope,a);
   S.ringDistance=finalRing.distance;S.ringReady=finalRing.ok;if(isFiniteNum(finalRing.goal))S.ringGoal=finalRing.goal;
   if(finalRing.needed&&!finalRing.ok){S.reason=scope?.kind==='EXPEDITION'?'waiting_expedition_cast_distance':'waiting_distance_305';return;}
   // isValidRange() was asked a second time here. Nothing between the two calls
   // can change it: the first result already returned on false, ring() only reads
   // positions and no selector/cast runs in between. One native call per tick.
   const cooldownFinal=isFn(combat.isCooldown)?combat.isCooldown():null;
   S.lastCooldown=cooldownFinal;S.lastCooldownAt=nowMs();
   const form=W._Ba?._s3?._ZJ?.ins;
   const transforming=!!(form&&form.curShowId!=0&&skill._Net==0);
   if(!transforming){
    if(nowMs()-S.lastCastAt<askGap()){S.reason='ask_gap';return;}
    const chosen=numOf(W.KVPV_MAP_SKILL_SWEEP?.(skill,S.sweep)??-1);
    if(chosen<=0){S.reason='waiting_ready_skill_thuong_or_tuyet_hoc';return;}
    if(!sweepCommit(S.sweep,chosen)){S.reason='sweep_not_committed';return;}
    if(combat.target!==target){sweepAbort(chosen);S.reason='target_changed_after_commit';return;}
    S.checks++;S.lastNativeSelectedSkill=chosen;S.lastNativeSelectionPreview=chosen;
    const verify=castVerify();if(verify?.cast)verify.cast(chosen,target,combat,'09-combat-engine');else combat.combat(chosen);sweepCasted(chosen);gapRetreat(a,target,chosen);comboPolicy()?.holyProcTagCast?.();S.lastSkill=chosen;S.casts++;S.lastCastAt=nowMs();S.reason='native_cast_requested';
    return;
   }
   if(cooldownFinal!==false){S.reason=cooldownFinal===true?'native_cooldown':'native_cooldown_unknown';return;}
   if(nowMs()-playerAskAt()<askGap()){S.reason='ask_gap';return;}
   const selection=previewNativeSelection(skill);
   S._selectionKnownCache=rowIdSet(S._selectionKnownCache,selection.rows);
   const selectionKnownSet=S._selectionKnownCache.set;
   const transformIds=activeTransformSkillIds(selection.rows);
   // ids and transformIds are each deduped; walk both instead of building a
   // union array+Set per dispatch, skipping transform ids already in ids.
   S.knownSkillIds.length=0;
   for(const id of ids)if(hasIn(selectionKnownSet,id))pushTo(S.knownSkillIds,id);
   for(const id of transformIds)if(!hasId(ids,id)&&hasIn(selectionKnownSet,id))pushTo(S.knownSkillIds,id);
   S.lastNativeSelectionPreview=isSafeInt(selection.id)?selection.id:null;
   const kind=farKindOf(scopeStatus());
   const strictlyRanged=hasIn(rangedKinds,kind);
   S.filteredCloseSkillIds.length=0;
   if(strictlyRanged)for(const id of S.knownSkillIds)
     if(!hasIn(confirmedRanged,id)&&!hasId(transformIds,id))pushTo(S.filteredCloseSkillIds,id);
   if(selection.boundary){S.nativeSelectionWaitMs=selection.waitMs;S.reason='native_selection_boundary';return;}
   if(!isSafeInt(selection.id)||selection.id<=0){S.reason='no_native_ready_skill';return;}
   if(!hasId(ids,selection.id)&&!hasId(transformIds,selection.id)){S.reason='native_skill_not_enabled';return;}
   if(!selection.forced&&!hasIn(selectionKnownSet,selection.id)){S.reason='no_native_ready_skill';return;}
   if(strictlyRanged&&!hasIn(confirmedRanged,selection.id)&&!hasId(transformIds,selection.id)){S.reason='filtered_close_range_skill';return;}
   if(nowMs()-playerAskAt()<askGap()){S.reason='ask_gap';return;}
   W.KVPV_PLAYER_ASK_AT=nowMs();W.KVPV_PLAYER_ASK_OPEN=true;
   let nativeId=-1;
   try{W.__KVPV_LAST_CAST_AT=Date.now();nativeId=numOf(skill.selectSkill?.());}
   finally{W.KVPV_PLAYER_ASK_OPEN=false;}
   S.lastNativeSelectedSkill=nativeId||null;
   if(nativeId!==selection.id){S.reason='native_selection_changed';return;}
   const chosen=nativeId;
   S.checks++;
   const verify=castVerify();if(verify?.cast)verify.cast(chosen,target,combat,'09-combat-engine-transform');else combat.combat(chosen);comboPolicy()?.holyProcTagCast?.();S.lastSkill=chosen;S.casts++;S.lastCastAt=nowMs();S.reason='native_cast_requested';
  }catch(e){S.reason='error';S.error=errStr(e);}
  finally{
   try{if(!movementOwner||!canBoostMove(moveRole))restoreMove();}
   catch(error){S.error=errStr(error);S.reason='movement_boost_error';restoreMove();}
   recordReason();S.busy=false;if(S.enabled&&S.timer!==null)schedule(pollInterval());
  }
 }
__esmLocal8=tick;

/* ---- [8] stop / start / statusLite + KVPV_COMBAT_ENGINE ---- */
 function stop(){S.enabled=false;S.armed=false;restoreMove();
  if(S.timer!==null){clearTimer(S.timer);S.timer=null;}S.timerMs=16;S.lastTimerTickAt=null;S.schedulerLagMs=0;
  S.reason='stopped';return state();}
__esmLocal17=stop;

 function start(){S.armed=true;
  if(!hasTimer()){S.reason='waiting_timer_api';return state();}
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
 W.KVPV_COMBAT_ENGINE=freezeObj({start,stop,tick,status:state,statusLite,skillIds:copyList(ids)});
 // Startup is timerless in preflight; in the real game, arm once and wait for boss scope.
 start();
})),""))();
}
export {getKVPV_COMBAT_ENGINE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_COMBAT_ENGINE(){return globalThis.KVPV_COMBAT_ENGINE;},
});