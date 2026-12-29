/* ===== KVPV SRC =====
 * Giữ nhân vật ở vòng 310 trên Thiên Quan/Linh Lung/Phù Văn; map thường vẫn 310. KVPV_RANGE_KEEP310 (tên API cũ).
 * Hook mover.moveTo. Waypoint far-ring đúng bán kính 310 một lần rồi latch đứng cast (Abigail 2026-12-26);
 * chỉ di chuyển lại lệch lớn (<goal-25 hoặc >goal+15), đổi mục tiêu/map, kẹt/chết.
 * Map thường 310 latch tương tự, poll 1000 ms, lệnh di chuyển cách nhau ít nhất 3000 ms.
 * Map tinh thể 2992 scene 35 và đoạn kết tháp cận chiến không bị chặn cả loạt. Skill Package SCAN khi bắt đầu vẫn được phép stop keeper. Vị trí trong tháp lúc scan thuộc Skill Package.
 * Không gọi claim(). Không giả tầm skill.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Helper nhỏ + đọc native
 *   2. Cấu hình C + trạng thái S
 *   3. Phạm vi giữ 310: crystalMap, keeperScope, targetEligible, holdDistance
 *   4. Dừng đường tự đi + chặn theo lý do (stopOwnPath, blockedByReason, stall, releaseHook)
 *   5. Chặn tiến sát (guardApproach)
 *   6. Boss native + resync anchor (nativeBoss, resyncAnchor, registerResyncTap)
 *   7. resyncWalk / resyncExit
 *   8. Ghi nhận vòng + tick (noteRing, tick)
 *   9. status / stop / start / statusLite
 *   10. KVPV_RANGE_KEEP310
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: hook mover.moveTo để giữ player ở vòng 310 far-ring / 310 map thường,
 *   nhường đường cho ring recovery, orbit và event.
 * Never: không gọi claim(), không giả tầm skill, không override input tay hay
 *   moveTo của ring recovery.
 * Watch: C={distance:310,tolerance:2,latchSettle:10,latchIn:25,latchOut:15,pollMs:1000,minMoveMs:3000,stallMs:1200,
 *   stallEpsilon:0.5,stallDetourRad:PI/6,resyncMs:15000}; S.ownMovePending;
 *   ringRecoveryPasses/ringRecoveryHolds/blockedApproaches;
 *   S.stallStops/stallRetries/stallAngle/stallLast;
 *   S.retargets/reacquireMisses (native selection), S.resyncs/resyncMisses
 *   (walk back to 08's lastBossPos when the client dropped the boss).
 * Debug: KVPV_RANGE_KEEP310.status() -> reason, goal, distance, ownMovePending,
 *   ringRecoveryPasses, moveGuard, stallStops, stallLast, resyncs, resyncMisses.
 * Trap: waypoint radial trong ringRecovery chỉ được pass khi |dWay-goal|<=0.001.
 * Self-heal: một path native có thể kẹt "running" trên waypoint bị chặn, và mọi
 *   module đều gate bằng running()!==true nên nhân vật đứng im vĩnh viễn. Khi
 *   vị trí không đổi >= stallMs mà running() vẫn true: stop() path cũ rồi phát
 *   lại waypoint ngay trong tick đó; kẹt 2 lần liên tiếp thì né 30° để vòng qua
 *   vật cản, tự trả về đường radial khi khoảng cách giảm >=5.
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_ENTRY_POLICY as __getKVPV1,getKVPV_EVENT_PRIORITY as __getKVPV2,getKVPV_FAR_SCOPE as __getKVPV3,getKVPV_HITRUN1 as __getKVPV4,getKVPV_RANGE_KEEP310 as __getKVPV5,getKVPV_V1 as __getKVPV6} from '../api.mjs';
export function call_KVPV_RANGE_KEEP310_tick(...args){const target=globalThis["KVPV_RANGE_KEEP310"];const fn=globalThis["KVPV_RANGE_KEEP310"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_RANGE_KEEP310.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RANGE_KEEP310_start(...args){const target=globalThis["KVPV_RANGE_KEEP310"];const fn=globalThis["KVPV_RANGE_KEEP310"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_RANGE_KEEP310.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RANGE_KEEP310_stop(...args){const target=globalThis["KVPV_RANGE_KEEP310"];const fn=globalThis["KVPV_RANGE_KEEP310"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_RANGE_KEEP310.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RANGE_KEEP310_status(...args){const target=globalThis["KVPV_RANGE_KEEP310"];const fn=globalThis["KVPV_RANGE_KEEP310"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_RANGE_KEEP310.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_2_1_0};
export {__esmLocal1 as local_owned_1};
export {__esmLocal2 as local_pos_2};
export {__esmLocal3 as local_releaseHook_3};
export {__esmLocal4 as local_guardApproach_4};
export {__esmLocal5 as local_fn_5};
export {__esmLocal6 as local_tick_6};
export {__esmLocal7 as local_status_7};
export {__esmLocal8 as local_stop_8};
export {__esmLocal9 as local_start_9};
export function initialize(){
/* Keep far-ring scopes at exactly 310 and regular maps at the native 310 ring. */
(__captureESMFunction((__esmLocal0=(()=>{
'use strict';
const strRaw=v=>String(v);
const W=window;let actor=strRaw(W.__KVPV_OWN_ACTOR_ID||'');const prev=__getKVPV5();
const numOf=v=>Number(v);
/* ---- [1] Helper nhỏ + đọc native ---- */
const nowMs=()=>Date.now();
const absNum=v=>Math.abs(v);
const hypotNum=(x,y)=>Math.hypot(x,y);
const isFiniteNum=v=>Number.isFinite(v);
const isFn=v=>typeof v==='function';
const isArr=v=>Array.isArray(v);
const freezeObj=v=>Object.freeze(v);
const newSet=v=>new Set(v);
const hasIn=(set,v)=>set.has(v);
const roundNum=v=>Math.round(v);
const pushTo=(arr,v)=>arr.push(v);
const lenOf=v=>v.length;
const degOf=rad=>roundNum(rad*180/PI_NUM);
const rotXY=(ux,uy,angle)=>{const ca=cosNum(angle),sa=sinNum(angle);return [ux*ca-uy*sa,ux*sa+uy*ca];};
const AXIS_FB=[[1,0],[0,1],[-1,0],[0,-1]];
const axisFb=moves=>AXIS_FB[(numOf(moves)||0)%4];
const clearTimer=t=>(__getKVPV6()?.timers??W).clearInterval?.(t);
const setTimer=(fn,ms)=>(__getKVPV6()?.timers??W).setInterval(fn,ms);
const logConsole=v=>console.log(v);
const defineProp=(o,k,d)=>Object.defineProperty(o,k,d);
const descOf=(o,k)=>Object.getOwnPropertyDescriptor(o,k);
const deleteProp=(o,k)=>delete o[k];
const applyFn=(fn,self,args)=>fn.apply(self,args);
const isSafeInt=v=>Number.isSafeInteger(v);
const isExtensible=o=>Object.isExtensible(o);
const minNum=(a,b)=>Math.min(a,b);
const cosNum=v=>Math.cos(v);
const sinNum=v=>Math.sin(v);
const PI_NUM=Math.PI;
const errStr=e=>strRaw(e?.message??e);
const hasTimer=()=>isFn(W.setInterval);
const combatIns=()=>W._Ba?._rJ?._O$?.ins;
const actorDead=()=>combatIns()?.isDead===true;
const liveActorId=()=>strRaw(combatIns()?.actorId??'');
const halted=()=>W.__KVPV_UNIVERSAL_HALTED===true;
const userUiUntil=()=>numOf(W.__KVPV_USER_UI_UNTIL||0);
const stageIns=()=>W._Ba?._$a?._yo?.ins;
const intoSceneMap=()=>numOf(stageIns()?.intoSce?.[0]);
const liveMapRaw=()=>W._C?._Mn?._Cn?.currentID;
const liveMapId=()=>numOf(liveMapRaw());
const sceneUtil=()=>W._Ba?._$a?.SceneUtil;
const mapCfgType=id=>numOf(W._ft?._po?.ins?.getCfgById?.(id)?.[7]);
const inMission=()=>stageIns()?.isInMission===true;
const farStandoffOff=()=>W.__KVPV_FAR_STANDOFF_OFF===true;
const farGoal=(kind,fb)=>numOf(W.KVPV_FAR_STANDOFF?.goalFor?.(kind)??fb);
const hookChain=()=>W.KVPV_HOOK_CHAIN;
const recoveryStatus=()=>(__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.(false));
const skillPkgStatus=()=>(W.KVPV_SKILL_PACKAGE_PLAYER?.statusLite?.()??W.KVPV_SKILL_PACKAGE_PLAYER?.status?.());
const ringRecovery=()=>W.KVPV_MOVE_ATTACK?.ringRecovery?.()===true;
// Read any owner's tap so 09 yields to 08's centre probe instead of blocking
// its inbound waypoint; only end/begin carry an owner tag.
const centreTap=()=>W.KVPV_MOVE_ATTACK?.centerTap?.();
const moveAttackStatus=()=>(W.KVPV_MOVE_ATTACK?.statusLite?.()??W.KVPV_MOVE_ATTACK?.status?.());
const beginRingRecovery=()=>W.KVPV_MOVE_ATTACK?.beginRingRecovery?.('09-range-keeper310');
const moveStandStill=()=>W.KVPV_MOVE_ATTACK?.standStill?.()===true;
const moveOwning=()=>W.KVPV_MOVE_ATTACK?.owning?.()===true;
const moveOrbit=()=>W.KVPV_MOVE_ATTACK?.orbitActive?.()===true;
const moveAttack=()=>W.KVPV_MOVE_ATTACK;
prev?.stop?.();
/* ---- [2] Cấu hình C + trạng thái S ---- */
const C={distance:310,tolerance:2,farDistance:310,farTolerance:25,latchSettle:10,latchIn:25,latchOut:15,pollMs:1000,minMoveMs:3000,settleEps:0.5,castBand:7,stallMs:1200,stallEpsilon:0.5,stallDetourRad:PI_NUM/6,resyncMs:15000,resyncCooldownMs:30000,resyncStopRadius:20,resyncExitMs:20000,resyncExitCooldownMs:15000};
// Shared far-ring cast band, same geometry as 00-far-scope/KVPV_FAR_STANDOFF
// (goal 310, settle 0.5, castBand 7): [309.5, 317]. A distance outside this
// band can neither stand-cast nor hold, so the latch must not claim it.
const farOnCastBand=(d,hold)=>isFiniteNum(d)&&isFiniteNum(hold)&&d>=hold-C.settleEps&&d<=hold+C.castBand;
const S={enabled:false,timer:null,lastMoveAt:0,moves:0,distance:null,distanceAt:0,ringScopeKey:'',ringSettledKey:'',ringLogAt:0,lastRingLog:null,scope:'OUTSIDE',reason:'off',error:'',lastScopeAt:0,hpPct:null,retreats:0,ownMovePending:false,arrivalStops:0,stallStops:0,stallRetries:0,stallAngle:0,stallLast:null,resyncs:0,resyncMisses:0,resyncStartAt:0,resyncAnchorKey:'',resyncCooldownUntil:0,anchorAt:0,anchorCache:null,resyncTap:false,resyncTouchedAt:0,resyncAnchorPos:null,resyncExits:0,lastBossPos:null,ringRecoveryFixAt:0,ringRecoveryFixes:0,offBandSince:0,ringSelfMoves:0,ringLatchTarget:null,ringLatchMap:null,ringLatchGoal:null,ringLatchAt:0,ringLatchHolds:0,lastWaypoint:null,lastPos:null,movedSinceWaypoint:null,waypointDistance:null,moverRunning:null,bossHoldTarget:null,bossHoldScopeKey:'',blockedTargetClears:0,immediateRecoveries:0};
const FAR_KINDS=newSet(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN']);
function isFarKind(kind){return hasIn(FAR_KINDS,kind);}
function isKeeperKind(kind){return isFarKind(kind)||kind==='EXPEDITION'||kind==='ALL_BOSS';}
const owned=__captureESMFunction((__esmLocal1=(()=>{const live=liveActorId();
 // Hot-swap/game restart can re-claim actor after init captured a
 // stale/empty id: keeper then never owned and ring silently died
 // (console 2026-12-26 09:28 lease player always 08, distance 369).
 if(live&&actor!==live&&strRaw(W.__KVPV_OWN_ACTOR_ID||'')===live)actor=live;
 return actor&&actor===live&&!halted();})),"owned");
const pos=__captureESMFunction((__esmLocal2=(o=>{const p=o?.property?.get?.('position');return p&&p.x!=null&&p.y!=null&&p.x!==''&&p.y!==''&&isFiniteNum(numOf(p.x))&&isFiniteNum(numOf(p.y))?{x:numOf(p.x),y:numOf(p.y)}:null;})),"pos");
/* ---- [3] Phạm vi giữ 310: crystalMap, keeperScope, targetEligible, holdDistance ---- */
function crystalMap(){const into=intoSceneMap();
 const id=numOf(liveMapRaw()??into);
 return id===2992&&mapCfgType(id)===35&&into===id;}
function keeperScope(scope){
 // Bossless type-35 TQ wave still stands at 310 (Abigail live 2026-12-20
 // 20:02, TQ #2998 distance 0): returning false here let native chase pin
 // the actor on the wave mob core and the wave-mob fallback never ran.
 // keeperScope is local to this module; cast/target choice untouched.
 if(scope?.inside===true||scope?.physical)return isKeeperKind(scope.effectiveKind??scope.kind);
 if(crystalMap())return false;
 const live=liveMapId(),entry=intoSceneMap();
 return scope?.kind==='OUTSIDE'&&sceneUtil()?.isCommonScene===true&&
  isSafeInt(live)&&live>0&&live===entry&&!inMission();
}
function targetEligible(scope,target){
 if(!target||target.isValid===false)return false;
 const hp=target.property?.get?.('hp');
 if(isArr(hp)&&hp[0]!==null&&hp[0]!==''&&numOf(hp[0])<=0)return false;
 if((scope?.effectiveKind??scope?.kind)==='EXPEDITION')return __getKVPV3()?.expeditionFinalBoss?.(target)===true;
 if(numOf(target.property?.get?.('type'))!==1)return false;
 return scope?.inside===true?__getKVPV3()?.eligible?.(target)===true:keeperScope(scope);
}
function farStandStill(scope){
 return isFarKind(scope?.effectiveKind??scope?.kind)&&
   moveStandStill();
}
function holdDistance(scope,target,currentDistance){
 // Far-ring goal has one source (00-far-scope): exactly 310, or 240 in the
 // explicit melee trial. Pass kind so scope flicker cannot change the goal.
 if(hasIn(FAR_KINDS,strRaw(scope?.effectiveKind??scope?.kind)))
  return farGoal(scope.effectiveKind??scope.kind,farStandoffOff()?240:C.farDistance);
 // Ordinary maps only: the opt-in Holy Relic proc tag borrows the keeper for
 // one short approach and is cleared by the first real cast.
 const tagged=numOf(W.KVPV_COMBO_POLICY?.holyProcTagGoal?.(currentDistance));
 if(isFiniteNum(tagged)&&tagged>0)return tagged;
 if((scope?.effectiveKind??scope?.kind)!=='EXPEDITION')return C.distance;
 const distance=numOf(__getKVPV3()?.expeditionCastDistance?.(target));
 return isFiniteNum(distance)&&distance>0?distance:null;
}
/* ---- [4] Dừng đường tự đi + chặn theo lý do ---- */
function stopOwnPath(){if(!ownPath)return;try{if(ownPath.mover.running?.()===true)ownPath.mover.stop?.();}catch(e){S.error=errStr(e);}ownPath=null;S.ownMovePending=false;}
// Intercept only native auto-approach toward the selected PvE target at the ring.
// Preserve manual input and recovery movement; never fake movement or skill reach.
let hook=null,targetHoldHook=null,targetSetHook=null,blockedApproaches=0,ownPath=null,ringRecoveryPasses=0,ringRecoveryHolds=0;
// Read-only attribution: which guard branch ate native waypoints, so a
// frozen-at-ring report names the blocker instead of a bare total.
const blockedByReason={ring_recovery_waypoint_only:0,stand_still_scope:0,blocked_native_approach_for_close_skill:0};
// Movement stall detector. Every module in the bundle gates a new waypoint on
// mover.running()!==true, so one native path left "running" on a blocked
// waypoint freezes the actor for good (same failure 08 documents for its
// centre tap). Geometry is the only trustworthy signal: sample the position
// while a path runs, and if it does not move for C.stallMs, drop the path so
// the same tick can issue a fresh waypoint.
const stall={at:0,x:null,y:null,retries:0,bestDistance:null,target:null};
function releaseHook(){
 if(hook){const h=hook;hook=null;
  // Chain removal splices this guard out even when another wrapper sits above
  // it; the old identity check silently left the guard installed forever.
  if(!hookChain()?.remove?.(h.m,'moveTo','KVPV_RANGE_KEEP310')&&h.m.moveTo===h.fn){
   try{if(h.own)defineProp(h.m,'moveTo',h.own);else deleteProp(h.m,'moveTo');}catch(_){}}
 }
 if(targetHoldHook){const h=targetHoldHook;targetHoldHook=null;
  if(!hookChain()?.remove?.(h.m,'selectTar','KVPV_RANGE_KEEP310')&&h.m.selectTar===h.fn){
   try{if(h.own)defineProp(h.m,'selectTar',h.own);else deleteProp(h.m,'selectTar');}catch(_){}}
 }
 if(targetSetHook){const h=targetSetHook;targetSetHook=null;
  if(!hookChain()?.remove?.(h.m,'setTarget','KVPV_RANGE_KEEP310')&&h.m.setTarget===h.fn){
   try{if(h.own)defineProp(h.m,'setTarget',h.own);else deleteProp(h.m,'setTarget');}catch(_){}}
 }
}
__esmLocal3=releaseHook;

/* ---- [5] Chặn tiến sát (guardApproach) ---- */
function guardApproach(mover,role,target){
 // The guard closure captures role/target: a boss handoff on the same mover
 // must re-install, else boss!==captured target makes safe=false and every
 // native chase into the new boss passes unblocked.
 if(hook?.m===mover&&hook.role===role&&hook.target===target)return;
 releaseHook();
 const own=descOf(mover,'moveTo'),native=mover.moveTo;
 if(!isFn(native)||own?.configurable===false||(isExtensible(mover)===false&&!own))return;
 const fn=__captureESMFunction((__esmLocal5=(function(next,x,y,...rest){
  const scope=__getKVPV3()?.status?.(),a=pos(role),b=pos(target);
  const boss=role?.getComponent?.(W._d?._Yct?._Het)?.target;
  const rec=recoveryStatus();
  const safe=S.enabled&&owned()&&keeperScope(scope)&&
   boss===target&&targetEligible(scope,target)&&
   __getKVPV1()?.manual!==true&&!(__getKVPV2()?.hold?.()&&__getKVPV2()?.tqStay?.()!==true)&&
   !actorDead()&&
   !(rec?.running===true&&rec.phase!=='FIGHT')&&
   a&&b&&isFiniteNum(numOf(x))&&isFiniteNum(numOf(y));
  // A bounded radial correction is the one inward moveTo allowed on all three
  // far rings. Let it through this guard unchanged; Skill Package still blocks every
  // other native chase with ST.ownMove/lease checks.
  const tapNow=centreTap();
  if(safe&&farStandStill(scope)&&tapNow&&
     hypotNum(numOf(x)-tapNow.x,numOf(y)-tapNow.y)<=0.001){
   ringRecoveryPasses++;return next(x,y,...rest);
  }
  if(safe&&farStandStill(scope)&&ringRecovery()){
   // Ring recovery is a single radial waypoint, not a blanket pass for native
   // chase. On Linh Lung / Phù Văn the loose target gate let a late native
   // approach ride this window and pull the actor back to the boss centre.
   const recGoal=holdDistance(scope,target),dWay=hypotNum(numOf(x)-b.x,numOf(y)-b.y);
   if(isFiniteNum(recGoal)&&absNum(dWay-recGoal)<=0.001){
    ringRecoveryPasses++;return next(x,y,...rest);
   }
   // Fall through to the move-once guard: a native inward chase is not a
   // radial recovery, even while the recovery window is armed.
  }
  if(safe){const d=hypotNum(a.x-b.x,a.y-b.y),hold=holdDistance(scope,target,d),dNext=hypotNum(numOf(x)-b.x,numOf(y)-b.y);
   // Orbit-owned waypoints are a deliberate standoff path; never block them.
   // (dNext, not next: `next` is the chain callback, shadowing it threw
   // "next is not a function" and the orbit waypoint never reached native.)
   if(moveOwning())return next(x,y,...rest);
   // Move-once (Abigail 2026-12-26 "nhảy liên tục"): this guard used to pass
   // EVERY native waypoint, so native chase walked in, keeper/orbit walked
   // back out to 310/310, repeat. While latched on the ring, drop native
   // inward chase beyond the latch band; radial recovery/centre-tap/orbit
   // waypoints already passed above. One movement owner: the keeper.
   if(isFiniteNum(hold)&&d>=hold-C.latchIn&&d<=hold+C.latchOut&&dNext<hold-C.latchIn){
    blockedApproaches++;blockedByReason.blocked_native_approach_for_close_skill++;
    try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.blocked',module:'09-range-keeper310',reason:'blocked_native_approach_for_close_skill',result:'dropped'});}catch(_){}
    return;
   }
  }
  return next(x,y,...rest);
 })),"fn");
 const token=hookChain()?.install?.(mover,'moveTo','KVPV_RANGE_KEEP310',
  (next,self,args)=>fn(next,...args));
 if(token){hook={m:mover,own,fn:mover.moveTo,role,target};return;}
 try{defineProp(fn,'__KVPV_HOOK_OWNER',{value:'KVPV_RANGE_KEEP310'});
  const legacy=function(x,y,...rest){const self=this;return fn((...a)=>applyFn(native,self,a),x,y,...rest);};
  defineProp(mover,'moveTo',{configurable:true,writable:true,enumerable:own?.enumerable??false,value:legacy});hook={m:mover,own,fn:legacy,role,target};}catch(_){}
}
__esmLocal4=guardApproach;
// One-shot radial 310 recovery fired synchronously on boss target acquisition.
// recoverFarRing is 08's existing radial waypoint (90-priority movement claim
// + beginRingRecovery whitelist), bypassing the keeper's 700ms/3000ms gates
// without adding a second sender or waiting for the 1000ms keeper poll.
function immediateRecover(target,scope,role){
 if(!target||!scope||!role)return;
 const holdKey=strRaw(scope?.current??'')+'/'+strRaw(scope?.floor??'');
 if(S.bossHoldTarget===target&&S.bossHoldScopeKey===holdKey)return;
 S.bossHoldTarget=target;S.bossHoldScopeKey=holdKey;
 const hb=pos(target),ha=pos(role);
 if(!ha||!hb)return;
 const d0=hypotNum(ha.x-hb.x,ha.y-hb.y),hold0=holdDistance(scope,target,d0);
 if(!isFiniteNum(d0)||!isFiniteNum(hold0)||ringLatched(target,d0,hold0)||
    (d0>=hold0-0.5&&d0<=hold0+7))return;
 S.offBandSince=nowMs();S.lastMoveAt=nowMs();
 S.immediateRecoveries=(numOf(S.immediateRecoveries)||0)+1;
 // Defer 10ms instead of calling inside native setTarget/selectTar: same
 // ~10ms response, but no re-entrancy while the game is still changing target.
 if(S.acquirePending)return;
 S.acquirePending=true;
 try{W.setTimeout?.(()=>{
  S.acquirePending=false;
  if(S.bossHoldTarget!==target||S.acquireRecovering)return;
  S.acquireRecovering=true;
  try{W.KVPV_SKILL_PACKAGE_PLAYER?.recoverFarRing?.('boss_target_acquired');}
  catch(e){S.error=errStr(e);}
  finally{S.acquireRecovering=false;}
 },10);}catch(e){S.acquirePending=false;S.error=errStr(e);}
}
function acquireAfterNative(next,...args){
 const result=next(...args);
 try{const scope=__getKVPV3()?.status?.();
  if(isFarKind(strRaw(scope?.effectiveKind??scope?.kind))){
   const role=W._C?._Ba?.instance?.getRole?.(numOf(actor));
   const c=role?.getComponent?.(W._d?._Yct?._Het);
   if(c?.target&&targetEligible(scope,c.target))immediateRecover(c.target,scope,role);
  }
 }catch(_){}
 return result;
}
// Hold the acquired boss target: native selectTar(1,-1) (monster scan) and
// selectTar(1,otherId) from other owners must not drop/switch a live eligible
// boss while this keeper owns the far ring. Chest/gather (3), player (2) and
// re-selection after boss death or wave/map handoff pass through untouched.
function guardTargetHold(user){
 if(!isFn(user?.selectTar)||!hookChain()?.install)return;
 if(targetHoldHook?.m===user&&targetHoldHook.fn===user.selectTar)return;
 const own=descOf(user,'selectTar'),native=user.selectTar;
 if(own?.configurable===false||(isExtensible(user)===false&&!own))return;
 const fn=__captureESMFunction((__esmLocal21=(function(next,...args){
  const held=S.bossHoldTarget,scope=__getKVPV3()?.status?.();
  const live=W._C?._Ba?.instance?.getRole?.(numOf(actor))?.getComponent?.(W._d?._Yct?._Het)?.target;
  // Only guard while the native target really IS the held boss. If the game
  // already dropped it, release the hold at once so every reacquire path
  // (09-modes force reselect, keeper ladder) can run again.
  if(held&&live!==held){S.bossHoldTarget=null;S.bossHoldScopeKey='';}
  if(held&&live===held&&numOf(args[0])===1&&
     S.bossHoldScopeKey===strRaw(scope?.current??'')+'/'+strRaw(scope?.floor??'')&&
     targetEligible(scope,held)){
   const id=numOf(args[1]),heldId=numOf(held?.property?.get?.('id')??held?.id);
   if(id<0||(heldId>0&&id!==heldId)){
    S.blockedTargetClears=(numOf(S.blockedTargetClears)||0)+1;
    return undefined;
   }
  }
  return acquireAfterNative(next,...args);
 })),"fn");
 const token=hookChain()?.install?.(user,'selectTar','KVPV_RANGE_KEEP310',(next,self,args)=>fn(next,...args));
 if(token){targetHoldHook={m:user,own,fn:user.selectTar};}
 else try{defineProp(fn,'__KVPV_HOOK_OWNER',{value:'KVPV_RANGE_KEEP310'});
  const legacy=function(...args){return fn((...a)=>applyFn(native,this,a),...args);};
  defineProp(user,'selectTar',{configurable:true,writable:true,enumerable:!!own?.enumerable,value:legacy});
  targetHoldHook={m:user,own,fn:legacy};}catch(_){}
 // Native combat.setTarget(entity) is the other direct acquisition path.
 // Hook it the same way so radial 310 recovery fires in the same call stack.
 const role=W._C?._Ba?.instance?.getRole?.(numOf(actor));
 const combat=role?.getComponent?.(W._d?._Yct?._Het);
 if(!isFn(combat?.setTarget))return;
 if(targetSetHook?.m===combat&&targetSetHook.fn===combat.setTarget)return;
 const cOwn=descOf(combat,'setTarget'),cNative=combat.setTarget;
 if(cOwn?.configurable===false||(isExtensible(combat)===false&&!cOwn))return;
 const cFn=__captureESMFunction((__esmLocal22=(function(next,...args){
  return acquireAfterNative(next,...args);
 })),"fn");
 const cToken=hookChain()?.install?.(combat,'setTarget','KVPV_RANGE_KEEP310',(next,self,args)=>cFn(next,...args));
 if(cToken){targetSetHook={m:combat,own:cOwn,fn:combat.setTarget};return;}
 try{defineProp(cFn,'__KVPV_HOOK_OWNER',{value:'KVPV_RANGE_KEEP310'});
  const cLegacy=function(...args){return cFn((...a)=>applyFn(cNative,this,a),...args);};
  defineProp(combat,'setTarget',{configurable:true,writable:true,enumerable:!!cOwn?.enumerable,value:cLegacy});
  targetSetHook={m:combat,own:cOwn,fn:cLegacy};}catch(_){}
}

// Native target reacquire. Two facts measured live over CDP (2026-12-09):
//  - combat.testTarget() has NO distance condition, so setTarget(entity) sticks
//    at any range; the only filters are valid/hidden/self/friendly.
//  - the client keeps its own role table (manager._Qkt) and drops the boss from
//    it once the actor stops tracking it. In that state getRoles() holds only
//    the local actor and selectTar(1,-1) - which is a selection MODE re-arm
//    (`selectTarType=_t`, not an assignment) - clears the target again a moment
//    later. Nothing can select a boss the client no longer knows about, so the
//    actor has to walk back into the client's sync radius. That is the freeze.
/* ---- [6] Boss native + resync anchor ---- */
function nativeBoss(role,occ){
 const manager=W._C?._Ba?.instance,a=pos(role);
 if(!manager||!a||!isFn(manager.findNearMonster))return null;
 // findNearMonster(x,y,radius,occ,excludeId,actorStateMask): radius is squared
 // internally, occ 0 means any, excludeId 0 means none, 64 is the native
 // default state mask.
 const hits=[];
 for(const want of [numOf(occ)>0?numOf(occ):0,0]){
  if(lenOf(hits))break;
  let hit=null;
  try{hit=manager.findNearMonster(a.x,a.y,2000,want,0,64);}catch(_){hit=null;}
  if(hit)pushTo(hits,hit);
 }
 for(const r of hits){
  if(!r||r.isValid===false)continue;
  if(numOf(r.property?.get?.('type'))!==1)continue;
  const hp=r.property?.get?.('hp');
  if(isArr(hp)&&!(numOf(hp[0])>0))continue;
  return r;
 }
 return null;
}
// 08 records every eligible boss position. When the client loses the boss that
// anchor is the only known place to walk back to; 08's centre probe walks to
// the same point, so never start a second path while its probe is in flight.
function resyncAnchor(now){
 // Ring recovery already owns a radial waypoint; never issue a second one.
 if(ringRecovery())return null;
 if(now-numOf(S.anchorAt||0)<1000)return S.anchorCache||null;
 S.anchorAt=now;
 let out=null;
 try{
  const st=skillPkgStatus();
  if(st?.centreTap?.active!==true){
   // 08 owns lastBossPos, but its tick returns early while the Singularity
   // cast path (92) runs, so that anchor can be stale or null exactly when the
   // walk-in is needed. Fall back to the core position this keeper recorded.
   const p=st?.lastBossPos||S.lastBossPos,x=numOf(p?.x),y=numOf(p?.y);
   if(isFiniteNum(x)&&isFiniteNum(y))out={x,y};
  }
 }catch(_){out=null;}
 S.anchorCache=out;
 return out;
}
// "Vào tâm boss rồi mới chạy ra xa" (user order 2026-12-13). 09-modes'
// guardEntryMove drops EVERY native waypoint inside the three far rings while
// the standstill scope is active, and only two points are whitelisted: the
// registered centre-tap point and the exact ring-recovery goal. So the walk to
// the boss core must register itself as the centre tap (otherwise it is silently
// swallowed and the actor never re-syncs), and the walk back out must arm ring
// recovery (otherwise the actor parks on the core forever, because the keeper's
// own ring logic is disabled by the standstill scope).
function endResyncTap(){
 if(S.resyncTap!==true)return;
 S.resyncTap=false;
 try{moveAttack()?.endCenterTap?.('09-range-keeper310');}catch(_){}
}
function registerResyncTap(x,y){
 try{
  const point=moveAttack()?.beginCenterTap?.({x,y},C.resyncMs,'09-range-keeper310');
  S.resyncTap=point!=null;
 }catch(_){S.resyncTap=false;}
}
function resyncWalk(mover,role,now){
 const a=pos(role),anchor=resyncAnchor(now);
 if(!a||!anchor){S.reason='resync_no_anchor';return false;}
 const key=roundNum(anchor.x)+','+roundNum(anchor.y);
 if(S.resyncAnchorKey!==key){
  S.resyncAnchorKey=key;S.resyncStartAt=now;
  // A new anchor is a new boss position, not a retry of the old one: a spent
  // cooldown must not delay re-syncing the wave that just spawned there.
  S.resyncCooldownUntil=0;
 }
 if(now<numOf(S.resyncCooldownUntil||0)){S.reason='resync_cooldown';return true;}
 if(now-numOf(S.resyncStartAt||0)>C.resyncMs){
  // One bounded attempt, then a cooldown: the boss may simply be gone (wave
  // over, run lost), and an endless walk would drag the actor off the ring.
  stopOwnPath();endResyncTap();S.resyncMisses=(numOf(S.resyncMisses)||0)+1;
  S.resyncStartAt=0;S.resyncAnchorKey='';S.resyncCooldownUntil=now+C.resyncCooldownMs;
  S.reason='resync_anchor_exhausted';return true;
 }
 const d=hypotNum(a.x-anchor.x,a.y-anchor.y);
 // Walk to the anchor itself, not to the ring around it: standing 310 away from
 // an empty spot never brings the boss back into the client's table, which is
 // the only way the target can be re-selected. The walk ends on its own as soon
 // as the client re-syncs the boss (the next tick sees an eligible target and
 // the normal ring logic walks back out).
 if(d<=C.resyncStopRadius){
  stopOwnPath();endResyncTap();
  S.resyncAnchorPos={x:anchor.x,y:anchor.y};S.resyncTouchedAt=now;
  S.reason='resync_anchor_reached_no_boss';return true;
 }
 // A native path left running on a blocked waypoint freezes every module, and
 // this walk runs precisely when nothing else is driving the actor.
 if(mover.running?.()===true){
  if(!stall.at){stall.at=now;stall.x=a.x;stall.y=a.y;}
  else if(now-stall.at>=C.stallMs){
   if(hypotNum(a.x-stall.x,a.y-stall.y)<C.stallEpsilon){
    try{mover.stop?.();}catch(e){S.error=errStr(e);}
    S.stallStops=(numOf(S.stallStops)||0)+1;
   }
   stall.at=now;stall.x=a.x;stall.y=a.y;
  }
  S.reason='resync_native_move_in_flight';return true;
 }
 stall.at=0;stall.x=null;stall.y=null;
 if(now-numOf(S.lastMoveAt||0)<C.minMoveMs){S.reason='resync_throttled';return true;}
 const x=anchor.x,y=anchor.y;
 if(!isFiniteNum(x)||!isFiniteNum(y)){S.reason='resync_invalid_waypoint';return true;}
 // Register the core waypoint as the centre tap for this attempt's window;
 // without it 09-modes' entry guard swallows the inward path.
 registerResyncTap(x,y);
 S.lastWaypoint={x,y,at:now,from:a?{x:a.x,y:a.y}:null,why:'resync_walk'};try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'09-range-keeper310',reason:'resync_walk',result:'moveTo'});}catch(_){}mover.moveTo(x,y);ownPath={mover,target:null};S.ownMovePending=true;S.lastMoveAt=now;S.moves++;
 S.resyncs=(numOf(S.resyncs)||0)+1;S.reason='resync_walk_to_last_boss';
 return true;
}
// Second half of the order: after the core is touched, run back out to the ring.
// The standstill scope parks every other keeper waypoint, so this is the only
// module that can bring the actor back to 310 after a core touch.
/* ---- [7] resyncWalk / resyncExit ---- */
function resyncExit(mover,role,target,now){
 const touched=numOf(S.resyncTouchedAt||0);
 if(!touched)return false;
 if(now-touched>C.resyncExitMs){
  S.resyncTouchedAt=0;endResyncTap();S.reason='resync_exit_expired';return false;
 }
 const a=pos(role);
 // Radial from the LIVE boss when it is back in the client's table, else from
 // the anchor that was just touched. The range keeper's own ring-recovery pass
 // only whitelists a waypoint at exactly the goal distance from the current
 // target, so a stale anchor would make the exit block itself.
 const centre=pos(target)||S.resyncAnchorPos;
 if(!centre||!a||!mover||!isFn(mover.moveTo)){
  S.resyncTouchedAt=0;endResyncTap();return false;
 }
 const rs=__getKVPV3()?.status?.();
 const hold=farGoal(rs?.effectiveKind??rs?.kind,farStandoffOff()?240:C.farDistance);
 if(!isFiniteNum(hold)||hold<=0){S.resyncTouchedAt=0;endResyncTap();return false;}
 const d=hypotNum(a.x-centre.x,a.y-centre.y);
 if(absNum(d-hold)<=C.farTolerance){
  // Back at 310: the cycle is complete. Hold a cooldown so the next
  // missing-boss attempt cannot turn this into a 310<->core shuttle.
  S.resyncTouchedAt=0;S.resyncCooldownUntil=now+C.resyncExitCooldownMs;
  endResyncTap();S.reason='resync_exit_on_band';return false;
 }
 if(mover.running?.()===true){
  if(!stall.at){stall.at=now;stall.x=a.x;stall.y=a.y;}
  else if(now-stall.at>=C.stallMs){
   if(hypotNum(a.x-stall.x,a.y-stall.y)<C.stallEpsilon){
    try{mover.stop?.();}catch(e){S.error=errStr(e);}
    S.stallStops=(numOf(S.stallStops)||0)+1;
   }
   stall.at=now;stall.x=a.x;stall.y=a.y;
  }
  S.reason='resync_exit_in_flight';return true;
 }
 stall.at=0;stall.x=null;stall.y=null;
 if(now-numOf(S.lastMoveAt||0)<C.minMoveMs){S.reason='resync_exit_throttled';return true;}
 let ux=(a.x-centre.x)/(d>1e-6?d:1),uy=(a.y-centre.y)/(d>1e-6?d:1);
 if(!(absNum(ux)+absNum(uy)>1e-6)){
  const fallback=axisFb(S.moves);
  ux=fallback[0];uy=fallback[1];
 }
 const x=centre.x+ux*hold,y=centre.y+uy*hold;
 if(!isFiniteNum(x)||!isFiniteNum(y)){S.reason='resync_exit_invalid_waypoint';return true;}
 // Arm ring recovery so the exact goal waypoint passes 09-modes' guard; the
 // centre-tap window ends with it (both owners are the same movement lane).
 beginRingRecovery();
 S.resyncTap=false;
 S.lastWaypoint={x,y,at:now,from:a?{x:a.x,y:a.y}:null,why:'resync_exit'};try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'09-range-keeper310',reason:'resync_exit',result:'moveTo'});}catch(_){}mover.moveTo(x,y);ownPath={mover,target:null};S.ownMovePending=true;S.lastMoveAt=now;S.moves++;
 S.resyncExits=(numOf(S.resyncExits)||0)+1;S.reason='resync_exit_to_ring';
 return true;
}

