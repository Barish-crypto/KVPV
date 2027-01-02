/* ===== KVPV SRC =====
 * Lễ hội khu thú, đánh boss đã canh đúng map.
 * Dùng bộ skill chung với sàn hỏi KVPV_ASK_GAP_MS. Không áp số tầm của map khác. Không vào map khi sự kiện chưa mở theo lịch đã kiểm.
 */
import {getKVPV_ENTRY_POLICY as __getKVPV0,getKVPV_EVENT_PRIORITY as __getKVPV1,getKVPV_SKILL_PACKAGE_PLAYER as __getKVPV3,getKVPV_V1 as __getKVPV5} from '../api.mjs';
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
export {__esmLocal0 as local_anonymous_3_1_0};
export {__esmLocal1 as local_own_1};
export {__esmLocal2 as local_map_2};
export {__esmLocal3 as local_type_3};
export {__esmLocal4 as local_get_4};
export {__esmLocal5 as local_pos_5};
export {__esmLocal6 as local_excluded_6};
export {__esmLocal7 as local_releaseGuard_7};
export {__esmLocal8 as local_installGuard_8};
export {__esmLocal9 as local_wrapper_9};
export {__esmLocal10 as local_inside_10};
export {__esmLocal11 as local_tick_11};
export {__esmLocal12 as local_anonymous_43_140_12};
export {__esmLocal13 as local_calibrateHere_13};
export {__esmLocal14 as local_stop_14};
export {__esmLocal15 as local_status_15};
export function initialize(){
/* Le Hoi Khu Thu boss combat, map-calibrated only.
 * No invented entry RPC, no auto-purchase, no server range overrides. */
(__captureESMFunction((__esmLocal0=(()=>{'use strict';
const W=window,KEY='KVPV_LE_HOI_KHU_THU',prior=W[KEY],actor=String(W.__KVPV_OWN_ACTOR_ID??''),actorId=Number(actor);
try{prior?.stop?.('reload');}catch(_){}
const S={enabled:false,timer:null,pollMs:null,mapId:null,sceneType:null,casts:0,moves:0,lastMove:0,distance:null,reason:'stopped',error:'',moveStall:{at:0,x:0,y:0,retries:0,angle:0,best:Infinity,stops:0},sweep:{cursor:0,basicCursor:0,weave:false,lastAt:-Infinity,pending:null}};
const G={combat:null,wrapper:null,descriptor:null,chain:false};
const own=__captureESMFunction((__esmLocal1=(()=>{if(!actor||W.__KVPV_UNIVERSAL_HALTED)return false;const id=W._Ba?._rJ?._O$?.ins?.actorId;return id===actor||String(id??'')===actor;})),"own");
const map=__captureESMFunction((__esmLocal2=(()=>Number(W._C?._Mn?._Cn?.currentID))),"map");
const type=__captureESMFunction((__esmLocal3=((m=map())=>Number(W._ft?._po?.ins?.getCfgById?.(m)?.[7]))),"type");
const get=__captureESMFunction((__esmLocal4=((r,k)=>{const id=W._d?._Yct?.[k];return id?r?.getComponent?.(id):null;})),"get");
const pos=__captureESMFunction((__esmLocal5=(r=>{const p=r?.property?.get?.('position'),x=Number(p?.x),y=Number(p?.y);return Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;})),"pos");
const excluded=__captureESMFunction((__esmLocal6=(()=>false)),"excluded");
function releaseGuard(){const g=G;if(!g.combat)return;try{if(!(g.chain&&W.KVPV_HOOK_CHAIN?.remove?.(g.combat,'combat','85-le-hoi-khu-thu-boss'))&&g.combat.combat===g.wrapper){if(g.descriptor)Object.defineProperty(g.combat,'combat',g.descriptor);else delete g.combat.combat;}}catch(e){S.error=String(e?.message??e);}G.combat=G.wrapper=G.descriptor=null;G.chain=false;}
__esmLocal7=releaseGuard;

function installGuard(c){if(G.combat===c&&(c?.combat===G.wrapper||(G.chain&&W.KVPV_HOOK_CHAIN?.status?.(c,'combat')?.some(e=>e.owner==='85-le-hoi-khu-thu-boss'&&e.enabled)===true)))return true;releaseGuard();if(typeof c?.combat!=='function')return false;const original=c.combat,descriptor=Object.getOwnPropertyDescriptor(c,'combat');if(descriptor?.configurable===false&&descriptor.writable!==true)return false;const wrapper=__captureESMFunction((__esmLocal9=(function(next,skill,...args){return next(skill,...args);})),"wrapper");const token=W.KVPV_HOOK_CHAIN?.install?.(c,'combat','85-le-hoi-khu-thu-boss',(next,self,args)=>wrapper.call(self,next,...args));if(token){G.combat=c;G.wrapper=c.combat;G.descriptor=descriptor;G.chain=true;return true;}const legacy=function(...args){return original.apply(this,args);};try{Object.defineProperty(legacy,'__KVPV_HOOK_OWNER',{value:'85-le-hoi-khu-thu-boss'});Object.defineProperty(c,'combat',{configurable:descriptor?.configurable??true,writable:descriptor?.writable??true,enumerable:descriptor?.enumerable??false,value:legacy});G.combat=c;G.wrapper=legacy;G.descriptor=descriptor;G.chain=false;return true;}catch(e){S.error=String(e?.message??e);return false;}}
__esmLocal8=installGuard;

const inside=__captureESMFunction((__esmLocal10=((isOwn=own())=>{if(!isOwn||!(S.mapId>0))return false;const m=map();return m===S.mapId&&type(m)===S.sceneType&&
 Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0])===S.mapId;})),"inside");
function scheduleTick(ms){if(S.timer!==null&&S.pollMs===ms)return;const timers=__getKVPV5()?.timers;
 if(S.timer!==null){(timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}
 S.pollMs=ms;const schedule=timers?.setInterval??W.setInterval;if(typeof schedule==='function')S.timer=schedule(tick,ms);}
function tick(){try{
 const isOwn=S.enabled&&own();
 if(!isOwn){releaseGuard();scheduleTick(100);S.reason='disabled_or_actor';return;}
 if(!inside(isOwn)){releaseGuard();scheduleTick(100);S.reason='outside_calibrated_event';return;}
 scheduleTick(16);
 const now=Date.now();
 if(__getKVPV0()?.manual===true||now<Number(W.__KVPV_USER_UI_UNTIL||0)||
 W._Ba?._rJ?._O$?.ins?.isDead===true){releaseGuard();S.reason='manual_or_dead';return;}
 const scene=W.KVPV?.core?.scene,lease=(scene?.statusLite?.()??scene?.status?.()),skillPackage=__getKVPV3();
 if(lease?.owner||
 (skillPackage?.statusLite?.()??skillPackage?.status?.(false))?.running===true||__getKVPV1()?.hold?.()){
 releaseGuard();S.reason='other_owner';return;}
 const role=W._C?._Ba?.instance?.getRole?.(actorId),combat=get(role,'_Het'),target=combat?.target;
 if(!target||target.isValid===false||Number(target.property?.get?.('type'))!==1){releaseGuard();S.reason='waiting_selected_boss';return;}
 const hp=target.property?.get?.('hp');if(Array.isArray(hp)&&Number(hp[0])<=0){releaseGuard();S.reason='target_dead';return;}
 if(scene?.combat?.claim?.('85-le-hoi-khu-thu-boss',85)!==true){releaseGuard();S.reason='combat_dispatch_wait';return;}
 if(!installGuard(combat)){S.reason='combat_guard_unavailable';return;}
 const a=pos(role),b=pos(target);if(!a||!b){S.reason='waiting_positions';return;}
 const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy);S.distance=Math.round(d*100)/100;
 // Hand movement to the orbit so the character circles the ring while casting.
 const moveAttack=W.KVPV_MOVE_ATTACK;
 if((moveAttack?.statusLite?.()??moveAttack?.status?.())?.owner!==true)moveAttack?.owner?.(true,310);
  if(Math.abs(d-310)>5){
   const orbit=moveAttack?.orbitActive?.()===true;
   // Owner-side stall watchdog (same failure 09-range-keeper310 self-heals on
   // common scenes): a native path can stay running()===true on a blocked
   // waypoint and the old running()!==true gate waited forever on this event
   // map. No movement >=1200ms stops the path; two stalls at one spot
   // alternate a 30-degree detour until the boss distance improves by 5.
   // The sample must run OUTSIDE the orbit gate (Rivera live 2027-01-02):
   // this tick leases the orbit itself just above, so orbitActive() is
   // (almost) always true, yet the orbit never walks on ordinary maps
   // (00-skill-pacing standing_latched_cast) -- the watchdog and the only
   // moveTo were both dead code and the actor stood off-ring forever on
   // this non-common event map, where 09's keeperScope never rescues.
   // Still >=1200ms off-ring is a bounded stallEscape: stop any wedged
   // path and issue the ring waypoint here. A live orbit path moves the
   // sample, so this never fights it.
   if(d<S.moveStall.best-5){S.moveStall.best=d;S.moveStall.retries=0;S.moveStall.angle=0;}
   let stallEscape=false;
   if(!S.moveStall.at){S.moveStall.at=now;S.moveStall.x=a.x;S.moveStall.y=a.y;}
   else if(now-S.moveStall.at>=1200){
    if(Math.hypot(a.x-S.moveStall.x,a.y-S.moveStall.y)<0.5){
     stallEscape=true;S.moveStall.stops++;S.moveStall.retries++;
     if(S.moveStall.retries>=2)S.moveStall.angle=(S.moveStall.retries%2?1:-1)*Math.PI/6;
    }
    S.moveStall.at=now;S.moveStall.x=a.x;S.moveStall.y=a.y;
   }
   // d<=1 (boss on the actor) also escapes: axis fallback below, native
   // range is invalid at d~0 so waiting here parked the actor forever.
   if(stallEscape||(!orbit&&now-S.lastMove>=800)){
    const mover=get(role,'_zet');
    if(typeof mover?.moveTo==='function'&&!(mover.running?.()===true&&!stallEscape)){
     if(mover.running?.()===true){try{mover.stop?.();}catch(e){S.error=String(e?.message??e);}}
     const ang=Number(S.moveStall.angle)||0;
     let mx=d>1e-6?dx/d:1,my=d>1e-6?dy/d:0;
     if(ang){const ca=Math.cos(ang),sa=Math.sin(ang),rx=mx*ca-my*sa;my=mx*sa+my*ca;mx=rx;}
     mover.moveTo(b.x+mx*310,b.y+my*310);S.moves++;S.lastMove=now;
    }
   }
   S.reason=stallEscape?'move_stall_escape_to_310':orbit?'move_attack_orbit_owner':'moving_to_310';return;
  }
  S.moveStall.at=0;S.moveStall.retries=0;S.moveStall.angle=0;S.moveStall.best=Infinity;
 if(combat?.isValidTarget?.()!==true||combat?.isValidRange?.()!==true){S.reason='native_range_invalid';return;}
 const selector=get(role,'_Eet');
 if(typeof selector?._f7t!=='function'||typeof combat?.combat!=='function'){S.reason='waiting_ready_skill_thuong_or_tuyet_hoc';return;}
 const skill=Number(W.KVPV_MAP_SKILL_SWEEP?.(selector,S.sweep)??-1);
 if(skill<=0||combat.target!==target||!inside()||W.KVPV_MAP_SKILL_SWEEP_COMMIT?.(S.sweep,skill)!==true){S.reason='selector_changed';return;}
 const verify=W.KVPV_SKILL_CAST_VERIFY;
 if(verify?.cast)verify.cast(skill,target,combat,'85-le-hoi');else combat.combat(skill);W.KVPV_MAP_SKILL_SWEEP_CASTED?.(skill);W.KVPV_GAP_SKILL_RETREAT?.(role,target,skill);S.casts++;S.reason='cast_'+skill;
 }catch(e){S.error=String(e?.message??e);S.reason='error';}}
__esmLocal11=tick;

function calibrateHere(){let m,t;if(!own()||!((m=map())>0)||!Number.isFinite(t=type(m))||
 W._Ba?._$a?.SceneUtil?.isCommonScene!==false||
 Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0])!==m)throw Error('Enter the verified Le Hoi Khu Thu event map first');
 S.mapId=m;S.sceneType=t;S.reason='calibrated';tick();return status();}
__esmLocal13=calibrateHere;

function stop(reason='stopped'){S.enabled=false;releaseGuard();const clear=__getKVPV5()?.timers?.clearInterval??W.clearInterval;if(S.timer!=null&&typeof clear==='function')clear(S.timer);S.timer=null;S.pollMs=null;S.reason=reason;}
__esmLocal14=stop;

function start(){S.enabled=true;scheduleTick(16);S.reason=S.mapId===null?'requires_event_map_calibration':'started';return status();}

function status(){return {enabled:S.enabled,calibratedMap:S.mapId,sceneType:S.sceneType,inside:inside(),skill:'skill_thuong_and_tuyet_hoc',goal:310,pollMs:16,casts:S.casts,moves:S.moves,distance:S.distance,reason:S.reason,error:S.error,moveStallStops:S.moveStall.stops,moveStallAngleDeg:Math.round((S.moveStall.angle||0)*180/Math.PI),filteredNon8001:0,nativeCooldown:false,allowKNB:false};}
__esmLocal15=status;

W[KEY]=Object.freeze({calibrateHere,status,tick,start,stop});
})),""))();
}
export const api=Object.freeze({
});