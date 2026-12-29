/* ===== KVPV SRC =====
 * Giữ nhịp hỏi skill để không hỏi dồn đến mức ngắt kết nối.
 * Nhịp dựa trên các phát đánh trúng đã quan sát xong, không dựa trên số lần gửi.
 * Người chơi PvE dùng sàn hỏi chung `KVPV_ASK_GAP_MS`, mặc định 10 ms (profile thử nghiệm) — nhanh hơn bản 100 ms nhưng vẫn chậm hơn bản 8 ms từng gây disconnect. Có thể đổi trong console (`window.KVPV_ASK_GAP_MS=2000` để chậm hơn, hoặc `=8` để về bản nhanh cũ). File nhịp này không bỏ qua hồi của Linh Thú, Phúc Oa, Phi Phong, Ngự Thú.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo: hằng số, th policy, MOVE_ATTACK
 *   2. Tuyệt Học policy: thParams / thAllow / thRecord / thConfigure / KVPV_TH_POLICY
 *   3. MOVE_ATTACK state: center tap, ring recovery, maLite
 *   4. Vòng xa 310: FAR_RING_GOAL/MIN/MAX, farGoal, farMin/Max
 *   5. Phạm vi + cổng: maFarScope, maAllow, maGate, maContext
 *   6. Chọn điểm đứng: sector, farArc, dodgePressure, maSpotTarget
 *   7. Vòng quay: orbitTick, maStartOrbit, maStopOrbit, maConfigure
 *   8. Ghi nhận + chẩn đoán: maHold, maCast, maDiagnosis, maStatus
 *   9. API công khai: KVPV_MOVE_ATTACK + KVPV_SKILL_PACING
 *   10. api công khai
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: nhịp hỏi skill dựa trên hit ĐÃ QUAN SÁT, cửa sổ Tuyệt Học và moveTo
 *   orbit/spot có giới hạn cho far-ring.
 * Never: không đếm số lần gửi thành bằng chứng hit; không sửa cooldown/range/
 *   target; nhịp của mình không được chậm hơn native cooldown. File này CÓ 1
 *   timer riêng (khác với hầu hết module policy ở đầu manifest).
 * Watch: KVPV_ASK_GAP_MS mặc định 10; steps/ceiling; bộ đếm th; orbit và
 *   spots.map; centerTapUntil/ringRecoveryUntil là cửa sổ ngắn, tự hết hạn.
 * Debug: KVPV_SKILL_PACING.create().status() -> paceMs, askGapMs, pendingSamples;
 *   KVPV_MOVE_ATTACK.status() -> diagnosis, reason, ringRecovery, centerTap.
 * Trap: beginRingRecovery() tự kết thúc centerTap — đừng bật cả hai cùng lúc.
 */

