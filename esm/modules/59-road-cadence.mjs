/* ===== KVPV SRC =====
 * Nhịp đánh Thí Luyện Đường, scene 41. KVPV_ROAD_CADENCE.
 * Đo cast, hit và hồi của đòn gốc, rồi ưu tiên skill thường đã chứng minh ra damage.
 * Không cưỡng bức animation và không bỏ qua hồi chiêu gốc. basicPriority mặc định bật.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + trạng thái
 *   2. Quan sát cast / trúng (owner, scope, target, cast, hit, observe, report)
 *   3. Chọn skill native (planNativeSelection)
 *   4. API điều khiển (setBasicPriority, start, stop, setCombatMode, setMinCastInterval)
 *   5. KVPV_ROAD_CADENCE
 */
import {getKVPV_BASIC10 as __getKVPV0,getKVPV_BOSS_TEAM as __getKVPV1,getKVPV_DESKTOP_CONTROL as __getKVPV2,getKVPV_ROAD_CADENCE as __getKVPV3} from '../api.mjs';
export function call_KVPV_ROAD_CADENCE_selectSkill1ms(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["selectSkill1ms"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.selectSkill1ms is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE_planNativeSelection(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["planNativeSelection"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.planNativeSelection is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE_setBasicPriority(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["setBasicPriority"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.setBasicPriority is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE_setMinCastInterval(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["setMinCastInterval"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.setMinCastInterval is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE_setCombatMode(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["setCombatMode"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.setCombatMode is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE_start(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["start"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE_observe(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["observe"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.observe is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE_release(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["release"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.release is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE_stop(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["stop"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE_status(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["status"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE_preferredBasic(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["preferredBasic"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE.preferredBasic is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_ROAD_CADENCE__handoff(...args){const target=globalThis["KVPV_ROAD_CADENCE"];const fn=target?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_ROAD_CADENCE._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_effectiveWait_1};
export {__esmLocal2 as local_scopedCombat_2};
export {__esmLocal3 as local_prop_3};
export {__esmLocal4 as local_id_4};
export {__esmLocal5 as local_own_5};
export {__esmLocal6 as local_scope_6};
export {__esmLocal7 as local_target_7};
export {__esmLocal8 as local_cast_8};
export {__esmLocal9 as local_hit_9};
export {__esmLocal10 as local_anonymous_61_25_10};
export {__esmLocal11 as local_release_11};
export {__esmLocal12 as local_observe_12};
export {__esmLocal13 as local_report_13};
export {__esmLocal14 as local_anonymous_89_38_14};
export {__esmLocal15 as local_anonymous_89_146_15};
export {__esmLocal16 as local_anonymous_91_89_16};
export {__esmLocal17 as local_anonymous_93_77_17};
export {__esmLocal18 as local_anonymous_95_72_18};
export {__esmLocal19 as local_anonymous_97_18_19};
export {__esmLocal20 as local_anonymous_100_322_20};
export {__esmLocal21 as local_planNativeSelection_21};
export {__esmLocal22 as local_anonymous_119_38_22};
export {__esmLocal23 as local_anonymous_122_37_23};
export {__esmLocal24 as local_anonymous_123_97_24};
export {__esmLocal25 as local_anonymous_125_28_25};
export {__esmLocal26 as local_anonymous_125_67_26};
export {__esmLocal27 as local_anonymous_127_24_27};
export {__esmLocal28 as local_setBasicPriority_28};
export {__esmLocal29 as local_selectSkill1ms_29};
export {__esmLocal30 as local_start_30};
export {__esmLocal31 as local_stop_31};
export {__esmLocal32 as local_setCombatMode_32};
export {__esmLocal33 as local_setMinCastInterval_33};
export {__esmLocal34 as local_get_basicPriority_34};
export {__esmLocal35 as local_get_enabled_35};
export {__esmLocal36 as local_get_combatMode_36};
export {__esmLocal37 as local_get_minCastIntervalMs_37};
export {__esmLocal38 as local_get_approachDistance_38};
export {__esmLocal39 as local_preferredBasic_39};
export {__esmLocal40 as local__handoff_40};
/* ---- [1] Khởi tạo + trạng thái ---- */
export function initialize(){

/* Road Trial scene41: measure native cast/hit/recovery, prefer a proven basic only. */

(__captureESMFunction((__esmLocal0=(() => {

 'use strict';const W=window,old=__getKVPV3(),carry=old?._handoff?.();old?.stop?.();

 const actor=String(W.__KVPV_OWN_ACTOR_ID||''),carryOk=carry?.actor===actor,samples=carryOk?carry.samples:[];

 let enabled=carryOk?carry.enabled!==false:true;
 let basicPriority=carryOk?carry.basicPriority!==false:true;

 let combatMode=carryOk&&carry.combatMode==='basic8001'?'basic8001':'native';

 let minCastIntervalMs=carryOk&&Number.isSafeInteger(carry.minCastIntervalMs)&&carry.minCastIntervalMs>=0&&carry.minCastIntervalMs<=5000?carry.minCastIntervalMs:0;

 // This only gates client duplicate requests; native cooldown and animation are untouched.
 const effectiveWait=__captureESMFunction((__esmLocal1=(()=>Math.max(80,scopedCombat()?.intervalMs??minCastIntervalMs))),"effectiveWait");
 const scopedCombat=__captureESMFunction((__esmLocal2=(()=>__getKVPV2()?.scopeProfile?.('ROAD_TRIAL')??null)),"scopedCombat");

 // Backfill the same conservative recovery bound for samples carried from the first observer version.

 for(let i=0;i<samples.length-1;i++){const a=samples[i],b=samples[i+1];if(a.readyAt===null&&a.targetId===b.targetId&&a.map===b.map&&b.at>a.at){a.readyAt=b.at;a.recoverySource='next_native_cast_upper_bound';}}

/* ---- [2] Quan sát cast / trúng (owner, scope, target, cast, hit, observe, report) ---- */
 const owner={},S={role:null,combat:null,target:null,rejected:0,error:'',cache:null,cacheAt:-Infinity,
  basicStreak:0,plannedBasic:0,plannedTH:0,unprovenFallbacks:0,planReport:null,planOcc:NaN,planQuality:null};

 const prop=__captureESMFunction((__esmLocal3=((o,k)=>o?.property?.get?.(k))),"prop"),id=__captureESMFunction((__esmLocal4=(o=>String(prop(o,'id')??o?.id??''))),"id");

 const own=__captureESMFunction((__esmLocal5=(()=>actor&&String(W._Ba?._rJ?._O$?.ins?.actorId)===actor&&!W.__KVPV_UNIVERSAL_HALTED)),"own");

 function scope(){const map=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);

  return own()&&Number(W._ft?._po?.ins?.getCfgById?.(map)?.[7])===41&&W._Ba?._cm?._q3t?.ins?.getHasTeamByType?.(1)===true;}
__esmLocal6=scope;


 function target(t){if(S.target===t)return;S.basicStreak=0;if(S.target)S.target.off?.(1012,owner,hit);S.target=null;

  if(t&&typeof t.on==='function'&&typeof t.off==='function'){S.target=t;t.on(1012,owner,hit);}}
__esmLocal7=target;


 function cast(targetId,skillId){try{

  const tar=S.combat?.target,tid=String(targetId);
  if(!scope()||tid!==id(tar)||Number(prop(tar,'type'))!==1)return;

  const skill=Number(skillId),catalog=W.KVPV_SKILL_CATALOG;if(!catalog?.isCombo?.(skill))return;

  target(tar);
  if(catalog.isBasic?.(skill))S.basicStreak=Math.min(2,S.basicStreak+1);
  else if(catalog.isActive?.(skill))S.basicStreak=0;
  const now=Date.now(),previous=samples.at(-1);if(previous&&previous.readyAt===null&&previous.targetId===tid&&now>previous.at){previous.readyAt=now;previous.recoverySource='next_native_cast_upper_bound';}samples.push({at:now,id:skill,targetId:tid,occ:Number(prop(S.target,'occ')),map:Number(W._C?._Mn?._Cn?.currentID),hitAt:null,readyAt:null,damage:0});

  if(samples.length>240)samples.splice(0,samples.length-240);S.cacheAt=-Infinity;

 }catch(e){S.error=String(e);}}
__esmLocal8=cast;


 function hit(source,marker,damage,flags,receiver){try{

  const rid=String(receiver),dmg=Number(damage);
  if(!scope()||String(source)!==actor||rid!==id(S.target)||!(dmg>0)||(Number(flags)&(4|16|32|64|128|256)))return;

  const raw=Number(marker);if(!Number.isSafeInteger(raw)||raw%10000)return;const skill=raw/10000,now=Date.now();

  let row=null;for(const r of samples){if(r.hitAt===null&&r.targetId===rid&&r.id===skill&&now-r.at>=0&&now-r.at<=3500){row=r;break;}}

  if(!row){S.rejected++;return;}row.hitAt=now;row.damage=dmg;S.cacheAt=-Infinity;

 }catch(e){S.error=String(e);}}
__esmLocal9=hit;


 function release(){target(null);if(S.role)S.role.off?.(1039,owner,cast);S.role=null;S.combat=null;}
__esmLocal11=release;


 function observe(role,combat){try{

  if(!enabled||!scope()){release();return;}

  if(S.role!==role){release();if(typeof role?.on!=='function'||typeof role?.off!=='function')return;S.role=role;role.on(1039,owner,cast);}

  S.combat=combat;target(combat?.target);

  const last=samples.at(-1),now=Date.now();

  if(last&&last.readyAt===null&&now>last.at&&id(combat?.target)===last.targetId&&__getKVPV0()?.isForceActive?.()!==true&&combat?.isCooldown?.()===false&&combat?._jh?.isPlaying!==true){last.readyAt=now;last.recoverySource='polled_native_ready';S.cacheAt=-Infinity;}

 }catch(e){S.error=String(e);}}
__esmLocal12=observe;


 function report(){const now=Date.now();if(S.cache&&now-S.cacheAt<1000)return S.cache;S.cacheAt=now;

  const groups=new Map();let matchedHits=0;for(const r of samples){const key=r.occ+'/'+r.id;let g=groups.get(key);if(!g){g={id:r.id,occ:r.occ,casts:0,hits:0,damage:0,cycleDamage:0,cycles:0,cycleMs:0,latencyMs:0};groups.set(key,g);}

   g.casts++;if(r.hitAt!==null){matchedHits++;g.hits++;g.damage+=r.damage;g.latencyMs+=r.hitAt-r.at;if(r.readyAt!==null&&r.readyAt>=r.hitAt){g.cycles++;g.cycleMs+=r.readyAt-r.at;g.cycleDamage+=r.damage;}}}

  const rows=[...groups.values()].map(__captureESMFunction((__esmLocal14=(g=>({id:g.id,occ:g.occ,casts:g.casts,hits:g.hits,meanHitMs:g.hits?Math.round(g.latencyMs/g.hits):null,

   measuredCycles:g.cycles,meanCycleMs:g.cycles?Math.round(g.cycleMs/g.cycles):null,

   damagePerCycleMs:g.cycles?g.cycleDamage/Math.max(1,g.cycleMs):null}))),""));

  const occ=Number(prop(S.combat?.target,'occ')),catalog=W.KVPV_SKILL_CATALOG,candidates=rows.filter(__captureESMFunction((__esmLocal18=(r=>r.occ===occ&&catalog?.isBasic?.(r.id)===true&&r.hits>=8&&r.measuredCycles>=8&&r.hits/r.casts>=.8)),""));

  candidates.sort(__captureESMFunction((__esmLocal19=((a,b)=>b.damagePerCycleMs-a.damagePerCycleMs)),""));

  const inside=scope(),scoped=scopedCombat();
  S.cache={enabled,basicPriority,basicStreak:S.basicStreak,plannedBasic:S.plannedBasic,plannedTH:S.plannedTH,
   unprovenFallbacks:S.unprovenFallbacks,combatMode:scoped?.mode??combatMode,minCastIntervalMs:Math.max(80,scoped?.intervalMs??minCastIntervalMs),approachDistance:scoped?.distance??80,nativeCombat:true,clientSkillWaitMs:null,pollIntervalMs:100,inside,active:enabled&&inside&&!!S.role,casts:samples.length,matchedHits,

   preferredBasic:candidates.length>=2?candidates[0].id:null,reason:!enabled?'disabled':!inside?'waiting_road_scene':candidates.length>=2?'measured_basic_preferred':'collecting_8_hits_and_cycles_per_basic',rows,rejected:S.rejected,lastError:S.error,

   note:'One direct damage confirmation per cast; Recovery uses native-ready polling or next native cast as an upper bound, not a server throughput limit. Native skill selection; 80ms minimum client cast spacing unless a longer scoped interval is configured; original skill rows remain unchanged. Server cooldown is not modified.'};return S.cache;

 }
__esmLocal13=report;


 // Supply a native selector with a ready-skill subset. Never touch cooldown rows,
 // send combat RPCs, or fabricate skill readiness. Unverified targets use native order.
/* ---- [3] Chọn skill native (planNativeSelection) ---- */
 function planNativeSelection(active,common,mode){
  if(!enabled||!basicPriority||!scope()||Number(mode)!==1||((scopedCombat()?.mode??combatMode)!=='native'))return null;
  const now=Date.now();
  if(now<Number(W.__KVPV_USER_UI_UNTIL||0)||__getKVPV1()?.priority?.()===true||
     W._Ba?._rJ?._O$?.ins?.isDead===true||W.document?.hidden===true)return null;
  const combat=S.combat,tar=combat?.target;
  if(!combat||!tar||S.target!==tar||combat.isValidTarget?.()!==true||
     combat.isValidRange?.()!==true||combat.isCooldown?.()!==false||
     combat?._jh?.isPlaying===true)return null;
  const occ=Number(prop(tar,'occ')),rep=report(),catalog=W.KVPV_SKILL_CATALOG;
  // Quality only changes when report() rebuilds (new cache object) or occ changes.
  if(S.planReport!==rep||S.planOcc!==occ){
   const measured=rep.rows.filter(__captureESMFunction((__esmLocal22=(r=>r.occ===occ&&catalog?.isBasic?.(r.id)===true&&r.hits>=8&&
      r.measuredCycles>=8&&r.casts>0&&r.hits/r.casts>=.8&&Number.isFinite(r.damagePerCycleMs))),""));
   S.planReport=rep;S.planOcc=occ;
   S.planQuality=measured.length>=2?new Map(measured.map(__captureESMFunction((__esmLocal23=(r=>[r.id,r.damagePerCycleMs])),""))):null;
  }
  const quality=S.planQuality;
  if(!quality){S.unprovenFallbacks++;return null;}
  const basics=[],th=[];
  for(const list of [active,common]){if(!Array.isArray(list))continue;
   for(const row of list){if(!Array.isArray(row))continue;const readyAt=Number(row[1]);
    if(!Number.isFinite(readyAt)||readyAt>=now)continue;
    if(quality.has(Number(row[0])))basics.push(row);
    if(catalog?.isActive?.(row[0])===true)th.push(row);}}
  basics.sort(__captureESMFunction((__esmLocal26=((a,b)=>
    quality.get(Number(b[0]))-quality.get(Number(a[0])))),""));
  if(S.basicStreak>=2&&th.length){S.plannedTH++;return {kind:'tuyet_hoc',rows:th};}
  if(basics.length){S.plannedBasic++;return {kind:'proven_basic',rows:basics};}
  return null;
 }
__esmLocal21=planNativeSelection;

/* ---- [4] API điều khiển (setBasicPriority, start, stop, setCombatMode) ---- */
 function setBasicPriority(value=true){basicPriority=!!value;S.cacheAt=-Infinity;return report();}
__esmLocal28=setBasicPriority;

 function selectSkill1ms(){return -1;}
__esmLocal29=selectSkill1ms;

 function start(){enabled=true;S.cacheAt=-Infinity;return report();}
__esmLocal30=start;


 function stop(){enabled=false;release();S.cacheAt=-Infinity;return report();}
__esmLocal31=stop;


 function setCombatMode(mode){if(mode!=='native'&&mode!=='basic8001')throw Error('Invalid Road combat mode');combatMode=mode;S.cacheAt=-Infinity;return report();}
__esmLocal32=setCombatMode;


 function setMinCastInterval(ms){if(!Number.isSafeInteger(ms)||ms<0||ms>5000)throw Error('Road interval must be 0..5000ms');minCastIntervalMs=ms;S.cacheAt=-Infinity;return report();}
__esmLocal33=setMinCastInterval;


/* ---- [5] KVPV_ROAD_CADENCE ---- */
 W.KVPV_ROAD_CADENCE=Object.freeze({fast1ms:false,selectSkill1ms,planNativeSelection,setBasicPriority,get basicPriority(){
__esmLocal34=__captureESMMethod(this,"basicPriority","get");
return basicPriority;},get enabled(){
__esmLocal35=__captureESMMethod(this,"enabled","get");
return enabled;},get combatMode(){
__esmLocal36=__captureESMMethod(this,"combatMode","get");
return scopedCombat()?.mode??combatMode;},get minCastIntervalMs(){
__esmLocal37=__captureESMMethod(this,"minCastIntervalMs","get");
return effectiveWait();},get approachDistance(){
__esmLocal38=__captureESMMethod(this,"approachDistance","get");
return scopedCombat()?.distance??80;},setMinCastInterval,setCombatMode,start,observe,release,stop,status:report,preferredBasic:__captureESMFunction((__esmLocal39=(()=>enabled&&scope()?report().preferredBasic:null)),"preferredBasic"),_handoff:__captureESMFunction((__esmLocal40=(()=>({actor,samples,enabled,combatMode,basicPriority,minCastIntervalMs}))),"_handoff")});

})),""))();


}
export {getKVPV_ROAD_CADENCE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_ROAD_CADENCE(){return globalThis.KVPV_ROAD_CADENCE;},
});