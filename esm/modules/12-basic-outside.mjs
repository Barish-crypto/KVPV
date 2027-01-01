/* ===== KVPV SRC =====
 * Đánh mọi map trong game ngoài 3 far-ring; far-ring do Skill Package giữ.
 * Gói skill dùng chung cho mọi map trong game. Skill Package giữ 3 map far-ring; controller này nhận mọi map còn lại (thị trấn, nhiệm vụ, sự kiện, phó bản) khi có quái native hợp lệ. Scene vẫn chặn sự kiện/đội boss/UI/dead/hidden như cũ.
 * approachNormalMap đi tới điểm trên vòng 310, không chạy tới chân quái. |d-310|<=5 hoặc d<1 thì trả false để nhánh cast chạy.
 * Đã ở trong vòng mà mover còn chạy thì stop, rồi khi đã đứng và đủ 800 ms thì bước ra 310.
 * Cast gọi combat.combat(id) rồi KVPV_GAP_SKILL_RETREAT. Hook _f7t chỉ gọi sweep khi isValidRange. selectSkill của tick bị thay bằng KVPV_MAP_SKILL_SWEEP khi ở ngoài và trong tầm.
 * castGap theo KVPV_ASK_GAP_MS (mặc định 50 ms). Khối cưỡng bức cooldown và animation giữ nguyên dạng false && để không bao giờ chạy.
 * Skill nhảy 8006 có trong combo; sau khi nhảy thật, không hỏi skill mới cho đến khi đứng lại trên vòng 310.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Hàm thuần xuất khẩu: estimateRecentDamage, rankAdaptiveSkills
 *   2. Khởi tạo: trạng thái S, cache hold
 *   3. Đường road: tốc độ, animation, selector
 *   4. Farm map thường: area, anchor, farmGate
 *   5. Sức khỏe lane 8 + chẩn đoán farm
 *   6. Tiếp cận mục tiêu (approachRoad / approachNormalMap)
 *   7. Hồ sơ thích nghi (adaptive profile, lưu localStorage)
 *   8. Ép chuyển động + hook / bind native
 *   9. Canh kẹt ngoài map + tick
 *   10. status / stop / start / setSkillPriority
 *   11. KVPV_BASIC10 + api công khai
 */
