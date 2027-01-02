/* ===== KVPV SRC =====
 * Đánh map thường khi rảnh. KVPV_BASIC310_UNIVERSAL.
 * Map thường: bộ skill chung, đứng vòng 310, dung sai khoảng 5. Mọi map scene type 35 (gồm 2990-2998): tầm gốc, không vòng 310, cùng skill thường và tuyệt học.
 * Ưu tiên claim của module này thấp hơn engine boss. Nhường khi người chơi đang điều khiển, sự kiện hold, đội boss ưu tiên, daily không rảnh, Skill Package hoặc combat owner đang chạy, mode khác OFF, có lease cảnh, đảo thú ACTIVE hoặc ENTERING, hoặc đang nhặt.
 * Không phủ scene 48/49 khi đảo thú đang giữ lease.
 * Stage 4100 basic-solo vẫn là opt-in riêng, không tự bật từ đoạn này.
 */
import {getKVPV_BASIC310_UNIVERSAL as __getKVPV0,getKVPV_BEAST_ISLAND as __getKVPV1,getKVPV_BOSS_TEAM as __getKVPV2,getKVPV_DAILY as __getKVPV3,getKVPV_ENTRY_POLICY as __getKVPV4,getKVPV_EVENT_PRIORITY as __getKVPV5,getKVPV_MODE as __getKVPV7,getKVPV_SKILL_PACKAGE_PLAYER as __getKVPV8,getKVPV_V1 as __getKVPV10} from '../api.mjs';
export function call_KVPV_BASIC310_UNIVERSAL_status(...args){const target=globalThis["KVPV_BASIC310_UNIVERSAL"];const fn=globalThis["KVPV_BASIC310_UNIVERSAL"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_BASIC310_UNIVERSAL.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BASIC310_UNIVERSAL_tick(...args){const target=globalThis["KVPV_BASIC310_UNIVERSAL"];const fn=globalThis["KVPV_BASIC310_UNIVERSAL"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_BASIC310_UNIVERSAL.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BASIC310_UNIVERSAL_stop(...args){const target=globalThis["KVPV_BASIC310_UNIVERSAL"];const fn=globalThis["KVPV_BASIC310_UNIVERSAL"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_BASIC310_UNIVERSAL.stop is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_3_1_0};
export {__esmLocal1 as local_own_1};
export {__esmLocal2 as local_pos_2};
export {__esmLocal3 as local_get_3};
export {__esmLocal4 as local_excluded_4};
export {__esmLocal5 as local_crystalScope_5};
export {__esmLocal6 as local_releaseCrystalGuard_6};
export {__esmLocal7 as local_installCrystalGuard_7};
export {__esmLocal8 as local_wrapper_8};
export {__esmLocal9 as local_priority_9};
export {__esmLocal10 as local_tick_10};
export {__esmLocal11 as local_anonymous_48_26_11};
export {__esmLocal12 as local_anonymous_67_25_12};
export {__esmLocal13 as local_stop_13};
export {__esmLocal14 as local_status_14};
export function initialize(){
/* Generic idle combat: all verified player 0ms basics, jump 8006, plus every Tuyet Hoc, one ask per KVPV_ASK_GAP_MS, at standoff 310.
 * Every crystal map with client scene type 35 uses the same skills at native range, without a standoff goal. */
(__captureESMFunction((__esmLocal0=(()=>{'use strict';
const W=window,old=__getKVPV0();old?.stop?.('reload');
let actor=String(W.__KVPV_OWN_ACTOR_ID??'');
const S={enabled:true,timer:null,casts:0,moves:0,lastMoveAt:0,lastCastAt:0,crystalCasts:0,crystalBlocked:0,distance:null,reason:'waiting',error:'',skill:8001,hpPct:null,hpGateActive:false,ringLatchTarget:null,ringLatchMap:null,ringLatchHolds:0,moveStall:{at:0,x:0,y:0,retries:0,angle:0,best:Infinity,stops:0,target:null,map:null},sweep:{cursor:0,basicCursor:0,weave:false,lastAt:-Infinity,pending:null}};
const BASIC_IDS=Object.freeze(W.KVPV_SKILL_CATALOG?.basicIds??[8001,8002,8003,8004,8005,8007,8008,8009,8006]),CRYSTAL_MAP=2992,CRYSTAL_SCENE=35;
const G={combat:null,wrapper:null,descriptor:null,chain:false};
const own=__captureESMFunction((__esmLocal1=(()=>{const live=String(W._Ba?._rJ?._O$?.ins?.actorId??'');
 if(live&&actor!==live&&String(W.__KVPV_OWN_ACTOR_ID??'')===live)actor=live;
 return !!actor&&actor===live&&!W.__KVPV_UNIVERSAL_HALTED;})),"own");
const pos=__captureESMFunction((__esmLocal2=(r=>{const p=r?.property?.get?.('position'),x=Number(p?.x),y=Number(p?.y);return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;})),"pos");
const get=__captureESMFunction((__esmLocal3=((r,k)=>{const t=W._d?._Yct?.[k];return t?r?.getComponent?.(t):null;})),"get");
function excluded(){return false;}
__esmLocal4=excluded;

function crystalScope(){const id=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);return Number.isFinite(id)&&id>0&&Number(W._ft?._po?.ins?.getCfgById?.(id)?.[7])===CRYSTAL_SCENE;}
__esmLocal5=crystalScope;

function releaseCrystalGuard(){const g=G;if(!g.combat)return;try{if(!(g.chain&&W.KVPV_HOOK_CHAIN?.remove?.(g.combat,'combat','84-basic310-universal'))&&g.combat.combat===g.wrapper){if(g.descriptor)Object.defineProperty(g.combat,'combat',g.descriptor);else delete g.combat.combat;}}catch(e){S.error=String(e?.message??e);}G.combat=G.wrapper=G.descriptor=null;G.chain=false;}
__esmLocal6=releaseCrystalGuard;

function installCrystalGuard(c){if(G.combat===c&&(c?.combat===G.wrapper||(G.chain&&W.KVPV_HOOK_CHAIN?.status?.(c,'combat')?.some(e=>e.owner==='84-basic310-universal'&&e.enabled)===true)))return true;releaseCrystalGuard();if(typeof c?.combat!=='function')return false;const original=c.combat,descriptor=Object.getOwnPropertyDescriptor(c,'combat');if(descriptor?.configurable===false&&descriptor.writable!==true)return false;const wrapper=__captureESMFunction((__esmLocal8=(function(next,skill,...args){const n=Number(skill);return next(skill,...args);})),"wrapper");const token=W.KVPV_HOOK_CHAIN?.install?.(c,'combat','84-basic310-universal',(next,self,args)=>wrapper.call(self,next,...args));if(token){G.combat=c;G.wrapper=c.combat;G.descriptor=descriptor;G.chain=true;return true;}const legacy=function(...args){return wrapper.call(this,(...a)=>original.apply(this,a),...args);};try{Object.defineProperty(legacy,'__KVPV_HOOK_OWNER',{value:'84-basic310-universal'});Object.defineProperty(c,'combat',{configurable:descriptor?.configurable??true,writable:descriptor?.writable??true,enumerable:descriptor?.enumerable??false,value:legacy});G.combat=c;G.wrapper=legacy;G.descriptor=descriptor;G.chain=false;return true;}catch(e){S.error=String(e?.message??e);return false;}}
__esmLocal7=installCrystalGuard;

function priority(){
 if(__getKVPV4()?.manual===true||__getKVPV5()?.hold?.()||__getKVPV2()?.priority?.())return 'priority_owner';
 // Far rings have their own 310 caster and stand-still controller. The
 // generic 310 sender must not claim the player lane in a gap where mode is
 // briefly OFF or scope flickers, or it will move the actor off 310.
 const far=W.KVPV_FAR_SCOPE?.status?.();
 if(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN'].includes(String(far?.physical??''))||(far?.inside===true&&['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN'].includes(String(far?.kind??''))))return 'far_ring_owner';
 const q=__getKVPV3()?.quickState?.();
 if(q?.running===true&&!['idle','rảnh','ranh',''].includes(String(q?.job??'').toLowerCase()))return 'daily_job';
 if((__getKVPV8()?.statusLite?.()??__getKVPV8()?.status?.(false))?.running===true||null?.running===true)return 'boss_owner';
 if(W.KVPV_SKILL_PACKAGE_PLAYER_RUNNING===true)return 'mode_owner';
 const mode=(__getKVPV7()?.statusLite?.()??__getKVPV7()?.status?.(false))?.mode;
 if(mode&&mode!=='OFF')return 'mode_owner';
 const lease=(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.());
 if(lease?.owner)return 'scene_lease';
 const beast=__getKVPV1()?.status?.();
 if(beast?.phase==='ACTIVE'||beast?.phase==='ENTERING')return 'beast_task';
 if(W._Ba?._K_t?._Z7t?.ins?.gathering===true)return 'gathering';
 return null;
}
__esmLocal9=priority;

function scheduleTick(ms){if(S.timer===null){S.pollMs=ms;S.timer=(__getKVPV10()?.timers?.setInterval??W.setInterval)(tick,ms);return;}if(S.pollMs===ms)return;const clear=__getKVPV10()?.timers?.clearInterval??W.clearInterval;clear(S.timer);S.pollMs=ms;S.timer=(__getKVPV10()?.timers?.setInterval??W.setInterval)(tick,ms);}
function ownHpPct(){
 const role=W._C?._Ba?.instance?.getRole?.(Number(actor)),hp=role?.property?.get?.('hp');
 return Array.isArray(hp)&&Number(hp[1])>0?Number(hp[0])*100/Number(hp[1]):null;
}
function tick(){try{
 if(!S.enabled||!own()){releaseCrystalGuard();scheduleTick(100);S.reason='actor_unavailable';return;}
 if(excluded()){releaseCrystalGuard();scheduleTick(100);S.reason='excluded_tranh_ba_tu_phuong';return;}
 const crystal=crystalScope();
 if(!crystal)releaseCrystalGuard();
 S.hpPct=ownHpPct();
 const curMap=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
 // Abigail 2026-12-31 "đừng có nhận diện player chết": no death detection,
 // no [KVPV DEATH] log, no dead/death_unconfirmed stop-cast gate here.
 if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){releaseCrystalGuard();scheduleTick(100);S.reason='manual_ui';return;}
 // Priority first: on the far ring (Thien Quan/Linh Lung/Phu Van) this module
 // is not the caster and yields to the ring owner.
 const blocked=priority();if(blocked){releaseCrystalGuard();scheduleTick(100);S.hpGateActive=false;S.reason=blocked;return;}
 // Abigail 2026-12-26 "bỏ cái thấp máu chờ hồi đi": no low-HP stop-cast.
 // Keep casting/fighting in place at any HP; death is owned by the client.
 S.hpGateActive=false;
 scheduleTick(16);
 const role=W._C?._Ba?.instance?.getRole?.(Number(actor)),combat=get(role,'_Het'),selector=get(role,'_Eet'),mover=get(role,'_zet'),target=combat?.target;
 if(crystal&&!installCrystalGuard(combat)){S.reason='crystal_guard_unavailable';return;}
 const kind=Number(target?.property?.get?.('type'));
 if(!target||target.isValid===false||kind!==1){S.reason='waiting_monster_target';return;}
 const hp=target.property?.get?.('hp');
 if(Array.isArray(hp)&&Number(hp[0])<=0){S.reason='target_dead';return;}
 if(W.KVPV?.core?.scene?.combat?.claim?.('84-basic310-universal',60)!==true){releaseCrystalGuard();S.reason='combat_dispatch_wait';return;}
 if(crystal){
  if(combat.target!==target){S.reason='crystal_selector_changed';return;}
  if(combat.isValidTarget?.()!==true||combat.isValidRange?.()!==true){S.reason='crystal_native_range_or_target';return;}
  if(typeof selector?._f7t!=='function'||typeof combat?.combat!=='function'){S.reason='crystal_waiting_basic';return;}
  const skill=Number(W.KVPV_MAP_SKILL_SWEEP?.(selector,S.sweep)??-1);
  if(skill<=0||combat.target!==target||!crystalScope()||priority()||W.KVPV_MAP_SKILL_SWEEP_COMMIT?.(S.sweep,skill)!==true){S.reason='crystal_selector_changed';return;}
  if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(skill,target,combat,'84-basic310-crystal');else combat.combat(skill);W.KVPV_MAP_SKILL_SWEEP_CASTED?.(skill);W.KVPV_GAP_SKILL_RETREAT?.(role,target,skill);S.crystalCasts++;S.lastCastAt=Date.now();S.skill=skill;S.reason='crystal_cast_'+skill;return;
 }
 const a=pos(role),b=pos(target);if(!a||!b){S.reason='waiting_positions';return;}
 const d=Math.hypot(a.x-b.x,a.y-b.y);S.distance=Math.round(d*100)/100;
 // Move-once latch (Abigail 2026-12-26): arrive 310±10 -> stand cast;
 // re-move only on large drift (<285 or >325) or target/map change.
 // d<1 (target standing on the actor) used to return 'overlap' forever:
 // native range is invalid at d~0, so nobody cast and nobody moved. Fall
 // through to the radial waypoint with an axis fallback, same escape
 // 09-range-keeper310 uses on ordinary maps.
 if(Math.abs(d-310)<=10){S.ringLatchTarget=target;S.ringLatchMap=curMap;S.moveStall.at=0;S.moveStall.retries=0;S.moveStall.angle=0;S.moveStall.best=Infinity;}
 const ringLatched=S.ringLatchTarget===target&&S.ringLatchMap===curMap&&d>=285&&d<=325;
 if(ringLatched)S.ringLatchHolds++;
 if(!ringLatched&&Math.abs(d-310)>10&&!(W.KVPV_MOVE_ATTACK?.standStill?.()===true&&d>=295)){
  const standStill=W.KVPV_MOVE_ATTACK?.standStill?.()===true;
  // Thiên Quan stand-still policy: never issue a recovery moveTo here.
  // Live 2026-12-23: keeper holds exactly 310 (d=304) but this controller
  // demanded 310±5, so stand-still returned forever and basic cast stood
  // 315s. At/near the far ring, fall through and cast in place; only a
  // genuinely close position (<295) waits for the keeper to pull out.
  if(standStill&&d<295&&W.KVPV_MOVE_ATTACK?.ringRecovery?.()!==true){S.reason='stand_still_scope';return;}
  // Movement is a separate arbitration lane. Never mutate mover state while
  // another sender owns movement (ring recovery, keeper, orbit, visual boots).
  if(W.KVPV?.core?.scene?.combat?.claim?.('84-basic310-universal',50,'movement')!==true){S.reason='movement_dispatch_wait';return;}
  // The active orbit owns the ring path; let it walk the character back in.
  if((W.KVPV_MOVE_ATTACK?.statusLite?.()??W.KVPV_MOVE_ATTACK?.status?.())?.owner!==true)W.KVPV_MOVE_ATTACK?.owner?.(true,310);
  // Bounded stall escape (Rivera live 2027-01-02 "nhân vật ở map còn bị kẹt
  // di chuyển"): this controller leases the orbit itself, so orbitActive()
  // is (almost) always true, yet the orbit never walks on ordinary maps
  // (00-skill-pacing standing_latched_cast: keeper/basic310 own the one
  // move out). Gating the only moveTo on orbitActive therefore parked the
  // actor forever wherever 09's keeperScope does not rescue (mission /
  // dungeon / non-common scene). Sample the position OUTSIDE that gate:
  // still >=1200ms off-ring (same window as the 09/12/23/85 watchdogs)
  // stops a wedged native path and issues the ring waypoint here; two
  // stalls at one spot alternate a 30-degree detour until d improves by 5.
  // An orbit that is really carrying the actor moves the sample, so this
  // never fights a live orbit path.
  const stallNow=Date.now();
  if(S.moveStall.target!==target||S.moveStall.map!==curMap){S.moveStall.target=target;S.moveStall.map=curMap;S.moveStall.at=0;S.moveStall.retries=0;S.moveStall.angle=0;S.moveStall.best=Infinity;}
  if(d<S.moveStall.best-5){S.moveStall.best=d;S.moveStall.retries=0;S.moveStall.angle=0;}
  let stallEscape=false;
  if(!S.moveStall.at){S.moveStall.at=stallNow;S.moveStall.x=a.x;S.moveStall.y=a.y;}
  else if(stallNow-S.moveStall.at>=1200){
   if(Math.hypot(a.x-S.moveStall.x,a.y-S.moveStall.y)<0.5){stallEscape=true;S.moveStall.stops++;S.moveStall.retries++;if(S.moveStall.retries>=2)S.moveStall.angle=(S.moveStall.retries%2?1:-1)*Math.PI/6;}
   S.moveStall.at=stallNow;S.moveStall.x=a.x;S.moveStall.y=a.y;
  }
  if(typeof mover?.moveTo==='function'&&(stallEscape||(W.KVPV_MOVE_ATTACK?.orbitActive?.()!==true&&Date.now()-S.lastMoveAt>=3000&&mover.running?.()!==true))){
   if(stallEscape&&mover.running?.()===true){try{mover.stop?.();}catch(e){S.error=String(e?.message??e);}}
   let ux=d>1e-6?(a.x-b.x)/d:1,uy=d>1e-6?(a.y-b.y)/d:0;
   const ang=Number(S.moveStall.angle)||0;
   if(ang){const ca=Math.cos(ang),sa=Math.sin(ang),rx=ux*ca-uy*sa;uy=ux*sa+uy*ca;ux=rx;}
   const x=b.x+ux*310,y=b.y+uy*310;
   if(Number.isFinite(x)&&Number.isFinite(y)){try{W.KVPV_ATTRIBUTION?.record?.({kind:'move.request',module:'84-basic310-universal',reason:stallEscape?'move_stall_escape_to_310':'moving_to_310',result:'moveTo'});}catch(_){}mover.moveTo(x,y);S.moves++;S.lastMoveAt=Date.now();}
  }
  // Walking back out to the ring used to cost every cast in this window, so the
  // character visibly alternated walk / attack / walk. Keep casting while it is
  // still farther than the ring (the native range gate below is the only
  // authority on whether the skill lands) and give the slot up only when we are
  // already closer than the ring or the stand-still policy owns the position.
  if(d<=310+5){S.reason=W.KVPV_MOVE_ATTACK?.orbitActive?.()===true?'move_attack_orbit_owner':'moving_to_310';return;}
 }
 if(combat.isValidTarget?.()!==true||combat.isValidRange?.()!==true){S.reason='native_range_or_target';return;}
 if(typeof selector?._f7t!=='function'||typeof combat?.combat!=='function'){S.reason='waiting_ready_skill_thuong_or_tuyet_hoc';return;}
 const skill=Number(W.KVPV_MAP_SKILL_SWEEP?.(selector,S.sweep)??-1);
 if(skill<=0||W.KVPV_MAP_SKILL_SWEEP_COMMIT?.(S.sweep,skill)!==true){S.reason='waiting_ready_skill_thuong_or_tuyet_hoc';return;}
 if(combat.target!==target||excluded()||priority()){W.KVPV_MAP_SKILL_SWEEP_ABORT?.(skill);S.reason='owner_changed';return;}
 if(W.KVPV_SKILL_CAST_VERIFY?.cast)W.KVPV_SKILL_CAST_VERIFY.cast(skill,target,combat,'84-basic310');else combat.combat(skill);W.KVPV_MAP_SKILL_SWEEP_CASTED?.(skill);W.KVPV_GAP_SKILL_RETREAT?.(role,target,skill);S.casts++;S.lastCastAt=Date.now();S.skill=skill;S.reason='cast_'+skill;
 }catch(e){S.error=String(e?.message??e);S.reason='error';}}
__esmLocal10=tick;

function stop(reason='stop'){S.enabled=false;releaseCrystalGuard();const clear=__getKVPV10()?.timers?.clearInterval??W.clearInterval;if(S.timer!==null&&typeof clear==='function')clear(S.timer);S.timer=null;S.reason=reason;}
__esmLocal13=stop;

function status(){return {enabled:S.enabled,hpPct:S.hpPct,hpGate:{threshold:0,active:false,reason:'low_hp_wait_removed'},lastDeath:null,skill:S.skill,crystalMap:CRYSTAL_MAP,crystalScene:CRYSTAL_SCENE,crystalSkills:[...BASIC_IDS,...(W.KVPV_SKILL_CATALOG?.activeIds??[])],crystalMode:'native range, skill thuong plus tuyet hoc',crystalCasts:S.crystalCasts,crystalBlockedNonBasic:S.crystalBlocked,goal:crystalScope()?null:310,tolerance:crystalScope()?null:5,pollMs:S.pollMs||16,insideExcludedEvent:excluded(),distance:S.distance,casts:S.casts,moves:S.moves,moveStallStops:S.moveStall.stops,moveStallRetries:S.moveStall.retries,moveStallAngleDeg:Math.round((S.moveStall.angle||0)*180/Math.PI),lastCastAt:S.lastCastAt,reason:S.reason,error:S.error,nativeCooldown:false,nativeRange:true};}
__esmLocal14=status;

function start(){S.enabled=true;S.reason='waiting';const schedule=__getKVPV10()?.timers?.setInterval??W.setInterval;if(S.timer===null&&typeof W.setInterval==='function'&&typeof schedule==='function'){S.pollMs=16;S.timer=schedule(tick,16);}tick();return status();}
W.KVPV_BASIC310_UNIVERSAL=Object.freeze({status,tick,stop,start});
const schedule=__getKVPV10()?.timers?.setInterval??W.setInterval;
if(typeof W.setInterval==='function'&&typeof schedule==='function'){S.pollMs=16;S.timer=schedule(tick,16);}
tick();
})),""))();
}
export {getKVPV_BASIC310_UNIVERSAL} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_BASIC310_UNIVERSAL(){return globalThis.KVPV_BASIC310_UNIVERSAL;},
});