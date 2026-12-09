/* ===== KVPV SRC =====
 * Giữ nhân vật ở vòng 310. KVPV_RANGE_KEEP310.
 * Hook mover.moveTo. Đích gần hơn 310 trong lúc đã đứng trong dung sai thì chặn. Đã ở trong vòng mà mover còn chạy vào thì stop và bước ra 310.
 * Mục tiêu 310, dung sai 2, poll 250 ms, mỗi lệnh di chuyển cách nhau ít nhất 800 ms.
 * Map tinh thể 2992 scene 35 và đoạn kết tháp cận chiến không bị chặn cả loạt. TH300 SCAN khi bắt đầu vẫn được phép stop keeper. Vị trí trong tháp lúc scan thuộc TH300.
 * Không gọi claim(). Không giả tầm skill.
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: hook mover.moveTo để giữ player ở vòng 310 (map thường lẫn far-ring),
 *   nhường đường cho ring recovery, orbit và event.
 * Never: không gọi claim(), không giả tầm skill, không override input tay hay
 *   moveTo của ring recovery.
 * Watch: C={distance:310,tolerance:2,pollMs:250,minMoveMs:800,stallMs:1200,
 *   stallEpsilon:0.5,stallDetourRad:PI/6}; S.ownMovePending;
 *   ringRecoveryPasses/ringRecoveryHolds/blockedApproaches;
 *   S.stallStops/stallRetries/stallAngle/stallLast.
 * Debug: KVPV_RANGE_KEEP310.status() -> reason, goal, distance, ownMovePending,
 *   ringRecoveryPasses, moveGuard, stallStops, stallLast.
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
/* Keep the selected PvE target at the native 310 ring on regular maps and verified scopes. */
(__captureESMFunction((__esmLocal0=(()=>{
'use strict';
const W=window,actor=String(W.__KVPV_OWN_ACTOR_ID||''),prev=__getKVPV5();
prev?.stop?.();
const C={distance:310,tolerance:2,pollMs:250,minMoveMs:800,stallMs:1200,stallEpsilon:0.5,stallDetourRad:Math.PI/6};
const S={enabled:false,timer:null,lastMoveAt:0,moves:0,distance:null,scope:'OUTSIDE',reason:'off',error:'',lastScopeAt:0,hpPct:null,retreats:0,ownMovePending:false,arrivalStops:0,stallStops:0,stallRetries:0,stallAngle:0,stallLast:null};
const FAR_KINDS=new Set(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN']);
const owned=__captureESMFunction((__esmLocal1=(()=>actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");
const pos=__captureESMFunction((__esmLocal2=(o=>{const p=o?.property?.get?.('position');return Number.isFinite(Number(p?.x))&&Number.isFinite(Number(p?.y))?{x:Number(p.x),y:Number(p.y)}:null;})),"pos");
function crystalMap(){const id=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);return id===2992&&Number(W._ft?._po?.ins?.getCfgById?.(id)?.[7])===35&&Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0])===id;}
function keeperScope(scope){
 if(scope?.inside===true)return ['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN','EXPEDITION','ALL_BOSS'].includes(scope.kind);
 if(crystalMap())return false;
 const live=Number(W._C?._Mn?._Cn?.currentID),entry=Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
 return scope?.kind==='OUTSIDE'&&W._Ba?._$a?.SceneUtil?.isCommonScene===true&&
  Number.isSafeInteger(live)&&live>0&&live===entry&&W._Ba?._$a?._yo?.ins?.isInMission!==true;
}
function targetEligible(scope,target){
 if(!target||target.isValid===false)return false;
 const hp=target.property?.get?.('hp');
 if(Array.isArray(hp)&&Number(hp[0])<=0)return false;
 if(scope?.kind==='EXPEDITION')return __getKVPV3()?.expeditionFinalBoss?.(target)===true;
 if(Number(target.property?.get?.('type'))!==1)return false;
 return scope?.inside===true?__getKVPV3()?.eligible?.(target)===true:keeperScope(scope);
}
function farStandStill(scope){
 return ['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN'].includes(scope?.kind)&&
   W.KVPV_MOVE_ATTACK?.standStill?.()===true;
}
function holdDistance(scope,target,currentDistance){
 // The opt-in Holy Relic proc tag borrows the keeper for one short approach.
 // It uses the same bounded goal as the combat engine's 310 gate and is cleared
 // by the first real cast, after which this function returns to the normal goal.
 const tagged=Number(W.KVPV_COMBO_POLICY?.holyProcTagGoal?.(currentDistance));
 if(Number.isFinite(tagged)&&tagged>0)return tagged;
 // Far-ring goal has one source (00-far-scope): 310, or 240 in the melee
 // trial. Resolve it directly; the toggle is only needed as a standalone
 // fallback when this keeper runs without the shared API.
 if(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN'].includes(scope?.kind))
  return Number(W.KVPV_FAR_STANDOFF?.goalFor?.()??(W.__KVPV_FAR_STANDOFF_OFF===true?240:310));
 if(scope?.kind!=='EXPEDITION')return C.distance;
 const distance=Number(__getKVPV3()?.expeditionCastDistance?.(target));
 return Number.isFinite(distance)&&distance>0?distance:null;
}
function stopOwnPath(){if(!ownPath)return;try{if(ownPath.mover.running?.()===true)ownPath.mover.stop?.();}catch(e){S.error=String(e?.message??e);}ownPath=null;S.ownMovePending=false;}
// Intercept only native auto-approach toward the selected PvE target at the 310 ring.
// Preserve manual input and recovery movement; never fake movement or skill reach.
let hook=null,blockedApproaches=0,ownPath=null,ringRecoveryPasses=0,ringRecoveryHolds=0;
// Movement stall detector. Every module in the bundle gates a new waypoint on
// mover.running()!==true, so one native path left "running" on a blocked
// waypoint freezes the actor for good (same failure 08 documents for its
// centre tap). Geometry is the only trustworthy signal: sample the position
// while a path runs, and if it does not move for C.stallMs, drop the path so
// the same tick can issue a fresh waypoint.
const stall={at:0,x:null,y:null,retries:0,bestDistance:null,target:null};
function releaseHook(){if(!hook)return;const h=hook;hook=null;if(h.m.moveTo!==h.fn)return;
 try{if(h.own)Object.defineProperty(h.m,'moveTo',h.own);else delete h.m.moveTo;}catch(_){}
}
__esmLocal3=releaseHook;

function guardApproach(mover,role,target){
 if(hook?.m===mover)return;
 releaseHook();
 const own=Object.getOwnPropertyDescriptor(mover,'moveTo'),native=mover.moveTo;
 if(typeof native!=='function'||own?.configurable===false||(Object.isExtensible(mover)===false&&!own))return;
 const fn=__captureESMFunction((__esmLocal5=(function(x,y,...rest){
  // A held WASD key claims the movement lane and sets this flag for the
  // synchronous native moveTo call; it is cleared immediately afterwards.
  if(W.__KVPV_MANUAL_MOVE_ACTIVE===true)return native.apply(this,[x,y,...rest]);
  const scope=__getKVPV3()?.status?.(),a=pos(role),b=pos(target);
  const boss=role?.getComponent?.(W._d?._Yct?._Het)?.target;
  const rec=__getKVPV4()?.status?.(false);
  const safe=S.enabled&&owned()&&keeperScope(scope)&&
   boss===target&&targetEligible(scope,target)&&
   __getKVPV1()?.manual!==true&&!__getKVPV2()?.hold?.()&&
   W._Ba?._rJ?._O$?.ins?.isDead!==true&&
   !(rec?.running===true&&rec.phase!=='FIGHT')&&
   a&&b&&Number.isFinite(Number(x))&&Number.isFinite(Number(y));
  // A bounded radial correction is the one inward moveTo allowed on all three
  // far rings. Let it through this guard unchanged; TH300 still blocks every
  // other native chase with ST.ownMove/lease checks.
  const centreTap=W.KVPV_MOVE_ATTACK?.centerTap?.();
  if(safe&&farStandStill(scope)&&centreTap&&
     Math.hypot(Number(x)-centreTap.x,Number(y)-centreTap.y)<=0.001){
   ringRecoveryPasses++;return native.apply(this,[x,y,...rest]);
  }
  if(safe&&farStandStill(scope)&&W.KVPV_MOVE_ATTACK?.ringRecovery?.()===true){
   // Ring recovery is a single radial waypoint, not a blanket pass for native
   // chase. On Linh Lung / Phù Văn the loose target gate let a late native
   // approach ride this window and pull the actor back to the boss centre.
   const recGoal=holdDistance(scope,target),dWay=Math.hypot(Number(x)-b.x,Number(y)-b.y);
   if(Number.isFinite(recGoal)&&Math.abs(dWay-recGoal)<=0.001){
    ringRecoveryPasses++;return native.apply(this,[x,y,...rest]);
   }
   blockedApproaches++;S.reason='ring_recovery_waypoint_only';return;
  }
  if(safe&&farStandStill(scope)&&
     W.KVPV_MOVE_ATTACK?.ringRecovery?.()!==true){
   blockedApproaches++;S.reason='stand_still_scope';return;
  }
  if(safe){const d=Math.hypot(a.x-b.x,a.y-b.y),hold=holdDistance(scope,target,d),next=Math.hypot(Number(x)-b.x,Number(y)-b.y);
   // Orbit-owned waypoints are a deliberate standoff path; never block them.
   if(W.KVPV_MOVE_ATTACK?.owning?.()===true)return native.apply(this,[x,y,...rest]);
   if(hold!=null&&Math.abs(d-hold)<=C.tolerance&&next<hold-C.tolerance){blockedApproaches++;S.reason='blocked_native_approach_for_close_skill';return;}
  }
  return native.apply(this,[x,y,...rest]);
 })),"fn");
 try{Object.defineProperty(fn,'__KVPV_HOOK_OWNER',{value:'KVPV_RANGE_KEEP310'});Object.defineProperty(mover,'moveTo',{configurable:true,writable:true,enumerable:own?.enumerable??false,value:fn});hook={m:mover,own,fn};}catch(_){}
}
__esmLocal4=guardApproach;

function tick(){
 if(!S.enabled||!owned()){releaseHook();stopOwnPath();return;}
 try{
 const scope=__getKVPV3()?.status?.(),kind=scope?.kind;
 S.scope=kind||'OUTSIDE';S.lastScopeAt=Date.now();
 if(!keeperScope(scope)){releaseHook();stopOwnPath();S.reason=crystalMap()?'crystal_no_standoff':'outside_scope';return;}
 if(W._Ba?._rJ?._O$?.ins?.isDead===true||__getKVPV1()?.manual===true||__getKVPV2()?.hold?.()||__getKVPV0()?.priority?.()===true||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='yield_priority';releaseHook();stopOwnPath();return;}
 const recovery=__getKVPV4()?.status?.(false);
 if(recovery?.running===true&&recovery.phase!=='FIGHT'){S.reason='yield_recovery';releaseHook();stopOwnPath();return;}
 const role=W._C?._Ba?.instance?.getRole?.(Number(actor)),types=W._d?._Yct;
 const mover=role?.getComponent?.(types?._zet),combat=role?.getComponent?.(types?._Het);
 let target=combat?.target;
 if(scope?.kind==='EXPEDITION'&&!targetEligible(scope,target)&&typeof combat?.setTarget==='function'){
  const boss=__getKVPV3()?.expeditionFinalTarget?.();
  if(boss&&boss!==target){combat.setTarget(boss);target=combat.target||boss;}
 }
 // A revived/shifted Thiên Quan actor can be parked far from the live Boss
 // with no native target: selectTar(1,-1) only finds monsters inside the
 // mover radius, so reacquire keeps firing while range keeper waits here.
 // Select the configured Boss explicitly from the native role list, the same
 // native setTarget path already used for EXPEDITION. No RPC, no lane steal.
 // Target reacquire. Every far-ring controller gates on targetEligible(), and
 // nothing re-selected the Boss once the native target was lost: 09 yields to
 // TH300, TH300's stall watchdog bails out when there is no live target, and
 // selectTar(1,-1) only sees monsters inside the mover radius. The actor then
 // stands still with "waiting_native_target_or_mover" forever - the freeze the
 // user reported as "chua target duoc boss nen bi do".
 // The old block was Thien Quan only, required mission===true, and returned an
 // empty candidate list whenever expectedOcc was 0, so it could not recover at
 // all in those states (and never on Linh Lung / Phu Van). Bounded to one
 // attempt per second; native target/cooldown/range stay authoritative.
 if(scope?.inside===true&&FAR_KINDS.has(String(scope?.kind))&&!targetEligible(scope,target)&&
    typeof combat?.setTarget==='function'){
  const now=Date.now();
  if(now-Number(S.lastRetargetAt||0)>=1000){
   S.lastRetargetAt=now;
   const occ=Number(scope?.expectedOcc);
   const roles=Object.values(W._C?._Ba?.instance?.getRoles?.()||{});
   const alive=roles.filter(function(r){return r&&r.property&&Number(r.property.get('type'))===1&&r.isDead!==true;});
   const a=pos(role);
   const pick=function(list){
    let best=null,bd=Infinity;
    for(const r of list){const p=pos(r);if(!a||!p)continue;const dd=Math.hypot(a.x-p.x,a.y-p.y);if(dd<bd){bd=dd;best=r;}}
    return best||list[0]||null;
   };
   // Prefer the occ the stage config advertises; fall back to the nearest live
   // type-1 entity, because a Thiên Quan wave can hand off to a boss whose occ
   // the config never advertised.
   const byOcc=occ>0?alive.filter(function(r){return Number(r.property.get('occ'))===occ;}):[];
   const boss=pick(byOcc)||pick(alive);
   if(boss&&boss!==target){combat.setTarget(boss);target=combat.target||boss;S.retargets=(Number(S.retargets)||0)+1;}
   else if(!boss&&typeof W._Ba?._rJ?._O$?.ins?.selectTar==='function'){
    W._Ba._rJ._O$.ins.selectTar(1,-1);target=combat.target||target;
    S.reacquireMisses=(Number(S.reacquireMisses)||0)+1;
   }else if(!boss)S.reacquireMisses=(Number(S.reacquireMisses)||0)+1;
  }
 }
 if(!mover||typeof mover.moveTo!=='function'||!targetEligible(scope,target)){S.reason='waiting_native_target_or_mover';releaseHook();stopOwnPath();return;}
 const a=pos(role),b=pos(target);
 if(!a||!b){S.reason='waiting_positions';releaseHook();stopOwnPath();return;}
 const d=Math.hypot(a.x-b.x,a.y-b.y);S.distance=Math.round(d*100)/100;
 const hold=holdDistance(scope,target,d);
 if(hold==null){S.reason='waiting_expedition_cast_distance';releaseHook();stopOwnPath();return;}
 S.holdDistance=hold;
 // Lease movement to the active orbit so it can circle the ring while casting;
 // the keeper then stops issuing its own waypoints instead of fighting it.
 // A lease already held by the range controller keeps its own radius.
 if(W.KVPV_MOVE_ATTACK?.status?.()?.owner!==true)W.KVPV_MOVE_ATTACK?.owner?.(true,hold);
 if(W.KVPV_MOVE_ATTACK?.orbitActive?.()===true){releaseHook();stopOwnPath();S.reason='move_attack_orbit_owner';return;}
 guardApproach(mover,role,target);
 if(farStandStill(scope)){
  // Ring recovery is owned by 08-range-evidence. Withdrawing here cancelled
  // its radial waypoint every 250ms, so the actor stayed parked at 316.x with
  // fastCasts=0. Keep the path alive and only stop our own stale keeper path.
  if(W.KVPV_MOVE_ATTACK?.ringRecovery?.()===true){
   if(ownPath){ownPath=null;S.ownMovePending=false;}
   ringRecoveryHolds++;S.reason='ring_recovery_owner';return;
  }
  stopOwnPath();S.reason='stand_still_scope';return;
 }
 if(ownPath&&(ownPath.mover!==mover||ownPath.target!==target))stopOwnPath();
 // A new target invalidates both the stall sample and the wall detour.
 if(stall.target!==target){stall.target=target;stall.bestDistance=null;stall.at=0;S.stallRetries=0;S.stallAngle=0;}
 const hp=role?.property?.get?.('hp');
 if(Array.isArray(hp)&&Number(hp[1])>0)S.hpPct=Number(hp[0])*100/Number(hp[1]);
 if(Math.abs(d-hold)<=C.tolerance){
  // Old Hit & Run handoff: stop only the remaining path started by our keeper.
  if(ownPath&&ownPath.mover===mover&&ownPath.target===target){
   if(typeof mover.stop==='function'){mover.stop();S.arrivalStops++;}
   ownPath=null;S.ownMovePending=false;
  }
  // Arrival is progress: a wall detour kept for the previous approach must not
  // bend the next one.
  S.stallRetries=0;S.stallAngle=0;stall.bestDistance=null;stall.at=0;
  S.reason='holding_far';return;
 }
 if(d+C.tolerance<hold&&mover.running?.()===true){try{mover.stop?.();}catch(e){S.error=String(e?.message??e);}}
 if(Date.now()-S.lastMoveAt<C.minMoveMs&&!(d+C.tolerance<hold)){S.reason='moving_or_throttled';return;}
 // Detect a frozen native path before trusting it. Without this the keeper
 // returns 'moving_or_throttled' forever while the actor stands still, and so
 // does every other module that checks running().
 let stalled=false;
 if(mover.running?.()===true){
  const now=Date.now();
  if(!stall.at){stall.at=now;stall.x=a.x;stall.y=a.y;}
  else if(now-stall.at>=C.stallMs){
   if(Math.hypot(a.x-stall.x,a.y-stall.y)<C.stallEpsilon){
    try{mover.stop?.();}catch(e){S.error=String(e?.message??e);}
    S.stallStops=(Number(S.stallStops)||0)+1;
    S.stallRetries=(Number(S.stallRetries)||0)+1;
    // A path that dies twice at the same spot is usually blocked by geometry,
    // not by a stale state: alternate a 30-degree detour around the obstacle
    // until the distance actually improves.
    if(S.stallRetries>=2)S.stallAngle=(S.stallRetries%2?1:-1)*C.stallDetourRad;
    S.stallLast={at:now,moved:0,distance:S.distance,hold,retries:S.stallRetries,angleDeg:Math.round((S.stallAngle||0)*180/Math.PI)};
    ownPath=null;S.ownMovePending=false;stall.at=0;stall.x=null;stall.y=null;
    stalled=true;S.reason='stalled_native_move_stopped';
   }else{stall.at=now;stall.x=a.x;stall.y=a.y;}
  }
 }else{stall.at=0;stall.x=null;stall.y=null;}
 if(!stalled&&mover.running?.()===true){S.reason='moving_or_throttled';return;}
 if(d<1){S.reason='overlapping_positions';return;}
 // A detour is only useful while it is still helping: once the distance
 // improves by 5 units, drop back to the plain radial waypoint.
 if(stall.bestDistance==null||d<stall.bestDistance-5){
  stall.bestDistance=d;
  if(S.stallRetries>0){S.stallRetries=0;S.stallAngle=0;}
 }
 const goal=hold,angle=Number(S.stallAngle)||0,ux=(a.x-b.x)/d,uy=(a.y-b.y)/d;
 const ca=Math.cos(angle),sa=Math.sin(angle);
 const x=b.x+(ux*ca-uy*sa)*goal,y=b.y+(ux*sa+uy*ca)*goal;
 if(!Number.isFinite(x)||!Number.isFinite(y)){S.reason='invalid_waypoint';return;}
 mover.moveTo(x,y);ownPath={mover,target};S.ownMovePending=true;S.lastMoveAt=Date.now();S.moves++;S.reason=scope?.kind==='EXPEDITION'?'moving_to_expedition_cast_distance':'moving_to_310';
 }catch(e){S.error=String(e?.message??e);S.reason='error';releaseHook();stopOwnPath();}
}
__esmLocal6=tick;

function status(){const scope=__getKVPV3()?.status?.();return {...S,actor,goal:Number.isFinite(S.holdDistance)?S.holdDistance:C.distance,tolerance:C.tolerance,timer:S.timer!==null,liveScope:scope?.kind??'UNKNOWN',liveInside:scope?.inside===true,liveMap:scope?.current??null,scopeSampleAgeMs:S.lastScopeAt?Date.now()-S.lastScopeAt:null,blockedApproaches,ringRecoveryPasses,ringRecoveryHolds,moveGuard:!!hook,stallMs:C.stallMs,stallAngleDeg:Math.round((Number(S.stallAngle)||0)*180/Math.PI)};}
__esmLocal7=status;

function stop(){releaseHook();stopOwnPath();S.enabled=false;if(S.timer!==null){(__getKVPV6()?.timers??W).clearInterval?.(S.timer);S.timer=null;}S.reason='stopped';return status();}
__esmLocal8=stop;

function start(){if(!owned()){S.reason='waiting_actor';return status();}S.enabled=true;if(S.timer===null&&typeof W.setInterval==='function'){S.timer=(__getKVPV6()?.timers??W).setInterval(tick,C.pollMs);}return status();}
__esmLocal9=start;

W.KVPV_RANGE_KEEP310=Object.freeze({tick,start,stop,status});
start();
})),""))();

}
export {getKVPV_RANGE_KEEP310} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_RANGE_KEEP310(){return globalThis.KVPV_RANGE_KEEP310;},
});