// Move-once latch (Abigail 2026-12-26 "di chuyển 1 lần ra xa rồi cast,
// đừng di chuyển nhiều"): arriving within latchSettle of the goal latches
// standing-cast for this target+map; drift inside [goal-25,goal+15] never
// re-moves. Only large drift, target/map change, stuck or death re-moves.
function ringLatched(target,d,hold){
 if(!target||!isFiniteNum(d)||!isFiniteNum(hold))return false;
 const map=liveMapId();
 if(absNum(d-hold)<=C.latchSettle){S.ringLatchTarget=target;S.ringLatchMap=map;S.ringLatchGoal=hold;S.ringLatchAt=nowMs();}
 if(S.ringLatchTarget!==target||S.ringLatchMap!==map||S.ringLatchGoal!==hold)return false;
 if(d<hold-C.latchIn||d>hold+C.latchOut)return false;
 // Drift inside the latch window but outside the shared cast band can
 // neither stand-cast nor hold: report not-latched so the bounded radial
 // recovery (keeper self-move / 08) corrects the actor back to exact 310.
 if(!farOnCastBand(d,hold))return false;
 S.ringLatchHolds=(numOf(S.ringLatchHolds)||0)+1;return true;
}
// Radial self-move shared by the eligible-boss path and the live wave-mob
// fallback: exact-goal waypoint, armed window whitelists it in both guards.
function tryRingSelfMove(mover,target,a,b,d,hold){
 const centreTapActive=!!centreTap();
 // Live 2026-12-23 04:13 VN: TQ #1007 distance 0, ring 310, 0 cast waiting
 // positioning. A stuck centre tap made offBand false forever, so the keeper
 // never pulled out and cast stayed locked. Track off-band age through the
 // tap; past 5s it is a positioning deadlock: end the tap and force the
 // exact-goal radial waypoint. Normal taps finish well inside 5s.
 if(ringLatched(target,d,hold)){S.offBandSince=0;S.reason='ring_latched_cast';return false;}
 if(!S.offBandSince)S.offBandSince=nowMs();
 const offBandAge=nowMs()-S.offBandSince;
 if(centreTapActive&&offBandAge<5000)return false;
 if(offBandAge<700||nowMs()-numOf(S.lastMoveAt||0)<C.minMoveMs)return false;
 if(centreTapActive){try{W.KVPV_MOVE_ATTACK?.endCenterTap?.('09-range-keeper310');}catch(e){}
  S.positioningBreaks=(numOf(S.positioningBreaks)||0)+1;}
 const now=nowMs();
 // Normalize by d itself, not max(d,1): for 0<d<1 the old divisor shrank the
 // unit vector, so the waypoint sat at hold*d instead of hold, the ring-
 // recovery whitelist (exact goal distance) blocked it, and the actor stayed
 // parked on the boss core retrying forever. d~0 keeps the axis fallback.
 let ux=(a.x-b.x)/(d>1e-6?d:1),uy=(a.y-b.y)/(d>1e-6?d:1);
 if(!(absNum(ux)+absNum(uy)>1e-6)){const fb=axisFb(S.moves);ux=fb[0];uy=fb[1];}
 const x=b.x+ux*hold,y=b.y+uy*hold;
 if(!isFiniteNum(x)||!isFiniteNum(y))return false;
 const lane=W.KVPV?.core?.scene?.combat;
 if(lane?.forceClaim&&lane.forceClaim('09-range-keeper310',65,'movement')!==true){S.reason='movement_lane_wait';return false;}
 try{
 beginRingRecovery();
 if(mover.running?.()===true){try{mover.stop?.();}catch(e){S.error=errStr(e);}}
 S.lastWaypoint={x,y,at:now,from:{x:a.x,y:a.y},why:'ring_self_recovery'};try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'09-range-keeper310',reason:'ring_self_recovery',result:'moveTo'});}catch(_){}
 mover.moveTo(x,y);ownPath={mover,target};S.ownMovePending=true;S.lastMoveAt=now;S.moves++;
 }finally{lane?.withdraw?.('09-range-keeper310','movement');}
 S.ringSelfMoves=(numOf(S.ringSelfMoves)||0)+1;S.offBandSince=now;
 S.reason=d<hold?'ring_self_recovery_too_close':'ring_self_recovery_too_far';
 return true;
}