export function call_KVPV_SKILL_PACING_create(...args){const target=globalThis["KVPV_SKILL_PACING"];const fn=globalThis["KVPV_SKILL_PACING"]?.["create"];if(typeof fn!=='function')throw Error("KVPV_SKILL_PACING.create is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
function __captureESMMethod(receiver,key,kind){
  let owner=receiver;
  while(owner!==null&&(typeof owner==="object"||typeof owner==="function")&&!Object.prototype.hasOwnProperty.call(owner,key))owner=Object.getPrototypeOf(owner);
  if(owner===null)return undefined;
  const descriptor=Object.getOwnPropertyDescriptor(owner,key);
  return kind==="get"?descriptor.get:kind==="set"?descriptor.set:descriptor.value;
}
let __esmLocal0;
let __esmLocal1;
let __esmLocal2;
let __esmLocal3;
let __esmLocal4;
let __esmLocal4b;
let __esmLocal5;
export {__esmLocal0 as local_anonymous_8_1_0};
export {__esmLocal1 as local_create_1};
export {__esmLocal2 as local_context_2};
export {__esmLocal3 as local_observe_3};
export {__esmLocal4 as local_pace_4};
export {__esmLocal5 as local_status_5};
/* ---- [1] Khởi tạo: hằng số, th policy, MOVE_ATTACK ---- */
export function initialize(){





/* Bounded pacing based on completed direct-hit observations, not send counts. */

if(window.KVPV_ASK_GAP_MS===undefined)window.KVPV_ASK_GAP_MS=10; // hot-reload must not reset governor/console override
// Far-ring ask floor. The 80 ms A/B (47/s -> 8/s, damage flat at ~30B/s) is
// kept in the history but the user ordered 10 ms on 2026-12-13, so every map
// now shares the same 10 ms floor. Native cooldown/animation/server still
// decide the real hit rate; this only removes the extra gate we added.
if(window.KVPV_FAR_ASK_GAP_MS===undefined)window.KVPV_FAR_ASK_GAP_MS=10;
// While the desktop TQ profile waits outside a far-ring map, use the target's
// own native cast radius instead of one guessed distance. Ordinary mobs differ
// wildly (occ 110012 is 100, bosses are 200+), so a fixed 190 parked some
// targets outside isValidRange() forever. The constants remain only as the
// upper ceiling / fallback; KVPV_TQ_OUTSIDE_BAND(target) is the single source
// consumed by the 08/09 movement guards and 12-basic-outside.
if(!Number.isFinite(Number(window.KVPV_TQ_OUTSIDE_RANGE_GOAL)))window.KVPV_TQ_OUTSIDE_RANGE_GOAL=190; // console tuning survives hot-reload
if(!Number.isFinite(Number(window.KVPV_TQ_OUTSIDE_RANGE_MAX)))window.KVPV_TQ_OUTSIDE_RANGE_MAX=320; // console tuning survives hot-reload
if(!Number.isFinite(Number(window.KVPV_TQ_OUTSIDE_MELEE_MIN)))window.KVPV_TQ_OUTSIDE_MELEE_MIN=120; // console tuning survives hot-reload
window.KVPV_TQ_OUTSIDE_BAND=(target)=>{
  const fallbackGoal=Number(window.KVPV_TQ_OUTSIDE_RANGE_GOAL??190);
  const fallbackMin=Number(window.KVPV_TQ_OUTSIDE_MELEE_MIN??120);
  const max=Number(window.KVPV_TQ_OUTSIDE_RANGE_MAX??320);
  const occ=Number(target?.property?.get?.('occ'));
  let radius=NaN;
  try{const cfg=window._UH?.ins?.getCfgById?.(occ);radius=Number(cfg?.[3]);}catch(_){}
  // Native testDistance uses this exact radius. Stay just inside it, never
  // beyond the old 190 ceiling, and keep a real floor for tiny-radius mobs.
  const goal=Number.isFinite(radius)&&radius>0
    ?Math.min(fallbackGoal,Math.max(50,radius-12)):fallbackGoal;
  const min=Math.min(fallbackMin,Math.max(40,goal-25));
  return {goal,min,max};
};
const FAR_RING_SCOPES=Object.freeze(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN']);
// All three far-ring scopes stand still and keep casting; the 310 back-off
// still applies if a controller drags the actor inside the ring.
let stillScopes=[...FAR_RING_SCOPES];

// Cross-map "basic first, Tuyet Hoc rarely" policy. Both a minimum basic
// streak and a wall-clock gap must pass before an active skill is offered.
// It never edits cooldown or forces a cast; it only withholds TH from pools.
// basicStreak 0 means "no basic required between two ults": the package sets it
// when the user wants the ult to fill every slot it can and the basic to be
// pure filler (2026-12-09). 1 keeps the old behaviour and stays the default.
const prevTh=(()=>{try{return window.KVPV_TH_POLICY?.status?.();}catch(_){return null;}})();
const th={enabled:prevTh?prevTh.enabled!==false:true,
  minGapMs:Number.isSafeInteger(prevTh?.baseMinGapMs)?prevTh.baseMinGapMs:10,
  basicStreak:Number.isSafeInteger(prevTh?.baseBasicStreak)?prevTh.baseBasicStreak:1,
  lastThAt:Number(prevTh?.lastThAt)||0,basicSinceTh:Number(prevTh?.basicSinceTh)||0,
  thCasts:Number(prevTh?.thCasts)||0,skippedTh:Number(prevTh?.skippedTh)||0};
// Experimental 10ms/1-basic gate on every map. Native cooldown/animation/server
// still decide whether the skill can actually be cast.
const thTower={minGapMs:Number.isSafeInteger(prevTh?.tower?.minGapMs)?prevTh.tower.minGapMs:10,
  basicStreak:Number.isSafeInteger(prevTh?.tower?.basicStreak)?prevTh.tower.basicStreak:1};
const FAST_TH_SCOPES=FAR_RING_SCOPES; // same three scopes, one list to keep in sync
/* ---- [2] Tuyệt Học policy: thParams / thAllow / thRecord / thConfigure / KVPV_TH_POLICY ---- */
function thParams(){return FAST_TH_SCOPES.includes(window.KVPV_FAR_SCOPE?.status?.()?.kind)&&th.enabled?thTower:th;}
function thAllow(now=Date.now()){
  if(!th.enabled)return true;
  const p=thParams();
  return now-th.lastThAt>=p.minGapMs&&th.basicSinceTh>=p.basicStreak;
}
function thRecord(id,now=Date.now()){
  const active=window.KVPV_SKILL_CATALOG?.isActive?.(id)===true;
  if(active){th.lastThAt=now;th.basicSinceTh=0;th.thCasts = Math.min(th.thCasts + 1, 1e9);}
  else th.basicSinceTh = Math.min(th.basicSinceTh + 1, 1e9);
  // Both production callers ignore the return; full thStatus() probed
  // FAR_SCOPE twice per cast. Lite counters only.
  return {thCasts:th.thCasts,basicSinceTh:th.basicSinceTh,lastThAt:th.lastThAt};
}
function thConfigure(config={}){
  if(!config||typeof config!=='object'||Array.isArray(config))throw Error('TH config must be an object');
  if(config.enabled!==undefined&&typeof config.enabled!=='boolean')throw Error('TH enabled must be boolean');
  if(config.minGapMs!==undefined&&(!Number.isSafeInteger(config.minGapMs)||config.minGapMs<0||config.minGapMs>600000))
    throw Error('TH minGapMs must be 0..600000');
  if(config.basicStreak!==undefined&&(!Number.isSafeInteger(config.basicStreak)||config.basicStreak<0||config.basicStreak>200))
    throw Error('TH basicStreak must be 0..200');
  let nextTower=null;
  if(config.tower!==undefined){
    if(!config.tower||typeof config.tower!=='object'||Array.isArray(config.tower))throw Error('TH tower config must be an object');
    nextTower={};
    for(const [key,min,max] of [['minGapMs',0,600000],['basicStreak',0,200]]){
      if(config.tower[key]===undefined)continue;
      const value=Number(config.tower[key]);
      if(!Number.isSafeInteger(value)||value<min||value>max)throw Error('TH tower.'+key+' must be an integer '+min+'..'+max);
      nextTower[key]=value;
    }
  }
  if(config.enabled!==undefined)th.enabled=config.enabled;
  if(config.minGapMs!==undefined)th.minGapMs=config.minGapMs;
  if(config.basicStreak!==undefined)th.basicStreak=config.basicStreak;
  if(nextTower)Object.assign(thTower,nextTower);
  return thStatus();
}
function thStatus(){
  const p=thParams();
  return {enabled:th.enabled,minGapMs:p.minGapMs,basicStreak:p.basicStreak,
    baseMinGapMs:th.minGapMs,baseBasicStreak:th.basicStreak,tower:{...thTower},
    basicSinceTh:th.basicSinceTh,lastThAt:th.lastThAt,thCasts:th.thCasts,skippedTh:th.skippedTh,
    allowed:thAllow(),note:'Both minimum basics since last TH and wall-clock gap must pass; native readiness still required.'};
}
window.KVPV_TH_POLICY=Object.freeze({allow:thAllow,record:thRecord,configure:thConfigure,status:thStatus,
  skip(){th.skippedTh = Math.min(th.skippedTh + 1, 1e9);return {skippedTh:th.skippedTh};}});

// Active "move while attacking". Native combat() does not check the mover; the
// real blockers were our own stop-before-cast, gap-retreat and the animation
// tween. Keep a bounded native moveTo path alive around the boss while the
// basic-first sweep fires. Only native moveTo/speed are used; no RPC/cooldown/
// range/target/animation value is changed. This is a client path, server still
// decides which attacks land.
/* ---- [3] MOVE_ATTACK state: center tap, ring recovery, maLite ---- */
const ma={enabled:(()=>{try{return window.KVPV_MOVE_ATTACK?.enabled?.()!==false;}catch(_){return true;}})(),goal:310,tolerance:24,intervalMs:200,arcDeg:12,holds:0,castsWhileMoving:0,selfLease:true,tqStandStill:true};
// Bounded radial recovery to the exact 310 far ring. Only the range controller may set
// this; it never grants orbit/back-arc movement.
let ringRecoveryUntil=0;
let centerTapUntil=0,centerTapPoint=null,centerTapOwner='';
// One shared whitelist slot, tagged by owner: with all modules enabled, 08's
// centre probe and 09's resync/exit both use it. Without an owner tag,
// beginRingRecovery()/endCenterTap() from one module stripped the other's
// whitelist mid-path and froze the actor near the boss (Abigail 2026-12-27).
// Owner-less callers keep the original behaviour for backward compatibility.
const sameTapOwner=owner=>!owner||!centerTapOwner||owner===centerTapOwner;
// Leaving the core ends the tap window immediately. Otherwise the movement
// guards keep whitelisting the old core waypoint and a late native chase can
// pull the actor back in after the radial exit has already been issued.
function maEndCenterTap(owner){if(!sameTapOwner(owner))return null;centerTapUntil=0;centerTapPoint=null;centerTapOwner='';return null;}
function maBeginRingRecovery(owner){if(sameTapOwner(owner))maEndCenterTap();ringRecoveryUntil=Date.now()+1500;}
function maRingRecovery(){return Date.now()<ringRecoveryUntil;}
function maBeginCenterTap(point,ms=8,owner=''){
  const x=Number(point?.x),y=Number(point?.y);
  centerTapPoint=Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;
  // A few-ms recoil must not be silently stretched back to 200ms here.
  centerTapUntil=centerTapPoint?Date.now()+Math.max(4,Number(ms)||8):0;
  centerTapOwner=centerTapUntil>0?owner:'';
  return centerTapPoint;
}
function maCenterTap(owner){return sameTapOwner(owner)&&Date.now()<centerTapUntil?centerTapPoint:null;}
const orbit={timer:null,moves:0,totalMoves:0,skipped:0,lastAt:0,lastPoint:null,reason:'waiting_game',dir:1,
  owner:false,ownerAt:0,ownerReason:'no_lease',owning:false,
  ticks:0,lastTickAt:0,errors:0,lastError:'',startedAt:0,castTimes:[],
  dwellSector:-1,dwellAt:0,spotHolds:0,farScope:'',
  stillPoint:null,stillSamples:0,selfLeases:0,pvpGuard:'',announced:false,stillScope:'',ringWaitSince:0,ringWaitRecoveries:0,ringLatchKey:'',ringLatchGoal:null,ringLatchHolds:0,
  skips:{disabled:0,halted:0,hidden:0,user_ui:0,manual:0,event_priority:0,tq_transit_hold:0,no_lease:0,no_context:0,invalid_point:0,move_error:0,still_scope:0}};
// Cast-rate window: answers "how fast is it actually going" without the user
// having to diff two snapshots by hand.
const MA_RATE_WINDOW_MS=10000;
function maLite(){return {enabled:ma.enabled,reason:orbit.reason,active:orbit.timer!=null};}
function maSkip(key,reason=key){orbit.skipped = Math.min(orbit.skipped + 1, 1e9);if(orbit.skips[key]!=null)orbit.skips[key] = Math.min(orbit.skips[key] + 1, 1e9);orbit.reason=reason;return maLite();}
// The orbit only drives movement while the range controller leases it. Without
// a fresh lease another controller (native HitRun / Tru Tien chase / dungeon
// finish approach) owns movement and the orbit must stay completely passive.
const MA_LEASE_MS=1500;
// Zero-setup fallback. Several maps have no controller that ever leases
// movement (no range keeper, no basic-310 hook), which used to leave the orbit
// permanently passive there. The orbit now leases itself once the character has
// stood still inside the ring band for a few samples and no PvP module owns the
// fight. A real controller lease always wins, and releasing with owner(false)
// re-arms the grace period so the two cannot ping-pong.
const MA_SELF_LEASE_STILL_SAMPLES=4;
const MA_SELF_LEASE_GRACE_MS=2500;
// Only take over when the character already stands roughly on the ring. If the
// real cast band of some exotic map were far away, walking to the default goal
// would fight the client's own range check, so staying passive is safer.
const MA_SELF_LEASE_BAND=40;
const MA_PVP_KEYS=Object.freeze([]); // PvP modules removed from source
// stand nearer than the far ring, no matter which controller holds the lease or
// what the spatial map would prefer.
// Far-ring standing point: exactly 310 on all three scopes (Abigail
// 2026-12-16). Map-ordinary 310 movement is untouched. The settle epsilon
// is only arrival noise around the 310 waypoint, never a standing band.
/* ---- [4] Vòng xa 310: FAR_RING_GOAL/MIN/MAX, farGoal, farMin/Max ---- */
const FAR_RING_GOAL=310;
const FAR_RING_MIN=310;
const FAR_RING_MAX=310;
const FAR_SETTLE_EPSILON=0.5;
// Cast acceptance band above the 310 waypoint: [goal-0.5, goal+7]. Shared
// with 00-far-scope/KVPV_FAR_STANDOFF.castBand and 08 tqCastBand; a latched
// distance outside it can neither cast nor hold.
const FAR_CAST_BAND=7;
// Temporary melee/dodge trial on the same three scopes. Kept next to the ring
// constants so every movement decision can switch with one console command.
const FAR_MELEE_GOAL=240;
const FAR_MELEE_MIN=220;
const FAR_MELEE_MAX=260;
// Every far-ring scope has one fixed standoff point: 310. The waypoint
// epsilon absorbs Math.hypot float noise; FAR_SETTLE_EPSILON is the small
// arrival deadband that prevents native-path jitter around that point.
const TQ_GOAL_EPSILON=0.001;
// Scopes that want a stationary fight. All three far-ring Bosses belong here:
// 310 is the ordered standing point, so circling cannot buy any more
// damage, while every step costs a real risk. Walking the ring is a chord,
// not an arc: a 45-degree sector jump at radius 310 passes 310*cos(22.5)=282
// units from the Boss, i.e. inside the ring, which the far-ring back-off then
// pushes straight back out. That ping-pong is what looks like "di chuyển lộn
// xộn", and it drags the character into Boss range on high floors where one hit
// kills. Standing on the ring keeps the same damage and the smallest exposure.
// These scopes keep the far-ring standoff, they only drop the orbit.
function farStandoffOff(){return (window.KVPV_FAR_STANDOFF?.off??(window.__KVPV_FAR_STANDOFF_OFF===true))===true;}
// Single goal source is KVPV_FAR_STANDOFF (00-far-scope). The literals stay
// only as standalone fallbacks when pacing runs without that module.
function farGoal(far){
  return Number(window.KVPV_FAR_STANDOFF?.goalFor?.(far)??
    (farStandoffOff()?FAR_MELEE_GOAL:FAR_RING_GOAL));
}
function farMin(){return Number(window.KVPV_FAR_STANDOFF?.min??(farStandoffOff()?FAR_MELEE_MIN:FAR_RING_MIN));}
function farMax(){return Number(window.KVPV_FAR_STANDOFF?.max??(farStandoffOff()?FAR_MELEE_MAX:FAR_RING_MAX));}
function farSettleEpsilon(){const n=Number(window.KVPV_FAR_STANDOFF?.settleEpsilon);return Number.isFinite(n)&&n>=0&&n<=2?n:FAR_SETTLE_EPSILON;}
function farCastBand(){const n=Number(window.KVPV_FAR_STANDOFF?.castBand);return Number.isFinite(n)&&n>=0&&n<=20?n:FAR_CAST_BAND;}
// One cast-band predicate for all three far rings: goal 310, [309.5, 317].
function farOnBand(distance,far){
  if(!far||farStandoffOff())return false;
  const d=Number(distance),goal=farGoal(far);
  return Number.isFinite(d)&&d>=goal-farSettleEpsilon()&&d<=goal+farCastBand();
}
// Move-once latch (Abigail 2026-12-26): arrive within 10 of goal -> stand
// and cast; re-move only on large drift (<goal-25 or >goal+15) or a new
// target/map key. No 0.5-epsilon nhich qua lai. The latch only holds inside
// the shared cast band; outside it the bounded radial correction owns the move.
function farOffGoal(distance,far,key){
 if(!far||farStandoffOff())return false;
 const d=Number(distance),goal=farGoal(far);
 if(!Number.isFinite(d))return false;
 if(Math.abs(d-goal)<=10){orbit.ringLatchKey=key||orbit.ringLatchKey;orbit.ringLatchGoal=goal;}
 const castLo=goal-farSettleEpsilon(),castHi=goal+farCastBand();
 if(key&&orbit.ringLatchKey===key&&orbit.ringLatchGoal===goal&&d>=goal-25&&d<=goal+15&&d>=castLo&&d<=castHi){orbit.ringLatchHolds=Math.min(orbit.ringLatchHolds+1,1e9);return false;}
 if(!farOnBand(d,far))return true;
 return Math.abs(d-goal)>10;
}
/* ---- [5] Phạm vi + cổng: maFarScope, maAllow, maGate, maContext ---- */
function maFarScope(scope=window.KVPV_FAR_SCOPE?.status?.()){
  const kind=String(scope?.effectiveKind??scope?.kind??'');
  return FAR_RING_SCOPES.includes(kind)?kind:'';
}
function maStillScope(scope=window.KVPV_FAR_SCOPE?.status?.()){
  // One stable far-ring state for every module: a bossless TQ wave
  // (stageBossMatches=false) must NOT suspend standStill, otherwise 08 chases
  // wave mobs to ~80 while 09/09-modes pull back to 310 (Abigail 2026-12-27
  // "bat tat ca module nen no vay"). Only the melee opt-in suspends it.
  if(farStandoffOff())return '';
  const kind=String(scope?.effectiveKind??scope?.kind??'');
  return stillScopes.includes(kind)?kind:'';
}
// All three far-ring scopes are deliberately immobile now: no orbit, no
// back-arc sweep and no duplicate back-off waypoint. The range controller may
// issue one bounded radial move back to the fixed goal; once there nothing
// walks. All three far-ring maps stay at 310.
function maStandStillScope(scope){return ma.tqStandStill===true&&maStillScope(scope)!=='';}
function maOwned(){return orbit.owner===true&&Date.now()-orbit.ownerAt<=MA_LEASE_MS;}
function maOwner(ok,goal){
  orbit.owner=ok!==false;
  orbit.ownerAt=Date.now();
  orbit.ownerReason=orbit.owner?'leased_to_range_controller':'native_movement_owner';
  const g=Number(goal);
  if(orbit.owner&&Number.isFinite(g)&&g>0&&g<=2000){
    const far=maFarScope();
    orbit.farScope=far;
    ma.goal=far?farGoal(far):g;
  }
  return maStatus();
}
function maAllow(distance,goal=ma.goal,scope){
  if(!ma.enabled||!maOwned())return false;
  const d=Number(distance),g=Number(goal),tol=Number(ma.tolerance);
  // A standing far-ring lease accepts only its fixed point: 310 on all three
  // (within the shared arrival epsilon). Only the melee opt-in restores the
  // normal move-attack tolerance band. `scope` lets the orbit tick pass its
  // one snapshot instead of re-probing FAR_SCOPE up to three times here.
  if(maStandStillScope(scope))return Math.abs(d-g)<=farSettleEpsilon();
  if(!(Number.isFinite(d)&&Number.isFinite(g)&&d>0&&Math.abs(d-g)<=tol))return false;
  const far=maFarScope(scope);
  if(far&&!farStandoffOff()&&Math.abs(d-farGoal(far))>farSettleEpsilon())return false;
  return true;
}
// PvP arenas keep their own footwork (dodge, chase, weak-player targeting).
// Naming the owner here keeps the self-lease from ever fighting them.
function maPvpActive(){
  for(const key of MA_PVP_KEYS){
    let st=null;
    // A PvP module that is still booting can throw from its own status(). That
    // must never reach the orbit tick, or the whole orbit dies with a JS error.
    try{st=window[key]?.status?.()??null;}catch(_){continue;}
    if(!st||st.enabled!==true)continue;
    if(st.inside===true||st.active===true||st.eventActive===true)return key;
  }
  return '';
}
function maSelfLease(ctx,now,distance){
  if(ma.selfLease!==true)return false;
  const pvp=maPvpActive();
  orbit.pvpGuard=pvp;
  if(pvp)return false;
  if(now-orbit.ownerAt<MA_SELF_LEASE_GRACE_MS)return false;
  if(!(distance>0&&Math.abs(distance-ma.goal)<=ma.tolerance+MA_SELF_LEASE_BAND))return false;
  const last=orbit.stillPoint;
  if(!last||Math.hypot(ctx.a.x-last.x,ctx.a.y-last.y)>1.5){
    orbit.stillPoint={x:ctx.a.x,y:ctx.a.y};
    orbit.stillSamples=1;
    return false;
  }
  orbit.stillSamples = Math.min(orbit.stillSamples + 1, 1e9);
  if(orbit.stillSamples<MA_SELF_LEASE_STILL_SAMPLES)return false;
  maOwner(true,ma.goal);
  orbit.ownerReason='self_leased_idle';
  orbit.selfLeases = Math.min(orbit.selfLeases + 1, 1e9);
  return maOwned();
}
function maGate(){
  if(!ma.enabled)return 'disabled';
  if(window.__KVPV_UNIVERSAL_HALTED===true)return 'halted';
  if(window.document?.hidden===true)return 'hidden';
  // While the desktop TQ profile waits in a common map, the 09-modes guard owns
  // one bounded step into native range. The smart-spot mover used to self-lease
  // here and walk back to goal 310, ping-ponging the actor between 190 and 309
  // with isValidRange() still false. Release the lease and stay passive.
  const scope=window.KVPV_FAR_SCOPE?.status?.();
  if((scope?.effectiveKind??scope?.kind)==='OUTSIDE'&&scope?.inside!==true&&!scope?.physical&&
     (window.KVPV_TQ_AUTO_CONTROL?.statusLite?.()??window.KVPV_TQ_AUTO_CONTROL?.status?.())?.requested===true&&
     !(window.KVPV?.core?.scene?.statusLite?.()??window.KVPV?.core?.scene?.status?.())?.owner){
    if(maOwned())maOwner(false);
    spots.holding=false;
    return 'tq_transit_hold';
  }
  return null;
}
function maContext(){
  const id=String(window.__KVPV_OWN_ACTOR_ID??'');
  if(!id||id!==String(window._Ba?._rJ?._O$?.ins?.actorId??''))return null;
  if(window._Ba?._rJ?._O$?.ins?.isDead===true)return null;
  const role=window._C?._Ba?.instance?.getRole?.(Number(id)),key=window._d?._Yct??{};
  const combat=role?.getComponent?.(key._Het),mover=role?.getComponent?.(key._zet),target=combat?.target;
  const type=Number(target?.property?.get?.('type'));
  if((type!==0&&type!==1)||typeof mover?.moveTo!=='function')return null;
  const tp=target.property;
  const hp=tp.get('hp');
  if(Array.isArray(hp)&&Number(hp[0])<=0)return null;
  const pa=role?.property?.get?.('position'),pb=tp.get('position');
  const a={x:Number(pa?.x),y:Number(pa?.y)},b={x:Number(pb?.x),y:Number(pb?.y)};
  if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||!Number.isFinite(b.x)||!Number.isFinite(b.y))return null;
  const scene=String(window._Ba?._$a?._yo?.ins?.intoSce?.[0]??'');
  const tid=String(tp?.get?.('id')??target?.id??'');
  const occ=String(tp.get?.('occ')??'');
  return {mover,combat,target,a,b,key:`${scene}/${occ}/${tid||'unknown'}`};
}

// ---------------------------------------------------------------------------
// Spatial damage map ("stand where the damage is").
// The only trustworthy per-cast signal is the server damage broadcast
// (Trts -> 1012), so the orbit measures expected damage per second of dwell
// time in each 45-degree sector around the Boss. A sector that misses more
// often simply accumulates less damage for the same dwell, so the score folds
// power and accuracy into one number without ever touching cooldown or RPC.
/* ---- [6] Chọn điểm đứng: sector, farArc, dodgePressure, maSpotTarget ---- */
const SPOT_SECTORS=8;
// Far-ring "back arc": sweep only the 180 degrees opposite the Boss face.
// Every waypoint is generated on the 310 ring, so the path never cuts across
// the Boss front or inside the cast band.
const farArc={center:null,dir:1};
// Movement is a reaction to server-confirmed dodges, never the default.
// Flag 8 in Trts/1012 is the client "dodge" label; a cast with no damage is
// not enough by itself, so both rates use the same rolling window.
const DODGE_WINDOW_MS=12000,DODGE_MIN_CASTS=6,DODGE_ON_PCT=25,DODGE_OFF_PCT=10;
const dodgePressure={casts:[],dodges:[],active:false};
const smart={enabled:true,minDwellMs:2500,holdMs:12000,exploreMs:6000,maxContexts:12,fineFarRing:true};
// On entering a far-ring map, drive to the 180-degree arc behind the boss once
// instead of waiting for a server-confirmed dodge. All waypoints stay on the
// 310 ring and the existing native gates still decide every cast.
const farArcOnEntry={enabled:true,ms:6000,key:'',at:0,reachedKey:'',yieldOnReach:true};
// Linh Lung / Phù Văn only last ~30s: walking to the rear arc wastes the
// window. They deploy at the ring with the full skill package on scan one.
const NO_ENTRY_ARC_SCOPES=Object.freeze(['LINH'+'_LUNG','PHU'+'_VAN']);
function farArcEntryEnabled(kind=maFarScope()){return !farStandoffOff()&&farArcOnEntry.enabled&&!NO_ENTRY_ARC_SCOPES.includes(kind);}
function smartScanEnabled(kind=maFarScope()){return !farStandoffOff()&&smart.enabled&&!NO_ENTRY_ARC_SCOPES.includes(kind);}
const spots={map:new Map(),key:'',bucketKey:'',sectorCount:SPOT_SECTORS,sector:-1,best:-1,target:-1,mode:'scan',holding:false,
  bestSince:0,exploreUntil:0,lastCastSector:-1,lastCastAt:0};
function maSpotBucket(key,count=SPOT_SECTORS){
  const bucketKey=key+'@'+count;
  spots.bucketKey=bucketKey;spots.sectorCount=count;
  let bucket=spots.map.get(bucketKey);
  if(!bucket){
    bucket={sectors:Array.from({length:count},()=>({dwellMs:0,damage:0,hits:0,casts:0,lastAt:0})),since:Date.now()};
    spots.map.set(bucketKey,bucket);
    while(spots.map.size>smart.maxContexts)spots.map.delete(spots.map.keys().next().value);
  }
  return bucket;
}
function maSectorOf(ctx,count=SPOT_SECTORS){
  const step=(Math.PI*2)/count;
  const idx=Math.floor((Math.atan2(ctx.a.y-ctx.b.y,ctx.a.x-ctx.b.x)+Math.PI)/step);
  return Number.isFinite(idx)?((idx%count)+count)%count:-1;
}
function maSectorPoint(ctx,sector,goal,count=SPOT_SECTORS){
  const step=(Math.PI*2)/count,angle=-Math.PI+(sector+0.5)*step;
  return {x:ctx.b.x+Math.cos(angle)*goal,y:ctx.b.y+Math.sin(angle)*goal};
}
function maNormPi(angle){
  let a=Number(angle);
  if(!Number.isFinite(a))return NaN;
  while(a>Math.PI)a-=Math.PI*2;
  while(a<-Math.PI)a+=Math.PI*2;
  return a;
}
function maBossFront(ctx){
  const deg=Number(ctx.target?.property?.get?.('direction')??ctx.combat?._Qrt?.direction);
  return Number.isFinite(deg)?(deg-90)*Math.PI/180:NaN;
}
function maMove(ctx,x,y){
  // Orbit joins the shared movement lane (priority 70: below 08 nudge 80 /
  // recovery 90, above keeper 65; speed boosters arbitrate on 'speed').
  // forceClaim avoids the 250ms settle delay on the far-ring hard standoff
  // while still yielding to a live higher owner, a centre tap, or HitRun.
  const centreTap=maCenterTap();
  const hitrun=centreTap?null:(window.KVPV_HITRUN1?.statusLite?.()??window.KVPV_HITRUN1?.status?.(false));
  if(centreTap||(hitrun?.running===true&&hitrun?.phase!=='FIGHT')){
    orbit.reason='yield_centre_tap_or_hitrun';return false;
  }
  const lane=window.KVPV?.core?.scene?.combat;
  if(lane?.forceClaim&&lane.forceClaim('00-skill-pacing-orbit',70,'movement')!==true){
    orbit.reason='movement_lane_wait';return false;
  }
  try{window.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'00-skill-pacing-orbit',reason:orbit.reason||'orbit',result:'moveTo'});}catch(_){}
  try{ctx.mover.moveTo(x,y);}finally{lane?.withdraw?.('00-skill-pacing-orbit','movement');}
  return true;
}
function maFarArc(ctx,now,entry=false,far=maFarScope()){
  const theta=Math.atan2(ctx.a.y-ctx.b.y,ctx.a.x-ctx.b.x);
  const front=maBossFront(ctx);
  farArc.center=Number.isFinite(front)?maNormPi(front+Math.PI):(farArc.center===null?theta:farArc.center);
  const rel=maNormPi(theta-farArc.center);
  const limit=Math.PI/2-0.12;
  let targetRel;
  // Entry mode aims for the exact middle of the back arc instead of slowly
  // sweeping 12-degree steps and bouncing around the edge.
  if(entry&&Number.isFinite(front)){targetRel=0;}
  else if(Math.abs(rel)>limit){targetRel=Math.sign(rel)*limit;farArc.dir=-Math.sign(rel);}
  else{
    if(rel>=limit-0.06)farArc.dir=-1;
    else if(rel<=-limit+0.06)farArc.dir=1;
    targetRel=rel+farArc.dir*ma.arcDeg*Math.PI/180;
    if(targetRel>limit){targetRel=limit;farArc.dir=-1;}
    if(targetRel<-limit){targetRel=-limit;farArc.dir=1;}
  }
  const angle=farArc.center+targetRel;
  const arcGoal=farGoal(far);const point={x:ctx.b.x+Math.cos(angle)*arcGoal,y:ctx.b.y+Math.sin(angle)*arcGoal};
  const gap=Math.abs(maNormPi(angle-theta));
  spots.key=ctx.key;spots.sector=-1;spots.target=-1;
  if(gap<0.03||!Number.isFinite(point.x)||!Number.isFinite(point.y)){
    spots.holding=true;orbit.reason=entry&&farArcOnEntry.yieldOnReach?'back_arc_yield_to_skills':'back_arc_hold';
    if(entry&&farArcOnEntry.yieldOnReach&&far!=='THIEN'+'_QUAN')farArcOnEntry.reachedKey=ctx.key;
    orbit.lastPoint={x:point.x,y:point.y,distance:arcGoal,at:now};
    return maStatus();
  }
  spots.holding=false;
  try{
    orbit.owning=true;
    if(!maMove(ctx,point.x,point.y))return maSkip('movement_lane','movement_lane_wait');
    orbit.lastPoint={x:point.x,y:point.y,distance:arcGoal,at:now};
    orbit.lastAt=now;orbit.totalMoves = Math.min(orbit.totalMoves + 1, 1e9);orbit.reason='back_arc_sweep';
  }catch(error){orbit.errors = Math.min(orbit.errors + 1, 1e9);orbit.lastError=String(error?.message??error).slice(0,200);return maSkip('move_error');}
  finally{orbit.owning=false;}
  return maStatus();
}
function trimTimes(arr,cut){let drop=0;while(drop<arr.length&&arr[drop]<cut)drop++;if(drop)arr.splice(0,drop);}
function maDodgePressure(now=Date.now()){
  const cut=now-DODGE_WINDOW_MS;
  trimTimes(dodgePressure.casts,cut);
  trimTimes(dodgePressure.dodges,cut);
  const casts=dodgePressure.casts.length,dodges=dodgePressure.dodges.length;
  const ratePct=casts>0?dodges*100/casts:0;
  if(!dodgePressure.active&&casts>=DODGE_MIN_CASTS&&ratePct>=DODGE_ON_PCT)dodgePressure.active=true;
  else if(dodgePressure.active&&(casts<DODGE_MIN_CASTS||ratePct<DODGE_OFF_PCT))dodgePressure.active=false;
  return {casts,dodges,ratePct:Math.round(ratePct*10)/10,active:dodgePressure.active,
    windowMs:DODGE_WINDOW_MS,minCasts:DODGE_MIN_CASTS,onPct:DODGE_ON_PCT,offPct:DODGE_OFF_PCT};
}
function pushCapped(arr,now=Date.now()){
  arr.push(now);
  if(arr.length>4000)arr.splice(0,arr.length-4000);
}
function maRecordCast(){pushCapped(dodgePressure.casts);return maDodgePressure();}
function maRecordDodge(){pushCapped(dodgePressure.dodges);return maDodgePressure();}
function maSectorScore(entry){
  const dwell=Number(entry?.dwellMs)||0;
  return dwell>0?(Number(entry?.damage)||0)/(dwell/1000):0;
}
function maBestSector(bucket){
  let best=-1,bestScore=-1,qualified=0;
  for(let i=0;i<bucket.sectors.length;i++){
    const entry=bucket.sectors[i];
    if((Number(entry.dwellMs)||0)<smart.minDwellMs)continue;
    qualified++;
    const score=maSectorScore(entry);
    if(score>bestScore){bestScore=score;best=i;}
  }
  return qualified>=2?best:-1;
}
function maLeastSampled(bucket){
  let pick=0,least=Infinity;
  for(let i=0;i<bucket.sectors.length;i++){
    const dwell=Number(bucket.sectors[i].dwellMs)||0;
    if(dwell<least){least=dwell;pick=i;}
  }
  return pick;
}
// Advances the scan/exploit state machine and returns the sector to stand in.
function maSpotTarget(ctx,bucket,sector,distance,now){
  const entry=bucket.sectors[sector];
  if(entry&&orbit.dwellSector===sector&&orbit.dwellAt&&now>orbit.dwellAt)
    entry.dwellMs = Math.min(entry.dwellMs + Math.max(0, Math.min(600, now - orbit.dwellAt)), 1e12);
  orbit.dwellSector=sector;orbit.dwellAt=now;
  const best=maBestSector(bucket);
  spots.best=best;
  if(!smartScanEnabled())return {sector:-1,best:-1,mode:'off'};
  if(spots.mode==='best'){
    if(!spots.bestSince)spots.bestSince=now;
    if(best<0||now-spots.bestSince>=smart.holdMs){
      // Re-sample the ring so a changed Boss or map cannot lock us onto a spot
      // that used to be good.
      spots.mode='scan';spots.bestSince=0;spots.exploreUntil=now+smart.exploreMs;
    }
  }
  if(spots.mode==='scan'&&best>=0&&now>=spots.exploreUntil){spots.mode='best';spots.bestSince=now;}
  if(spots.mode==='best'&&best>=0)return {sector:best,best,mode:'best'};
  // Scan: finish sampling the current sector before walking to the next one, so
  // the dwell sample is comparable instead of a drive-by.
  const current=bucket.sectors[sector];
  const target=current&&(Number(current.dwellMs)||0)<smart.minDwellMs?sector:maLeastSampled(bucket);
  return {sector:target,best,mode:'scan'};
}

/* ---- [7] Vòng quay: orbitTick, maStartOrbit, maStopOrbit, maConfigure ---- */
function orbitTick(forTimer=false){
  try{window.KVPV_BOT_MANAGER?.heartbeat?.('00-skill-pacing.js');
    window.KVPV_BOT_MANAGER?.healthSweep?.();}catch(_){}
  // Never let one bad frame kill the timer silently: count it and keep going.
  orbit.ticks = Math.min(orbit.ticks + 1, 1e9);orbit.lastTickAt=Date.now();
  try{
    return orbitTickUnsafe(forTimer);
  }catch(error){
    orbit.errors = Math.min(orbit.errors + 1, 1e9);orbit.lastError=String(error?.message??error).slice(0,200);orbit.reason='tick_error';
    return forTimer?maLite():maStatus();
  }
}
function orbitTickUnsafe(forTimer=false){
  const gate=maGate();
  if(gate)return maSkip(gate);
  const ctx=maContext();
  if(!ctx)return maSkip('no_context','waiting_actor_or_target');
  const now=Date.now();
  const distance=Math.hypot(ctx.a.x-ctx.b.x,ctx.a.y-ctx.b.y);
  // One scope snapshot per tick: status() probes every map source, and the
  // physical map cannot change inside a synchronous orbit tick.
  const scope=window.KVPV_FAR_SCOPE?.status?.();
  const far=maFarScope(scope);
  orbit.farScope=far;
  if(maStandStillScope(scope)){
    spots.holding=false;orbit.stillScope=maStillScope(scope);
    // Circular-wait self-heal (Abigail live 2026-12-16: Thien Quan actor stood
    // still close to the boss with the module ON). The keeper/08 arm the
    // ring-recovery window expecting this orbit (or 08) to issue the radial
    // waypoint, but this tick used to skip whenever the window was armed --
    // and 08 re-arms it every tick while its own move is gated (HitRun phase,
    // movement claim, cast band), so the window never expired and nobody
    // moved. An armed window only earns a short grace: still off-band after
    // 700 ms means the owner did not move, so fall through to the hard
    // standoff below and issue the exact-goal waypoint here.
    const ringOffBand=farOffGoal(distance,far,ctx.key);
    if(maRingRecovery()&&ringOffBand&&!maCenterTap()){
      if(!orbit.ringWaitSince)orbit.ringWaitSince=now;
      if(now-orbit.ringWaitSince<700)return maSkip('still_scope','ring_recovery');
      orbit.ringWaitRecoveries = Math.min(orbit.ringWaitRecoveries + 1, 1e9);
    }else if(maRingRecovery()){
      orbit.ringWaitSince=0;
      return maSkip('still_scope','ring_recovery');
    }else orbit.ringWaitSince=0;
    // Continuous distance keeping (Abigail 2026-12-16: stand 310 only):
    // any drift beyond the 0.5 arrival epsilon falls through to the hard
    // standoff below, which re-issues the exact 310 waypoint. A deliberate
    // centre tap still owns the inbound leg.
    const offBand=farOffGoal(distance,far,ctx.key);
    if(!offBand||maCenterTap()){
      // Inside a standstill scope far is set and standoff is on, so offBand
      // alone says whether we are off the exact goal; no second epsilon probe.
      if(offBand)return maSkip('still_scope','waiting_ring_recovery');
      if(typeof ctx.mover.stop==='function'&&!maCenterTap()&&window.KVPV?.core?.scene?.combat?.forceClaim?.('00-skill-pacing-orbit',70,'movement')!==false){try{ctx.mover.stop();}catch(_){}}
      return maSkip('still_scope','standing_latched_cast');
    }
  }
  // Hard standoff for the three far-ring Bosses. This must run even for the
  // stationary scopes: the range keeper yields whenever the orbit timer is
  // alive, so if the Boss drags us inside the cast band nobody else backs off
  // and the standing combat stalls forever.
  // One far-ring movement owner (Chii 2026-12-26: orbit centre-tap reverse
  // vs 08 ring 299->302->306->304): 08-range-evidence owns far-ring moves,
  // orbit never issues far waypoints. Ordinary maps: keeper/basic310 own.
  if(far&&!farStandoffOff())return maSkip('still_scope','far_ring_owner_08');
  if(farOffGoal(distance,far,ctx.key)){
    // Move-once (Abigail 2026-12-26 "nhảy liên tục"): one radial waypoint,
    // never reissue every 200ms while that path is still running.
    if(now-orbit.lastAt<3000&&ctx.mover.running?.()===true)return maSkip('still_scope','far_scope_backoff_in_flight');
    if(now-orbit.lastAt<ma.intervalMs)return forTimer?maLite():maStatus(scope);
    spots.holding=false;
    const angle=Math.atan2(ctx.a.y-ctx.b.y,ctx.a.x-ctx.b.x);
    const ringGoal=farGoal(far);
    const bx=ctx.b.x+Math.cos(angle)*ringGoal,by=ctx.b.y+Math.sin(angle)*ringGoal;
    if(Number.isFinite(bx)&&Number.isFinite(by)){
      try{
        orbit.owning=true;
        // Arm the recovery window so the 09-modes/keeper guards whitelist
        // this exact-goal radial waypoint instead of swallowing it as a
        // native chase (the un-armed nudge in 08 died exactly that way).
        maBeginRingRecovery();
        if(!maMove(ctx,bx,by))return maSkip('movement_lane','movement_lane_wait');
        orbit.lastPoint={x:bx,y:by,distance,at:now};orbit.lastAt=now;orbit.totalMoves = Math.min(orbit.totalMoves + 1, 1e9);orbit.ringWaitSince=now;
        orbit.reason='far_scope_backoff';
      }catch(error){orbit.errors = Math.min(orbit.errors + 1, 1e9);orbit.lastError=String(error?.message??error).slice(0,200);return maSkip('move_error');}
      finally{orbit.owning=false;}
      // Timer ticks have no consumer for the full status build (diagnosis,
  // spots, skips copy); sync() callers still get it.
  return forTimer?maLite():maStatus(scope);
    }
  }
  // Standstill scopes never orbit: if the hard standoff above could not
  // issue (invalid point), wait for the range controller, do not fall
  // through into sector/orbit movement.
  if(maStandStillScope(scope))return maSkip('still_scope','waiting_ring_recovery');
  // Far-ring scopes used to freeze completely: a 45-degree sector jump dips
  // inside the ring and ping-pongs with the back-off. Standstill scopes never
  // reach sector sampling; fine sectors remain only for non-standstill use.
  // Move-once (Abigail 2026-12-26 "check xem module nào làm nó nhảy liên
  // tục" + "di chuyển 1 lần ra xa rồi cast"): this orbit was the jumper --
  // 200ms spot-approach/sample, back-arc sweep and arc waypoints on
  // ordinary/bossless maps, fighting keeper310/basic310/native chase.
  // Only the far-ring radial backoff above may move; then stand and cast.
  // Keeper310 (310/310) and basic310 own the one move out. Melee trial
  // (farStandoffOff) keeps its orbit.
  if(!farStandoffOff()){spots.holding=false;orbit.stillScope=maStillScope(scope);
    return maSkip('still_scope','standing_latched_cast');}
  const still=maStillScope(scope);
  orbit.stillScope=still;
  const fine=!!far&&smartScanEnabled(far)&&smart.fineFarRing===true;
  const pressure=maDodgePressure(now);
  if(far&&farArcEntryEnabled(far)&&farArcOnEntry.key!==ctx.key){farArcOnEntry.key=ctx.key;farArcOnEntry.at=now;farArcOnEntry.reachedKey='';}
  const entryArc=far&&farArcEntryEnabled(far)&&farArcOnEntry.ms>0&&farArcOnEntry.key===ctx.key&&now-farArcOnEntry.at<farArcOnEntry.ms;
  const activeFine=fine&&(pressure.active||entryArc);
  // Linh Lung / Phù Văn: once the rear position is reached, stop issuing moveTo
  // and hand combat back to the skill package. Thiên Quan keeps its own rules.
  if(fine&&far&&farArcEntryEnabled(far)&&farArcOnEntry.yieldOnReach&&farArcOnEntry.reachedKey===ctx.key&&far!=='THIEN'+'_QUAN'){
    spots.holding=true;orbit.reason='back_arc_yield_to_skills';return maSkip('back_arc_reached','movement_yielded');
  }
  if(still&&!activeFine){spots.holding=false;return maSkip('still_scope','standing_still');}
  if(now-orbit.lastAt<ma.intervalMs)return forTimer?maLite():maStatus(scope);
  // Tower windows are only 30s. Take the movement lease on the very first
  // scan instead of waiting for the normal ~1s standing-still proof.
  if(entryArc&&!maOwned())maOwner(true,ma.goal);
  // No controller leased movement. Rather than stay passive forever on maps
  // without a range keeper, lease ourselves once we have proved the character
  // is standing still and a real Boss is within reach.
  if(!maOwned()&&!maSelfLease(ctx,now,distance))return maSkip('no_lease','no_movement_lease');
  if(activeFine)return maFarArc(ctx,now,entryArc,far);
  const sector=maSectorOf(ctx,SPOT_SECTORS);
  spots.key=ctx.key;spots.sector=sector;
  const bucket=maSpotBucket(ctx.key,SPOT_SECTORS);
  const decision=!far?maSpotTarget(ctx,bucket,sector,distance,now):{sector:-1,best:-1,mode:'far_ring_arc'};
  spots.target=decision.sector;
  if(far&&!activeFine)spots.holding=false;
  // Smart mode: walk to the best-scoring sector and stand there to attack. The
  // score is server-confirmed damage per second of dwell, so a spot that misses
  // more often scores lower without any accuracy hack.
  if(decision.sector>=0&&maAllow(distance,ma.goal,scope)){
    const point=maSectorPoint(ctx,decision.sector,ma.goal,SPOT_SECTORS);
    const near=Math.hypot(ctx.a.x-point.x,ctx.a.y-point.y)<=Math.max(26,ma.goal*0.09);
    if(near){
      spots.holding=true;orbit.spotHolds = Math.min(orbit.spotHolds + 1, 1e9);
      orbit.lastPoint={x:point.x,y:point.y,distance,at:now};
      orbit.reason=decision.mode==='best'?'holding_best_spot':'spot_sampling';
      // Timer ticks have no consumer for the full status build (diagnosis,
  // spots, skips copy); sync() callers still get it.
  return forTimer?maLite():maStatus(scope);
    }
    spots.holding=false;
    try{
      orbit.owning=true;
      if(!maMove(ctx,point.x,point.y))return maSkip('movement_lane','movement_lane_wait');
      orbit.lastPoint={x:point.x,y:point.y,distance,at:now};orbit.lastAt=now;orbit.totalMoves = Math.min(orbit.totalMoves + 1, 1e9);
      orbit.reason=decision.mode==='best'?'spot_approach_best':'spot_approach_sample';
    }catch(error){orbit.errors = Math.min(orbit.errors + 1, 1e9);orbit.lastError=String(error?.message??error).slice(0,200);return maSkip('move_error');}
    finally{orbit.owning=false;}
    // Timer ticks have no consumer for the full status build (diagnosis,
  // spots, skips copy); sync() callers still get it.
  return forTimer?maLite():maStatus(scope);
  }
  spots.holding=false;
  let angle=Math.atan2(ctx.a.y-ctx.b.y,ctx.a.x-ctx.b.x);
  let reason='orbit_waypoint';
  if(!maAllow(distance,ma.goal,scope)){reason='reanchor';orbit.dir*=-1;orbit.moves=0;}
  else{
    angle+=orbit.dir*ma.arcDeg*Math.PI/180;
    orbit.moves = orbit.moves >= 1e9 ? 0 : orbit.moves + 1;if(orbit.moves%16===0)orbit.dir*=-1;
  }
  const x=ctx.b.x+Math.cos(angle)*ma.goal,y=ctx.b.y+Math.sin(angle)*ma.goal;
  if(!Number.isFinite(x)||!Number.isFinite(y))return maSkip('invalid_point');
  try{
    // Mark this moveTo as orbit-owned so the range controller's movement guard
    // lets it through instead of counting it as foreign steering.
    orbit.owning=true;
    if(!maMove(ctx,x,y))return maSkip('movement_lane','movement_lane_wait');
    orbit.lastPoint={x,y,distance,at:now};orbit.lastAt=now;orbit.reason=reason;
    orbit.totalMoves = Math.min(orbit.totalMoves + 1, 1e9);
  }catch(error){orbit.errors = Math.min(orbit.errors + 1, 1e9);orbit.lastError=String(error?.message??error).slice(0,200);return maSkip('move_error');}
  finally{orbit.owning=false;}
  // Timer ticks have no consumer for the full status build (diagnosis,
  // spots, skips copy); sync() callers still get it.
  return forTimer?maLite():maStatus(scope);
}
function maStartOrbit(){
  if(orbit.timer!=null)return;
  const schedule=window.KVPV_V1?.timers?.setInterval??window.setInterval;
  if(typeof schedule==='function')orbit.timer=schedule(()=>orbitTick(true),ma.intervalMs);
  orbit.lastAt=0;orbit.startedAt=Date.now();orbitTick();
  if(!orbit.announced){
    orbit.announced=true;
    try{
      window.console?.info?.('[KVPV] move-attack bật sẵn, không cần cấu hình',{
        goal:ma.goal,selfLease:ma.selfLease,smart:smart.enabled,smartForScope:smartScanEnabled(),farRing:[...FAR_RING_SCOPES],still:[...stillScopes]});
    }catch(_){}
  }
}
function maStopOrbit(reason='stopped'){
  const clear=window.KVPV_V1?.timers?.clearInterval??window.clearInterval;
  if(orbit.timer!=null&&typeof clear==='function')clear(orbit.timer);
  orbit.timer=null;orbit.reason=reason;
  maEndCenterTap();ringRecoveryUntil=0;
}
function maConfigure(config={}){
  if(!config||typeof config!=='object'||Array.isArray(config))throw Error('Move-attack config must be an object');
  if(config.enabled!==undefined&&typeof config.enabled!=='boolean')throw Error('Move-attack enabled must be boolean');
  if(config.goal!==undefined&&(!Number.isFinite(Number(config.goal))||Number(config.goal)<1||Number(config.goal)>2000))
    throw Error('Move-attack goal must be 1..2000');
  if(config.tolerance!==undefined&&(!Number.isFinite(Number(config.tolerance))||Number(config.tolerance)<0||Number(config.tolerance)>200))
    throw Error('Move-attack tolerance must be 0..200');
  if(config.intervalMs!==undefined&&(!Number.isSafeInteger(config.intervalMs)||config.intervalMs<50||config.intervalMs>2000))
    throw Error('Move-attack intervalMs must be 50..2000');
  if(config.arcDeg!==undefined&&(!Number.isFinite(Number(config.arcDeg))||Number(config.arcDeg)<1||Number(config.arcDeg)>45))
    throw Error('Move-attack arcDeg must be 1..45');
  if(config.selfLease!==undefined&&typeof config.selfLease!=='boolean')
    throw Error('Move-attack selfLease must be boolean');
  if(config.tqStandStill!==undefined&&typeof config.tqStandStill!=='boolean')
    throw Error('Move-attack tqStandStill must be boolean');
  // Validate stillScopes/smart/farArcOnEntry into temps first; a rejected
  // config must not leave move-attack half-reconfigured.
  let nextStill=null;
  if(config.stillScopes!==undefined){
    if(!Array.isArray(config.stillScopes))throw Error('Move-attack stillScopes must be an array');
    nextStill=[];
    for(const raw of config.stillScopes){
      if(typeof raw!=='string')throw Error('Move-attack stillScopes must contain strings');
      const kind=raw.trim().toUpperCase();
      if(!FAR_RING_SCOPES.includes(kind))throw Error('Move-attack stillScopes only accepts '+FAR_RING_SCOPES.join('/'));
      if(!nextStill.includes(kind))nextStill.push(kind);
    }
  }
  let nextSmart=null;
  if(config.smart!==undefined){
    nextSmart={};
    if(typeof config.smart==='boolean')nextSmart.enabled=config.smart;
    else if(config.smart&&typeof config.smart==='object'&&!Array.isArray(config.smart)){
      const s=config.smart;
      if(s.enabled!==undefined){
        if(typeof s.enabled!=='boolean')throw Error('Move-attack smart.enabled must be boolean');
        nextSmart.enabled=s.enabled;
      }
      if(s.fineFarRing!==undefined){
        if(typeof s.fineFarRing!=='boolean')throw Error('Move-attack smart.fineFarRing must be boolean');
        nextSmart.fineFarRing=s.fineFarRing;
      }
      for(const [key,min,max] of [['minDwellMs',500,60000],['holdMs',1000,300000],['exploreMs',0,120000],['maxContexts',1,64]]){
        if(s[key]===undefined)continue;
        const value=Number(s[key]);
        if(!Number.isSafeInteger(value)||value<min||value>max)
          throw Error('Move-attack smart.'+key+' must be an integer '+min+'..'+max);
        nextSmart[key]=value;
      }
    }else throw Error('Move-attack smart must be a boolean or an object');
  }
  let nextArc=null;
  if(config.farArcOnEntry!==undefined){
    nextArc={};
    if(typeof config.farArcOnEntry==='boolean')nextArc.enabled=config.farArcOnEntry;
    else if(config.farArcOnEntry&&typeof config.farArcOnEntry==='object'&&!Array.isArray(config.farArcOnEntry)){
      const e=config.farArcOnEntry;
      if(e.enabled!==undefined&&typeof e.enabled!=='boolean')throw Error('Move-attack farArcOnEntry.enabled must be boolean');
      if(e.ms!==undefined&&(!Number.isSafeInteger(e.ms)||e.ms<0||e.ms>600000))throw Error('Move-attack farArcOnEntry.ms must be 0..600000');
      if(e.yieldOnReach!==undefined&&typeof e.yieldOnReach!=='boolean')throw Error('Move-attack farArcOnEntry.yieldOnReach must be boolean');
      if(e.enabled!==undefined)nextArc.enabled=e.enabled;
      if(e.ms!==undefined)nextArc.ms=e.ms;
      if(e.yieldOnReach!==undefined)nextArc.yieldOnReach=e.yieldOnReach;
    }else throw Error('Move-attack farArcOnEntry must be a boolean or an object');
  }
  if(nextStill)stillScopes=nextStill;
  if(nextSmart){
    if(nextSmart.fineFarRing!==undefined&&smart.fineFarRing!==nextSmart.fineFarRing){
      spots.map.clear();spots.key='';spots.best=-1;spots.target=-1;spots.mode='scan';spots.holding=false;spots.bestSince=0;spots.exploreUntil=0;
    }
    Object.assign(smart,nextSmart);
    if(!smart.enabled){spots.mode='scan';spots.best=-1;spots.target=-1;spots.holding=false;}
  }
  if(nextArc){
    Object.assign(farArcOnEntry,nextArc);
    farArcOnEntry.key='';farArcOnEntry.at=0;farArcOnEntry.reachedKey='';
  }
  if(config.resetSpots===true){spots.map.clear();spots.key='';spots.best=-1;spots.target=-1;spots.mode='scan';spots.holding=false;spots.bestSince=0;spots.exploreUntil=0;}
  const wasActive=ma.enabled&&orbit.timer!=null;
  if(config.enabled!==undefined)ma.enabled=config.enabled;
  if(config.goal!==undefined)ma.goal=Number(config.goal);
  if(config.tolerance!==undefined)ma.tolerance=Number(config.tolerance);
  if(config.intervalMs!==undefined)ma.intervalMs=config.intervalMs;
  if(config.arcDeg!==undefined)ma.arcDeg=Number(config.arcDeg);
  if(config.selfLease!==undefined)ma.selfLease=config.selfLease;
  if(config.tqStandStill!==undefined)ma.tqStandStill=config.tqStandStill;
  orbit.stillPoint=null;orbit.stillSamples=0;
  if(wasActive)maStopOrbit('reconfigured');
  if(ma.enabled)maStartOrbit();else maStopOrbit('disabled');
  return maLite();
}
/* ---- [8] Ghi nhận + chẩn đoán: maHold, maCast, maDiagnosis, maStatus ---- */
function maHold(){ma.holds = Math.min(ma.holds + 1, 1e9);return maLite();}
function maCast(){
  ma.castsWhileMoving = Math.min(ma.castsWhileMoving + 1, 1e9);
  const now=Date.now();
  pushCapped(orbit.castTimes,now);
  trimTimes(orbit.castTimes,now-MA_RATE_WINDOW_MS);
  // Remember which sector the cast happened in so a server damage event can be
  // attributed to the spot the player was actually standing on.
  if(spots.key&&spots.sector>=0){
    spots.lastCastSector=spots.sector;spots.lastCastAt=now;
    const bucket=maSpotBucket(spots.key,spots.sectorCount),entry=bucket.sectors[spots.sector];
    if(entry){entry.casts = Math.min(entry.casts + 1, 1e9);entry.lastAt=now;}
  }
  return maLite();
}
// Called from the server damage broadcast (Trts -> 1012). This is the only
// trustworthy damage number, so the spot map is built from it.
function maRecordDamage(amount){
  const value=Number(amount);
  if(!smart.enabled||!Number.isFinite(value)||value<=0||!spots.key)return maLite();
  const now=Date.now();
  const sector=now-spots.lastCastAt<=2000&&spots.lastCastSector>=0?spots.lastCastSector:spots.sector;
  if(sector<0)return maLite();
  const bucket=maSpotBucket(spots.key,spots.sectorCount),entry=bucket.sectors[sector];
  if(entry){entry.damage = Math.min(entry.damage + Math.min(value, 1e12), 1e15);entry.hits = Math.min(entry.hits + 1, 1e9);entry.lastAt=now;}
  return maLite();
}
function maSpotsStatus(far=maFarScope()){
  const bucket=spots.bucketKey?spots.map.get(spots.bucketKey):null;
  const sectors=bucket?bucket.sectors.map((entry,index)=>({
    sector:index,dwellMs:Math.round(entry.dwellMs),damage:Math.round(entry.damage),
    hits:entry.hits,casts:entry.casts,
    dps:Math.round(maSectorScore(entry)*100)/100,
    hitRatePct:entry.casts>0?Math.round(entry.hits*1000/entry.casts)/10:null})):[];
  const arcEntry=farArcEntryEnabled(far);
  return {enabled:smart.enabled,enabledForScope:smartScanEnabled(far),key:spots.key,mode:spots.mode,target:spots.target,best:spots.best,
    sector:spots.sector,sectorCount:spots.sectorCount,fineFarRing:smart.fineFarRing,
    holding:spots.holding,holds:orbit.spotHolds,
    // Far-ring maps never sample sectors (a sector chord dips inside the ring),
    // so `mode` keeps its last value there and this flag tells the truth.
    farRingArc:far!==''&&smart.fineFarRing,farArcOnEntry:{enabled:farArcOnEntry.enabled,enabledForScope:arcEntry,ms:farArcOnEntry.ms,yieldOnReach:farArcOnEntry.yieldOnReach,reached:farArcOnEntry.reachedKey!=='',active:arcEntry&&farArcOnEntry.ms>0&&farArcOnEntry.key!==''&&Date.now()-farArcOnEntry.at<farArcOnEntry.ms},
    heldMs:spots.bestSince?Math.min(Math.max(0,Date.now()-spots.bestSince),86400000):0,minDwellMs:smart.minDwellMs,
    holdMs:smart.holdMs,exploreMs:smart.exploreMs,sectors,
    note:'Normal maps score 8 sectors of 45 degrees by server-confirmed damage. Far-ring maps stand still at exactly 310; any arc waypoint is generated on that same 310 ring.'};
}
function maCastRate(){
  const now=Date.now(),cut=now-MA_RATE_WINDOW_MS;
  trimTimes(orbit.castTimes,cut);
  const span=Math.min(MA_RATE_WINDOW_MS,Math.max(1,now-(orbit.startedAt||now)));
  return Math.round(orbit.castTimes.length/(span/1000)*10)/10;
}
// One Vietnamese sentence per orbit reason, so `status().diagnosis` never has to
// be decoded from raw English keys. This is what the console/status reader sees.
const MA_DIAGNOSIS_TEXT=Object.freeze({
  disabled:'move-attack đang tắt',
  halted:'bị cờ halt toàn cục chặn',
  hidden:'tab đang ẩn nên tạm dừng',
  user_ui:'bạn đang mở UI nên tạm nhường',
  manual:'chế độ vào map thủ công đang bật',
  event_priority:'sự kiện ưu tiên cao hơn đang giữ lượt',
  tq_transit_hold:'đang chờ vào Thiên Quan, nhường di chuyển cho guard',
  no_context:'chưa thấy boss hoặc nhân vật chưa sẵn sàng',
  holding_best_spot:'đang đứng đúng ô damage cao nhất, không di chuyển',
  spot_sampling:'đang đo damage từng hướng',
  spot_approach_best:'đang đi tới ô damage cao nhất',
  spot_approach_sample:'đang đi tới ô cần lấy mẫu',
  far_scope_backoff:'đang về đúng vòng 310 cho boss hệ xa',
  still_scope:'chế độ đứng yên tại vòng 310 — không di chuyển',
  standing_still:'đứng yên tại vòng 310 và xả đòn liên tục',
  orbit_waypoint:'đang đi vòng quanh boss',
  reanchor:'đang chỉnh lại về đúng vành',
  waiting_game:'chờ vào game',
  reconfigured:'vừa đổi cấu hình',
  stopped:'đã dừng'
});
function maDiagnosis(){
  if(!ma.enabled)return MA_DIAGNOSIS_TEXT.disabled;
  const reason=orbit.reason;
  if(reason==='no_movement_lease')
    return ma.selfLease===true?'chưa giữ lượt di chuyển, tự giữ sau ~1s đứng yên cạnh boss':'chưa giữ lượt di chuyển (selfLease đang tắt)';
  if(reason==='tick_error'||reason==='move_error')return 'lỗi: '+orbit.lastError;
  return MA_DIAGNOSIS_TEXT[reason]||('đang chạy: '+reason);
}
function maStatus(scope=window.KVPV_FAR_SCOPE?.status?.()){
  const far=maFarScope(scope),still=maStillScope(scope);
  const arc=farArcEntryEnabled(far);
  return {enabled:ma.enabled,active:orbit.timer!=null,goal:ma.goal,tolerance:ma.tolerance,
    intervalMs:ma.intervalMs,arcDeg:ma.arcDeg,holds:ma.holds,castsWhileMoving:ma.castsWhileMoving,
    castsPerSec:maCastRate(),rateWindowMs:MA_RATE_WINDOW_MS,
    moves:orbit.moves,totalMoves:orbit.totalMoves,skipped:orbit.skipped,skips:{...orbit.skips},
    lastPoint:orbit.lastPoint?{...orbit.lastPoint}:null,reason:orbit.reason,
    ticks:orbit.ticks,lastTickAt:orbit.lastTickAt,lastTickAge:orbit.lastTickAt?Math.min(Math.max(0,Date.now()-orbit.lastTickAt),86400000):null,
    errors:orbit.errors,lastError:orbit.lastError,
    owner:maOwned(),ownerReason:orbit.ownerReason,owning:orbit.owning===true,leaseMs:MA_LEASE_MS,
    selfLease:ma.selfLease===true,selfLeases:orbit.selfLeases,pvpGuard:orbit.pvpGuard||'',
    farScope:far,farStandoffEnabled:!farStandoffOff(),farRingGoal:far?farGoal(far):null,farRingMin:farMin(),farRingMax:farMax(),farSettleEpsilon:farSettleEpsilon(),dodge:maDodgePressure(),
    stillScope:still,smartForScope:smartScanEnabled(far),stillScopes:[...stillScopes],standStillScope:ma.tqStandStill===true&&still!=='',tqStandStill:ma.tqStandStill===true,tqGoalExact:true,tqGoalEpsilon:TQ_GOAL_EPSILON,
    ringRecovery:maRingRecovery(),ringWaitMs:orbit.ringWaitSince?Math.min(Math.max(0,Date.now()-orbit.ringWaitSince),86400000):0,ringWaitRecoveries:orbit.ringWaitRecoveries,centerTap:maCenterTap(),
    farArcOnEntry:{enabled:farArcOnEntry.enabled,enabledForScope:arc,ms:farArcOnEntry.ms,yieldOnReach:farArcOnEntry.yieldOnReach,reached:farArcOnEntry.reachedKey!=='',active:arc&&farArcOnEntry.ms>0&&farArcOnEntry.key!==''&&Date.now()-farArcOnEntry.at<farArcOnEntry.ms},
    diagnosis:maDiagnosis(),
    spots:maSpotsStatus(far),
    note:'Issues bounded native moveTo waypoints around the boss while the basic-first sweep fires. Native cooldown/range/target and client cast acceptance are unchanged; server still confirms hits.'};
}
try{window.KVPV_MOVE_ATTACK?.stop?.('reload');}catch(_){} // prev orbit timer must die before overwrite, else duplicate moveTo senders
/* ---- [9] API công khai: KVPV_MOVE_ATTACK + KVPV_SKILL_PACING ---- */
window.KVPV_MOVE_ATTACK=Object.freeze({enabled:()=>ma.enabled,allow:maAllow,configure:maConfigure,
  status:maStatus,
  // Owner-lease checks run per tick in five modules; full status builds
  // diagnosis + spots trees.
  statusLite:()=>({owner:maOwned(),owning:orbit.owning===true,enabled:ma.enabled}),
  hold:maHold,cast:maCast,sync:orbitTick,start:maStartOrbit,stop:maStopOrbit,
  owner:maOwner,owning:()=>orbit.owning===true,standStill:maStandStillScope,
  beginRingRecovery:maBeginRingRecovery,ringRecovery:maRingRecovery,
  beginCenterTap:maBeginCenterTap,centerTap:maCenterTap,endCenterTap:maEndCenterTap,
  recordDamage:maRecordDamage,recordCast:maRecordCast,recordDodge:maRecordDodge,spots:maSpotsStatus,
  orbitActive:()=>ma.enabled&&maOwned()&&orbit.timer!=null&&maStillScope()===''});
try{window.KVPV_BOT_MANAGER?.registerHealth?.({file:'00-skill-pacing.js',staleMs:30000,
  check:()=>ma.enabled,restart:()=>{maStopOrbit('health_restart');maStartOrbit();}});}catch(_){}
if(ma.enabled)maStartOrbit();

(__captureESMFunction((__esmLocal0=(() => {

  window.KVPV_SKILL_PACING=Object.freeze({create(){
__esmLocal1=__captureESMMethod(this,"create","init");


    

    const steps=[1,5,10,25,50,75,125,200,350,500];
    let pace=1,paceIndex=0,context='',pending=0,batchHits=0,changes=0,accepted=0,ignored=0,lastAction='learning';
    // Our own throttle must never become the bottleneck. The adaptive pacer used
    // to climb all the way to 500ms after a few unconfirmed casts (a death
    // spiral: fewer casts -> fewer confirmations -> slower pace). Native
    // cooldown is the real gate, so the client pace ceiling is kept low at 50ms.
    let ceiling=steps.indexOf(50);

    return Object.freeze({

      

      context(key){
__esmLocal2=__captureESMMethod(this,"context","init");
if(key!==context){context=key;pace=1;paceIndex=0;pending=0;batchHits=0;accepted=0;ignored=0;lastAction='new_boss_baseline';}},

      

      observe(hit,qualified){
__esmLocal3=__captureESMMethod(this,"observe","init");
if(!qualified){ignored = Math.min(ignored + 1, 1e9);return;}accepted = Math.min(accepted + 1, 1e9);pending++;if(hit===true)batchHits++;

        if(pending<8)return;

        const hits=batchHits;pending=0;batchHits=0;

        if(hits>=6&&paceIndex>0){pace=steps[--paceIndex];changes = Math.min(changes + 1, 1e9);lastAction='faster_after_observed_hits';}

        else if(hits<=2&&paceIndex<ceiling){pace=steps[++paceIndex];changes = Math.min(changes + 1, 1e9);lastAction='slower_after_missing_confirmations';}

        else lastAction='hold_inconclusive';

      },

      configure(config={}){
if(config&&typeof config==='object'&&config.maxMs!==undefined){
  const value=Number(config.maxMs);
  if(!Number.isFinite(value)||value<1||value>500)throw Error('Pacing maxMs must be 1..500');
  let best=0;for(let i=0;i<steps.length;i++)if(steps[i]<=value)best=i;
  ceiling=best;if(paceIndex>ceiling){paceIndex=ceiling;pace=steps[ceiling];}
}
return this.status();},

      pace:__captureESMFunction((__esmLocal4=(()=>pace)),"pace"),

      lastAction:__captureESMFunction((__esmLocal4b=(()=>lastAction)),"lastAction"),

      status:__captureESMFunction((__esmLocal5=(()=>({enabled:true,context,paceMs:pace,askGapMs:Number(window.KVPV_ASK_GAP_MS??10),minMs:1,maxMs:steps[ceiling],batchSize:8,pendingSamples:pending,

        acceptedSamples:accepted,ignoredSamples:ignored,changes,lastAction,

        note:'Only skills already proven by two direct cast-hit pairs affect tuning. Missing confirmation is not proof of a server rejection. Pace is capped so our own throttle never drops below the native cooldown rate.'}))),"status")

    });

  }});

})),""))();


}
export {getKVPV_SKILL_PACING} from '../api.mjs';
/* ---- [10] api công khai ---- */
export const api=Object.freeze({
  get KVPV_SKILL_PACING(){return globalThis.KVPV_SKILL_PACING;},
});