import {getKVPV_ACCOUNT_POLICY as __getKVPV0,getKVPV_BASIC10 as __getKVPV1,getKVPV_BEAST_ISLAND as __getKVPV2,getKVPV_BOSS_TEAM as __getKVPV3,getKVPV_DAILY as __getKVPV4,getKVPV_EIGHT_CHEST as __getKVPV5,getKVPV_EVENT_PRIORITY as __getKVPV6,getKVPV_FAR_SCOPE as __getKVPV7,getKVPV_PEAK_CHEST as __getKVPV8,getKVPV_ROAD_CADENCE as __getKVPV9,getKVPV_TERRITORY_LOOT as __getKVPV10,getKVPV_SKILL_PACKAGE_PLAYER as __getKVPV11,getKVPV_TQ_SCOPE as __getKVPV12,getKVPV_TRANSFORM10 as __getKVPV13,getKVPV_V1 as __getKVPV14} from '../api.mjs';
import {call_KVPV_TRANSFORM10_select as __callKVPV0} from "./13-transform-skills.mjs";
/* ---- [1] Hàm thuần xuất khẩu: estimateRecentDamage, rankAdaptiveSkills ---- */
export function estimateRecentDamage(recent,lifetimeMean){
  const fallback=Number.isFinite(lifetimeMean)?lifetimeMean:null;
  const values=Array.isArray(recent)?recent.slice(-12).map(Number).filter(value=>Number.isFinite(value)&&value>0):[];
  if(!values.length)return fallback;
  const alpha=2/13;
  let estimate=values[0];
  for(let i=1;i<values.length;i++)estimate+=alpha*(values[i]-estimate);
  return estimate;
}
export function rankAdaptiveSkills(rows,skills,fallback,explore=false,minHits=2){
  const get=id=>skills?.get?.(Number(id));
  return rows.slice().sort((a,b)=>{
    const ah=Number(get(a?.[0])?.hits)||0,bh=Number(get(b?.[0])?.hits)||0;
    if(explore&&ah!==bh)return ah-bh;
    const as=ah>=minHits&&get(a?.[0])?estimateRecentDamage(get(a?.[0]).recent,get(a?.[0]).damage/ah):null,
      bs=bh>=minHits&&get(b?.[0])?estimateRecentDamage(get(b?.[0]).recent,get(b?.[0]).damage/bh):null;
    if(as!==null||bs!==null){
      if(as===null)return 1;if(bs===null)return -1;
      if(as!==bs)return bs-as;
    }
    return fallback(a,b);
  });
}
export function call_KVPV_BASIC10_start(...args){const target=globalThis["KVPV_BASIC10"];const fn=globalThis["KVPV_BASIC10"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_BASIC10.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BASIC10_stop(...args){const target=globalThis["KVPV_BASIC10"];const fn=globalThis["KVPV_BASIC10"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_BASIC10.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BASIC10_status(...args){const target=globalThis["KVPV_BASIC10"];const fn=globalThis["KVPV_BASIC10"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_BASIC10.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BASIC10_release(...args){const target=globalThis["KVPV_BASIC10"];const fn=globalThis["KVPV_BASIC10"]?.["release"];if(typeof fn!=='function')throw Error("KVPV_BASIC10.release is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BASIC10_sync(...args){const target=globalThis["KVPV_BASIC10"];const fn=globalThis["KVPV_BASIC10"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_BASIC10.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BASIC10_setSkillPriority(...args){const target=globalThis["KVPV_BASIC10"];const fn=globalThis["KVPV_BASIC10"]?.["setSkillPriority"];if(typeof fn!=='function')throw Error("KVPV_BASIC10.setSkillPriority is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BASIC10_isForceActive(...args){const target=globalThis["KVPV_BASIC10"];const fn=globalThis["KVPV_BASIC10"]?.["isForceActive"];if(typeof fn!=='function')throw Error("KVPV_BASIC10.isForceActive is not available");return Reflect.apply(fn,target,args);}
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
let __esmLocal24;
let __esmLocal25;
let __esmLocal26;
let __esmLocal27;
let __esmLocal28;
let __esmLocal29;
let __esmLocal30;
let __esmLocal31;
let __esmLocal32;
let __esmLocal33;
let __esmLocal34;
let __esmLocal35;
let __esmLocal36;
let __esmLocal37;
let __esmLocal38;
let __esmLocal39;
let __esmLocal40;
let __esmLocal41;
let __esmLocal42;
let __esmLocal43;
let __esmLocal44;
let __esmLocal45;
let __esmLocal46;
let __esmLocal47;
let __esmLocal48;
let __esmLocal49;
let __esmLocal50;
let __esmLocal51;
let __esmLocal52;
let __esmLocal53;
let __esmLocal54;
let __esmLocal55;
let __esmLocal56;
let __esmLocal57;
let __esmLocal58;
let __esmLocal59;
let __esmLocal60;
let __esmLocal61;
let __esmLocal62;
let __esmLocal63;
let __esmLocal64;
let __esmLocal65;
let __esmLocal66;
let __esmLocal67;
let __esmLocal68;
let __esmLocal69;
let __esmLocal70;
let __esmLocal71;
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_pveBasic_1};
export {__esmLocal2 as local_basic_2};
export {__esmLocal3 as local_tuyetHoc_3};
export {__esmLocal4 as local_allowed_4};
export {__esmLocal5 as local_outside_5};
export {__esmLocal6 as local_sceneType_6};
export {__esmLocal7 as local_normalMapClear_7};
export {__esmLocal8 as local_beastScene_8};
export {__esmLocal9 as local_beastReady_9};
export {__esmLocal10 as local_road_10};
export {__esmLocal11 as local_roadForce_11};
export {__esmLocal12 as local_castGap_12};
export {__esmLocal13 as local_pollInterval_13};
export {__esmLocal14 as local_roadWait_14};
export {__esmLocal15 as local_roadAnimationSpeed_15};
export {__esmLocal16 as local_restoreRoadSpeed_16};
export {__esmLocal17 as local_roadAnimationCall_17};
export {__esmLocal18 as local_wrapped_18};
export {__esmLocal19 as local_releaseRoadCast_19};
export {__esmLocal20 as local_syncRoadCast_20};
export {__esmLocal21 as local_fn_21};
export {__esmLocal22 as local_releaseRoadSelector_22};
export {__esmLocal23 as local_syncRoadSelector_23};
export {__esmLocal24 as local_fn_24};
export {__esmLocal25 as local_anonymous_73_71_25};
export {__esmLocal26 as local_anonymous_73_117_26};
export {__esmLocal27 as local_position_27};
export {__esmLocal28 as local_roadDistance_28};
export {__esmLocal29 as local_roadClose_29};
export {__esmLocal30 as local_approachRoad_30};
export {__esmLocal31 as local_approachNormalMap_31};
export {__esmLocal32 as local_owner_32};
export {__esmLocal33 as local_liveScene_33};
export {__esmLocal34 as local_forceReady_34};
export {__esmLocal35 as local_restoreForcedTween_35};
export {__esmLocal36 as local_parentDescriptor_36};
export {__esmLocal37 as local_syncForcedTween_37};
export {__esmLocal38 as local_readNative_38};
export {__esmLocal39 as local_writeNative_39};
export {__esmLocal40 as local_get_40};
export {__esmLocal41 as local_set_41};
export {__esmLocal42 as local_get_value_42};
export {__esmLocal43 as local_get_wrote_43};
export {__esmLocal44 as local_syncForceContext_44};
export {__esmLocal45 as local_release_45};
export {__esmLocal46 as local_hook_46};
export {__esmLocal47 as local_bind_47};
export {__esmLocal48 as local_anonymous_218_39_48};
export {__esmLocal49 as local_anonymous_226_31_49};
export {__esmLocal50 as local_anonymous_226_39_50};
export {__esmLocal51 as local_anonymous_235_27_51};
export {__esmLocal52 as local_anonymous_235_35_52};
export {__esmLocal53 as local_pickBasic_53};
export {__esmLocal54 as local_anonymous_258_32_54};
export {__esmLocal55 as local_anonymous_258_156_55};
export {__esmLocal56 as local_anonymous_264_20_56};
export {__esmLocal57 as local_anonymous_266_18_57};
export {__esmLocal58 as local_pickTH_58};
export {__esmLocal59 as local_anonymous_276_32_59};
export {__esmLocal60 as local_anonymous_278_18_60};
export {__esmLocal61 as local_anonymous_291_27_61};
export {__esmLocal62 as local_anonymous_291_35_62};
export {__esmLocal63 as local_tick_63};
export {__esmLocal64 as local_status_64};
export {__esmLocal65 as local_stop_65};
export {__esmLocal66 as local_schedule_66};
export {__esmLocal67 as local_start_67};
export {__esmLocal68 as local_setSkillPriority_68};
export {__esmLocal69 as local_isForceActive_69};
/* ---- [2] Khởi tạo: trạng thái S, cache hold ---- */
export function initialize(){

/* Outside far-map combo: 4ms active poll, 16ms idle, Road-native cadence preserved. */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window;__getKVPV1()?.stop?.();
  let skillPriority='basic_force_default';
  let forcedTween=null;
  const pveBasic=__captureESMFunction((__esmLocal1=(id=>W.KVPV_SKILL_CATALOG?.isBasic?.(id)===true)),"pveBasic");

  const actor=String(W.__KVPV_OWN_ACTOR_ID||'');

  const S={enabled:true,timer:null,timerMs:16,rapidPoll:false,hooks:[],role:null,lastCast:-Infinity,attempts:0,blocked:0,reason:'starting',lastError:'',prefer:'basic',cursor:0,basicCursor:0,basicReady:new Map(),sweep:{cursor:0,basicCursor:0,weave:false,lastAt:-Infinity,pending:null},targetSearches:0,normalMapSearches:0,lastNormalMapSearch:-Infinity,lastNormalApproach:-Infinity,normalMapMoves:0,basicAttempts:0,tuyetHocAttempts:0,forceActive:false,forceCombat:null,forceTarget:null,forceScene:null,forceCooldownReads:0,forceAnimationReads:0,forceAnimationPatched:0,hongHoangStage:null,stall:{key:'',signature:'',since:0,lastSeen:0,lastAt:0,lastSelectAt:0,selects:0,rearms:0,lastReason:''},area:{key:'',scene:'',cx:0,cy:0,at:0,members:0,picks:0,switches:0,reason:'idle',emptySince:0,returns:0,farRejects:0,lastGuardAt:0},areaByScene:{},approachStall:{since:0,best:Infinity},pathStall:{key:'',at:0,x:0,y:0,retries:0,angle:0,best:Infinity,stops:0}};

  const basic=__captureESMFunction((__esmLocal2=(id=>W.KVPV_SKILL_CATALOG?.isBasic?.(id)===true)),"basic");

  const tuyetHoc=__captureESMFunction((__esmLocal3=(id=>W.KVPV_SKILL_CATALOG?.isActive?.(id)===true)),"tuyetHoc");

  const allowed=__captureESMFunction((__esmLocal4=(id=>basic(id)||tuyetHoc(id)||__getKVPV13()?.has?.(id))),"allowed");

  const outside=__captureESMFunction((__esmLocal5=(()=>{const scope=__getKVPV7()?.status?.();if(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN'].includes(String(scope?.physical??'')))return false;return (__getKVPV7()??__getKVPV12())?.inside?.()===false;})),"outside");

  // True only on the Tien Duyen Boss scene for the clone actor. The desktop
  // profile role is authoritative; the marryBattle role and the configured pair
  // are fallbacks for a tab without a pushed profile.
  function tienDuyenClone(){
    if(Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0])!==2812)return false;
    let role='';try{role=String((W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.companionRole??'').toLowerCase();}catch(_){role='';}
    if(role==='clone')return true;
    if(role==='main')return false;
    const battle=W.KVPV?.marryBattle?.status?.();
    if(battle)return battle.role==='clone';
    return String(__getKVPV4()?.config?.tinhThanCloneId??'')===actor;
  }

  // Scene type is static per map id; road()/beastScene()/tick read it many
  // times per poll, so cache the last map's type instead of re-probing cfg.
  let sceneTypeCacheId=null,sceneTypeCacheValue=NaN;
  const sceneType=__captureESMFunction((__esmLocal6=(()=>{
    const id=Number(W._C?._Mn?._Cn?.currentID);
    if(id===sceneTypeCacheId&&Number.isFinite(sceneTypeCacheValue))return sceneTypeCacheValue;
    const value=Number(W._ft?._po?.ins?.getCfgById?.(id)?.[7]);
    sceneTypeCacheId=id;sceneTypeCacheValue=value;
    return value;
  })),"sceneType");
  // One package on every in-game map. Skill Package owns the far-ring scopes; this
  // controller owns every other live scene, including missions/events/dungeons.
  // The old common-AFK/mission-idle whitelist left those maps with no target
  // search and no ring approach. Only the real safety gates remain: owned actor,
  // live map identity, event hold, boss-team priority (UI/dead/hidden and the
  // far-ring handoff are checked by tick() before any call reaches here).
  let holdCache={at:0,value:false},priorityCache={at:0,value:false},scopeCache={at:0,value:null};
  function cachedHold(){const now=Date.now();if(now-holdCache.at<100)return holdCache.value;holdCache={at:now,value:__getKVPV6()?.hold?.()!=null&&__getKVPV6()?.tqStay?.()!==true};return holdCache.value;}
  function cachedPriority(){const now=Date.now();if(now-priorityCache.at<100)return priorityCache.value;priorityCache={at:now,value:__getKVPV3()?.priority?.()===true};return priorityCache.value;}
  function cachedScope(){const now=Date.now();if(now-scopeCache.at<100)return scopeCache.value;scopeCache={at:now,value:W.KVPV_FAR_SCOPE?.status?.()||null};return scopeCache.value;}
  const normalMapClear=__captureESMFunction((__esmLocal7=(()=>{
    const scene=W._Ba?._$a?._yo?.ins;
    const live=Number(W._C?._Mn?._Cn?.currentID),entry=Number(scene?.intoSce?.[0]);
    const map=Number.isSafeInteger(live)&&live>0?live:entry;
    const inScene=Number.isSafeInteger(map)&&map>0&&
      (!Number.isSafeInteger(entry)||entry<=0||entry===map||scene?.isInMission===true);
    const owned=actor!==''&&String(W._Ba?._rJ?._O$?.ins?.actorId??'')===actor&&
      W.__KVPV_UNIVERSAL_HALTED!==true;
    return owned&&inScene&&!cachedHold()&&cachedPriority()!==true;
  })),"normalMapClear");
  const beastScene=__captureESMFunction((__esmLocal8=(()=>sceneType()===49)),"beastScene");
  const beastReady=__captureESMFunction((__esmLocal9=(c=>!beastScene()||__getKVPV2()?.basicCombatReady?.(c?.target)===true)),"beastReady");
  const road=__captureESMFunction((__esmLocal10=(()=>sceneType()===41&&W._Ba?._cm?._q3t?.ins?.getHasTeamByType?.(1)===true)),"road");

  const roadForce=__captureESMFunction((__esmLocal11=(()=>road()&&skillPriority==='basic_force_default'&&__getKVPV9()?.enabled===true&&__getKVPV9()?.combatMode!=='basic8001')),"roadForce");
  const castGap=__captureESMFunction((__esmLocal12=(()=>{const n=Number(W.KVPV_ASK_GAP_MS??50);return Number.isFinite(n)&&n>=1&&n<=5000?n:50;})),"castGap");
  // Bounded self-rearm for a normal map with no observable progress at all.
  // Every counter below is owned by this controller; a genuine "no monsters"
  // map keeps bumping normalMapSearches, so it never looks like a freeze.
  const OUTSIDE_STALL_MS=60000,OUTSIDE_STALL_COOLDOWN_MS=15000;
  const outsideStallMs=()=>{const n=Number(W.KVPV_OUTSIDE_STALL_MS);return Number.isFinite(n)&&n>=10000?n:OUTSIDE_STALL_MS;};
  // Poll faster only for an actionable target, never multiply native cast calls.
  // Never poll faster than the shared ask gate: rapidPoll used to run 1-4ms
  // while castGap() blocked every send, burning wakeups for nothing.
  const pollInterval=__captureESMFunction((__esmLocal13=(()=>{const requested=road()&&!roadForce()?100:S.rapidPoll?(skillPriority==='basic_force_default'?1:4):Math.max(16,Number(__getKVPV0()?.pollingGap?.()??0)||0);return Math.max(requested,castGap());})),"pollInterval");

  let roadSelector=null;

  let roadCast=null,lastRoadCast=-Infinity,roadTweenSeq=0;

  const roadWait=__captureESMFunction((__esmLocal14=(()=>{const n=__getKVPV9()?.minCastIntervalMs;return Number.isSafeInteger(n)&&n>=0&&n<=5000?n:0;})),"roadWait");

  const roadSpeedClips=new Map();
  const roadAnimationSpeed=__captureESMFunction((__esmLocal15=(()=>Number((__getKVPV11()?.statusLite?.()??__getKVPV11()?.status?.(false))?.basicAnimationSpeed??1))),"roadAnimationSpeed");
/* ---- [3] Đường road: tốc độ, animation, selector ---- */
  function restoreRoadSpeed(){for(const [clip,state] of roadSpeedClips)try{if(clip._nt===state.applied)clip.timeScale=state.before;}catch(e){S.lastError=String(e);}roadSpeedClips.clear();}
__esmLocal16=restoreRoadSpeed;

  function roadAnimationCall(native,self,args){if(W.KVPV_COMBAT_VISUAL?.enabled?.())return native.apply(self,args);const factor=roadAnimationSpeed(),avatar=self?._Qrt,me=W._C?._Ba?.instance?.getRole?.(Number(actor));if(factor<=1||Number(args[0])!==8001||!road()||!owner()||__getKVPV9()?.enabled===false||(__getKVPV9()?.combatMode!=='basic8001'&&!__getKVPV9()?.fast1ms)||self.owner!==me||typeof avatar?.getActionTween!=='function')return native.apply(self,args);const original=avatar.getActionTween,action=String(self._mvt?.(8001)?.[5]||'attack');const wrapped=__captureESMFunction((__esmLocal18=(function(next,...a){if(a[0]!==action)return next(...a);const before=Number(a[2]??1);if(!Number.isFinite(before)||before<=0)return next(...a);a[2]=Math.min(factor,before*factor);const tween=next(...a),clip=this.getCurAction;if(clip&&typeof clip==='object'&&roadSpeedClips.size<32)roadSpeedClips.set(clip,{before,applied:a[2]});return tween;})),"wrapped");const tweenOwner='12-basic-outside-road-tween-'+(++roadTweenSeq);const token=W.KVPV_HOOK_CHAIN?.install?.(avatar,'getActionTween',tweenOwner,(next,self2,args2)=>wrapped.call(self2,next,...args2));if(token){try{return native.apply(self,args);}finally{W.KVPV_HOOK_CHAIN.remove(avatar,'getActionTween',tweenOwner);}}const legacy=function(...a){return wrapped.call(this,(...x)=>original.apply(this,x),...a);};avatar.getActionTween=legacy;try{return native.apply(self,args);}finally{if(avatar.getActionTween===legacy)avatar.getActionTween=original;}}
__esmLocal17=roadAnimationCall;

  const hookLive=(obj,key,owner,fn,chain)=>obj?.[key]===fn||(chain===true&&W.KVPV_HOOK_CHAIN?.status?.(obj,key)?.some(e=>e.owner===owner&&e.enabled)===true);
  function releaseRoadCast(){restoreRoadSpeed();if(!roadCast)return;const h=roadCast;if(!(h.chain&&W.KVPV_HOOK_CHAIN?.remove?.(h.obj,'combat','12-basic-outside-road-combat'))&&h.obj.combat===h.fn){if(h.descriptor)Object.defineProperty(h.obj,'combat',h.descriptor);else delete h.obj.combat;}roadCast=null;lastRoadCast=-Infinity;}
__esmLocal19=releaseRoadCast;


  function syncRoadCast(combat){if(roadAnimationSpeed()<=1)restoreRoadSpeed();if(!roadWait()&&roadAnimationSpeed()<=1){releaseRoadCast();return;}if(roadCast?.obj===combat)return;releaseRoadCast();const descriptor=Object.getOwnPropertyDescriptor(combat,'combat'),native=combat.combat;if(descriptor?.configurable===false)return;const fn=__captureESMFunction((__esmLocal21=(function(next,...args){if(road()&&owner()&&__getKVPV9()?.enabled!==false&&roadWait()>0){const now=Date.now();if(now-lastRoadCast<roadWait())return;lastRoadCast=now;}return roadAnimationCall(next,this,args);})),"fn");const token=W.KVPV_HOOK_CHAIN?.install?.(combat,'combat','12-basic-outside-road-combat',(next,self,args)=>fn.call(self,next,...args));if(token){roadCast={obj:combat,fn:combat.combat,descriptor,chain:true};return;}const legacy=function(...args){return fn.call(this,(...a)=>native.apply(this,a),...args);};Object.defineProperty(legacy,'__KVPV_HOOK_OWNER',{value:'12-basic-outside-road-combat'});Object.defineProperty(combat,'combat',{value:legacy,writable:true,configurable:true});roadCast={obj:combat,fn:legacy,descriptor,chain:false};}
__esmLocal20=syncRoadCast;


  function releaseRoadSelector(){if(!roadSelector)return;const h=roadSelector;if(!(h.chain&&W.KVPV_HOOK_CHAIN?.remove?.(h.obj,'_f7t','12-basic-outside-road-selector'))&&h.obj._f7t===h.fn){if(h.descriptor)Object.defineProperty(h.obj,'_f7t',h.descriptor);else delete h.obj._f7t;}roadSelector=null;}
__esmLocal22=releaseRoadSelector;


  function syncRoadSelector(selector){

    if(__getKVPV9()?.fast1ms||__getKVPV9()?.combatMode!=='basic8001'&&!roadWait()){releaseRoadSelector();return;}

    if(roadSelector?.obj===selector)return;

    releaseRoadSelector();const descriptor=Object.getOwnPropertyDescriptor(selector,'_f7t'),native=selector._f7t;

    if(descriptor?.configurable===false)return;

    const fn=__captureESMFunction((__esmLocal24=(function(next,active,common,mode,...rest){if(!road()||!owner()||__getKVPV9()?.enabled===false)return next(active,common,mode,...rest);if(roadWait()>0&&Date.now()-lastRoadCast<roadWait())return -1;if(mode!==1&&!(mode===2&&__getKVPV13()?.status?.()?.enabled===true&&__getKVPV13()?.transformed?.()))return -1;const id=Number(W.KVPV_MAP_SKILL_SWEEP?.(this,S.sweep,next)??-1);return id>0?id:-1;})),"fn");

    const token=W.KVPV_HOOK_CHAIN?.install?.(selector,'_f7t','12-basic-outside-road-selector',(next,self,args)=>fn.call(self,next,...args));if(token){roadSelector={obj:selector,fn:selector._f7t,descriptor,chain:true};return;}const legacy=function(...args){return fn.call(this,(...a)=>native.apply(this,a),...args);};Object.defineProperty(legacy,'__KVPV_HOOK_OWNER',{value:'12-basic-outside-road-selector'});Object.defineProperty(selector,'_f7t',{value:legacy,writable:true,configurable:true});roadSelector={obj:selector,fn:legacy,descriptor,chain:false};

  }
__esmLocal23=syncRoadSelector;


  const position=__captureESMFunction((__esmLocal27=(o=>o?.property?.get?.('position'))),"position");

  // Farm-spot anchor ("giữ bãi"): Abigail reported the character abandons its
  // bãi. Audit confirmed why: the old area lock recomputed its centroid around
  // the PLAYER every tick, so the "lock" ratcheted along as the character
  // chased mobs outward; a still-valid far target was never checked against
  // the area (pickAreaTarget only ran after target loss); and an empty area
  // fell back to native selectTar(1,-1), which jumps to any cluster on the
  // map. Fix: anchor is FIXED where the character stands when farming starts
  // on a common scene, remembered per scene so returning from daily/boss
  // activity walks back to the same bãi, far normal targets are rejected in
  // favour of in-area mobs, and an empty bãi waits/returns instead of
  // native-jumping. Native selectTar(1,id) is the client's specific-target
  // call (client-files-game); selectTar(1,-1) is its any-monster scan.
  const AREA_RADIUS=380,AREA_TTL_MS=15000,AREA_CHASE_LIMIT=600,AREA_EMPTY_REANCHOR_MS=20000;
/* ---- [4] Farm map thường: area, anchor, farmGate ---- */
  function farmScene(){
    return normalMapClear()&&!road()&&cachedScope()?.inside!==true&&
      W._Ba?._$a?.SceneUtil?.isCommonScene===true&&W._Ba?._$a?._yo?.ins?.isInMission!==true;
  }
  // Freeze guard (2026-12-18): tick runs at 10ms and this scanned every
  // entity (Object.entries + property.get per role) on every tick, twice
  // when pickAreaTarget followed rememberArea. Bãi membership does not
  // need 10ms freshness; cache the snapshot for 250ms per scene.
  let liveCache={at:0,scene:'',mobs:[]};
  function liveMonsters(){
    const scene=String(W._C?._Mn?._Cn?.currentID??''),now=Date.now();
    if(liveCache.scene===scene&&now-liveCache.at<(Number(W.__KVPV_PERF_GOVERNOR?.level)>=2?500:250))return liveCache.mobs;
    const roles=W._C?._Ba?.instance?.getRoles?.();if(!roles||typeof roles!=='object')return [];
    const out=[];
    for(const [id,r] of Object.entries(roles)){
      if(Number(r?.property?.get?.('type'))!==1)continue;
      const hp=r?.property?.get?.('hp'),p=position(r);
      if(!Array.isArray(hp)||!(Number(hp[0])>0)||!p||![p.x,p.y].every(Number.isFinite))continue;
      out.push({id:String(id),x:Number(p.x),y:Number(p.y)});
    }
    liveCache={at:now,scene,mobs:out};
    return out;
  }
  function areaSceneKey(){return String(W._C?._Mn?._Cn?.currentID??liveScene());}
  function saveArea(){const A=S.area;if(A.scene)S.areaByScene[A.scene]={cx:A.cx,cy:A.cy,at:A.at};}
  function rememberArea(target){
    if(!farmScene())return;
    const p=position(S.role);if(!p||![p.x,p.y].every(Number.isFinite))return;
    const A=S.area,scene=areaSceneKey(),now=Date.now();
    if(A.scene!==scene){
      const saved=S.areaByScene[scene];
      if(saved){A.scene=scene;A.cx=saved.cx;A.cy=saved.cy;A.at=saved.at;A.key=scene;A.emptySince=0;A.reason='restored_after_activity';}
      else{A.scene='';A.key='';A.reason='idle';}
    }
    const mobs=liveMonsters();
    if(A.scene===scene){
      if(A.membersMobs===mobs&&A.members>0){A.at=now;return;} // members only recompute on cache refresh
      A.membersMobs=mobs;
      const members=mobs.filter(m=>{const dx=m.x-A.cx,dy=m.y-A.cy;return dx*dx+dy*dy<=AREA_RADIUS*AREA_RADIUS;}).length;
      A.members=members;
      if(members>0){
        // EXP-zero move (farmGate set expMovePending after 2 zero slices):
        // this bãi has mobs but pays no EXP for the level goal, so re-anchor
        // to the nearest live cluster OUTSIDE the current anchor once. No
        // outside cluster -> stay and clear the flag instead of looping.
        if(A.expMovePending){
          A.expMovePending=false;
          let nearest=null,nearestD2=Infinity;
          for(const m of mobs){const ax=m.x-A.cx,ay=m.y-A.cy;
            if(ax*ax+ay*ay<=AREA_RADIUS*AREA_RADIUS)continue;
            const dx=m.x-p.x,dy=m.y-p.y,d2=dx*dx+dy*dy;
            if(d2<nearestD2){nearestD2=d2;nearest=m;}}
          if(A.bestSpot&&now-A.bestSpot.at>1800000)A.bestSpot=null;
          const best=A.bestSpot&&A.bestSpot.scene===A.scene&&
            Math.hypot(A.bestSpot.cx-A.cx,A.bestSpot.cy-A.cy)>AREA_RADIUS?A.bestSpot:null;
          if(best){nearest={x:best.cx,y:best.cy};}
          if(nearest){
            A.cx=nearest.x;A.cy=nearest.y;A.at=now;A.emptySince=0;
            A.members=mobs.filter(m=>Math.hypot(m.x-A.cx,m.y-A.cy)<=AREA_RADIUS).length;
            A.switches++;A.expMoves=(A.expMoves||0)+1;if(A.moveFails>0)A.moveFails--;A.reason='reanchored_exp_zero';saveArea();return;
          }
          A.reason='exp_zero_no_other_cluster';A.moveFails=(A.moveFails||0)+1;
        }
        A.at=now;A.emptySince=0;if(A.reason!=='restored_after_activity'&&A.reason!=='exp_zero_no_other_cluster')A.reason='anchored';
        // Remember the densest bãi seen in this scene so a later move can
        // return to a proven spot instead of the nearest unknown cluster.
        if(members>=8&&(!A.bestSpot||A.bestSpot.scene!==A.scene||members>A.bestSpot.members))
          A.bestSpot={scene:A.scene,cx:A.cx,cy:A.cy,members,at:now};
        return;}
      if(!A.emptySince)A.emptySince=now;
      // Bãi truly empty for a while: re-anchor instead of parking forever.
      // Two cases: the character is already fighting at a different cluster
      // (manual relocation) -> anchor at the character; or the character is
      // standing in the empty bãi while live mobs exist elsewhere -> anchor
      // at the nearest live cluster so pickAreaTarget/returnToAnchor walk
      // there. While mobs remain in the bãi this never runs (members>0
      // returned above), so the anchor cannot drift, and farmGate already
      // yielded before rememberArea when daily/quest/rest owns the scene.
      const tp=position(target),nearPlayer=mobs.filter(m=>Math.hypot(m.x-p.x,m.y-p.y)<=AREA_RADIUS).length;
      if(now-A.emptySince>=AREA_EMPTY_REANCHOR_MS&&Math.hypot(p.x-A.cx,p.y-A.cy)>AREA_RADIUS&&nearPlayer>0&&
         tp&&Math.hypot(tp.x-p.x,tp.y-p.y)<=AREA_CHASE_LIMIT){
        A.cx=p.x;A.cy=p.y;A.at=now;A.emptySince=0;A.members=nearPlayer;A.switches++;A.reason='reanchored_empty_spot';saveArea();
      }else if(now-A.emptySince>=AREA_EMPTY_REANCHOR_MS&&mobs.length){
        let nearest=null,nearestD2=Infinity;
        for(const m of mobs){const dx=m.x-p.x,dy=m.y-p.y,d2=dx*dx+dy*dy;
          if(d2<nearestD2){nearestD2=d2;nearest=m;}}
        if(nearest){
          A.cx=nearest.x;A.cy=nearest.y;A.at=now;A.emptySince=0;
          A.members=mobs.filter(m=>Math.hypot(m.x-A.cx,m.y-A.cy)<=AREA_RADIUS).length;
          A.switches++;A.reason='reanchored_empty_spot';saveArea();
        }else A.reason='area_empty_wait_respawn';
      }else A.reason='area_empty_wait_respawn';
      return;
    }
    // First farm target on this scene: anchor where the character stands.
    const tp=position(target);
    if(!tp||Number(target?.property?.get?.('type'))!==1||Math.hypot(tp.x-p.x,tp.y-p.y)>AREA_CHASE_LIMIT)return;
    const near=mobs.filter(m=>Math.hypot(m.x-p.x,m.y-p.y)<=AREA_RADIUS);
    if(!near.length)return;
    A.scene=scene;A.key=scene;A.cx=p.x;A.cy=p.y;A.at=now;A.emptySince=0;A.members=near.length;A.reason='anchored';saveArea();
  }
  function anchorActive(){return farmScene()&&S.area.scene!==''&&S.area.scene===areaSceneKey();}
  function pickAreaTarget(){
    const A=S.area,now=Date.now();
    if(!anchorActive()){A.reason='expired';return null;}
    const p=position(S.role),mobs=liveMonsters();
    if(!p)return null;
    const inArea=mobs.filter(m=>Math.hypot(m.x-A.cx,m.y-A.cy)<=AREA_RADIUS);
    if(!inArea.length){if(!A.emptySince)A.emptySince=now;A.reason='area_empty_wait_respawn';return null;}
    inArea.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
    A.at=now;A.emptySince=0;A.members=inArea.length;A.picks++;A.reason='picked';
    return inArea[0].id;
  }
  function returnToAnchor(role){
    const A=S.area,p=position(role),m=role?.getComponent?.(W._d?._Yct?._zet);
    if(!p||typeof m?.moveTo!=='function')return false;
    const dAnchor=Math.hypot(p.x-A.cx,p.y-A.cy);
    if(dAnchor<=60){S.pathStall.retries=0;S.pathStall.angle=0;A.reason='at_anchor_wait_respawn';return true;}
    pathStallWatch(role,m,'anchor:'+A.key,{x:A.cx,y:A.cy},'return_stall_stopped');
    if(m.running?.()!==true&&Date.now()-S.lastNormalApproach>=800){
      const wp=S.pathStall.angle!==0?detourWaypoint(p,{x:A.cx,y:A.cy},Math.max(40,dAnchor*0.8)):{x:A.cx,y:A.cy};
      S.lastNormalApproach=Date.now();m.moveTo(wp.x,wp.y);S.normalMapMoves++;A.returns++;
    }
    A.reason='returning_to_farm_anchor';return true;
  }
  // Reject a still-valid far normal target: this is the bỏ-bãi path the old
  // code never checked. Bosses (native isBoss) and non-monsters are exempt.
  function farmAnchorGuard(role,combat){
    if(!anchorActive())return false;
    const t=combat?.target,tp=position(t);
    if(!tp||Number(t?.property?.get?.('type'))!==1)return false;
    const A=S.area;
    if(Math.hypot(tp.x-A.cx,tp.y-A.cy)<=AREA_CHASE_LIMIT)return false;
    try{const occ=Number(t?.property?.get?.('occ'));if(Number.isFinite(occ)&&W._ft?._tY?.ins?.isBoss?.(occ)===true)return false;}catch(_){}
    A.farRejects++;
    const now=Date.now(),user=W._Ba?._rJ?._O$?.ins;
    if(now-A.lastGuardAt>=800){
      A.lastGuardAt=now;
      const locked=pickAreaTarget();
      if(locked&&typeof user?.selectTar==='function'){user.selectTar(1,locked);S.targetSearches++;}
      else returnToAnchor(role);
    }
    S.reason='farm_anchor_reject_far_target';return true;
  }

  // Farm yield (Abigail live 2026-12-17): common-scene normal-mob farming
  // held the scene ~12min; daily/quest/red-dot/mail never preempted and an
  // open user panel was closed by the eventual scene transition. Farm stays
  // lease-less (never acquires scene/ui bot lease, P1 tier unchanged): it
  // runs in bounded 90s slices and withdraws on a preempt signal checked
  // at most once per second. Slice expiry with no waiter simply renews.
  // Exempt contexts never slice: boss target, Road, far-ring (outside()
  // already returned), mission and event hold (farmScene excludes both).
  // Anchor (S.area) is untouched here, so resume returns to the same bãi.
  const FARM_SLICE_MS=90000,FARM_CHECK_MS=1000,FARM_GRACE_MS=5000;
  // World-map train limit (Abigail live 2026-12-20: "đừng để nó train ở
  // map thế giới nhiều quá"): at most 2 slices (3min) in a row, then a
  // mandatory 120s rest; every 2nd rest is a 300s long rest. Duty cycle
  // drops from 270/(270+60)=82% to 180/(180+120)=60%, and with the long
  // rest to 360/(360+120+300)=46% over two cycles, so daily/quest/event/
  // boss-reward work gets the scene most of the time. Anchor is kept.
  const FARM_MAX_SLICES=2,FARM_REST_MS=120000,FARM_LONG_REST_MS=300000;
  S.farm={scene:'',startedAt:0,checkedAt:0,signal:'',yieldSrc:'',yieldSince:0,clearSince:0,renewals:0,yields:0,
    slices:0,restUntil:0,rests:0,restKind:'',ratioRests:0,trainMs:0,restMs:0,yieldLatencyMs:null,yieldLatencyMaxMs:0,beastCheckedAt:0,beastSignal:'',expLevel:null,expValue:null,expSliceLevel:null,expSliceValue:null,expPerMin:null,expZeroSlices:0,thinSlices:0,expReason:'exp_sample_warming',progressTarget:'',progressLowestHp:null,progressAt:0,progressCheckedAt:0,hasTarget:false,holdRenewals:0,heldSignal:'',plannerDecision:null};
  function farmSignal(now){
    if(now<Number(W.__KVPV_PANEL_LOCK_UNTIL||0))return 'panel';
    // Quest: hasPriority alone is true for almost every main quest,
    // including kill quests this farm itself progresses — yielding on it
    // would deadlock quest farming. A level goal must NOT yield either:
    // quest-first blocks the far-ring towers, so this common-scene farm is
    // the only EXP owner for e.g. 967/970 (client taskInfo progress).
    // Yield only for a turn-in-ready task (state 2, same gate blocks()
    // uses); panel/daily/red-dot/lease signals below still preempt.
    // Daily trial first (Abigail 2026-12-21): only a timed big event
    // (checked below via cachedHold, rank 5) stays above it; trial pulls
    // farm off the bai before quest/daily/red-dot.
    try{if(cachedHold())return 'event';}catch(_){}
    try{const t=W.KVPV_DAILY_TRIAL;
      if(t?.hasPriority?.()===true)return 'daily_trial';}catch(_){}
    try{const q=(W.KVPV_QUEST_PRIORITY?.statusLite?.()??W.KVPV_QUEST_PRIORITY?.status?.());
      if(q?.priority===true&&Number(q.task?.state)===2)return 'quest';}catch(_){}
    try{const d=__getKVPV4()?.quickState?.();
      if(d?.running===true&&!['rảnh','ranh'].includes(String(d.job||'rảnh')))return 'daily';}catch(_){}
    // Reward work outranks world train: an event hold, or beast-island
    // quota still open (boss/phoenix remaining), pulls farm off the map.
    // Beast status is snapshot-heavy, so cache the signal for 10s.
    try{const F=S.farm;
      if(now-F.beastCheckedAt>=10000){F.beastCheckedAt=now;F.beastSignal='';
        const b=W.KVPV_BEAST_ISLAND?.status?.();
        F.beastDiagnosis=b?.diagnosis||null;F.beastEtaMs=b?.nextBossEtaMs||0;
        try{F.towerDiagnosis=W.KVPV_TQ_AUTO_CONTROL?.status?.()?.diagnosis||null;}catch(_){}
        const q=b?.quota;
        if(b?.enabled!==false&&((q?.boss?.remaining||0)>0||(q?.phoenix?.remaining||0)>0))F.beastSignal='beast_reward';
        // Boss ETA under 60s: yield before respawn so beast entry is not
        // delayed by a farm slice finishing first.
        else if(b?.enabled!==false&&b?.nextBossEtaMs>0&&b.nextBossEtaMs<=60000)F.beastSignal='beast_eta';}
      if(F.beastSignal)return F.beastSignal;}catch(_){}
    // Strongest-team re-entry ETA under 60s pre-yields like beast ETA.
    try{const t=__getKVPV3()?.status?.();S.farm.teamEtaMs=t?.reEnterEtaMs||0;S.farm.teamDiagnosis=t?.diagnosis||null;
      if(t?.enabled!==false&&t?.reEnterEtaMs>0&&t.reEnterEtaMs<=60000)return 'team_eta';}catch(_){}
    // blockingRedIds already folds in pending ACKs; the string sentinel
    // 'red_scan_unavailable' must not park farm forever on a broken scan.
    try{const ids=W.KVPV_RED_DOT_MODULE?.blockingRedIds?.();
      if(Array.isArray(ids)&&ids.some(id=>Number.isSafeInteger(Number(id))&&Number(id)>0))return 'red_dot';
      if(W.KVPV_RED_NAVIGATOR?.status?.()?.pending===true)return 'red_dot';}catch(_){}
    try{const bm=W.KVPV_BOT_MANAGER;
      const sceneHolder=bm?.holder?.('scene')?.file;
      if(sceneHolder&&sceneHolder!=='12-basic-outside.js')return 'scene_lease';
      // Parallel renews its ui lease every tick by design (background
      // claims beside PvE); counting it would yield farm permanently.
      const uiHolder=bm?.holder?.('ui')?.file;
      if(uiHolder&&uiHolder!=='12-basic-outside.js'&&uiHolder!=='01-parallel-actions.js')return 'ui_lease';}catch(_){}
    return '';
  }
/* ---- [5] Sức khỏe lane 8 + chẩn đoán farm ---- */
  function lane8Health(){const F=S.farm;
    return Math.max(0,100-(F.watchdogRests||0)*5-(S.area.moveFails||0)*5-(((F.trainMs+F.restMs)>0&&F.trainMs/(F.trainMs+F.restMs)>0.5)?20:0));}
  function gradeLabel(h){return h>=90?'xuất sắc':h>=70?'ổn':h>=50?'yếu':'nguy cấp';}
  function diagnosisShortText(){const F=S.farm;return (F.restUntil&&Date.now()<F.restUntil?'nghỉ ':'train ')+gradeLabel(lane8Health())+' '+lane8Health()+'/100'+(F.verdictPrev?' '+F.verdictPrev:'');}
  function diagnosisPreferredText(){return (S.farm.longDiagnosisRests||0)>=3?diagnosisShortText():farmDiagnosis();}
  function plannerNextActionText(){const F=S.farm;if(F.signal==='quest'||F.signal==='daily'||F.signal==='event'||F.signal==='panel'||F.signal==='user_ui'||F.signal==='ui_lease'||F.signal==='scene_lease'||F.signal==='red_dot')return 'yield';if(Date.now()<Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0)||Date.now()<Number(W.__KVPV_TQ_HOLD_UNTIL||0))return 'tq_busy';return Math.min(F.beastEtaMs||Infinity,F.teamEtaMs||Infinity)<=60000?'boss_soon':((F.restUntil&&Date.now()<F.restUntil)?'rest':(F.signal?'yield':'train'));}
  function farmDiagnosis(){
    const F=S.farm;
    if(F.restUntil&&Date.now()<F.restUntil){
      const top=Object.entries(F.yieldCounts||{}).sort((a,b)=>b[1]-a[1])[0];
      return 'đang nghỉ '+(F.restKind==='ratio_long'?'dài vì tỉ lệ train vượt 50%':F.restKind==='long'?'dài':'ngắn')+', nhường daily/quest/hoạt động có thưởng'+(top?', hay nhường nhất là '+top[0]+' ('+top[1]+' lần)':'')+', sức khoẻ làn '+lane8Health()+'/100'+((F.downStreak||0)>=2?', đang tụt '+F.downStreak+' lần liên tiếp':'')+((F.healthRecoveries||0)>0?', đã hồi phục '+F.healthRecoveries+' lần':'')+(F.healthMin!==undefined?', khoảng sức khoẻ '+F.healthMin+'–'+F.healthMax:'')+(F.healthSamples?', trung bình '+Math.round(F.healthSum/F.healthSamples):'')+((F.avgLowRests||0)>0?', đã nghỉ dài vì trung bình thấp '+F.avgLowRests+' lần':'')+((F.criticalRests||0)>0?', nghỉ nguy cấp '+F.criticalRests+' lần':'')+((F.gradeTransitions||0)>=5?', sức khoẻ dao động '+F.gradeTransitions+' lần đổi hạng':'')+((F.excellentEntries||0)>0?', đã lên xuất sắc '+F.excellentEntries+' lần':'')+((F.stableRuns||0)>=3?', sức khoẻ ổn định '+F.stableRuns+' lần liên tiếp':'')+((F.volatileEpisodes||0)>0?', đã qua '+F.volatileEpisodes+' đợt dao động':'')+((F.stableMax||0)>=3?', chuỗi ổn định dài nhất '+F.stableMax:'')+((F.volatileRecoveries||0)>0?', đã thoát dao động '+F.volatileRecoveries+' lần':'')+((F.volatileRests||0)>0?', nghỉ dài vì dao động '+F.volatileRests+' lần':'')+((F.rests||0)>0?', tổng '+F.rests+' lần nghỉ':'')+', hạng '+gradeLabel(lane8Health())+(((F.rests||0)>=4&&((F.watchdogRests||0)+(F.ratioRests||0))/F.rests>0.5)?', nghỉ dài chiếm đa số nên trần lát đã giảm còn 1':'')+(F.verdictPrev?', kết luận làn: '+F.verdictPrev:'')+((F.verdictChanges||0)>=5?', kết luận đang đổi liên tục nên trần lát giảm còn 1':'')+((F.diagnosisOverBudget||0)>=3?', chẩn đoán dài vượt ngân sách nên dùng bản ngắn':'');}
    const sig=F.yieldSrc||F.signal;
    const bySignal={quest:'nhường quest trả nhiệm vụ',daily:'nhường daily P1',daily_trial:'nhường thí luyện ngày ưu tiên đầu',event:'nhường hoạt động có thưởng',beast_reward:'nhường Thần Thú Đảo còn quota thưởng',beast_eta:'boss Thần Thú sắp hồi, nhường trước để vào kịp',team_eta:'boss đội mạnh nhất sắp vào lại được, nhường trước để vào kịp',red_dot:'nhường chấm đỏ P1',scene_lease:'nhường việc đang giữ scene',ui_lease:'nhường việc đang giữ giao diện',panel:'đang chờ panel đóng',user_ui:'đang chờ người dùng thao tác'};
    if(sig&&bySignal[sig])return bySignal[sig];
    if(plannerNextActionText()==='tq_busy')return 'đang nhường Thiên Quan vào/giữ ải, farm không kéo di chuyển';
    if(lane8Health()<50)return 'sức khoẻ làn nguy cấp '+lane8Health()+'/100, đang nghỉ dài tự hồi';
    if(lane8Health()<70)return 'sức khoẻ làn yếu '+lane8Health()+'/100, giảm trần lát train';
    if(lane8Health()>=90)return 'sức khoẻ làn xuất sắc '+lane8Health()+'/100, train bình thường';
    if(F.expReason==='farm_exp_zero_move_spot')return 'bãi không cho EXP, đang chuyển bãi';
    if(F.expReason==='farm_spot_thin_move')return 'bãi ít quái, đang chuyển bãi đông hơn';
    const eta=Math.min(F.beastEtaMs>0?F.beastEtaMs:Infinity,F.teamEtaMs>0?F.teamEtaMs:Infinity);
    const ratio=(F.trainMs+F.restMs)>0?Math.round(F.trainMs/(F.trainMs+F.restMs)*100):null;
    const health=lane8Health();
    return 'đang train map thế giới trong trần'+(ratio!==null?' (tỉ lệ train '+ratio+'%)':'')+(Number.isFinite(eta)?', boss kế tiếp còn '+Math.ceil(eta/60000)+' phút':'')+', hết lát sẽ nghỉ nhường việc có thưởng'+(health<70?', sức khoẻ làn thấp '+health+'/100':'')+((F.upStreak||0)>=2?', sức khoẻ đang tăng '+F.upStreak+' lần liên tiếp':'')+(F.healthSamples?', sức khoẻ trung bình '+Math.round(F.healthSum/F.healthSamples):'')+(health<50?', sức khoẻ nguy cấp':'')+(health>=90?', sức khoẻ xuất sắc':'')+((F.gradeTransitions||0)>=5?', sức khoẻ đang dao động':'')+', hạng '+gradeLabel(health)+(((F.rests||0)>=4&&((F.watchdogRests||0)+(F.ratioRests||0))/F.rests>0.5)?', cảnh báo nghỉ dài chiếm trên nửa số lần nghỉ':'')+((F.longRestHighRests||0)>0?', đã '+F.longRestHighRests+' lần nghỉ trong tình trạng đó':'')+(F.verdictPrev?', kết luận làn: '+F.verdictPrev:'')+((F.verdictChanges||0)>=5?', cảnh báo kết luận đổi '+F.verdictChanges+' lần':'');
  }
  // Progress = target HP dropping below lowest seen, or target change/kill.
  // Casting alone is not progress (same rule as farm-stall 30s). Checked at
  // most every 250ms; this is the evidence the live planner arbitrates on.
  function farmProgress(combat,now){
    const F=S.farm;
    if(now-F.progressCheckedAt<250)return F;
    F.progressCheckedAt=now;
    const t=combat?.target;
    const hpArr=t?.property?.get?.('hp');
    const hp=Array.isArray(hpArr)?Number(hpArr[0]):NaN;
    const id=t?String(t?.property?.get?.('id')??t?.id??''):'' ;
    F.hasTarget=!!t&&Number(t?.property?.get?.('type'))===1&&(!Number.isFinite(hp)||hp>0);
    if(!F.hasTarget){F.progressTarget='';F.progressLowestHp=null;return F;}
    if(id&&id!==F.progressTarget){F.progressTarget=id;
      F.progressLowestHp=Number.isFinite(hp)?hp:null;F.progressAt=now;}
    else if(Number.isFinite(hp)&&(F.progressLowestHp===null||hp<F.progressLowestHp)){
      F.progressLowestHp=hp;F.progressAt=now;}
    return F;
  }
  // Live planner consumer: KVPV_BOT_MANAGER.arbitrateWork decides hold/yield.
  // Fallback mirrors it if manager not loaded yet (never leave a
  // progressing bai for weak signals / mandatory rest).
  function farmArbitrate(signal,now){
    const F=S.farm;
    const progressAgeMs=F.progressAt?now-F.progressAt:Infinity;
    let d=null;
    try{d=W.KVPV_BOT_MANAGER?.arbitrateWork?.({signal,hasTarget:F.hasTarget,
      progressAgeMs,stallMs:30000});}catch(_){}
    if(!d){const progressing=F.hasTarget&&progressAgeMs<30000;
      const rank={event:1,smelt:2,smelt_bag_full:2,daily_trial:6,quest:30,daily:30,scene_lease:30,beast_reward:30,red_dot:35}[signal]??50;
      d={action:progressing&&rank>=40?'hold':'yield',signal,rank,progressing,
        reason:progressing&&rank>=40?'progressing_target_hold_bai':'fallback_yield'};}
    F.plannerDecision=d;
    if(d.action==='hold')F.heldSignal=signal;
    return d;
  }
  function farmGate(combat,now){
    const F=S.farm,t=combat?.target;
    let boss=false;
    try{const occ=Number(t?.property?.get?.('occ'));
      boss=Number.isFinite(occ)&&W._ft?._tY?.ins?.isBoss?.(occ)===true;}catch(_){}
    if(!farmScene()||boss||(t&&Number(t?.property?.get?.('type'))!==1)){
      F.scene='';F.startedAt=0;F.signal='';F.yieldSrc='';F.clearSince=0;return '';
    }
    const scene=areaSceneKey();
    if(F.scene!==scene){F.scene=scene;F.startedAt=now;F.checkedAt=0;F.signal='';F.yieldSrc='';F.clearSince=0;F.slices=0;F.restUntil=0;F.progressTarget='';F.progressLowestHp=null;F.progressAt=0;}
    farmProgress(combat,now);
    // Rest never holds a progressing target hostage: cancel rest, keep bai.
    if(F.restUntil&&now<F.restUntil&&farmArbitrate('farm_rest',now).action==='hold'){
      F.restUntil=0;F.slices=0;F.startedAt=now;F.holdRenewals++;}
    if(F.restUntil&&now<F.restUntil)return 'farm_rest';
    if(F.restUntil){F.restMs+=now-(F.restStartedAt||now);F.restUntil=0;F.slices=0;F.startedAt=now;}
    if(!F.startedAt)F.startedAt=now;
    const sliceExpired=now-F.startedAt>=FARM_SLICE_MS;
    const checkMs=F.yieldLatencyMaxMs>2000?250:FARM_CHECK_MS;
    if(sliceExpired||now-F.checkedAt>=checkMs){F.checkedAt=now;F.signal=farmSignal(now);}
    if(F.signal&&farmArbitrate(F.signal,now).action==='hold'){
      // Planner holds the bai: weak/upcoming signal, target progressing.
      F.yieldSrc='';F.clearSince=0;
    }else if(F.signal){
      if(F.yieldSrc!==F.signal){F.yieldSrc=F.signal;F.yieldSince=now;F.yields++;
        // Yield latency: from the 1s signal check that saw the waiter to
        // farm actually withdrawing, so slow yields are measurable.
        F.yieldLatencyMs=Math.max(0,now-F.checkedAt);
        if(F.yieldLatencyMs>F.yieldLatencyMaxMs)F.yieldLatencyMaxMs=F.yieldLatencyMs;
        F.yieldCounts=F.yieldCounts||{};F.yieldCounts[F.signal]=(F.yieldCounts[F.signal]||0)+1;}
      F.clearSince=0;return F.yieldSrc;
    }
    if(sliceExpired){F.trainMs+=FARM_SLICE_MS;
      if(F.trainMs+F.restMs>3600000){F.trainMs=Math.round(F.trainMs/2);F.restMs=Math.round(F.restMs/2);}F.startedAt=now;F.renewals++;F.slices++;
      // Repeated watchdog rests mean spots keep dying: train 1 slice then rest.
      const maxSlices=(((F.watchdogRests||0)>=3||(F.downStreak||0)>=3||(F.gradeTransitions||0)>=5||((F.rests||0)>=4&&((F.watchdogRests||0)+(F.ratioRests||0))/F.rests>0.5)||(F.verdictChanges||0)>=5)&&(F.upStreak||0)<3&&(F.stableRuns||0)<3)?1:FARM_MAX_SLICES;
      if(F.slices>=maxSlices&&farmArbitrate('farm_rest',now).action==='hold'){
        // Root cause of bo bai: mandatory rest fired on schedule even with
        // a live progressing target. Hold: renew slice, no rest, stay.
        F.slices=0;F.holdRenewals++;}
      else if(F.slices>=maxSlices){F.rests++;
        // Measured ratio over the 50% cap forces a long rest even on a
        // short-rest cycle: policy follows the real train share.
        const ratioOver=F.trainMs>=360000&&(F.trainMs+F.restMs)>0&&F.trainMs/(F.trainMs+F.restMs)>0.5;
        // Watchdog: 4 EXP-zero slices means moving spots did not help;
        // stop training longer instead of grinding a dead bãi.
        const watchdogLong=F.expZeroSlices>=4||(S.area.moveFails||0)>=3||lane8Health()<70||((F.healthSamples||0)>=5&&F.healthSum/F.healthSamples<70)||(F.volatileEpisodes||0)>=3;
        const longRest=F.rests%2===0||ratioOver||watchdogLong;
        if(ratioOver&&F.rests%2!==0)F.ratioRests++;
        if(watchdogLong)F.watchdogRests=(F.watchdogRests||0)+1;
        if((F.volatileEpisodes||0)>=3)F.volatileRests=(F.volatileRests||0)+1;
        if(F.rests>=4&&((F.watchdogRests||0)+(F.ratioRests||0))/F.rests>0.5)F.longRestHighRests=(F.longRestHighRests||0)+1;
        const healthNow=lane8Health();
        F.healthTrend=F.healthPrev===undefined?'flat':healthNow>F.healthPrev?'up':healthNow<F.healthPrev?'down':'flat';
        F.downStreak=F.healthTrend==='down'?(F.downStreak||0)+1:0;
        F.upStreak=F.healthTrend==='up'?(F.upStreak||0)+1:0;
        if(F.healthPrev!==undefined&&F.healthPrev<70&&healthNow>=70)F.healthRecoveries=(F.healthRecoveries||0)+1;
        F.healthMin=F.healthMin===undefined?healthNow:Math.min(F.healthMin,healthNow);
        F.healthMax=F.healthMax===undefined?healthNow:Math.max(F.healthMax,healthNow);
        F.healthSum=(F.healthSum||0)+healthNow;F.healthSamples=(F.healthSamples||0)+1;
        if(F.healthSamples>20){F.healthSum=Math.round(F.healthSum/2);F.healthSamples=Math.ceil(F.healthSamples/2);}
        if(F.healthSamples>=5&&F.healthSum/F.healthSamples<70)F.avgLowRests=(F.avgLowRests||0)+1;
        F.healthPrev=healthNow;
        if(healthNow<70)F.lowHealthEpisodes=(F.lowHealthEpisodes||0)+1;
        if(healthNow<50)F.criticalRests=(F.criticalRests||0)+1;
        const gradeNow=healthNow>=90?'excellent':healthNow>=70?'ok':healthNow>=50?'weak':'critical';
        const verdictNow=healthNow<50?'critical':(F.volatileEpisodes||0)>=3?'volatile':(F.rests>=4&&((F.watchdogRests||0)+(F.ratioRests||0))/F.rests>0.5)?'resting':healthNow>=90?'excellent':'ok';
        if(farmDiagnosis().length>240){F.longDiagnosisRests=(F.longDiagnosisRests||0)+1;F.diagnosisOverBudget=(F.diagnosisOverBudget||0)+1;}else if(F.diagnosisOverBudget>0)F.diagnosisOverBudget--;
        if(F.verdictPrev&&F.verdictPrev!==verdictNow)F.verdictChanges=(F.verdictChanges||0)+1;
        else if(F.verdictPrev===verdictNow&&F.verdictChanges>0)F.verdictChanges--;
        F.verdictPrev=verdictNow;
        if(F.gradePrev&&F.gradePrev!==gradeNow)F.gradeTransitions=(F.gradeTransitions||0)+1;
        if(gradeNow==='excellent'&&F.gradePrev!=='excellent')F.excellentEntries=(F.excellentEntries||0)+1;
        if(F.gradePrev===gradeNow&&F.gradeTransitions>0)F.gradeTransitions--;
        F.stableRuns=F.gradePrev===gradeNow?(F.stableRuns||0)+1:0;
        F.stableMax=Math.max(F.stableMax||0,F.stableRuns);
        if((F.gradeTransitions||0)>=5&&!F.volatileActive){F.volatileActive=true;F.volatileEpisodes=(F.volatileEpisodes||0)+1;}
        if((F.gradeTransitions||0)<5){if(F.volatileActive){F.volatileRecoveries=(F.volatileRecoveries||0)+1;if(F.volatileEpisodes>0)F.volatileEpisodes--;}F.volatileActive=false;}
        F.gradePrev=gradeNow;
        F.restKind=watchdogLong?'watchdog_long':ratioOver?'ratio_long':longRest?'long':'short';
        F.restStartedAt=now;
        // Align rest to the next boss: never oversleep a boss window by
        // resting past its ETA when the ETA is sooner than the rest.
        const bossEta=Math.min(F.beastEtaMs>0?F.beastEtaMs:Infinity,F.teamEtaMs>0?F.teamEtaMs:Infinity);
        const restMs=longRest?FARM_LONG_REST_MS:FARM_REST_MS;
        if(Number.isFinite(bossEta)&&bossEta<restMs)F.bossAlignedRests=(F.bossAlignedRests||0)+1;
        F.restUntil=now+(Number.isFinite(bossEta)&&bossEta<restMs?Math.max(60000,bossEta):restMs);return 'farm_rest';}
      // EXP proof per 90s slice while a level goal is open: zero EXP for
      // 2+ slices is named (farm_exp_zero_level_goal) instead of silently
      // farming forever. No invented better map: farm stays, reason shows.
      // Thin bãi (1-2 mobs) for 2 slices: spotGrade measured it last
      // round, now act on it and move to a denser cluster.
      if((S.area.members||0)>0&&(S.area.members||0)<=2){F.thinSlices++;
        if(F.thinSlices>=2){S.area.expMovePending=true;F.expReason='farm_spot_thin_move';F.thinSlices=0;}}
      else F.thinSlices=0;
      try{const u=W._Ba?._rJ?._O$?.ins,lv=Number(u?.level),ex=Number(u?.exp);
        const goal=(W.KVPV_QUEST_PRIORITY?.statusLite?.()??W.KVPV_QUEST_PRIORITY?.status?.())?.levelGoal;
        if(Number.isSafeInteger(lv)&&Number.isFinite(ex)&&F.expSliceLevel!==null){
          const gained=lv===F.expSliceLevel?ex-F.expSliceValue:(lv>F.expSliceLevel?1:0);
          F.expPerMin=gained>0?Math.round(gained/(FARM_SLICE_MS/60000)*10)/10:0;
          if(goal&&gained<=0){F.expZeroSlices++;F.expReason='farm_exp_zero_level_goal';
            // Two zero slices (~3min) is proof this bãi pays nothing for
            // the level goal: ask rememberArea to move the anchor to a
            // different live cluster instead of farming here forever.
            if(F.expZeroSlices>=2){S.area.expMovePending=true;F.expReason='farm_exp_zero_move_spot';}}
          else{F.expZeroSlices=0;F.expReason=gained>0?'measured_user_exp':'exp_zero_no_level_goal';
            // EXP flowing again: forgive watchdog history so the slice
            // cap returns to normal instead of staying shrunk forever.
            if(gained>0&&F.watchdogRests>0)F.watchdogRests--;}
        }
        if(Number.isSafeInteger(lv)&&Number.isFinite(ex)){F.expSliceLevel=lv;F.expSliceValue=ex;F.expLevel=lv;F.expValue=ex;}
      }catch(_){}}
    if(F.yieldSrc){
      if(!F.clearSince)F.clearSince=now;
      if(now-F.clearSince<FARM_GRACE_MS)return F.yieldSrc;
      F.yieldSrc='';F.clearSince=0;F.startedAt=now;
    }
    return '';
  }

/* ---- [6] Tiếp cận mục tiêu (approachRoad / approachNormalMap) ---- */
  // Owner-side stall watchdog for paths this module issues on road/farm maps.
  // A native path can stay running()===true on a blocked waypoint (the same
  // documented failure 09-range-keeper310 self-heals on common scenes), and
  // every waypoint gate below waits on running()!==true, so on road scenes
  // (sceneType 41) and anchor returns the actor would stand still forever.
  // No movement >=1200ms while the path runs stops it so the next tick
  // re-issues; two consecutive stalls at the same spot alternate a 30-degree
  // detour until the goal distance improves by 5. Counters in S.pathStall.
  function pathStallWatch(role,m,goalKey,goal,reason){
    const raw=position(role),p=raw?{x:Number(raw.x),y:Number(raw.y)}:null;
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||typeof m?.running!=='function')return;
    if(S.pathStall.key!==goalKey){S.pathStall.key=goalKey;S.pathStall.retries=0;S.pathStall.angle=0;S.pathStall.best=Infinity;S.pathStall.at=0;}
    const d=Math.hypot(p.x-goal.x,p.y-goal.y);
    if(d<S.pathStall.best-5){S.pathStall.best=d;S.pathStall.retries=0;S.pathStall.angle=0;}
    if(m.running?.()!==true){S.pathStall.at=0;return;}
    const now=Date.now();
    if(!S.pathStall.at){S.pathStall.at=now;S.pathStall.x=p.x;S.pathStall.y=p.y;return;}
    if(now-S.pathStall.at<1200)return;
    if(Math.hypot(p.x-S.pathStall.x,p.y-S.pathStall.y)<0.5){
      try{m.stop?.();}catch(e){S.lastError=String(e?.message??e);}
      S.pathStall.stops++;S.pathStall.retries++;
      if(S.pathStall.retries>=2)S.pathStall.angle=(S.pathStall.retries%2?1:-1)*Math.PI/6;
      S.reason=reason;
    }
    S.pathStall.at=now;S.pathStall.x=p.x;S.pathStall.y=p.y;
  }
  // Waypoint for a detour leg: the goal-to-actor direction rotated by the
  // current stall angle, at the given radius from the goal.
  function detourWaypoint(from,goal,dist){
    const dx=Number(from?.x)-goal.x,dy=Number(from?.y)-goal.y,dd=Math.hypot(dx,dy);
    const ux=dd>1e-6?dx/dd:1,uy=dd>1e-6?dy/dd:0;
    const a=S.pathStall.angle,ca=Math.cos(a),sa=Math.sin(a);
    return {x:goal.x+(ux*ca-uy*sa)*dist,y:goal.y+(ux*sa+uy*ca)*dist};
  }
  function roadDistance(role,combat){const a=position(role),b=position(combat?.target);return a&&b&&[a.x,a.y,b.x,b.y].every(Number.isFinite)?Math.hypot(a.x-b.x,a.y-b.y):null;}
__esmLocal28=roadDistance;


  function roadClose(role,combat){const d=roadDistance(role,combat);return d!==null&&d<=(__getKVPV9()?.approachDistance??80);}
__esmLocal29=roadClose;


  function approachRoad(role,combat){if(!road())return false;

    if(roadClose(role,combat))return false;

    S.reason='road_closing_to_melee';const p=position(combat.target),m=role.getComponent?.(W._d?._Yct?._zet);

    if(__getKVPV3()?.priority?.()||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)||(!roadForce()&&combat.isCooldown?.()!==false)||[3,4].includes(m?._fut))return true;

    if(!p||![p.x,p.y].every(Number.isFinite)||typeof m?.moveTo!=='function')return true;

    const aRoad=position(role);
    if(aRoad)pathStallWatch(role,m,'road',p,'road_stall_stopped');
    if(m?.running?.()===true)return true;
    if(Date.now()-(S.lastApproach??-Infinity)>=1000){
      S.lastApproach=Date.now();
      const dd=aRoad?Math.hypot(Number(aRoad.x)-p.x,Number(aRoad.y)-p.y):NaN;
      const wp=aRoad&&Number.isFinite(dd)&&S.pathStall.angle!==0?detourWaypoint(aRoad,p,Math.max(1,dd-(__getKVPV9()?.approachDistance??80))):{x:p.x,y:p.y};
      m.moveTo(wp.x,wp.y);
    }

    return true;

  }
__esmLocal30=approachRoad;


  function approachNormalMap(role,combat){
    if(!normalMapClear()||combat?.isValidTarget?.()!==true||
       Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)||W._Ba?._rJ?._O$?.ins?.isDead===true)return false;
    const a=position(role),b=position(combat.target),m=role?.getComponent?.(W._d?._Yct?._zet);
    if(!a||!b||![a.x,a.y,b.x,b.y].every(Number.isFinite)||typeof m?.moveTo!=='function')return false;
    const d=Math.hypot(a.x-b.x,a.y-b.y);
    if(d<1)return false;
    // Chỉ khi thật sự inside 1 trong 3 far-ring (Thiên Quan/Linh Lung/Phù
    // Văn) mới dùng vòng 305. scope.physical chỉ là hint map vật lý/flicker
    // một tick: map thường/default 2998 từng bị đọc thành Thiên Quan và áp
    // vòng far-ring ở khoảng cách 0 (lane8 round 99 live). Chưa inside thì
    // áp sát theo tầm native của chính target, không đợi profile TQ.
    const scope=W.KVPV_FAR_SCOPE?.status?.();
    const farKind=['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN'].includes(String(scope?.kind??''))?scope.kind:(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN'].includes(String(scope?.physical??''))?scope.physical:'');const farRing=!!farKind&&scope?.inside===true;
    const band=farRing?null:W.KVPV_TQ_OUTSIDE_BAND?.(combat?.target);
    const requested=Number(farRing?(W.KVPV_FAR_STANDOFF?.goalFor?.(farKind)??(W.__KVPV_FAR_STANDOFF_OFF===true?240:310)):(band?.goal??W.KVPV_TQ_OUTSIDE_RANGE_GOAL??190));
    const ring=Number.isFinite(requested)&&requested>1?requested:310;
    const settle=farRing&&W.__KVPV_FAR_STANDOFF_OFF!==true?0.5:5;
    if(Math.abs(d-ring)<=settle){S.approachStall.since=0;S.approachStall.best=Infinity;
      // Standing on the ring: lease movement to the orbit so the character keeps
      // circling while the cast branch below keeps firing. Casting never checks
      // the mover, only the native range band.
      if(farRing&&(W.KVPV_MOVE_ATTACK?.statusLite?.()??W.KVPV_MOVE_ATTACK?.status?.())?.owner!==true)W.KVPV_MOVE_ATTACK?.owner?.(true,ring);
      return false;
    }
    // Out of band: the active orbit owns the walk back in; never double-move.
    if(W.KVPV_MOVE_ATTACK?.orbitActive?.()===true)return false;
    if(d+2<ring&&m.running?.()===true){try{m.stop?.();}catch(_){}}
    // Movement must never block casting forever: if the native path is
    // swallowed by a moveTo guard or stalls (position not closing for 3s),
    // stop it and let the cast branch run; native range decides the hit.
    const nowMs=Date.now(),err=Math.abs(d-ring);
    if(!S.approachStall.since||err<S.approachStall.best-settle){S.approachStall.since=nowMs;S.approachStall.best=err;}
    if(nowMs-S.approachStall.since>=3000){
      S.approachStall.since=0;S.approachStall.best=Infinity;
      try{m.stop?.();}catch(_){}
      S.reason='approach_stall_cast_fallback';return false;
    }
    if(m.running?.()!==true&&Date.now()-S.lastNormalApproach>=800){
      S.lastNormalApproach=Date.now();
      m.moveTo(b.x+(a.x-b.x)*ring/d,b.y+(a.y-b.y)*ring/d);S.normalMapMoves++;
    }
    S.reason='normal_map_approaching';return true;
  }
__esmLocal31=approachNormalMap;


  const owner=__captureESMFunction((__esmLocal32=(()=>actor&&String(W._Ba?._rJ?._O$?.ins?.actorId??'')===actor&&!W.__KVPV_UNIVERSAL_HALTED)),"owner");
  const liveScene=__captureESMFunction((__esmLocal33=(()=>String(W._Ba?._$a?._yo?.ins?.intoSce?.[0]??''))),"liveScene");
  const prop=__captureESMFunction((__esmLocal70=((o,k)=>o?.property?.get?.(k))),"prop");
  const entityId=__captureESMFunction((__esmLocal71=(o=>String(prop(o,'id')??o?.id??''))),"entityId");
/* ---- [7] Hồ sơ thích nghi (adaptive profile, lưu localStorage) ---- */
  const adaptive={enabled:true,minHits:2,exploreEvery:7,ttlMs:3500,maxPending:64,maxContexts:16,maxSkillsPerContext:32,
    storageKey:'KVPV_ADAPTIVE_COMBO_V1:'+encodeURIComponent(actor),storageLoaded:false,storageStatus:'not_loaded',
    storageError:'',storageRecoveredFrom:'',persistTimer:null,owner:{},target:null,key:'',pending:[],contexts:new Map(),matchedHits:0,ambiguousHits:0,lastError:''};
  function adaptiveKey(target){return liveScene()+'/'+sceneType()+'/'+entityId(target);}
  function adaptiveStorageError(status,error){
    adaptive.storageStatus=status;adaptive.storageError=String(error?.message??error??status).slice(0,200);
    console.warn('[KVPV BASIC10] adaptive profile storage '+status+': '+adaptive.storageError);
  }
  function validAdaptiveProfile(value){
    if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==1||value.actor!==actor||
      !Array.isArray(value.contexts)||value.contexts.length>adaptive.maxContexts)return false;
    return value.contexts.every(c=>{
      if(!c||typeof c!=='object'||Array.isArray(c)||typeof c.map!=='string'||
        !Number.isSafeInteger(Number(c.map))||Number(c.map)<=0||!Number.isSafeInteger(c.sceneType)||
        typeof c.targetId!=='string'||!c.targetId||c.targetId.length>80||
        c.key!==c.map+'/'+c.sceneType+'/'+c.targetId||
        !Number.isSafeInteger(c.casts)||c.casts<0||!Number.isSafeInteger(c.hits)||c.hits<0||c.hits>c.casts||
        !Number.isSafeInteger(c.explorations)||c.explorations<0||
        !Array.isArray(c.skills)||c.skills.length>adaptive.maxSkillsPerContext)return false;
      const seen=new Set();
      return c.skills.every(s=>{
        const id=Number(s?.id);
        if(!Number.isSafeInteger(id)||!(basic(id)||tuyetHoc(id))||seen.has(id)||
          !Number.isSafeInteger(s.attempts)||s.attempts<0||!Number.isSafeInteger(s.hits)||s.hits<0||
          s.hits>s.attempts||!Number.isFinite(s.damage)||s.damage<0)return false;
        seen.add(id);return true;
      });
    });
  }
  function loadAdaptiveProfiles(){
    if(adaptive.storageLoaded)return;
    adaptive.storageLoaded=true;
    if(!actor){adaptiveStorageError('unavailable','actor identity is unavailable');return;}
    try{
      const storage=W.localStorage;
      if(typeof storage?.getItem!=='function')throw Error('localStorage.getItem is not available');
      const raw=storage.getItem(adaptive.storageKey);
      if(raw===null){adaptive.storageStatus='ready';adaptive.storageError='';adaptive.storageRecoveredFrom='';return;}
      const resetAdaptive=reason=>{
        console.warn('[KVPV BASIC10] adaptive profile storage corrupt: '+reason+'; resetting');
        try{storage.removeItem(adaptive.storageKey);}catch(_){}
        adaptive.contexts.clear();adaptive.pending=[];adaptive.matchedHits=0;adaptive.ambiguousHits=0;
        adaptive.storageStatus='ready';adaptive.storageError='';adaptive.storageRecoveredFrom=reason;
      };
      if(typeof raw!=='string'||raw.length>262144){resetAdaptive('stored profile exceeds its size limit');return;}
      let parsed=null;
      try{parsed=JSON.parse(raw);}catch(error){resetAdaptive('stored profile invalid JSON');return;}
      if(!validAdaptiveProfile(parsed)){resetAdaptive('stored profile failed validation');return;}
      for(const row of parsed.contexts){
        adaptive.contexts.set(row.key,{...row,explorations:row.explorations,skills:new Map(row.skills.map(s=>[s.id,{...s,recent:[]}]))});
      }
      adaptive.storageStatus='ready';adaptive.storageError='';adaptive.storageRecoveredFrom='';
    }catch(error){adaptiveStorageError('error',error);}
  }
  function persistAdaptiveProfiles(){
    loadAdaptiveProfiles();
    if(adaptive.storageStatus!=='ready')return false;
    try{
      const contexts=[...adaptive.contexts.values()].map(profile=>({...profile,
        skills:[...profile.skills.values()].slice(0,adaptive.maxSkillsPerContext).map(({id,attempts,hits,damage})=>({id,attempts,hits,damage}))
      }));
      const raw=JSON.stringify({version:1,actor,contexts});
      if(raw.length>262144)throw Error('adaptive profile exceeds its size limit');
      const storage=W.localStorage;
      if(typeof storage?.setItem!=='function')throw Error('localStorage.setItem is not available');
      storage.setItem(adaptive.storageKey,raw);adaptive.storageError='';return true;
    }catch(error){adaptiveStorageError('error',error);return false;}
  }
  function scheduleAdaptivePersistence(){
    loadAdaptiveProfiles();
    if(adaptive.storageStatus!=='ready'||adaptive.persistTimer!==null)return;
    if(typeof W.setTimeout!=='function'){persistAdaptiveProfiles();return;}
    adaptive.persistTimer=W.setTimeout(()=>{adaptive.persistTimer=null;persistAdaptiveProfiles();},1500);
  }
  function flushAdaptivePersistence(){
    if(adaptive.persistTimer!==null){W.clearTimeout?.(adaptive.persistTimer);adaptive.persistTimer=null;}
    return persistAdaptiveProfiles();
  }
  function clearAdaptiveProfile(){
    try{
      if(!actor)throw Error('actor identity is unavailable');
      W.clearTimeout?.(adaptive.persistTimer);adaptive.persistTimer=null;
      const storage=W.localStorage;
      if(typeof storage?.removeItem!=='function')throw Error('localStorage.removeItem is not available');
      storage.removeItem(adaptive.storageKey);adaptive.contexts.clear();adaptive.pending=[];
      adaptive.matchedHits=0;adaptive.ambiguousHits=0;adaptive.storageLoaded=true;
      adaptive.storageStatus='ready';adaptive.storageError='';
      return {ok:true,status:adaptive.storageStatus};
    }catch(error){adaptiveStorageError('error',error);return {ok:false,status:adaptive.storageStatus,error:adaptive.storageError};}
  }
  function adaptiveProfile(target){
    if(!target||!adaptive.enabled||road()||!outside()||Number(prop(target,'type'))!==1)return null;
    loadAdaptiveProfiles();
    const map=liveScene(),type=sceneType(),targetId=entityId(target);
    if(!Number.isSafeInteger(Number(map))||Number(map)<=0||!Number.isSafeInteger(type)||!targetId||targetId.length>80)return null;
    const key=adaptiveKey(target);
    let profile=adaptive.contexts.get(key);
    if(!profile){profile={key,map:liveScene(),sceneType:sceneType(),targetId,casts:0,hits:0,explorations:0,skills:new Map()};}
    adaptive.contexts.delete(key);adaptive.contexts.set(key,profile);
    while(adaptive.contexts.size>adaptive.maxContexts)adaptive.contexts.delete(adaptive.contexts.keys().next().value);
    return profile;
  }
  function detachAdaptiveTarget(){
    const oldKey=adaptive.key;
    if(adaptive.target){try{adaptive.target.off?.(1012,adaptive.owner,adaptiveHit);}catch(e){adaptive.lastError=String(e?.message||e);}}
    adaptive.target=null;adaptive.key='';
    if(oldKey)adaptive.pending=adaptive.pending.filter(c=>c.key!==oldKey);
  }
  function syncAdaptiveTarget(target){
    const valid=adaptive.enabled&&S.enabled&&owner()&&outside()&&!road()&&
      Number(prop(target,'type'))===1&&entityId(target)!=='';
    const key=valid?adaptiveKey(target):'';
    if(target===adaptive.target&&key===adaptive.key)return;
    detachAdaptiveTarget();
    if(!valid)return;
    if(typeof target?.on!=='function'||typeof target?.off!=='function'){adaptive.lastError='target_hit_listener_unavailable';return;}
    adaptive.target=target;adaptive.key=key;adaptiveProfile(target);
    try{target.on(1012,adaptive.owner,adaptiveHit);adaptive.lastError='';}
    catch(e){adaptive.lastError=String(e?.message||e);adaptive.target=null;adaptive.key='';}
  }
  function adaptiveHit(source,marker,damage,flags,receiver){
    if(!adaptive.enabled||!owner()||!outside()||!adaptive.target||
      String(source)!==actor||String(receiver)!==entityId(adaptive.target)||
      adaptive.key!==adaptiveKey(adaptive.target)||!Number.isFinite(Number(damage))||!(Number(damage)>0))return;
    const raw=Number(marker),id=raw/10000,fl=Number(flags)||0;
    if(!Number.isSafeInteger(raw)||raw%10000!==0||!(basic(id)||tuyetHoc(id))||
      (fl&(4|16|32|64|128|256)))return;
    const now=Date.now();
    adaptive.pending=adaptive.pending.filter(c=>now-c.at<=adaptive.ttlMs);
    const matches=[];for(let i=0;i<adaptive.pending.length;i++)
      if(adaptive.pending[i].key===adaptive.key&&adaptive.pending[i].id===id)matches.push(i);
    if(matches.length!==1){if(matches.length>1)adaptive.ambiguousHits++;return;}
    adaptive.pending.splice(matches[0],1);
    const profile=adaptive.contexts.get(adaptive.key);if(!profile)return;
    let sample=profile.skills.get(id);
    if(!sample){sample={id,attempts:0,hits:0,damage:0,recent:[]};profile.skills.set(id,sample);}
    if(!Number.isFinite(sample.damage+Number(damage)))return;
    sample.hits++;sample.damage+=Number(damage);sample.recent.push(Number(damage));
    if(sample.recent.length>12)sample.recent.shift();
    profile.hits++;adaptive.matchedHits++;
    scheduleAdaptivePersistence();
  }
  function recordAdaptiveCast(id,target){
    const profile=adaptiveProfile(target);if(!profile)return;
    const now=Date.now();profile.casts++;
    let sample=profile.skills.get(id);
    if(!sample){sample={id,attempts:0,hits:0,damage:0,recent:[]};profile.skills.set(id,sample);}
    sample.attempts++;
    adaptive.pending=adaptive.pending.filter(c=>now-c.at<=adaptive.ttlMs);
    adaptive.pending.push({key:profile.key,id,at:now});
    if(adaptive.pending.length>adaptive.maxPending)adaptive.pending.shift();
  }
  function rankAdaptive(rows,fallback,target){
    const profile=adaptiveProfile(target);if(!profile)return rows.sort(fallback);
    const explore=profile.casts>0&&profile.casts%adaptive.exploreEvery===0;
    if(explore)profile.explorations++;
    return rankAdaptiveSkills(rows,profile.skills,fallback,explore,adaptive.minHits);
  }
  function adaptiveStatus(){
    const profile=adaptive.contexts.get(adaptive.key);
    adaptive.pending=adaptive.pending.filter(c=>Date.now()-c.at<=adaptive.ttlMs);
    return {enabled:adaptive.enabled,active:!!profile&&adaptive.target!==null,scope:'PvE controller-owned combos',
      minimumMatchedHits:adaptive.minHits,exploreEvery:adaptive.exploreEvery,explorationChecks:profile?.explorations??0,context:adaptive.key||null,
      contexts:adaptive.contexts.size,matchedHits:adaptive.matchedHits,ambiguousHits:adaptive.ambiguousHits,pending:adaptive.pending.length,
      persistence:{status:adaptive.storageStatus,error:adaptive.storageError,recoveredFrom:adaptive.storageRecoveredFrom,actorScoped:true,maxContexts:adaptive.maxContexts},
      lastError:adaptive.lastError,skills:profile?[...profile.skills.values()].map(s=>({
        id:s.id,attempts:s.attempts,matchedHits:s.hits,matchedDamage:s.damage,
        meanDamage:s.hits?s.damage/s.hits:null,
        rankingDamageEstimate:estimateRecentDamage(s.recent,s.hits?s.damage/s.hits:null)
      })):[],ranking:'EWMA of at most 12 recent matched hits (alpha=2/13), lifetime mean fallback',
      note:'Only matched direct damage ranks skills. No matched hit is not treated as a miss; native order remains the fallback.'};
  }
  // Wrapper callbacks only read cached primitive eligibility. Never call
  // isCooldown/status/sync or scope.status from the forced getters.
  const forceReady=__captureESMFunction((__esmLocal34=(c=>false)),"forceReady");
/* ---- [8] Ép chuyển động + hook / bind native ---- */
  function restoreForcedTween(){
    const h=forcedTween;forcedTween=null;if(!h)return;
    try{
      const cur=Object.getOwnPropertyDescriptor(h.obj,'isPlaying');
      if(cur?.get!==h.get||cur?.set!==h.set){
        S.lastError='Foreign animation hook retained; not overwritten';return;
      }
      if(h.own)Object.defineProperty(h.obj,'isPlaying',{
        ...h.own,...(Object.prototype.hasOwnProperty.call(h.own,'value')?{value:h.value}:{})
      });
      else{
        delete h.obj.isPlaying;
        if(h.wrote&&(!h.parent||Object.prototype.hasOwnProperty.call(h.parent,'value')))
          Object.defineProperty(h.obj,'isPlaying',{configurable:true,writable:true,enumerable:true,value:h.value});
      }
    }catch(e){S.lastError=String(e?.message||e);}
  }
__esmLocal35=restoreForcedTween;

  function parentDescriptor(obj,key){
    for(let p=Object.getPrototypeOf(obj);p;p=Object.getPrototypeOf(p)){
      const d=Object.getOwnPropertyDescriptor(p,key);if(d)return d;
    }return null;
  }
__esmLocal36=parentDescriptor;

  // isPlaying is an accessor, not a function: KVPV_HOOK_CHAIN install rejects
  // accessors, and forceReady() is hard-false so this never installs. Legacy only.
  function syncForcedTween(c){
    const obj=forceReady(c)?c?._jh:null;
    if(forcedTween&&forcedTween.obj===obj){
      const d=Object.getOwnPropertyDescriptor(obj,'isPlaying');
      if(d?.get===forcedTween.get&&d?.set===forcedTween.set)return;
      S.lastError='Foreign animation hook changed; not overwritten';
      forcedTween=null;return;
    }
    restoreForcedTween();
    if(!obj||typeof obj!=='object')return;
    const own=Object.getOwnPropertyDescriptor(obj,'isPlaying');
    if((own&&!own.configurable)||(!own&&!Object.isExtensible(obj)))return;
    const parent=own?null:parentDescriptor(obj,'isPlaying');
    let value;try{value=obj.isPlaying;}catch(_){return;}
    let wrote=false;
    const readNative=__captureESMFunction((__esmLocal38=(()=>{try{
      if(own?.get)return own.get.call(obj);
      if(!own&&parent?.get)return parent.get.call(obj);
    }catch(_){}return value;})),"readNative");
    const writeNative=__captureESMFunction((__esmLocal39=(v=>{wrote=true;value=v;try{
      if(own?.set)own.set.call(obj,v);
      else if(!own&&parent?.set)parent.set.call(obj,v);
    }catch(e){S.lastError=String(e?.message||e);}})),"writeNative");
    const get=__captureESMFunction((__esmLocal40=(function(){
      if(this===obj&&forceReady(c)){S.forceAnimationReads++;return false;}
      return readNative();
    })),"get");
    const set=__captureESMFunction((__esmLocal41=(function(v){writeNative(v);})),"set");
    try{
      Object.defineProperty(obj,'isPlaying',{configurable:true,
        enumerable:own?.enumerable??parent?.enumerable??true,get,set});
      forcedTween={obj,own,parent,get,set,get value(){
__esmLocal42=__captureESMMethod(this,"value","get");
return value;},get wrote(){
__esmLocal43=__captureESMMethod(this,"wrote","get");
return wrote;}};
      S.forceAnimationPatched++;
    }catch(e){S.lastError=String(e?.message||e);}
  }
__esmLocal37=syncForcedTween;

  function syncForceContext(c){
    const t=c?.target;
    // Force only native PvE monsters, never players (type 4), Road,
    // hidden tabs, UI interaction, recovery or another combat owner.
    const can=false&&S.enabled&&skillPriority==='basic_force_default'&&owner()&&outside()&&beastReady(c)&&(!road()||roadForce()&&roadClose(S.role,c))&&
      W.document?.hidden!==true&&W._Ba?._rJ?._O$?.ins?.isDead!==true&&
      !__getKVPV3()?.priority?.()&&
      Date.now()>=Number(W.__KVPV_USER_UI_UNTIL||0)&&
      !__getKVPV10()?.shouldBlock?.(t)&&
      Number(t?.property?.get?.('type'))===1&&
      c?.isValidTarget?.()===true&&c?.isValidRange?.()===true;
    S.forceCombat=can?c:null;S.forceTarget=can?t:null;
    S.forceScene=can?liveScene():null;S.forceActive=!!can;
    syncForcedTween(c);
  }
__esmLocal44=syncForceContext;



  function release(){S.forceActive=false;S.forceCombat=null;S.forceTarget=null;restoreForcedTween();S.rapidPoll=false;detachAdaptiveTarget();releaseRoadCast();releaseRoadSelector();__getKVPV9()?.release?.();if(!S.hooks.length&&S.role===null)return;for(const h of S.hooks.slice().reverse()){

    if(h.chain&&W.KVPV_HOOK_CHAIN?.remove?.(h.obj,h.key,'12-basic-outside'))continue;
    if(h.obj[h.key]!==h.fn)continue;

    if(h.descriptor)Object.defineProperty(h.obj,h.key,h.descriptor);else delete h.obj[h.key];

  }S.hooks=[];S.role=null;S.basicReady.clear();S.prefer='basic';S.cursor=0;S.basicCursor=0;}
__esmLocal45=release;


  function hook(obj,key,wrap){const descriptor=Object.getOwnPropertyDescriptor(obj,key);

    if(descriptor&&!descriptor.configurable)throw Error('Cannot hook '+key);

    const token=W.KVPV_HOOK_CHAIN?.install?.(obj,key,'12-basic-outside',(next,self,args)=>wrap((...a)=>next(...a)).apply(self,args));
    if(token){S.hooks.push({obj,key,fn:obj[key],descriptor,chain:true});return;}
    const fn=wrap(obj[key]);Object.defineProperty(fn,'__KVPV_HOOK_OWNER',{value:'12-basic-outside'});Object.defineProperty(obj,key,{value:fn,writable:true,configurable:true,enumerable:!!descriptor?.enumerable});

    S.hooks.push({obj,key,fn,descriptor,chain:false});

  }
__esmLocal46=hook;


  function bind(role,selector,combat){

    if(S.role===role){if(S.hooks.every(__captureESMFunction((__esmLocal48=(h=>hookLive(h.obj,h.key,'12-basic-outside',h.fn,h.chain))),"")))return true;

      S.reason='another_controller_owns_hooks';return false;}

    release();

    try{

      hook(combat,'isCooldown',__captureESMFunction((__esmLocal49=(native=>__captureESMFunction((__esmLocal50=(function(){
        if(this===combat&&forceReady(combat)){S.forceCooldownReads++;return false;}

        

        return native.apply(this,arguments);

      })),""))),""));

      hook(selector,'_f7t',__captureESMFunction((__esmLocal51=(native=>__captureESMFunction((__esmLocal52=(function(active,common,mode){

        if(W.KVPV_SKILL_SWEEP_CALL===true)return native.apply(this,arguments);

        if(!S.enabled||!outside()||!owner()||!beastReady(combat))return native.apply(this,arguments);

        if(__getKVPV3()?.priority?.())return -1;
        if(__getKVPV10()?.shouldBlock?.(combat.target))return -1;

        if(road()&&mode!==1&&!(mode===2&&__getKVPV13()?.status?.()?.enabled===true&&__getKVPV13()?.transformed?.()))return -1;

        if(mode===2&&__getKVPV13())return __callKVPV0(native,this,active,common,mode);

        if(mode!==1)return native.apply(this,arguments);

        if(road()&&!roadClose(role,combat))return -1;

        if(W._Ba?._rJ?._O$?.ins?.isDead===true||combat.isValidTarget?.()!==true||combat.isValidRange?.()!==true||Date.now()-S.lastCast<castGap())return -1;

        // Outside-tower matched-hit evidence lives in this controller. Hand the
        // shared sweep a ranking hook so confirmed per-target damage is actually
        // applied; it only reorders native-ready rows already chosen by the sweep.
        const sweepOptions={rankBasic:(ids,readyRows,fallback)=>
          rankAdaptive(ids.map(id=>[id,readyRows.get(id)]),
            (a,b)=>fallback(Number(a[0]),Number(b[0])),combat.target)
            .map(row=>Number(row[0]))};
        const id=Number(W.KVPV_MAP_SKILL_SWEEP?.(this,S.sweep,native,sweepOptions)??-1);
        if(!pveBasic(id)&&!tuyetHoc(id)&&W.KVPV_FORM_SKILL?.(id)!==true)return -1;
        return id;


      })),""))),""));

      hook(combat,'combat',__captureESMFunction((__esmLocal61=(native=>__captureESMFunction((__esmLocal62=(function(id){

        if(S.enabled&&outside()&&owner()){

          if(__getKVPV3()?.priority?.())return undefined;
          if(__getKVPV10()?.shouldBlock?.(this.target))return undefined;

          if(road()&&!roadClose(role,combat))return undefined;

          if(road()&&!roadForce()&&!pveBasic(id)&&!tuyetHoc(id)&&!(__getKVPV13()?.status?.()?.enabled===true&&__getKVPV13()?.transformed?.()&&__getKVPV13()?.has?.(id))){S.blocked++;return undefined;}

          if(!allowed(Number(id))){S.blocked++;return undefined;}

          if((pveBasic(id)||tuyetHoc(id)||W.KVPV_FORM_SKILL?.(id)===true)&&S.sweep?.pending&&W.KVPV_MAP_SKILL_SWEEP_COMMIT?.(S.sweep,id)!==true){S.blocked++;return undefined;}

          if(Date.now()-S.lastCast<castGap()||W._Ba?._rJ?._O$?.ins?.isDead===true||combat.isValidTarget?.()!==true||combat.isValidRange?.()!==true){W.KVPV_MAP_SKILL_SWEEP_ABORT?.(Number(id));return undefined;}

          S.lastCast=Date.now();S.attempts++;

          if(basic(id)){S.basicAttempts++;S.prefer=tuyetHoc(id)?'basic':'tuyet_hoc';S.basicCursor=(Number(id)-8001+1)%9;}else if(tuyetHoc(id)){S.tuyetHocAttempts++;S.prefer='tuyet_hoc';S.cursor=(Number(id)-1001+1)%8;}

        }

        const result=W.KVPV_SKILL_CAST_VERIFY?.track
          ? W.KVPV_SKILL_CAST_VERIFY.track(Number(id),this.target,()=>native.apply(this,arguments),'12-basic-outside')
          : native.apply(this,arguments);
        W.KVPV_GAP_SKILL_RETREAT?.(S.role,this.target,id);
        if(S.enabled&&outside()&&owner()&&!road()&&Number(prop(this.target,'type'))===1&&
          (basic(Number(id))||tuyetHoc(Number(id))))recordAdaptiveCast(Number(id),this.target);
        return result;

      })),""))),""));

      S.role=role;return true;

    }catch(e){release();throw e;}

  }
__esmLocal47=bind;

  // Normal maps had no recovery: 32-combat-stall only reported the symptom.
  // Watch this controller's own progress counters; after a full minute with no
  // cast, no target search and no approach move while every safety gate is
  // clear, detach/rebind our hooks, reopen the cast gap and make at most three
  // native target selections for this target generation. No new timer, no new
  // sender, and no override of manual/event/UI/dead/hidden policy.
/* ---- [9] Canh kẹt ngoài map + tick ---- */
  function observeOutsideStall(now,role,selector,combat){
    const target=combat?.target;
    const targetKey=[String(target?.property?.get?.('occ')??''),
      String(target?.property?.get?.('id')??target?.id??'')].join('/');
    const key=[String(liveScene()),String(sceneType()),targetKey].join('/');
    const signature=[S.attempts,S.targetSearches,S.normalMapSearches,S.normalMapMoves].join('/');
    const seenGap=now-Number(S.stall.lastSeen||0);
    S.stall.lastSeen=now;
    if(seenGap>outsideStallMs()){S.stall.since=now;return;}
    if(S.stall.key!==key){S.stall.key=key;S.stall.signature=signature;S.stall.since=now;S.stall.selects=0;}
    if(S.stall.signature!==signature){S.stall.signature=signature;S.stall.since=now;return;}
    if(now-S.stall.since<outsideStallMs())return;
    if(now-Number(S.stall.lastAt||0)<OUTSIDE_STALL_COOLDOWN_MS)return;
    S.stall.lastAt=now;S.stall.rearms++;S.stall.lastReason=String(S.reason||'');
    const previousReason=S.reason;
    try{release();}catch(e){S.lastError=String(e?.message??e);}
    S.lastCast=-Infinity;S.rapidPoll=false;
    if(S.sweep){S.sweep.pending=null;S.sweep.lastAt=-Infinity;}
    if(previousReason==='combat_dispatch_wait'){
      try{W.KVPV?.core?.scene?.combat?.forceClaim?.('12-outside-stall',40,'player');}catch(e){S.lastError=String(e?.message??e);}
    }
    const user=W._Ba?._rJ?._O$?.ins;
    if(typeof user?.selectTar==='function'&&S.stall.selects<3&&
       now-Number(S.stall.lastSelectAt||0)>=800){
      S.stall.selects++;S.stall.lastSelectAt=now;S.targetSearches++;
      try{user.selectTar(1,-1);}catch(e){S.lastError=String(e?.message??e);}
    }
    S.reason='outside_stall_rearm';
  }

  let lastTickAt=0;
  function tick(){try{
    const nowMs=Date.now();
    if(Number(W.__KVPV_PERF_GOVERNOR?.level)>=2&&nowMs-lastTickAt<25)return;
    lastTickAt=nowMs;
    if(S.enabled&&S.timer!==null)schedule(pollInterval());

    const hongHoang=sceneType()===17&&owner();
    if(hongHoang){
      const stage=W._Ba?._Co?._Mo?.ins;
      if(stage&&S.hongHoangStage?.model!==stage)
        S.hongHoangStage={model:stage,auto:stage.auto===true};
      if(stage?.auto===true)W.KVPV_STAGE_AUTO?.request?.(stage,'12-honghoang',false,{priority:80,ttlMs:180000});
      release();S.reason='honghoang_chest_collection_no_combat';return;
    }
    if(S.hongHoangStage){
      const previous=S.hongHoangStage;
      if(previous.auto&&previous.model?.auto===false&&W.KVPV_EVENT_PRIORITY?.canStageNow?.('stage:honghoang_return')!==false)W.KVPV_STAGE_AUTO?.release?.('12-honghoang',previous.model,true);
      S.hongHoangStage=null;
    }

    const gap=__getKVPV0()?.pollingGap?.()??0,now=Date.now();if(gap>0&&now-(S.lastPoll??-Infinity)<gap)return;S.lastPoll=now;

    if(__getKVPV8()?.status?.()?.inside===true||__getKVPV5()?.status?.()?.inside===true){release();S.reason='peak_floor9_gather_no_combat';return;}

    if(Number(W._ft?._po?.ins?.getCfgById?.(Number(W._C?._Mn?._Cn?.currentID))?.[7])===69){release();S.reason='quiz_scene_no_combat';return;}

    if(!S.enabled||!owner()||!outside()){release();S.reason=outside()?'disabled_or_actor_changed':'tianquan_yield';return;}

    // Tien Duyen Dai Chien (2812) is split by role: the main keeps the shared
    // package, the clone gathers chests through the marryBattle module. A cast
    // or a 310 ring approach from here retargeted the clone and cancelled the
    // native gather, so the clone never picked anything up.
    if(tienDuyenClone()){release();S.reason='tien_duyen_clone_chest_owner';return;}

    __getKVPV11()?.releaseOutsideScope?.();

    const role=W._C?._Ba?.instance?.getRole?.(Number(actor));

    const selector=role?.getComponent?.(W._d?._Yct?._Eet),combat=role?.getComponent?.(W._d?._Yct?._Het);

    if(!role||typeof selector?._f7t!=='function'||typeof combat?.combat!=='function'){release();S.reason='waiting_components';return;}
    if(Number(combat?.target?.property?.get?.('type'))===4){release();S.reason='player_target_yield_pvp';return;}
    syncAdaptiveTarget(combat.target);
    // Farm withdraws before any selectTar/move/cast below (target search,
    // anchor guard, approach, claim) so waiters can take the scene; the
    // anchor is not re-remembered while yielded, preserving the bãi.
    if(Date.now()<Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0)){release();S.reason='tq_entry_pending_movement_owner';return;}
    const farmYield=farmGate(combat,now);
    if(farmYield){release();S.rapidPoll=false;S.reason='farm_yield_'+farmYield;return;}
    rememberArea(combat.target);
    if(!beastReady(combat)){release();S.reason='beast_collect_or_unverified_boss';return;}

    if(!road()&&normalMapClear()&&W._Ba?._rJ?._O$?.ins?.isDead!==true&&
       Date.now()>=Number(W.__KVPV_USER_UI_UNTIL||0)&&
       !(W.document?.hidden===true&&__getKVPV0()?.config?.pauseWhenHidden===true)){
      observeOutsideStall(now,role,selector,combat);
    }

    // Road BASIC FORCE: preserve the Road module's approach/target acquisition;
    // only take native combat ownership in verified melee range of a monster.
    if(roadForce()){
      releaseRoadCast();releaseRoadSelector();
      if(__getKVPV3()?.priority?.()||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){
        release();S.reason='road_yield_to_owner_or_ui';return;
      }
      if(W._Ba?._rJ?._O$?.ins?.isDead===true||
         (W.document?.hidden===true&&__getKVPV0()?.config?.pauseWhenHidden===true)){
        release();S.reason='road_paused';return;
      }
      const hp=combat.target?.property?.get?.('hp'),
        lost=combat.isValidTarget?.()!==true||Array.isArray(hp)&&Number(hp[0])<=0;
      if(lost){
        release();
        const user=W._Ba?._rJ?._O$?.ins;
        if(typeof user?.selectTar==='function'&&Date.now()-(S.lastAcquire??-Infinity)>=400){
          S.lastAcquire=Date.now();S.targetSearches++;user.selectTar(1,-1);
        }
        S.reason='road_waiting_native_target';return;
      }
      if(Number(combat.target?.property?.get?.('type'))!==1){
        release();S.reason='road_not_monster';return;
      }
      if(approachRoad(role,combat)){release();return;}
      // Avoid learning false ready times from a forced cooldown observation.
      __getKVPV9()?.observe?.(role,combat);
    }
    

    if(road()&&!roadForce()){
      S.rapidPoll=false;

      if(__getKVPV9()?.enabled===false){releaseRoadCast();releaseRoadSelector();if(S.hooks.length||S.role!==null)release();S.reason='road_support_disabled';return;}

      if(S.hooks.length||S.role!==null)release();syncRoadCast(combat);syncRoadSelector(selector);__getKVPV9()?.observe?.(role,combat);

      if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.forceActive=false;restoreForcedTween();S.reason='dead';return;}

      if(W.document?.hidden&&__getKVPV0()?.config?.pauseWhenHidden===true){S.forceActive=false;restoreForcedTween();S.reason='hidden_tab';return;}

      if(__getKVPV3()?.priority?.()||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='road_yield_native';return;}

      const hp=combat.target?.property?.get?.('hp'),lost=combat.isValidTarget?.()!==true||Array.isArray(hp)&&Number(hp[0])<=0;

      if(lost){const user=W._Ba?._rJ?._O$?.ins;if(typeof user?.selectTar==='function'&&Date.now()-(S.lastAcquire??-Infinity)>=400){S.lastAcquire=Date.now();S.targetSearches++;user.selectTar(1,-1);}S.reason='waiting_native_target';return;}

      if(approachRoad(role,combat))return;


      S.reason='road_native_combat';return;

    }

    releaseRoadCast();releaseRoadSelector();if(!bind(role,selector,combat))return;
    syncForceContext(combat);

    __getKVPV9()?.observe?.(role,combat);

    if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='dead';return;}

    if(W.document?.hidden&&__getKVPV0()?.config?.pauseWhenHidden===true){S.reason='hidden_tab';return;}

    S.rapidPoll=W.document?.hidden!==true&&combat.isValidTarget?.()===true&&combat.isValidRange?.()===true&&
      __getKVPV3()?.priority?.()!==true&&Date.now()>=Number(W.__KVPV_USER_UI_UNTIL||0);
    if(S.timer!==null)schedule(pollInterval());
    if(Date.now()-S.lastCast<castGap())return;

    if(road()&&!__getKVPV3()?.priority?.()&&Date.now()>=Number(W.__KVPV_USER_UI_UNTIL||0)){

      const hp=combat.target?.property?.get?.('hp'),lost=combat.isValidTarget?.()!==true||Array.isArray(hp)&&Number(hp[0])<=0;

      const user=W._Ba?._rJ?._O$?.ins;

      if(lost&&typeof user?.selectTar==='function'&&Date.now()-(S.lastAcquire??-Infinity)>=400){S.lastAcquire=Date.now();S.targetSearches++;user.selectTar(1,-1);}

    }

    const targetHp=combat.target?.property?.get?.('hp'),
      lostTarget=combat.isValidTarget?.()!==true||Array.isArray(targetHp)&&Number(targetHp[0])<=0;
    if(lostTarget){
      // Target acquisition must also run in a background tab: the game keeps
      // simulating monsters there, and requiring focus made the default map
      // stop attacking as soon as the player switched away. Only the explicit
      // pauseWhenHidden policy may suppress it.
      if(normalMapClear()&&Date.now()>=Number(W.__KVPV_USER_UI_UNTIL||0)&&
         !(W.document?.hidden===true&&__getKVPV0()?.config?.pauseWhenHidden===true)&&
         Date.now()-S.lastNormalMapSearch>=(Number(W.__KVPV_PERF_GOVERNOR?.level)>=2?1500:800)){
        const user=W._Ba?._rJ?._O$?.ins;
        if(typeof user?.selectTar==='function'){
          S.lastNormalMapSearch=Date.now();S.normalMapSearches++;S.targetSearches++;
          const locked=pickAreaTarget();
          if(locked)user.selectTar(1,locked);
          else if(anchorActive())returnToAnchor(role);
          else user.selectTar(1,-1);
        }
      }
      S.reason=normalMapClear()?'normal_map_searching_native_monster':'waiting_native_target';return;
    }

    if(farmAnchorGuard(role,combat))return;

    if(approachNormalMap(role,combat))return;

    if(approachRoad(role,combat))return;

    if(combat.isValidRange?.()!==true){S.reason='waiting_native_range';return;}

    // Final panel/user-UI check immediately before claim/cast: a panel lock
    // that started after this tick's cached farm check still wins.
    if(farmScene()&&(Date.now()<Number(W.__KVPV_PANEL_LOCK_UNTIL||0)||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))){
      S.reason='farm_yield_'+(Date.now()<Number(W.__KVPV_PANEL_LOCK_UNTIL||0)?'panel':'user_ui');return;
    }

    if(W.KVPV?.core?.scene?.combat?.claim?.('12-basic-outside',30)!==true){release();S.reason='combat_dispatch_wait';return;}

    const id=Number(selector.selectSkill?.());

    if(!allowed(Number(id))){S.reason='waiting_ready_skill_thuong_or_tuyet_hoc';return;}

    combat.combat(id);W.KVPV_GAP_SKILL_RETREAT?.(role,combat.target,id);S.reason=basic(id)?'basic_native_called':'skill_native_called';

  }catch(e){S.lastError=String(e?.message||e);S.reason='error';}}
__esmLocal63=tick;


  

/* ---- [10] status / stop / start / setSkillPriority ---- */
  function status(){return {enabled:S.enabled,active:S.hooks.length>0&&outside(),intervalMs:S.timerMs,activePollMs:skillPriority==='basic_force_default'?1:4,idlePollMs:16,roadPollMs:100,rapidPoll:S.rapidPoll,skillClientWaitMs:null,combo:road()?'native_combat':skillPriority,skillPriority,nextPreferred:skillPriority==='basic_force_default'?'basic':skillPriority==='interleaved'?S.prefer:'tuyet_hoc',
    defaultBasicForce:{enabled:skillPriority==='basic_force_default',active:S.forceActive,skillIds:(W.KVPV_SKILL_CATALOG?.basicIds??[8001,8002,8003,8004,8005,8007,8008,8009,8006,8010,8011,8012,8013]).slice(),cooldownFalseReturns:S.forceCooldownReads,animationFalseReads:S.forceAnimationReads,animationPatched:S.forceAnimationPatched,animationForced:!!forcedTween,serverCooldownModified:false},basicClientWaitMs:road()?null:castGap(),basicAttempts:S.basicAttempts,tuyetHocAttempts:S.tuyetHocAttempts,

    roadMelee:{active:road(),targetSearches:S.targetSearches,basicOnly:roadForce(),basicSkill:roadForce()?[8001,8002,8003,8004,8005,8007,8008,8009,8006,8010,8011,8012,8013]:null,nativeCooldownBypass:roadForce()&&S.forceActive,aoePriority:false,radius:__getKVPV9()?.approachDistance??80,distance:S.role?roadDistance(S.role,S.role.getComponent?.(W._d?._Yct?._Het)):null,fullBasicRotation:true,nativeCombat:road()},normalMapClear:{eligible:normalMapClear()&&outside(),allMaps:true,map:liveScene(),sceneType:sceneType(),targetSearches:S.normalMapSearches,targetType:1,nativeSelection:true,moves:S.normalMapMoves},outsideStall:{...S.stall,waitMs:outsideStallMs(),cooldownMs:OUTSIDE_STALL_COOLDOWN_MS,sinceMs:S.stall.since?Date.now()-S.stall.since:null,pathStallStops:S.pathStall.stops,pathStallAngleDeg:Math.round((S.pathStall.angle||0)*180/Math.PI)},area:{...S.area,ageMs:S.area.at?Date.now()-S.area.at:null,radius:AREA_RADIUS,ttlMs:AREA_TTL_MS,chaseLimit:AREA_CHASE_LIMIT,emptyMs:S.area.emptySince?Date.now()-S.area.emptySince:null,anchored:anchorActive()},farm:{sliceMs:FARM_SLICE_MS,scene:S.farm.scene||null,sliceAgeMs:S.farm.startedAt?Date.now()-S.farm.startedAt:null,sliceRemainingMs:S.farm.startedAt?Math.max(0,FARM_SLICE_MS-(Date.now()-S.farm.startedAt)):null,signal:S.farm.signal||null,yieldSrc:S.farm.yieldSrc||null,yieldedMs:S.farm.yieldSrc&&S.farm.yieldSince?Date.now()-S.farm.yieldSince:null,graceRemainingMs:S.farm.yieldSrc&&S.farm.clearSince?Math.max(0,FARM_GRACE_MS-(Date.now()-S.farm.clearSince)):null,renewals:S.farm.renewals,yields:S.farm.yields,leaseLess:true,expPerMin:S.farm.expPerMin,expZeroSlices:S.farm.expZeroSlices,expReason:S.farm.expReason,expMoves:S.area.expMoves||0,moveSuccessPct:((S.area.expMoves||0)+(S.area.moveFails||0))>0?Math.round((S.area.expMoves||0)/((S.area.expMoves||0)+(S.area.moveFails||0))*100):null,thinSlices:S.farm.thinSlices,restKind:S.farm.restKind||null,restRemainingMs:S.farm.restUntil?Math.max(0,S.farm.restUntil-Date.now()):0,maxSlices:(((S.farm.watchdogRests||0)>=3||(S.farm.downStreak||0)>=3||(S.farm.gradeTransitions||0)>=5||((S.farm.rests||0)>=4&&((S.farm.watchdogRests||0)+(S.farm.ratioRests||0))/S.farm.rests>0.5)||(S.farm.verdictChanges||0)>=5)&&(S.farm.upStreak||0)<3&&(S.farm.stableRuns||0)<3)?1:FARM_MAX_SLICES,restMs:FARM_REST_MS,longRestMs:FARM_LONG_REST_MS,trainMs:S.farm.trainMs,restedMs:S.farm.restMs,trainRatioPct:(S.farm.trainMs+S.farm.restMs)>0?Math.round(S.farm.trainMs/(S.farm.trainMs+S.farm.restMs)*100):null,bestSpot:S.area.bestSpot||null,ratioRests:S.farm.ratioRests,watchdogRests:S.farm.watchdogRests||0,yieldCounts:S.farm.yieldCounts||{},planner:{mode:'live',decision:S.farm.plannerDecision,heldSignal:S.farm.heldSignal||null,holdRenewals:S.farm.holdRenewals,hasTarget:S.farm.hasTarget,progressAgeMs:S.farm.progressAt?Date.now()-S.farm.progressAt:null},topYieldSource:(()=>{const e=Object.entries(S.farm.yieldCounts||{}).sort((a,b)=>b[1]-a[1]);return e.length?{source:e[0][0],count:e[0][1]}:null;})(),bossAlignedRests:S.farm.bossAlignedRests||0,yieldLatencyMs:S.farm.yieldLatencyMs,yieldLatencyMaxMs:S.farm.yieldLatencyMaxMs,checkMs:S.farm.yieldLatencyMaxMs>2000?250:FARM_CHECK_MS,diagnosis:farmDiagnosis(),lane8:{lane8HealthGradeZone:lane8Health()>=90?'top':lane8Health()>=70?'stable':lane8Health()>=50?'weak':'critical',lane8HealthGradeStable:lane8Health()>=70&&lane8Health()<90,lane8HealthGradeEdge:lane8Health()<50||lane8Health()>=90,lane8HealthGradeMid:lane8Health()>=50&&lane8Health()<90,lane8HealthGradeExcellent:lane8Health()>=90,lane8HealthGradeCritical:lane8Health()<50,lane8HealthGradeLow:lane8Health()<70,lane8HealthGradeOk:lane8Health()>=70,lane8HealthGradeShort:true,lane8HealthGradeChars:6,lane8HealthGradeLabel:'hạng '+(lane8Health()>=90?'S':lane8Health()>=70?'A':lane8Health()>=50?'B':'C'),lane8HealthGrade:lane8Health()>=90?'S':lane8Health()>=70?'A':lane8Health()>=50?'B':'C',lane8HealthTierZoneLabel:lane8Health()>=90?'đỉnh':lane8Health()>=70?'ổn định':lane8Health()>=50?'yếu':'nguy cấp',lane8HealthTierZone:lane8Health()>=90?'top':lane8Health()>=70?'stable':lane8Health()>=50?'weak':'critical',lane8HealthTierStable:lane8Health()>=70&&lane8Health()<90,lane8HealthTierEdge:lane8Health()<50||lane8Health()>=90,lane8HealthTierMid:lane8Health()>=50&&lane8Health()<90,lane8HealthTierExcellent:lane8Health()>=90,lane8HealthTierCritical:lane8Health()<50,lane8HealthTierLow:lane8Health()<70,lane8HealthTierOk:lane8Health()>=70,lane8HealthTierShort:true,lane8HealthTierChars:2,lane8HealthTierLabel:'T'+(lane8Health()>=90?3:lane8Health()>=70?2:lane8Health()>=50?1:0),lane8HealthTierPct:Math.round((lane8Health()>=90?3:lane8Health()>=70?2:lane8Health()>=50?1:0)/3*100),lane8HealthTierMax:3,lane8HealthTier:lane8Health()>=90?3:lane8Health()>=70?2:lane8Health()>=50?1:0,lane8HealthZoneLabel:lane8Health()>=90?'đỉnh':lane8Health()>=70?'ổn định':lane8Health()>=50?'yếu':'nguy cấp',lane8HealthZone:lane8Health()>=90?'top':lane8Health()>=70?'stable':lane8Health()>=50?'weak':'critical',lane8HealthStable:lane8Health()>=70&&lane8Health()<90,lane8HealthEdge:lane8Health()<50||lane8Health()>=90,lane8HealthMid:lane8Health()>=50&&lane8Health()<90,lane8HealthGap:Math.abs(lane8Health()-70),lane8HealthSurplus:Math.max(0,lane8Health()-70),lane8HealthDeficit:Math.max(0,70-lane8Health()),lane8HealthRatio:lane8Health()/100,lane8HealthHeadroom:100-lane8Health(),lane8HealthMargin:lane8Health()-50,lane8HealthToNext:lane8Health()>=90?0:lane8Health()>=70?90-lane8Health():lane8Health()>=50?70-lane8Health():50-lane8Health(),lane8HealthBandLabel:lane8Health()>=90?'xuất sắc':lane8Health()>=70?'ổn':lane8Health()>=50?'yếu':'nguy cấp',lane8HealthBand:lane8Health()>=90?'excellent':lane8Health()>=70?'ok':lane8Health()>=50?'weak':'critical',lane8HealthExcellent:lane8Health()>=90,lane8HealthCritical:lane8Health()<50,lane8HealthLow:lane8Health()<70,lane8HealthOk:lane8Health()>=70,lane8HealthPct:lane8Health(),lane8HealthMax:100,lane8HealthScore:lane8Health(),lane8HealthLabel:lane8Health()>=90?'xuất sắc':lane8Health()>=70?'ổn':lane8Health()>=50?'yếu':'nguy cấp',lane8NextActionLabel:lane8Health()<50?'nghỉ dài':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'train giảm trần':'train',lane8NextAction:lane8Health()<50?'rest_long':plannerNextActionText()==='tq_busy'?'yield_tq':lane8Health()<70?'train_capped':'train',lane8DiagnosisHigh:Math.round(100*(lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định').length/40)>=80,lane8DiagnosisUsedPct:Math.round(100*(lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định').length/40),lane8DiagnosisRemaining:40-(lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định').length,lane8DiagnosisBudget:40,lane8DiagnosisWithinBudget:(lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định').length<=40,lane8DiagnosisChars:(lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định').length,lane8Diagnosis:lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định',lane8AlertLabel:lane8Health()<50?'nguy cấp':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu':'ổn',lane8Alert:lane8Health()<50?'critical':plannerNextActionText()==='tq_busy'?'tq_busy':lane8Health()<70?'weak':null,lane8Ok:lane8Health()>=70&&plannerNextActionText()!=='tq_busy',lane8State:((S.farm.signal||plannerNextActionText()==='tq_busy')?'yielding':((S.farm.restUntil&&Date.now()<S.farm.restUntil)?'resting':'train'))+'/'+(lane8Health()>=90?'excellent':lane8Health()>=70?'ok':lane8Health()>=50?'weak':'critical'),farmStateLabel:(S.farm.signal||plannerNextActionText()==='tq_busy')?'nhường việc':((S.farm.restUntil&&Date.now()<S.farm.restUntil)?'đang nghỉ':'đang train'),farmState:(S.farm.signal||plannerNextActionText()==='tq_busy')?'yielding':((S.farm.restUntil&&Date.now()<S.farm.restUntil)?'resting':'train'),farmYielding:!!(S.farm.signal||plannerNextActionText()==='tq_busy'),farmYieldReason:S.farm.signal||(plannerNextActionText()==='tq_busy'?'tq_busy':null),tqDiagnosis:plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':null,plannerTqBusy:plannerNextActionText()==='tq_busy',tqBusy:Date.now()<Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0)||Date.now()<Number(W.__KVPV_TQ_HOLD_UNTIL||0)||W.KVPV_FAR_SCOPE?.status?.()?.inside===true,farRingInside:W.KVPV_FAR_SCOPE?.status?.()?.inside===true,tqHoldMs:Math.max(0,Number(W.__KVPV_TQ_HOLD_UNTIL||0)-Date.now()),tqHold:Date.now()<Number(W.__KVPV_TQ_HOLD_UNTIL||0),tqEntryPendingMs:Math.max(0,Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0)-Date.now()),tqEntryPending:Date.now()<Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0),longFight:!!(S.farm.hasTarget&&S.farm.progressAt&&Date.now()-S.farm.progressAt>15000),spotContested:(S.farm.expZeroSlices||0)>=1&&(S.area.members||0)>0,selfDead:S.reason==='dead',bossDuringRest:!!(S.farm.restUntil&&Date.now()<S.farm.restUntil&&plannerNextActionText()==='boss_soon'),stallImminent:!!(S.farm.hasTarget&&S.farm.progressAt&&Date.now()-S.farm.progressAt>28000),progressAgeMs:S.farm.progressAt?Date.now()-S.farm.progressAt:null,stallRisk:!!(S.farm.hasTarget&&S.farm.progressAt&&Date.now()-S.farm.progressAt>25000),plannerNextAction:plannerNextActionText(),diagnosisOverBudgetHigh:(S.farm.diagnosisOverBudget||0)>=3,farm:diagnosisPreferredText(),tower:S.farm.towerDiagnosis||null,team:S.farm.teamDiagnosis||null,beastSignal:S.farm.beastSignal||null,beast:S.farm.beastDiagnosis||null,phuvan:W.KVPV_PHUVAN_DIAGNOSIS||null,bossAlignedRests:S.farm.bossAlignedRests||0,moveFails:S.area.moveFails||0,moveSuccessPct:((S.area.expMoves||0)+(S.area.moveFails||0))>0?Math.round((S.area.expMoves||0)/((S.area.expMoves||0)+(S.area.moveFails||0))*100):null,topYield:(()=>{const e=Object.entries(S.farm.yieldCounts||{}).sort((a,b)=>b[1]-a[1]);return e.length?e[0][0]:null;})(),healthScore:lane8Health(),lowHealthEpisodes:S.farm.lowHealthEpisodes||0,healthTrend:S.farm.healthTrend||'flat',downStreak:S.farm.downStreak||0,upStreak:S.farm.upStreak||0,healthRecoveries:S.farm.healthRecoveries||0,healthMin:S.farm.healthMin??null,healthMax:S.farm.healthMax??null,healthAvg:S.farm.healthSamples?Math.round(S.farm.healthSum/S.farm.healthSamples):null,healthSamples:S.farm.healthSamples||0,avgLowRests:S.farm.avgLowRests||0,healthGrade:lane8Health()>=90?'excellent':lane8Health()>=70?'ok':lane8Health()>=50?'weak':'critical',criticalRests:S.farm.criticalRests||0,gradeTransitions:S.farm.gradeTransitions||0,gradePrev:S.farm.gradePrev||null,excellentEntries:S.farm.excellentEntries||0,healthVolatile:(S.farm.gradeTransitions||0)>=5,stableRuns:S.farm.stableRuns||0,volatileEpisodes:S.farm.volatileEpisodes||0,stableMax:S.farm.stableMax||0,volatileRecoveries:S.farm.volatileRecoveries||0,volatileRests:S.farm.volatileRests||0,totalRests:S.farm.rests||0,longRestPct:(S.farm.rests||0)>0?Math.round(((S.farm.watchdogRests||0)+(S.farm.ratioRests||0))/S.farm.rests*100):null,longRestHighRests:S.farm.longRestHighRests||0,longRestHigh:(S.farm.rests||0)>=4&&((S.farm.watchdogRests||0)+(S.farm.ratioRests||0))/S.farm.rests>0.5,summary:{health:lane8Health(),grade:lane8Health()>=90?'excellent':lane8Health()>=70?'ok':lane8Health()>=50?'weak':'critical',gradeLabel:gradeLabel(lane8Health()),trainRatioPct:(S.farm.trainMs+S.farm.restMs)>0?Math.round(S.farm.trainMs/(S.farm.trainMs+S.farm.restMs)*100):null,volatileEpisodes:S.farm.volatileEpisodes||0,stableMax:S.farm.stableMax||0,longRestHigh:(S.farm.rests||0)>=4&&((S.farm.watchdogRests||0)+(S.farm.ratioRests||0))/S.farm.rests>0.5,totalRests:S.farm.rests||0,verdictChanges:S.farm.verdictChanges||0,verdictUnstable:(S.farm.verdictChanges||0)>=5,verdictPrev:S.farm.verdictPrev||null,verdict:lane8Health()<50?'critical':(S.farm.volatileEpisodes||0)>=3?'volatile':((S.farm.rests||0)>=4&&((S.farm.watchdogRests||0)+(S.farm.ratioRests||0))/S.farm.rests>0.5)?'resting':lane8Health()>=90?'excellent':'ok',diagnosisShort:diagnosisShortText(),diagnosisLongChars:farmDiagnosis().length,diagnosisLongTooLong:farmDiagnosis().length>240,longDiagnosisRests:S.farm.longDiagnosisRests||0,diagnosisPreferred:(S.farm.longDiagnosisRests||0)>=3?'short':'long',diagnosis:diagnosisPreferredText(),diagnosisChars:diagnosisPreferredText().length,diagnosisWithinBudget:diagnosisPreferredText().length<=240,diagnosisOverBudget:S.farm.diagnosisOverBudget||0,diagnosisOverBudgetHigh:(S.farm.diagnosisOverBudget||0)>=3,plannerHint:(S.farm.restUntil&&Date.now()<S.farm.restUntil)?'rest':(S.farm.signal?'yield':'train'),plannerRestMs:S.farm.restUntil?Math.max(0,S.farm.restUntil-Date.now()):0,plannerBossEtaMs:Math.min(S.farm.beastEtaMs||Infinity,S.farm.teamEtaMs||Infinity)===Infinity?null:Math.min(S.farm.beastEtaMs||Infinity,S.farm.teamEtaMs||Infinity),plannerNextAction:plannerNextActionText(),plannerBossSoon:plannerNextActionText()==='boss_soon',plannerTqBusy:plannerNextActionText()==='tq_busy',tqDiagnosis:plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':null,farmYieldReason:S.farm.signal||(plannerNextActionText()==='tq_busy'?'tq_busy':null),farmYielding:!!(S.farm.signal||plannerNextActionText()==='tq_busy'),farmState:(S.farm.signal||plannerNextActionText()==='tq_busy')?'yielding':((S.farm.restUntil&&Date.now()<S.farm.restUntil)?'resting':'train'),farmStateLabel:(S.farm.signal||plannerNextActionText()==='tq_busy')?'nhường việc':((S.farm.restUntil&&Date.now()<S.farm.restUntil)?'đang nghỉ':'đang train'),lane8State:((S.farm.signal||plannerNextActionText()==='tq_busy')?'yielding':((S.farm.restUntil&&Date.now()<S.farm.restUntil)?'resting':'train'))+'/'+(lane8Health()>=90?'excellent':lane8Health()>=70?'ok':lane8Health()>=50?'weak':'critical'),lane8Ok:lane8Health()>=70&&plannerNextActionText()!=='tq_busy',lane8Alert:lane8Health()<50?'critical':plannerNextActionText()==='tq_busy'?'tq_busy':lane8Health()<70?'weak':null,lane8AlertLabel:lane8Health()<50?'nguy cấp':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu':'ổn',lane8Diagnosis:lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định',lane8DiagnosisChars:(lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định').length,lane8DiagnosisWithinBudget:(lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định').length<=40,lane8DiagnosisBudget:40,lane8DiagnosisRemaining:40-(lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định').length,lane8DiagnosisUsedPct:Math.round(100*(lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định').length/40),lane8DiagnosisHigh:Math.round(100*(lane8Health()<50?'nguy cấp, nghỉ dài tự hồi':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'yếu, giảm trần lát':'ổn định').length/40)>=80,lane8NextAction:lane8Health()<50?'rest_long':plannerNextActionText()==='tq_busy'?'yield_tq':lane8Health()<70?'train_capped':'train',lane8NextActionLabel:lane8Health()<50?'nghỉ dài':plannerNextActionText()==='tq_busy'?'nhường Thiên Quan':lane8Health()<70?'train giảm trần':'train',lane8HealthLabel:lane8Health()>=90?'xuất sắc':lane8Health()>=70?'ổn':lane8Health()>=50?'yếu':'nguy cấp',lane8HealthScore:lane8Health(),lane8HealthMax:100,lane8HealthPct:lane8Health(),lane8HealthOk:lane8Health()>=70,lane8HealthLow:lane8Health()<70,lane8HealthCritical:lane8Health()<50,lane8HealthExcellent:lane8Health()>=90,lane8HealthBand:lane8Health()>=90?'excellent':lane8Health()>=70?'ok':lane8Health()>=50?'weak':'critical',lane8HealthBandLabel:lane8Health()>=90?'xuất sắc':lane8Health()>=70?'ổn':lane8Health()>=50?'yếu':'nguy cấp',lane8HealthToNext:lane8Health()>=90?0:lane8Health()>=70?90-lane8Health():lane8Health()>=50?70-lane8Health():50-lane8Health(),lane8HealthMargin:lane8Health()-50,lane8HealthHeadroom:100-lane8Health(),lane8HealthRatio:lane8Health()/100,lane8HealthDeficit:Math.max(0,70-lane8Health()),lane8HealthSurplus:Math.max(0,lane8Health()-70),lane8HealthGap:Math.abs(lane8Health()-70),lane8HealthMid:lane8Health()>=50&&lane8Health()<90,lane8HealthEdge:lane8Health()<50||lane8Health()>=90,lane8HealthStable:lane8Health()>=70&&lane8Health()<90,lane8HealthZone:lane8Health()>=90?'top':lane8Health()>=70?'stable':lane8Health()>=50?'weak':'critical',lane8HealthZoneLabel:lane8Health()>=90?'đỉnh':lane8Health()>=70?'ổn định':lane8Health()>=50?'yếu':'nguy cấp',lane8HealthTier:lane8Health()>=90?3:lane8Health()>=70?2:lane8Health()>=50?1:0,lane8HealthTierMax:3,lane8HealthTierPct:Math.round((lane8Health()>=90?3:lane8Health()>=70?2:lane8Health()>=50?1:0)/3*100),lane8HealthTierLabel:'T'+(lane8Health()>=90?3:lane8Health()>=70?2:lane8Health()>=50?1:0),lane8HealthTierChars:2,lane8HealthTierShort:true,lane8HealthTierOk:lane8Health()>=70,lane8HealthTierLow:lane8Health()<70,lane8HealthTierCritical:lane8Health()<50,lane8HealthTierExcellent:lane8Health()>=90,lane8HealthTierMid:lane8Health()>=50&&lane8Health()<90,lane8HealthTierEdge:lane8Health()<50||lane8Health()>=90,lane8HealthTierStable:lane8Health()>=70&&lane8Health()<90,lane8HealthTierZone:lane8Health()>=90?'top':lane8Health()>=70?'stable':lane8Health()>=50?'weak':'critical',lane8HealthTierZoneLabel:lane8Health()>=90?'đỉnh':lane8Health()>=70?'ổn định':lane8Health()>=50?'yếu':'nguy cấp',lane8HealthGrade:lane8Health()>=90?'S':lane8Health()>=70?'A':lane8Health()>=50?'B':'C',lane8HealthGradeLabel:'hạng '+(lane8Health()>=90?'S':lane8Health()>=70?'A':lane8Health()>=50?'B':'C'),lane8HealthGradeChars:6,lane8HealthGradeShort:true,lane8HealthGradeOk:lane8Health()>=70,lane8HealthGradeLow:lane8Health()<70,lane8HealthGradeCritical:lane8Health()<50,lane8HealthGradeExcellent:lane8Health()>=90,lane8HealthGradeMid:lane8Health()>=50&&lane8Health()<90,lane8HealthGradeEdge:lane8Health()<50||lane8Health()>=90,lane8HealthGradeStable:lane8Health()>=70&&lane8Health()<90,lane8HealthGradeZone:lane8Health()>=90?'top':lane8Health()>=70?'stable':lane8Health()>=50?'weak':'critical',bossDuringRest:!!(S.farm.restUntil&&Date.now()<S.farm.restUntil&&plannerNextActionText()==='boss_soon'),selfDead:S.reason==='dead',spotContested:(S.farm.expZeroSlices||0)>=1&&(S.area.members||0)>0,longFight:!!(S.farm.hasTarget&&S.farm.progressAt&&Date.now()-S.farm.progressAt>15000),tqEntryPending:Date.now()<Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0),tqEntryPendingMs:Math.max(0,Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0)-Date.now()),tqHold:Date.now()<Number(W.__KVPV_TQ_HOLD_UNTIL||0),tqHoldMs:Math.max(0,Number(W.__KVPV_TQ_HOLD_UNTIL||0)-Date.now()),farRingInside:W.KVPV_FAR_SCOPE?.status?.()?.inside===true,tqBusy:Date.now()<Number(W.__KVPV_TQ_ENTRY_PENDING_UNTIL||0)||Date.now()<Number(W.__KVPV_TQ_HOLD_UNTIL||0)||W.KVPV_FAR_SCOPE?.status?.()?.inside===true,stallRisk:!!(S.farm.hasTarget&&S.farm.progressAt&&Date.now()-S.farm.progressAt>25000),stallImminent:!!(S.farm.hasTarget&&S.farm.progressAt&&Date.now()-S.farm.progressAt>28000),progressAgeMs:S.farm.progressAt?Date.now()-S.farm.progressAt:null,diagnosisShortChars:diagnosisShortText().length},nextBoss:(()=>{const c=[['beast',S.farm.beastEtaMs||0],['team',S.farm.teamEtaMs||0]].filter(x=>x[1]>0).sort((a,b)=>a[1]-b[1]);return c.length?{source:c[0][0],etaMs:c[0][1]}:null;})()},watchdog:{verdict:S.farm.expZeroSlices>=2?'no_exp_progress':(S.area.members||0)===0?'empty_spot':'progressing',expZeroSlices:S.farm.expZeroSlices,members:S.area.members||0},spotScore:Math.round(((S.area.members||0)*10+Math.max(0,Number(S.farm.expPerMin)||0))*10)/10,spotGrade:(S.area.members||0)>=8?'dense':(S.area.members||0)>=3?'ok':(S.area.members||0)>0?'thin':'empty',levelGoalOwner:'farm_common_scene'},adaptiveCombo:adaptiveStatus(),attempts:S.attempts,blockedSkills:S.blocked,reason:S.reason,lastError:S.lastError,

    note:roadForce()?'Road Trial BASIC FORCE runs only against native in-range monsters; approach and target selection stay native.':'Road native combat stays available when BASIC FORCE is disabled.'};}
__esmLocal64=status;


  

  function stop(){S.enabled=false;if(S.timer!=null){(__getKVPV14()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}flushAdaptivePersistence();release();S.reason='stopped';return status();}
__esmLocal65=stop;


  

  function schedule(ms){if(S.timer!==null&&S.timerMs===ms)return;if(S.timer!==null)(__getKVPV14()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timerMs=ms;S.timer=(__getKVPV14()?.timers?.setInterval??W.setInterval)(tick,ms);}
__esmLocal66=schedule;


  function start(){S.enabled=true;schedule(pollInterval());tick();return status();}
__esmLocal67=start;


  function setSkillPriority(value='basic_force_default'){
    if(!['basic_force_default','tuyet_hoc_first','interleaved'].includes(value))throw Error('Skill priority must be basic_force_default, tuyet_hoc_first or interleaved');
    if(value!==skillPriority){S.forceActive=false;restoreForcedTween();S.basicReady.clear();S.basicCursor=0;}skillPriority=value;return status();
  }
__esmLocal68=setSkillPriority;

  function setAdaptiveRanking(enabled=true){adaptive.enabled=!!enabled;if(!adaptive.enabled){detachAdaptiveTarget();flushAdaptivePersistence();}else syncAdaptiveTarget(S.role?.getComponent?.(W._d?._Yct?._Het)?.target);return adaptiveStatus();}
/* ---- [11] KVPV_BASIC10 + api công khai ---- */
  W.KVPV_BASIC10=Object.freeze({start,stop,status,release,sync:tick,setSkillPriority,setAdaptiveRanking,clearAdaptiveProfile,isForceActive:__captureESMFunction((__esmLocal69=(()=>S.forceActive&&roadForce())),"isForceActive")});start();

})),""))();


}
export {getKVPV_BASIC10} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_BASIC10(){return globalThis.KVPV_BASIC10;},
});