// Ring evidence log (throttled): far-scope enter + settle at exactly 310.
/* ---- [8] Ghi nhận vòng + tick (noteRing, tick) ---- */
function noteRing(scope,d,goal,reason){
 const kind=strRaw(scope?.effectiveKind??scope?.kind??'');
 if(scope?.inside!==true||!hasIn(FAR_KINDS,kind))return;
 const now=nowMs(),key=kind+'/'+strRaw(scope?.current??'')+'/'+strRaw(scope?.floor??'');
 const settled=isFiniteNum(d)&&absNum(d-goal)<=C.farTolerance;
 const isEnter=S.ringScopeKey!==key,isSettle=settled&&S.ringSettledKey!==key;
 if(isEnter)S.ringScopeKey=key;
 if(isSettle)S.ringSettledKey=key;
 if(!settled&&S.ringSettledKey===key)S.ringSettledKey='';
 if((!isEnter&&!isSettle)||now-numOf(S.ringLogAt||0)<5000)return;
 S.ringLogAt=now;
 S.lastRingLog={at:now,scope:kind,d:isFiniteNum(d)?roundNum(d*100)/100:null,goal,reason:isSettle?'ring_settled_310':reason};
 logConsole('[KVPV RING] scope='+kind+' d='+S.lastRingLog.d+' goal='+goal+' reason='+S.lastRingLog.reason);
}
function tick(){
 if(!S.enabled){releaseHook();stopOwnPath();return;}
 // Bounded error backoff: a persistently throwing tick must not rethrow
 // every 250ms poll forever; escalate 1s->30s cap, reset on a clean tick.
 if(S.errorRetryAt&&nowMs()<S.errorRetryAt)return;
 // Actor mismatch pauses in place: keep the poll timer, move nobody,
 // resume on the owned actor without a reload. A genuinely different
 // actor latches __KVPV_UNIVERSAL_HALTED, so owned() stays false.
 if(!owned()){releaseHook();stopOwnPath();S.offBandSince=0;S.reason='waiting_actor';return;}
 try{
 const scope=__getKVPV3()?.status?.(),kind=scope?.effectiveKind??scope?.kind;
 if(S.errorRetryAt&&nowMs()-S.errorRetryAt>60000){S.errorStreak=0;S.errorRetryAt=0;}
 S.scope=kind||'OUTSIDE';S.lastScopeAt=nowMs();
 noteRing(scope,nowMs()-numOf(S.distanceAt||0)<2000?S.distance:null,farGoal(kind,C.farDistance),'far_scope_enter');
 if(actorDead()||__getKVPV1()?.manual===true||(__getKVPV2()?.hold?.()&&__getKVPV2()?.tqStay?.()!==true)||__getKVPV0()?.priority?.()===true||nowMs()<userUiUntil()){S.reason='yield_priority';S.offBandSince=0;releaseHook();stopOwnPath();return;}
 const recovery=recoveryStatus();
 if(recovery?.running===true&&recovery.phase!=='FIGHT'){S.reason='yield_recovery';S.offBandSince=0;releaseHook();stopOwnPath();return;}
 const role=W._C?._Ba?.instance?.getRole?.(numOf(actor)),types=W._d?._Yct;
 const mover=role?.getComponent?.(types?._zet),combat=role?.getComponent?.(types?._Het);
 let target=combat?.target;
 // The core-touch exit has to survive a scope flip: a Tian Quan wave that turns
 // bossless disables keeperScope while the actor is still standing on the core,
 // so the "run out to 310" half must be reachable before that gate.
 if(scope?.inside===true&&hasIn(FAR_KINDS,strRaw(scope?.effectiveKind??scope?.kind))&&resyncExit(mover,role,targetEligible(scope,target)?target:null,nowMs()))return;
 if(!keeperScope(scope)){releaseHook();stopOwnPath();S.reason=crystalMap()?'crystal_no_standoff':'outside_scope';return;}
 if((scope?.effectiveKind??scope?.kind)==='EXPEDITION'&&!targetEligible(scope,target)&&isFn(combat?.setTarget)){
  const boss=__getKVPV3()?.expeditionFinalTarget?.();
  if(boss&&boss!==target){combat.setTarget(boss);target=combat.target;}
 }
 // Target reacquire ladder. Every far-ring controller gates on targetEligible(),
 // and nothing re-selected the Boss once the native target was lost: 09 yields
 // to Skill Package, Skill Package's stall watchdog bails out when there is no live target, and
 // selectTar(1,-1) only re-arms the client's own nearest-monster scan. The
 // actor then stands still with "waiting_native_target_or_mover" forever - the
 // freeze the user reported as "chua target duoc boss nen bi do".
 // Step 1: select the Boss straight from the client's role table. Bounded to one
 // attempt per second; native testTarget/target validity stay authoritative.
 if(scope?.inside===true&&hasIn(FAR_KINDS,strRaw(scope?.effectiveKind??scope?.kind))&&!targetEligible(scope,target)&&
    isFn(combat?.setTarget)){
  const now=nowMs();
  if(now-numOf(S.lastRetargetAt||0)>=1000){
   S.lastRetargetAt=now;
   const occ=numOf(scope?.expectedOcc);
   let boss=nativeBoss(role,occ);
   if(!boss){
    const rolesObj=W._C?._Ba?.instance?.getRoles?.()||{};
    const alive=[];
    for(const k in rolesObj){const r=rolesObj[k];
     if(r&&r.property&&numOf(r.property.get('type'))===1&&r.isDead!==true)pushTo(alive,r);}
    const a=pos(role);
    const pick=function(list){
     let best=null,bd=Infinity;
     for(const r of list){const p=pos(r);if(!a||!p)continue;const dd=hypotNum(a.x-p.x,a.y-p.y);if(dd<bd){bd=dd;best=r;}}
     return best||list[0]||null;
    };
    // Prefer the occ the stage config advertises; fall back to the nearest live
    // type-1 entity, because a Thiên Quan wave can hand off to a boss whose occ
    // the config never advertised.
    const byOcc=[];
    if(occ>0)for(const r of alive)if(numOf(r.property.get('occ'))===occ)pushTo(byOcc,r);
    boss=pick(byOcc)||pick(alive);
   }
   if(boss){
    if(boss!==target)combat.setTarget(boss);
    const got=combat.target;
    // setTarget() silently keeps the old target when testTarget() rejects, so
    // only a read-back counts as a real selection.
    if(got&&got!==target&&targetEligible(scope,got)){target=got;S.retargets=(numOf(S.retargets)||0)+1;}
    else S.reacquireMisses=(numOf(S.reacquireMisses)||0)+1;
   }else if(isFn(combatIns()?.selectTar)){
    // Last resort: re-arm the client's own scan. It cannot invent a boss the
    // client dropped, so this only helps when the table lookup missed a spawn.
    combatIns().selectTar(1,-1);
    const got=combat.target;
    if(got&&targetEligible(scope,got)){target=got;S.retargets=(numOf(S.retargets)||0)+1;}
    else S.reacquireMisses=(numOf(S.reacquireMisses)||0)+1;
   }else S.reacquireMisses=(numOf(S.reacquireMisses)||0)+1;
  }
 }
 const targetOk=targetEligible(scope,target);
 // Boss target acquired: hold it and move out to 310 immediately. Native
 // setTarget/selectTar hooks already fire immediateRecover in the same call
 // stack (~10ms); this poll is the bounded fallback when the target was set
 // by a path outside those two natives.
 const farKind=hasIn(FAR_KINDS,strRaw(scope?.effectiveKind??scope?.kind));
 if(farKind){guardTargetHold(combatIns());immediateRecover(targetOk?target:null,scope,role);}
 else{S.bossHoldTarget=null;S.bossHoldScopeKey='';}
 // Remember the live boss core here as well: the walk-in anchor must exist even
 // when 08's tick is skipped by the Singularity cast path (92).
 if(targetOk&&scope?.inside===true&&hasIn(FAR_KINDS,strRaw(scope?.effectiveKind??scope?.kind))){
  const b=pos(target);
  if(b)S.lastBossPos={x:b.x,y:b.y};
 }
 if(targetOk){S.resyncStartAt=0;S.resyncAnchorKey='';S.resyncTouchedAt=0;endResyncTap();}
 else{
  // Only a genuinely absent boss justifies leaving the ring. A live but
  // ineligible target is a Tian Quan wave mob: the actor must keep sweeping it
  // from where it stands, so never walk back to the boss core for that.
  const hpNow=target?.property?.get?.('hp'),
   absent=!target||target.isValid===false||(isArr(hpNow)&&!(numOf(hpNow[0])>0));
  // One absent-boss centre-tap owner: 08's wave-scoped probe already walks in
  // and out; a second resyncWalk from here collided on the shared centre-tap
  // window (Abigail 2026-12-27). Remain the fallback when 08 is not tapping.
  if(absent&&mover&&isFn(mover.moveTo)&&scope?.inside===true&&
     skillPkgStatus()?.centreTap?.active!==true&&
     hasIn(FAR_KINDS,strRaw(scope?.effectiveKind??scope?.kind))&&resyncWalk(mover,role,nowMs()))return;
 }
 if(!mover||!isFn(mover.moveTo)||!targetOk){
  // Radial-only fallback: a live type-1 wave mob whose occ is not the
  // eligible boss still must not pin the actor inside boss range. Back off
  // from it exactly like the eligible path; casting/target choice untouched.
  // No farStandStill gate: a bossless Thien Quan wave (stageBossMatches
  // false) suspends standStill in 00-skill-pacing, so gating on it left
  // the actor parked at distance 0 on the wave mob with the off-band
  // timer reset every poll (Abigail live 2026-12-20 20:02, TQ #2998).
  // tryRingSelfMove's 700 ms gate still gives orbit/08 first move.
  const hpFb=target?.property?.get?.('hp');
  if(mover&&isFn(mover.moveTo)&&target&&target.isValid!==false&&
     numOf(target.property?.get?.('type'))===1&&!(isArr(hpFb)&&hpFb[0]!==null&&hpFb[0]!==''&&numOf(hpFb[0])<=0)&&
     scope?.inside===true&&hasIn(FAR_KINDS,strRaw(scope?.effectiveKind??scope?.kind))){
   const aFb=pos(role),bFb=pos(target);
   if(aFb&&bFb){
    const dFb=hypotNum(aFb.x-bFb.x,aFb.y-bFb.y);S.distance=roundNum(dFb*100)/100;S.distanceAt=nowMs();
    noteRing(scope,dFb,holdDistance(scope,target,dFb)??C.farDistance,'far_scope_wave_mob');
    S.lastPos={x:aFb.x,y:aFb.y};S.moverRunning=mover.running?.()===true;S.moverState=mover._fut??null;
    const holdFb=holdDistance(scope,target,dFb);
    if(holdFb!=null&&tryRingSelfMove(mover,target,aFb,bFb,dFb,holdFb))return;
    // Off-band wave mob: tryRingSelfMove only arms offBandSince and waits
    // out its 700 ms gate. Falling through to the waiting branch below
    // reset offBandSince every 250 ms poll, so the gate never matured and
    // stopOwnPath() cancelled the very path this fallback issued. Keep the
    // timer and the path; only the on-band/absent cases fall through.
    if(holdFb!=null&&!ringLatched(target,dFb,holdFb)){
     S.reason=W.KVPV_MOVE_ATTACK?.centerTap?.()?'wave_mob_centre_tap_owner'
      :(dFb<holdFb?'wave_mob_too_close_waiting_recovery':'wave_mob_too_far_waiting_recovery');
     return;
    }
   }
  }
  S.offBandSince=0;S.reason='waiting_native_target_or_mover';releaseHook();stopOwnPath();return;
 }
 const a=pos(role),b=pos(target);
 if(!a||!b){S.reason='waiting_positions';releaseHook();stopOwnPath();return;}
 const d=hypotNum(a.x-b.x,a.y-b.y);S.distance=roundNum(d*100)/100;S.distanceAt=nowMs();
 S.lastPos={x:a.x,y:a.y};S.moverRunning=mover.running?.()===true;S.moverState=mover._fut??null;
 if(S.lastWaypoint?.from){S.movedSinceWaypoint=roundNum(hypotNum(a.x-S.lastWaypoint.from.x,a.y-S.lastWaypoint.from.y)*100)/100;S.waypointDistance=roundNum(hypotNum(a.x-S.lastWaypoint.x,a.y-S.lastWaypoint.y)*100)/100;}
 const hold=holdDistance(scope,target,d);
 if(hold==null){S.reason='waiting_expedition_cast_distance';releaseHook();stopOwnPath();return;}
 S.holdDistance=hold;
 noteRing(scope,d,hold,'far_scope_tick');
 // Lease movement to the active orbit so it can circle the ring while casting;
 // the keeper then stops issuing its own waypoints instead of fighting it.
 // A lease already held by the range controller keeps its own radius.
if(moveAttackStatus()?.owner!==true)moveAttack()?.owner?.(true,hold);
 if(moveOrbit()){
  // Orbit lease must not lock positioning forever either: off-band >=5s
  // with no arrival hands movement back to the keeper radial waypoint.
  if(!ringLatched(target,d,hold)){
   if(!S.offBandSince)S.offBandSince=Date.now();
   if(Date.now()-S.offBandSince>=5000&&tryRingSelfMove(mover,target,a,b,d,hold))return;
  }else S.offBandSince=0;
  releaseHook();stopOwnPath();S.reason='move_attack_orbit_owner';return;}
 guardApproach(mover,role,target);
 if(farStandStill(scope)){
  // Last-resort radial self-move (Abigail live 2026-12-16: module ON, actor
  // stood still and never backed away from the boss). Every other owner can
  // be gated at once -- 08 by HitRun phase / movement claim / cast band, the
  // orbit by the armed recovery window -- while this keeper only armed the
  // window and waited. tryRingSelfMove issues the exact 310 waypoint after
  // 700 ms off goal; no centre tap may be in flight.
  if(tryRingSelfMove(mover,target,a,b,d,hold))return;
  // A centre tap owns the inbound leg: arming ring recovery here would call
  // endCenterTap() and strip its whitelist, freezing the actor near the boss
  // until the tap window expires. Yield until 08 finishes in/out.
  if(centreTap()){S.reason='centre_tap_owner';return;}
  // Ring recovery is owned by 08-range-evidence. Withdrawing here cancelled
  // its radial waypoint every 250ms, so the actor stayed parked at 316.x with
  // fastCasts=0. Keep the path alive and only stop our own stale keeper path.
  if(ringRecovery()){
   if(ownPath){ownPath=null;S.ownMovePending=false;}
   ringRecoveryHolds++;S.reason='ring_recovery_owner';return;
  }
  // Self-heal continuously on both sides of 310. Any drift beyond the 0.5
  // settle epsilon re-arms ring recovery at most every 700 ms; 08/orbit
  // issue the exact radial waypoint under that window, and tryRingSelfMove
  // above is the bounded fallback if they are gated. Stop only an inward
  // path when too close; an overshoot correction may already be moving in.
  if(!ringLatched(target,d,hold)){
   const now=nowMs();
   if(now-numOf(S.ringRecoveryFixAt||0)>3000){
    S.ringRecoveryFixAt=now;S.ringRecoveryFixes=(numOf(S.ringRecoveryFixes)||0)+1;
    if(d<hold&&mover.running?.()===true){try{mover.stop?.();}catch(e){S.error=errStr(e);}}
    beginRingRecovery();
    S.reason=d<hold?'ring_recovery_requested_too_close':'ring_recovery_requested_too_far';return;
   }
   S.reason=d<hold?'too_close_waiting_recovery':'too_far_waiting_recovery';return;
  }
  stopOwnPath();S.reason='stand_still_latched_cast';return;
 }
 if(ownPath&&(ownPath.mover!==mover||ownPath.target!==target))stopOwnPath();
 // A new target invalidates both the stall sample and the wall detour.
 if(stall.target!==target){stall.target=target;stall.bestDistance=null;stall.at=0;S.stallRetries=0;S.stallAngle=0;}
 const hp=role?.property?.get?.('hp');
 if(isArr(hp)&&numOf(hp[1])>0)S.hpPct=numOf(hp[0])*100/numOf(hp[1]);
 const farRing=hasIn(FAR_KINDS,strRaw(scope?.effectiveKind??scope?.kind))&&!farStandoffOff();
 const tol=farRing?C.farTolerance:C.tolerance;
 // Far rings hold only inside the shared cast band [309.5,317], not the
 // wider 25 drift window: holding at 300 or 320 without a cast froze the
 // keeper fallback when the pacing module was off.
 const holdOk=farRing?farOnCastBand(d,hold):absNum(d-hold)<=tol;
 // Abigail 2026-12-26: low HP never blocks the one move out to the ring
 // (and never waits to heal); fall through to the radial waypoint, then
 // stand and cast at the ring whatever the HP.
 if(ringLatched(target,d,hold)||holdOk){
  // Old Hit & Run handoff: stop only the remaining path started by our keeper.
  if(ownPath&&ownPath.mover===mover&&ownPath.target===target){
   if(isFn(mover.stop)){mover.stop();S.arrivalStops++;}
   ownPath=null;S.ownMovePending=false;
  }
  // Arrival is progress: a wall detour kept for the previous approach must not
  // bend the next one.
  S.stallRetries=0;S.stallAngle=0;stall.bestDistance=null;stall.at=0;
  S.reason='holding_far_latched_cast';return;
 }
 const tooClose=farRing?d<hold-C.settleEps:d+tol<hold;
 if(tooClose&&mover.running?.()===true){try{mover.stop?.();}catch(e){S.error=errStr(e);}}
 if(nowMs()-S.lastMoveAt<C.minMoveMs&&!tooClose){S.reason='moving_or_throttled';return;}
 // Detect a frozen native path before trusting it. Without this the keeper
 // returns 'moving_or_throttled' forever while the actor stands still, and so
 // does every other module that checks running().
 let stalled=false;
 if(mover.running?.()===true){
  const now=nowMs();
  if(!stall.at){stall.at=now;stall.x=a.x;stall.y=a.y;}
  else if(now-stall.at>=C.stallMs){
   if(hypotNum(a.x-stall.x,a.y-stall.y)<C.stallEpsilon){
    try{mover.stop?.();}catch(e){S.error=errStr(e);}
    S.stallStops=(numOf(S.stallStops)||0)+1;
    S.stallRetries=(numOf(S.stallRetries)||0)+1;
    // A path that dies twice at the same spot is usually blocked by geometry,
    // not by a stale state: alternate a 30-degree detour around the obstacle
    // until the distance actually improves.
    if(S.stallRetries>=2)S.stallAngle=(S.stallRetries%2?1:-1)*C.stallDetourRad;
    S.stallLast={at:now,moved:0,distance:S.distance,hold,retries:S.stallRetries,angleDeg:degOf(S.stallAngle||0)};
    ownPath=null;S.ownMovePending=false;stall.at=0;stall.x=null;stall.y=null;
    stalled=true;S.reason='stalled_native_move_stopped';
   }else{stall.at=now;stall.x=a.x;stall.y=a.y;}
  }
 }else{stall.at=0;stall.x=null;stall.y=null;}
 if(!stalled&&mover.running?.()===true){S.reason='moving_or_throttled';return;}
 // d<1 (boss standing on the actor) used to return 'overlapping_positions'
 // forever on ordinary maps: native range is invalid at d~0, so nobody cast
 // and nobody moved. Fall through to the radial waypoint below with an axis
 // fallback direction, same escape the far-ring paths already use.
 // A detour is only useful while it is still helping: once the distance
 // improves by 5 units, drop back to the plain radial waypoint.
 if(stall.bestDistance==null||d<stall.bestDistance-5){
  stall.bestDistance=d;
  if(S.stallRetries>0){S.stallRetries=0;S.stallAngle=0;}
 }
 const goal=hold,angle=numOf(S.stallAngle)||0;
 let ux,uy;
 if(d>1e-6){ux=(a.x-b.x)/d;uy=(a.y-b.y)/d;}
 else{const fb=axisFb(S.moves);ux=fb[0];uy=fb[1];}
 const [rx,ry]=rotXY(ux,uy,angle);
 const x=b.x+rx*goal,y=b.y+ry*goal;
 if(!isFiniteNum(x)||!isFiniteNum(y)){S.reason='invalid_waypoint';return;}
 const lane=W.KVPV?.core?.scene?.combat;
 if(lane?.forceClaim&&lane.forceClaim('09-range-keeper310',65,'movement')!==true){S.reason='movement_lane_wait';return;}
 S.lastWaypoint={x,y,at:nowMs(),from:{x:a.x,y:a.y},why:'ring_goal'};try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'09-range-keeper310',reason:'ring_goal',result:'moveTo'});}catch(_){}
 try{mover.moveTo(x,y);}finally{lane?.withdraw?.('09-range-keeper310','movement');}
 ownPath={mover,target};S.ownMovePending=true;S.lastMoveAt=nowMs();S.moves++;S.reason=(scope?.effectiveKind??scope?.kind)==='EXPEDITION'?'moving_to_expedition_cast_distance':'moving_to_310';
 }catch(e){S.error=errStr(e);S.reason='error';releaseHook();stopOwnPath();
  S.errorStreak=(numOf(S.errorStreak)||0)+1;
  S.errorRetryAt=nowMs()+minNum(30000,1000*2**minNum(S.errorStreak-1,5));}
}
__esmLocal6=tick;

/* ---- [9] status / stop / start / statusLite ---- */
function status(){const scope=__getKVPV3()?.status?.();const far=hasIn(FAR_KINDS,strRaw(scope?.effectiveKind??scope?.kind));return {...S,actor,goal:far?farGoal(scope.effectiveKind??scope.kind,C.farDistance):(isFiniteNum(S.holdDistance)?S.holdDistance:C.distance),tolerance:far&&!farStandoffOff()?C.farTolerance:C.tolerance,timer:S.timer!==null,liveScope:scope?.kind??'UNKNOWN',liveInside:scope?.inside===true,liveMap:scope?.current??null,scopeSampleAgeMs:S.lastScopeAt?nowMs()-S.lastScopeAt:null,distanceAt:S.distanceAt||null,distanceAgeMs:S.distanceAt?nowMs()-S.distanceAt:null,lastRingLog:S.lastRingLog||null,blockedApproaches,blockedByReason:{...blockedByReason},ringRecoveryPasses,ringRecoveryHolds,moveGuard:!!hook,stallMs:C.stallMs,stallAngleDeg:degOf(numOf(S.stallAngle)||0),resyncTapActive:S.resyncTap===true,resyncTouchedAgeMs:S.resyncTouchedAt?nowMs()-S.resyncTouchedAt:null,ringLatch:{latched:S.ringLatchTarget!=null,map:S.ringLatchMap,goal:S.ringLatchGoal,at:S.ringLatchAt||null,holds:S.ringLatchHolds,latchIn:C.latchIn,latchOut:C.latchOut},moveDiag:{waypoint:S.lastWaypoint,offBandMs:S.offBandSince?nowMs()-S.offBandSince:0,ringSelfMoves:S.ringSelfMoves,moverState:S.moverState??null,pos:S.lastPos,movedSinceWaypoint:S.movedSinceWaypoint,waypointDistance:S.waypointDistance,moverRunning:S.moverRunning,blockedApproaches,stallStops:S.stallStops}};}
__esmLocal7=status;

function stop(){releaseHook();stopOwnPath();endResyncTap();S.resyncTouchedAt=0;S.enabled=false;if(S.timer!==null){clearTimer(S.timer);S.timer=null;}S.reason='stopped';return status();}
__esmLocal8=stop;

// Arm the poll timer even before the actor reads back; tick() pauses on
// waiting_actor and self-resumes instead of staying dead until reload.
function start(){S.enabled=true;if(!owned())S.reason='waiting_actor';if(S.timer===null&&hasTimer()){S.timer=setTimer(tick,C.pollMs);}return status();}
__esmLocal9=start;

function statusLite(){return {enabled:S.enabled,reason:S.reason,scope:S.scope,
 distance:S.distance,timer:S.timer!==null,blockedApproaches,error:S.error};}
/* ---- [10] KVPV_RANGE_KEEP310 ---- */
W.KVPV_RANGE_KEEP310=freezeObj({tick,start,stop,status,statusLite});
start();
})),""))();

}
export {getKVPV_RANGE_KEEP310} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_RANGE_KEEP310(){return globalThis.KVPV_RANGE_KEEP310;},
});