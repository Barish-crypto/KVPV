/* ===== KVPV SRC =====
 * Ghi nhận skill nhân vật vừa thả.
 * Đọc tín hiệu cast gốc, gồm 1039 của chính actor, map, và lịch sử skill có giới hạn.
 * Không đổi thứ tự chọn skill, không sửa hồi chiêu, không trở thành người gửi đòn thứ hai.
 * PvP và controller từng map vẫn giữ quyền gửi.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Trạng thái S + rotation + verify
 *   2. Lane đồng hành: đo damage, trạng thái (companionLanes)
 *   3. Visual hook: wrapper, sync, release
 *   4. Visual governor (sampleVisualGovernor, configureVisual)
 *   5. Chain kiểm chứng cast (chainGate, chainBegin, chainArm)
 *   6. Theo dõi cast: attachRole, expectCast, castWithVerify, observeCast
 *   7. Dọn verify + onServerDamage
 *   8. Hit watch: attachHit, syncHitWatch, onNativeCast
 *   9. scan + stop / start / status
 *   10. KVPV_SKILL_CAST_VERIFY / KVPV_SKILL_ASYNC_OBSERVER / KVPV_COMBAT_VISUAL
 */
import {getKVPV_SKILL_ASYNC_OBSERVER as __getKVPV0,getKVPV_V1 as __getKVPV1} from '../api.mjs';
export function call_KVPV_SKILL_ASYNC_OBSERVER_scan(...args){const target=globalThis["KVPV_SKILL_ASYNC_OBSERVER"];const fn=globalThis["KVPV_SKILL_ASYNC_OBSERVER"]?.["scan"];if(typeof fn!=='function')throw Error("KVPV_SKILL_ASYNC_OBSERVER.scan is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_SKILL_ASYNC_OBSERVER_start(...args){const target=globalThis["KVPV_SKILL_ASYNC_OBSERVER"];const fn=globalThis["KVPV_SKILL_ASYNC_OBSERVER"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_SKILL_ASYNC_OBSERVER.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_SKILL_ASYNC_OBSERVER_stop(...args){const target=globalThis["KVPV_SKILL_ASYNC_OBSERVER"];const fn=globalThis["KVPV_SKILL_ASYNC_OBSERVER"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_SKILL_ASYNC_OBSERVER.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_SKILL_ASYNC_OBSERVER_status(...args){const target=globalThis["KVPV_SKILL_ASYNC_OBSERVER"];const fn=globalThis["KVPV_SKILL_ASYNC_OBSERVER"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_SKILL_ASYNC_OBSERVER.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_3_1_0};
export {__esmLocal1 as local_owned_1};
export {__esmLocal2 as local_role_2};
export {__esmLocal3 as local_scan_3};
export {__esmLocal4 as local_anonymous_19_34_4};
export {__esmLocal5 as local_anonymous_22_56_5};
export {__esmLocal6 as local_anonymous_26_22_6};
export {__esmLocal7 as local_stop_7};
export {__esmLocal8 as local_start_8};
export {__esmLocal9 as local_anonymous_36_228_9};
export {__esmLocal10 as local_status_10};
export function initialize(){
/* Async skill readiness observer: never casts or overrides cooldown/animation.
 * Combat remains the sole native sender. */
(__captureESMFunction((__esmLocal0=(() => {
 'use strict';
 const W=window,old=__getKVPV0();old?.stop?.();
 W.KVPV_COMBAT_VISUAL?.stop?.();
 const actor=String(W.__KVPV_OWN_ACTOR_ID??'');
 // Native actorId/source arrive as number or string; precompute both forms
 // so hot ownership checks compare directly instead of String() per call.
 // actorIdNum is NaN unless actor is the canonical decimal of actorNum, so
 // a numeric id matches exactly when String(id)===actor would have.
 const actorNum=Number(actor),actorIdNum=String(actorNum)===actor?actorNum:NaN;
 const catalog=W.KVPV_SKILL_CATALOG;
 const ids=catalog?[...catalog.basicIds,...catalog.activeIds]:[8001,8002,8003,8004,8005,8007,8008,8009,8006,1001,1002,1003,1004,1005,1006,1007,1008];
/* ---- [1] Trạng thái S + rotation + verify ---- */
 const S={timer:null,enabled:true,busy:false,checks:0,updatedAt:0,reason:'waiting_role',skills:[],nativeSkills:[],error:''};
 const rotation={owner:{},role:null,total:0,lastAt:0,lastMap:null,lastSkill:null,repeatStreak:0,
   recent:[],byMap:new Map(),error:''};
 // Expected-vs-observed skill emission. 1039 is published by the native client
 // when the cast animation/effect starts; matching the exact skill id proves the
 // client emitted the requested skill, not that the server accepted or hit.
const verify={seq:0,ttlMs:1500,maxPending:64,pending:[],recent:[],confirmed:0,expired:0,mismatch:0,superseded:0,
  unexpected:0,ambiguous:0,byId:Object.create(null),lastAt:0,lastError:'',
  server:{confirmed:0,ambiguous:0,attributedAmbiguous:0,filtered:0,unexpected:0,dodges:0,byServerId:Object.create(null),recent:[]},
  hitWatch:{target:null,owner:{},attached:false}};
// Server damage broadcast Trts -> event 1012 is the only per-cast server signal:
// publish(1012, source, marker, damage, flags, receiver), marker = skillId*10000.
const SERVER_DAMAGE_FLAGS=4|16|32|64|128|256;
// Companion damage is filtered out of player-hit verification, but it is the
// only authoritative signal for allocating companion cast budget. Attribute by
// source context id first, client flags second, then ride vs Thần Thú by skill.
/* ---- [2] Lane đồng hành: đo damage, trạng thái ---- */
const companionLanes={enabled:true,windowMs:5000,lanes:['pet','fuwa','ride','than_thu'],
  damage:Object.create(null),events:Object.create(null),skills:Object.create(null),lastAt:0,lastLane:'',recent:[]};
function companionSkillRow(lane,id){
  const byId=companionLanes.skills[lane]||(companionLanes.skills[lane]=Object.create(null));
  return byId[id]||(byId[id]={damage:0,events:0,lastAt:0});
}
function contextId(roleObj,key){return Number(roleObj?.property?.get?.(key)?.id)||0;}
// sourceId/skill/flags arrive already parsed by onServerDamage (the only
// caller), which needs the same numbers for player-hit verification.
function companionLaneOf(sourceId,skill,flags){
  const r=role?.();
  if(sourceId>0&&sourceId===contextId(r,'petContext'))return 'pet';
  if(sourceId>0&&sourceId===contextId(r,'fuwaContext'))return 'fuwa';
  if((flags&4)&&!sourceId)return 'pet';
  // Ride context lookup only when the flag bit does not already decide it.
  if((flags&16)||(sourceId>0&&sourceId===contextId(r,'rideContext')))
    return skill>=7701&&skill<=7708?'than_thu':'ride';
  return null;
}
function recordCompanionDamage(sourceId,skill,amount,flags){
  if(!companionLanes.enabled)return;
  const lane=companionLaneOf(sourceId,skill,flags);
  if(!lane)return;
  const now=Date.now();
  if(!Number.isFinite(amount)||amount<=0)return;
  if(!companionLanes.lastAt||now-companionLanes.lastAt>=companionLanes.windowMs){
    for(const key of companionLanes.lanes){
      companionLanes.damage[key]=0;companionLanes.events[key]=0;
      const byId=companionLanes.skills[key];
      if(byId)for(const id in byId){const row=byId[id];row.damage=0;row.events=0;}
    }
    companionLanes.lastAt=now;
  }
  companionLanes.damage[lane]=Math.min((companionLanes.damage[lane]||0)+Math.min(amount,1e12),1e15);
  companionLanes.events[lane]=Math.min((companionLanes.events[lane]||0)+1,1e9);
  if(Number.isSafeInteger(skill)&&skill>0){
    const row=companionSkillRow(lane,skill);
    row.damage = Math.min(row.damage + Math.min(amount, 1e12), 1e15);row.events = Math.min(row.events + 1, 1e9);row.lastAt=now;
  }
  companionLanes.lastLane=lane;
  companionLanes.recent.push({at:now,lane,skill,damage:amount});
  if(companionLanes.recent.length>32)companionLanes.recent.splice(0,16);
}
function companionSkillStatus(elapsed){
  const out={};
  for(const lane of companionLanes.lanes){
    const rows={},byId=companionLanes.skills[lane]||{};
    for(const id in byId){const row=byId[id];
      if(row.damage<=0&&row.events<=0)continue;
      rows[id]={damage:row.damage,events:row.events,
        damagePerSec:Math.round(row.damage*1000/elapsed),
        eventsPerSec:Math.round(row.events*100000/elapsed)/100,lastAt:row.lastAt};
    }
    out[lane]=rows;
  }
  return out;
}
function companionElapsed(){
  const now=Date.now();
  return Math.max(1000,Math.min(companionLanes.windowMs,now-(companionLanes.lastAt||now-companionLanes.windowMs)));
}
function companionLaneStatus(){
  const elapsed=companionElapsed();
  const damagePerSec={},eventsPerSec={};
  for(const lane of companionLanes.lanes){
    damagePerSec[lane]=Math.round((companionLanes.damage[lane]||0)*1000/elapsed);
    eventsPerSec[lane]=Math.round((companionLanes.events[lane]||0)*100000/elapsed)/100;
  }
  return {enabled:companionLanes.enabled,windowMs:companionLanes.windowMs,elapsedMs:elapsed,
    damagePerSec,eventsPerSec,damage:{...companionLanes.damage},events:{...companionLanes.events},
    skills:companionSkillStatus(elapsed),
    lastLane:companionLanes.lastLane,recent:companionLanes.recent.slice()};
}
function companionLaneLite(){
  // Pollers (freeze-heal, companion adaptive rate) read only enabled,
  // damagePerSec and per-skill damage; skip the damage/events/recent copies.
  const elapsed=companionElapsed();
  const damagePerSec={};
  for(const lane of companionLanes.lanes)
    damagePerSec[lane]=Math.round((companionLanes.damage[lane]||0)*1000/elapsed);
  return {enabled:companionLanes.enabled,damagePerSec,skills:companionSkillStatus(elapsed)};
}
// Optional strict chain: one cast is armed at commit time and the next sweep is
// blocked until a unique matching server damage event confirms it. This cannot
// make a server hit happen; it only prevents the client from firing the next
// skill while the previous one is still unproven.
const chain={enabled:false,timeoutMs:500,maxMisses:2,backoffMs:1500,pending:null,holdUntil:0,fallbackUntil:0,
  armed:0,confirmed:0,misses:0,lastReason:'disabled'};
const CHAIN_KEYS=new Set(['strictChain','chainTimeoutMs','chainMaxMisses','chainBackoffMs']);
// Global combat animation visual speed. This is the single owner of the tween
// scale so per-module wrappers cannot multiply each other. It only edits the
// client animation timeScale argument; server cooldown, damage, RPC and world
// coordinates are never touched. "Unlimited" is clamped to a finite cap: Laya
// tweens need a finite timeScale, and beyond this cap a clip already finishes
// within one frame, so there is no visual benefit to a larger number.
const VISUAL_MAX_FACTOR=1000000000;
/* ---- [3] Visual hook: wrapper, sync, release ---- */
function normalizeVisualFactor(value){
  if(value===Infinity||value==='max'||value==='unlimited'||value==='infinite')
    return {factor:VISUAL_MAX_FACTOR,requested:Infinity,unlimited:true};
  const n=Number(value);
  if(!Number.isFinite(n)||n<1||n>VISUAL_MAX_FACTOR)throw Error('Visual factor must be 1..1e9, Infinity or unlimited/max');
  return {factor:n,requested:n,unlimited:n===VISUAL_MAX_FACTOR};
}
const visual={enabled:true,factor:VISUAL_MAX_FACTOR,requested:Infinity,unlimited:true,actorFactor:99,actorApplied:0, // Abigail 2026-12-19: faster cast animation by default (matches companion-combat profile)
  timer:null,hook:null,mateHooks:new Map(),applied:0,unavailable:0,
  lastAction:null,lastSkill:null,currentSkill:null,observed:[],reason:'waiting_avatar',error:'',
  governor:{enabled:false,active:false,baselineMs:10,lastWrittenMs:10,lastAt:0,lastApplied:0,
    throttleMs:0,rate:0,highSamples:0,lowSamples:0,maxThrottleMs:40,highRate:55,lowRate:18}};
const NON_COMBAT_ANIM=/^(?:stand|idle|run|walk|move|sprint|jump|dead|die|hurt|sit|ride|mount|fall|revive|born|climb|swim|standby|站立|待机|奔跑|跑步|行走|移动|死亡|受伤|跳跃|骑乘|坐下)/i;
// The character's own attack/skill actions must play at native speed. Scaling
// these to 1e9 finishes the pose inside one frame, which looks like a ~150-200ms
// freeze between casts. Only other combat effect tweens are accelerated.
const ACTOR_COMBAT_ANIM=/^(?:attack(?:_\d+(?:_\d+)?)?|skill_\d+|技能攻击)$/i;
const ANIM_CLASS_CACHE=new Map();
function ownIns(){
  const ins=W._Ba?._rJ?._O$?.ins;
  return actor&&ins&&(ins.actorId===actor||ins.actorId===actorIdNum)?ins:null;
}
function visualOwned(){
  const ins=ownIns();
  return !!ins&&ins.isDead!==true&&!W.__KVPV_UNIVERSAL_HALTED;
}
function visualRole(){
  return W._C?._Ba?.instance?.getRole?.(Number(actor))??null;
}
function visualEnabled(){
  // factor/actorFactor are only ever set through normalizeVisualFactor /
  // configureVisual validation, so they are already numbers here.
  return visual.enabled===true&&(visual.factor>1||visual.actorFactor>1);
}
function visualGetActionTween(original,allowActorCombat=false){
  // Reload: the old wrapper survives on the avatar with a dead closure.
  // Unwrap to its original so the factor is not applied twice.
  // Idempotent: our hook anywhere in the chain (foreign wrapper on top
  // after re-inject) means do not wrap again — that grew the chain per tick.
  let chain=original,prev=null;
  for(let depth=0;depth<8&&chain;depth++){
    if(chain.__KVPV_VISUAL_TWEEN_HOOK&&depth>0&&prev){
      prev.__KVPV_ORIGINAL=chain.__KVPV_ORIGINAL;break;
    }
    prev=chain;chain=chain.__KVPV_ORIGINAL;
  }
  const seen=new Set();
  while(original?.__KVPV_VISUAL_TWEEN_HOOK&&typeof original.__KVPV_ORIGINAL==='function'&&!seen.has(original)){
    seen.add(original);original=original.__KVPV_ORIGINAL;
  }
  if(seen.has(original))return original;
  const wrapper=function kvpvCombatVisualTween(...args){
    if(visualEnabled()&&visualOwned()){
      const name=String(args[0]??'').slice(0,128);
      // Tween wrapper is per-animation hot; cache name classification
      // (0=non-combat,1=combat,2=actor-combat) instead of two regex tests.
      let animClass=name?ANIM_CLASS_CACHE.get(name):0;
      if(animClass===undefined){
        animClass=NON_COMBAT_ANIM.test(name)?0:(ACTOR_COMBAT_ANIM.test(name)?2:1);
        if(ANIM_CLASS_CACHE.size<256)ANIM_CLASS_CACHE.set(name,animClass);
      }
      if(name&&animClass!==0){
        // The player's own attack/skill pose gets its own bounded factor. The
        // 1e9 cap is only safe for effect tweens: at that scale the pose
        // finishes inside one frame and reads as a 150-200ms freeze between
        // casts. Companions keep the full factor because their pose IS their
        // attack, and finishing it early is what releases their next cast.
        const actorCombat=!allowActorCombat&&animClass===2,
          factor=actorCombat?visual.actorFactor:visual.factor;
        if(factor>1){
          const before=Number(args[2]??1);
          if(Number.isFinite(before)&&before>0){
            args[2]=Math.min(factor,before*factor);
            visual.applied = Math.min(visual.applied + 1, 1e9);visual.lastAction=name;visual.lastSkill=visual.currentSkill; // already number|null (castWithVerify)
            if(actorCombat)visual.actorApplied = Math.min(visual.actorApplied + 1, 1e9);
            if(visual.observed.length<24&&!visual.observed.includes(name))visual.observed.push(name);
          }
        }
      }
    }
    return original.apply(this,args);
  };
  wrapper.__KVPV_ORIGINAL=original;wrapper.__KVPV_VISUAL_TWEEN_HOOK=true;
  return wrapper;
}
function releasePlayerVisualHook(){
  const hook=visual.hook;if(!hook)return;visual.hook=null;
  if(W.__KVPV_VISUAL_TWEEN_OWNER==='KVPV_COMBAT_VISUAL')W.__KVPV_VISUAL_TWEEN_OWNER='';
  try{
    if(hook.avatar.getActionTween===hook.wrapper){
      if(hook.descriptor)Object.defineProperty(hook.avatar,'getActionTween',hook.descriptor);
      else delete hook.avatar.getActionTween;
    }
  }catch(error){visual.error=String(error?.message??error).slice(0,160);}
}
function releaseCompanionHook(avatar,hook){
  try{
    if(avatar.getActionTween===hook.wrapper){
      if(hook.descriptor)Object.defineProperty(avatar,'getActionTween',hook.descriptor);
      else delete avatar.getActionTween;
    }
  }catch(error){visual.error=String(error?.message??error).slice(0,160);}
  visual.mateHooks.delete(avatar);
}
function releaseCompanionHooks(){
  // Deleting the current entry during Map iteration is safe and still
  // visits every remaining entry; no snapshot spread needed.
  for(const [avatar,hook] of visual.mateHooks)releaseCompanionHook(avatar,hook);
}
function releaseVisualHook(){releasePlayerVisualHook();releaseCompanionHooks();}
function syncCompanionHooks(role){
  const wanted=new Map();
  for(const key of ['petContext','fuwaContext','rideContext','mansionContext']){
    const ctx=role?.property?.get?.(key);
    const combat=ctx?.getComponent?.(W._d?._Yct?._Het);
    const avatar=ctx?.property?.get?.('avatar')??combat?._Qrt;
    if(avatar&&typeof avatar.getActionTween==='function')wanted.set(avatar,key);
  }
  for(const [avatar,hook] of visual.mateHooks)
    if(!wanted.has(avatar)||avatar.getActionTween!==hook.wrapper)releaseCompanionHook(avatar,hook);
  for(const [avatar,key] of wanted){
    if(avatar===visual.hook?.avatar||visual.mateHooks.has(avatar))continue;
    const descriptor=Object.getOwnPropertyDescriptor(avatar,'getActionTween');
    if(descriptor&&descriptor.configurable===false){visual.unavailable = Math.min(visual.unavailable + 1, 1e9);continue;}
    // Companion attack/skill poses are their actual attacks, so unlike the player
    // model they are allowed to use the same finite 1e9 timeScale cap.
    const wrapper=visualGetActionTween(avatar.getActionTween,true);
    try{
      Object.defineProperty(avatar,'getActionTween',{configurable:true,writable:true,
        enumerable:descriptor?.enumerable??false,value:wrapper});
      visual.mateHooks.set(avatar,{descriptor,wrapper,key});
    }catch(error){visual.error=String(error?.message??error).slice(0,160);visual.unavailable = Math.min(visual.unavailable + 1, 1e9);}
  }
}
function syncVisualHook(){
  try{
    if(!visualEnabled()||!visualOwned()){
      releaseVisualHook();visual.reason=visualEnabled()?'actor_or_halted':'disabled';return;
    }
    const owner=String(W.__KVPV_VISUAL_TWEEN_OWNER??'');
    if(owner&&owner!=='KVPV_COMBAT_VISUAL'){
      releasePlayerVisualHook();visual.reason='visual_owner_'+owner;return;
    }
    const role=visualRole(),combat=role?.getComponent?.(W._d?._Yct?._Het);
    const avatar=role?.property?.get?.('avatar')??combat?._Qrt;
    let blocker='';
    if(!avatar||typeof avatar.getActionTween!=='function')releasePlayerVisualHook();
    else if(visual.hook?.avatar===avatar&&avatar.getActionTween===visual.hook.wrapper){}
    else{
      releasePlayerVisualHook();
      const descriptor=Object.getOwnPropertyDescriptor(avatar,'getActionTween');
      if(descriptor&&descriptor.configurable===false){blocker='native_visual_nonconfigurable';visual.unavailable = Math.min(visual.unavailable + 1, 1e9);}
      else{
        const wrapper=visualGetActionTween(avatar.getActionTween);
        Object.defineProperty(avatar,'getActionTween',{configurable:true,writable:true,
          enumerable:descriptor?.enumerable??false,value:wrapper});
        visual.hook={avatar,descriptor,wrapper};W.__KVPV_VISUAL_TWEEN_OWNER='KVPV_COMBAT_VISUAL';
      }
    }
    syncCompanionHooks(role);
    visual.reason=blocker||((visual.hook||visual.mateHooks.size)?'visual_armed':'waiting_avatar');
  }catch(error){visual.error=String(error?.message??error).slice(0,160);visual.reason='error';}
}
// Adaptive cast-gap governor. The game client itself reports "TweenJS数量过多"
// when it creates effect tweens faster than it recycles them. By default the
// governor stays off so a high tween rate never slows the cast cadence: the
// user asked for as many casts as the native client accepts, with the visual
// factor left at the 1e9 cap. It can still be opted into with
// KVPV_COMBAT_VISUAL.configure({governor:true}) on a machine that needs it.
// When enabled it only widens the shared ask gap while the observed combat
// animation rate is high, then slowly hands the original gap back. Every
// combat module reads window.KVPV_ASK_GAP_MS on each ask, so one write here is
// enough; no cooldown, RPC or damage value is ever modified.
// Governor slice only: the 100ms timer sample used to build the whole
// visualStatus (observed slice, mateHooks map) just to return .governor.
/* ---- [4] Visual governor (sampleVisualGovernor, configureVisual) ---- */
function governorStatus(){const g=visual.governor;return {enabled:g.enabled,active:g.active,
  baselineMs:g.baselineMs,currentGapMs:Number(W.KVPV_ASK_GAP_MS??g.baselineMs),
  throttleMs:g.throttleMs,appliedPerSec:g.rate,
  maxThrottleMs:g.maxThrottleMs,highRate:g.highRate,lowRate:g.lowRate};}
function sampleVisualGovernor(now=Date.now()){
  const g=visual.governor;if(!g.enabled)return governorStatus();
  const current=Number(W.KVPV_ASK_GAP_MS);
  if(Number.isFinite(current)&&current>=1&&current<=5000&&current!==g.lastWrittenMs&&current!==g.baselineMs){
    g.baselineMs=current;g.throttleMs=0;g.lastWrittenMs=current;g.highSamples=0;g.lowSamples=0;
  }
  const elapsed=Math.min(Math.max(0,now-g.lastAt),86400000);g.lastAt=now;
  if(elapsed<50||elapsed>5000){g.lastApplied=visual.applied;return governorStatus();}
  const delta=Math.max(0,visual.applied-g.lastApplied);g.lastApplied=visual.applied;
  g.rate=Math.round(delta*1000/elapsed);
  if(g.rate>=g.highRate){
    g.highSamples = Math.min(g.highSamples + 1, 1e9);g.lowSamples=0;
    if(g.highSamples>=1&&g.throttleMs<g.maxThrottleMs){g.throttleMs=Math.min(g.maxThrottleMs,g.throttleMs+10);g.highSamples=0;}
  }else if(g.rate<=g.lowRate){
    g.lowSamples = Math.min(g.lowSamples + 1, 1e9);g.highSamples=0;
    if(g.lowSamples>=4&&g.throttleMs>0){g.throttleMs=Math.max(0,g.throttleMs-10);g.lowSamples=0;}
  }else{g.highSamples=0;g.lowSamples=0;}
  const next=g.baselineMs+g.throttleMs;
  if(next!==g.lastWrittenMs){W.KVPV_ASK_GAP_MS=next;g.lastWrittenMs=next;}
  g.active=g.throttleMs>0;
  return governorStatus();
}
function configureVisual(config={}){
  if(!config||typeof config!=='object'||Array.isArray(config))throw Error('Visual config must be an object');
  if(config.enabled!==undefined&&typeof config.enabled!=='boolean')throw Error('enabled must be boolean');
  if(config.unlimited!==undefined&&typeof config.unlimited!=='boolean')throw Error('unlimited must be boolean');
  if(config.governor!==undefined&&typeof config.governor!=='boolean')throw Error('governor must be boolean');
  let normalized=null;
  if(config.factor!==undefined||config.unlimited!==undefined){
    const requested=config.unlimited===true?Infinity:(config.factor!==undefined?config.factor:99);
    normalized=normalizeVisualFactor(requested);
  }
  if(config.actorFactor!==undefined){
    const n=Number(config.actorFactor);
    if(!Number.isFinite(n)||n<1||n>1000)throw Error('actorFactor must be 1..1000');
    visual.actorFactor=n;
  }
  if(config.enabled!==undefined)visual.enabled=config.enabled;
  if(normalized){visual.factor=normalized.factor;visual.requested=normalized.requested;visual.unlimited=normalized.unlimited;}
  if(config.governor!==undefined){
    const g=visual.governor;g.enabled=config.governor;
    if(!g.enabled){
      g.throttleMs=0;g.active=false;g.highSamples=0;g.lowSamples=0;g.lastWrittenMs=g.baselineMs;
      W.KVPV_ASK_GAP_MS=g.baselineMs;
    }
  }
  if(!visualEnabled())releaseVisualHook();else syncVisualHook();
  return visualStatus();
}
function visualStatus(){
  const companionKinds=[];
  for(const hook of visual.mateHooks.values())companionKinds.push(hook.key);
  return {enabled:visual.enabled,factor:visual.factor,requestedFactor:visual.requested,unlimited:visual.unlimited,
    actorFactor:visual.actorFactor,actorApplied:visual.actorApplied,
    cap:VISUAL_MAX_FACTOR,active:visualEnabled(),hookActive:!!visual.hook,
    companionHooks:visual.mateHooks.size,companionKinds,
    applied:visual.applied,unavailable:visual.unavailable,lastAction:visual.lastAction,
    governor:governorStatus(),
    lastSkill:visual.lastSkill,observedActions:visual.observed.slice(),reason:visual.reason,
    error:visual.error,visualOnly:true,serverCooldownUnchanged:true,serverDamageUnchanged:true,
    note:'Scales only the client getActionTween timeScale argument. Effect tweens and pet/fuwa/ride companion poses use the finite 1e9 cap; the player own attack/skill pose uses the separate bounded actorFactor because the 1e9 cap finishes that pose inside one frame and reads as a freeze between casts. Unlimited mode uses a finite 1e9 cap because Laya tweens require a finite timeScale. Movement/idle/death animations are excluded; no RPC, cooldown, damage or coordinate is modified. The cast-gap governor is off by default so tween bursts never slow cadence; opt in with configure({governor:true}).'};
}
function stopVisual(reason='stopped'){
  visual.enabled=false;releaseVisualHook();
  const clear=__getKVPV1()?.timers?.clearInterval??W.clearInterval;
  if(visual.timer!=null&&typeof clear==='function')clear(visual.timer);
  visual.timer=null;visual.reason=reason;
}
function startVisual(){
  visual.enabled=true;
  const g=visual.governor,base=Number(W.KVPV_ASK_GAP_MS);
  if(Number.isFinite(base)&&base>=1&&base<=5000){g.baselineMs=base;g.lastWrittenMs=base;}
  g.lastAt=Date.now();g.lastApplied=visual.applied;
  if(visual.timer==null){
    const schedule=__getKVPV1()?.timers?.setInterval??W.setInterval;
    if(typeof schedule==='function')visual.timer=schedule(()=>{syncVisualHook();sampleVisualGovernor();},100);
  }
  syncVisualHook();
  return visualStatus();
}
/* ---- [5] Chain kiểm chứng cast (chainGate, chainBegin, chainArm) ---- */
function validChainConfig(config){
  if(!config||typeof config!=='object'||Array.isArray(config))return false;
  let count=0;
  for(const [key,value] of Object.entries(config)){count++;
    if(!CHAIN_KEYS.has(key))return false;
    if(key==='strictChain'){if(typeof value!=='boolean')return false;continue;}
    const bounds=key==='chainTimeoutMs'?[100,3000]:key==='chainMaxMisses'?[1,5]:[100,10000];
    if(!Number.isSafeInteger(value)||value<bounds[0]||value>bounds[1])return false;
  }
  return count>0;
}
function chainFail(token,reason){
  if(!token||chain.pending!==token)return;
  chain.pending=null;chain.misses = Math.min(chain.misses + 1, 1e9);chain.lastReason=reason;
  if(chain.misses>=chain.maxMisses){
    chain.fallbackUntil=Date.now()+chain.backoffMs;
    chain.lastReason='fallback_'+reason;
  }else chain.holdUntil=Date.now()+chain.backoffMs;
}
function chainGate(){
  if(!chain.enabled)return false;
  const now=Date.now();
  if(chain.fallbackUntil&&now>=chain.fallbackUntil){chain.fallbackUntil=0;chain.misses=0;chain.lastReason='fallback_expired';}
  if(now<chain.fallbackUntil)return false;
  const token=chain.pending;
  if(!token)return false;
  if(token.serverConfirmed){
    chain.pending=null;chain.misses=0;chain.confirmed = Math.min(chain.confirmed + 1, 1e9);chain.lastReason='confirmed';return false;
  }
  if(token.serverAmbiguous){chainFail(token,'server_ambiguous');return true;}
  if(token.canceled){chainFail(token,'cast_canceled');return true;}
  if(now-token.at>chain.timeoutMs){chainFail(token,'confirm_timeout');return true;}
  return true;
}
function chainBegin(skillId){
  if(!chain.enabled||chainGate())return false;
  if(chain.pending)return false;
  const token=expectCast(skillId,null,'strict-chain');
  if(!token)return false;
  token.chain=true;token.bound=false;
  chain.pending=token;chain.armed = Math.min(chain.armed + 1, 1e9);chain.lastReason='armed';
  return true;
}
// Direct PvP callers do not go through KVPV_MAP_SKILL_SWEEP_COMMIT, so they
// must arm the same token before their own cast. Returns true when strict
// chain is disabled or a new token was armed; false means "do not cast yet".
function chainArm(skillId){
  if(!chain.enabled)return true;
  if(chainGate())return false;
  return chainBegin(skillId);
}
function chainStatus(){
  const now=Date.now(),token=chain.pending;
  return {enabled:chain.enabled,timeoutMs:chain.timeoutMs,maxMisses:chain.maxMisses,backoffMs:chain.backoffMs,
    holding:now<chain.holdUntil,holdMsLeft:Math.max(0,chain.holdUntil-now),
    fallback:now<chain.fallbackUntil,fallbackMsLeft:Math.max(0,chain.fallbackUntil-now),
    armed:chain.armed,confirmed:chain.confirmed,misses:chain.misses,lastReason:chain.lastReason,
    pending:token?{seq:token.seq,id:token.id,at:token.at,ageMs:Math.min(Math.max(0,now-token.at),86400000),bound:token.bound===true,
      emissionConfirmed:token.confirmed===true,serverConfirmed:token.serverConfirmed===true,
      serverAmbiguous:token.serverAmbiguous===true}:null,
    note:'Strict chain waits for a unique 1012 direct-hit marker before the next cast; a miss or no-damage cast is unobservable and ends in timeout/backoff.'};
}
function configureChain(config={}){
  if(!validChainConfig(config))throw Error('Invalid strict chain configuration');
  if(config.strictChain!==undefined)chain.enabled=config.strictChain;
  if(config.chainTimeoutMs!==undefined)chain.timeoutMs=config.chainTimeoutMs;
  if(config.chainMaxMisses!==undefined)chain.maxMisses=config.chainMaxMisses;
  if(config.chainBackoffMs!==undefined)chain.backoffMs=config.chainBackoffMs;
  if(!chain.enabled){chain.pending=null;chain.holdUntil=0;chain.fallbackUntil=0;chain.misses=0;chain.lastReason='disabled';}
  return chainStatus();
}
function resetChain(){chain.pending=null;chain.holdUntil=0;chain.fallbackUntil=0;chain.misses=0;chain.lastReason='reset';return chainStatus();}
 const REMAP_SCENES=new Set([3102,7301,2403]);
 const pollMs=1000;let scanSignature=''; // Cast events are observed immediately; inventory polling runs once per second.
 const suiteControllers=[
   ['combatEngine','KVPV_COMBAT_ENGINE',[]],
   ['skillPackagePlayerCombat','KVPV_SKILL_PACKAGE_PLAYER',[false]],
   ['tuyetHoc','KVPV_TH_FAR',[false]],
   ['experimentalBoost','KVPV_EXPERIMENTAL_BOOST',[]],
   ['tqMaThan','KVPV_TQ_MA_THAN',[]],
   ['basicRotation','KVPV_BASIC10',[]],
   ['basic310','KVPV_BASIC310_UNIVERSAL',[]],
   ['transformSkills','KVPV_TRANSFORM10',[]],
   ['linhLung','KVPV_LINHLUNG_TH',[]],
   ['companions','KVPV_COMPANION_COMBAT',[]],
   ['beastIsland','KVPV_BEAST_ISLAND',[]],
   ['kiemKhieuBasic','KVPV_KIEM_KHIEU_BASIC',[]],
   ['tienDuyenBattle','KVPV_TIEN_DUYEN_DAI_CHIEN',[]],
   ['honorTarget','KVPV_HONOR_TARGET',[]],
   ['pvpStrongestTeam','KVPV_STRONGEST_TEAM',[]]
 ];
 const owned=__captureESMFunction((__esmLocal1=(()=>!!ownIns()&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");
 const role=__captureESMFunction((__esmLocal2=(()=>{const world=W._C?._Ba?.instance;return world?.getRole?.(Number(actor))??world?.getRole?.(actor);})),"role");
/* ---- [6] Theo dõi cast: attachRole, expectCast, castWithVerify, observeCast ---- */
 function detachRole(){
   const bound=rotation.role;rotation.role=null;
   if(bound){try{bound.off?.(1039,rotation.owner,onNativeCast);}catch(e){rotation.error=String(e?.message??e).slice(0,160);}}
 }
 function attachRole(a){
   if(rotation.role===a)return;
   detachRole();
   if(typeof a?.on!=='function'||typeof a?.off!=='function'){rotation.error='native_cast_event_unavailable';return;}
   try{a.on(1039,rotation.owner,onNativeCast);rotation.role=a;rotation.error='';}
   catch(e){rotation.error=String(e?.message??e).slice(0,160);}
 }
 const verifyKey=__captureESMFunction((__esmLocal11=(o=>String(o?.property?.get?.('id')??o?.id??''))),"verifyKey");
 function expectCast(skillId,target,meta){
   const id=Number(skillId);
   if(!Number.isSafeInteger(id)||id<=0){verify.lastError='invalid_skill_id';return null;}
  const scene=Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]??W._C?._Mn?._Cn?.currentID??0);
  verify.seq = verify.seq >= 1e9 ? 1 : verify.seq + 1;const token={seq:verify.seq,id,at:Date.now(),targetKey:verifyKey(target)||null,scene:Number.isFinite(scene)?scene:null,
    meta:String(meta??'').slice(0,80),confirmed:false,canceled:false,serverHandled:false,
    chain:false,bound:false,serverConfirmed:false,serverAmbiguous:false};
  // A basic cast repeats every ~160ms at the current ask gap while a server
  // hit marker can arrive much later. Keeping every same-skill pending token
  // alive makes one hit match 4-6 tokens. Supersede tokens older than the
  // emission window: their 1039 proof has already been observed, and the
  // damage marker can only be attributed to the newest cast of that same
  // skill/target. No cast, cooldown or hit is changed.
  for(const prev of verify.pending){
    if(prev.canceled||prev.serverHandled||!prev.confirmed||prev.id!==id||
       prev.targetKey!==token.targetKey||token.at-prev.at<=100)continue;
    prev.canceled=true;prev.superseded=true;verify.superseded = Math.min(verify.superseded + 1, 1e9);
  }
  verify.pending.push(token);
  while(verify.pending.length>verify.maxPending){
     // Drop finished tokens first, then the oldest non-chain token; a
     // plain shift could drop the strict-chain token still awaiting proof.
     let idx=verify.pending.findIndex(t=>t.canceled||(t.confirmed&&t.serverHandled));
     if(idx<0)idx=verify.pending.findIndex(t=>t!==chain.pending);
     if(idx<0)idx=0;
     const dropped=verify.pending.splice(idx,1)[0];
     if(dropped&&!dropped.confirmed&&!dropped.canceled)verify.expired = Math.min(verify.expired + 1, 1e9);
   }
   // This is the authoritative cast emission (1039 path). The movement
   // controller's own maCast() is only called on some maps, so feeding dodge
   // pressure from here is what makes its rolling cast count real.
   try{W.KVPV_MOVE_ATTACK?.recordCast?.();}catch(_){}
   return token;
 }
 function cancelCast(token){if(token)token.canceled=true;}
function trackCast(skillId,target,call,meta){
  const id=Number(skillId);
  let token=null;
  if(chain.pending&&chain.pending.chain&&!chain.pending.bound&&chain.pending.id===id&&Date.now()-chain.pending.at<=1000){
    token=chain.pending;token.bound=true;
    if(!token.targetKey)token.targetKey=verifyKey(target)||null;
    token.meta=String(meta??'').slice(0,80);
  }else token=expectCast(skillId,target,meta);
  try{return call();}catch(error){cancelCast(token);if(chain.pending===token)chainFail(token,'cast_threw');throw error;}
}
 function castWithVerify(skillId,target,combat,meta,...args){
   const id=Number(skillId);
   W.KVPV_TH_POLICY?.record?.(id);
   visual.currentSkill=id||null;
   try{return trackCast(skillId,target,()=>combat?.combat?.(skillId,...args),meta);}
   finally{visual.currentSkill=null;}
 }
 function observeCast(targetId,skillId){
   const id=Number(skillId),now=Date.now(),key=verifyKey(targetId);
   if(!Number.isSafeInteger(id)||id<=0)return;
   let matchCount=0;
   let hasLive=false; // any unconfirmed token inside TTL (mismatch vs unexpected)
   for(const token of verify.pending){
     if(token.confirmed||token.canceled)continue;
     const age=now-token.at;
     if(age<=verify.ttlMs)hasLive=true;
     if(token.id!==id||age<0||age>verify.ttlMs||
        (token.targetKey&&key&&token.targetKey!==key))continue;
     token.confirmed=true;token.emissionConfirmed=true;matchCount++;
   }
  if(matchCount){
     if(matchCount>1)verify.ambiguous = Math.min(verify.ambiguous + 1, 1e9);
     verify.confirmed = Math.min(verify.confirmed + 1, 1e9);verify.byId[id] = Math.min((verify.byId[id] || 0) + 1, 1e9);verify.lastAt=now;verify.lastError='';
    // 1039 emission is the cast ACK: confirm the provisional TH anim hold.
    try{W.KVPV_MAP_SKILL_SWEEP_CASTED?.(id);}catch(_){}
   }else if(hasLive){
     verify.mismatch = Math.min(verify.mismatch + 1, 1e9);
   }else verify.unexpected = Math.min(verify.unexpected + 1, 1e9);
   verify.recent.push({at:now,id,targetId:String(targetId??''),matched:matchCount>0,ambiguous:matchCount>1});
   if(verify.recent.length>32)verify.recent.splice(0,16);
 }
 function verifyStatus(){
   const observed=verify.confirmed+verify.expired+verify.mismatch;
   let pendingCount=0;
   for(const token of verify.pending)if(!token.confirmed&&!token.canceled)pendingCount++;
   return {enabled:true,ttlMs:verify.ttlMs,maxPending:verify.maxPending,
     pending:pendingCount,
     confirmed:verify.confirmed,expired:verify.expired,mismatch:verify.mismatch,superseded:verify.superseded,
     unexpected:verify.unexpected,ambiguous:verify.ambiguous,lastAt:verify.lastAt,lastError:verify.lastError,
     emissionAccuracyPct:observed>0?Math.round(verify.confirmed/observed*10000)/100:null,
     byId:{...verify.byId},recent:verify.recent.slice(),
    serverDamageConfirmed:verify.server.confirmed,serverAmbiguous:verify.server.ambiguous,
    serverAttributedAmbiguous:verify.server.attributedAmbiguous,
    serverFilteredHits:verify.server.filtered,serverUnexpectedHits:verify.server.unexpected,
    serverDodges:verify.server.dodges,
    serverBySkillId:{...verify.server.byServerId},serverRecent:verify.server.recent.slice(),
    companionLanes:companionLaneStatus(),
    unverifiedByServer:Math.max(0,verify.confirmed-verify.server.confirmed),
    serverDamageRatePct:verify.confirmed>0?Math.round(verify.server.confirmed/verify.confirmed*10000)/100:null,
    strictChain:chainStatus(),
    note:'1039 is client emission only. serverDamageConfirmed requires a unique server Trts/1012 direct-hit marker matching the expected skill and target; an accepted cast that deals no damage is unobservable. Strict chain can only wait for that proof, never force a server hit.'};
 }
/* ---- [7] Dọn verify + onServerDamage ---- */
 function sweepVerify(now=Date.now()){
   // Keep confirmed/canceled tokens until TTL: the server damage marker
   // (1012) can arrive well after the 1039 emission proof, and dropping a
   // confirmed token at the 1s scan made that hit unmatchable
   // (serverUnexpected++, strict chain timed out despite the hit).
   // Pending is push-ordered, so the oldest token decides: nothing expired
   // means no work on the 1s scan. Expiry compacts in place (same array,
   // same order, same expired count) instead of allocating a filter copy.
   if(!verify.pending.length||now-verify.pending[0].at<=verify.ttlMs)return;
   const pending=verify.pending;
   let write=0;
   for(let read=0;read<pending.length;read++){
     const token=pending[read];
     if(now-token.at<=verify.ttlMs)pending[write++]=token;
     else if(!token.confirmed&&!token.canceled)verify.expired = Math.min(verify.expired + 1, 1e9);
   }
   pending.length=write;
 }

 function onServerDamage(source,marker,damage,flags,receiver){
   if(!S.enabled||!owned())return;
   const sourceId=Number(source),flagsNum=Number(flags)||0,amount=Number(damage);
   recordCompanionDamage(sourceId,Math.floor(Number(marker)/10000),amount,flagsNum);
   const now=Date.now();
  if(source!==actor&&sourceId!==actorNum)return;
  // Client damage-label decoder uses bit 8 for "dodge" (client ~35932).
  // A dodge is still a server verdict for our cast, so feed it to the
  // movement controller as pressure, but never as damage.
  if(flagsNum&8){
    verify.server.dodges = Math.min(verify.server.dodges + 1, 1e9);
    try{W.KVPV_MOVE_ATTACK?.recordDodge?.();}catch(_){}
  }
   if(!Number.isFinite(amount)||amount<=0){
     verify.server.filtered = Math.min(verify.server.filtered + 1, 1e9);return;
   }
   if(flagsNum&SERVER_DAMAGE_FLAGS){verify.server.filtered = Math.min(verify.server.filtered + 1, 1e9);return;}
   const raw=Number(marker),id=raw/10000;
   if(!Number.isSafeInteger(raw)||raw%10000!==0||!Number.isSafeInteger(id)||id<=0){
     verify.server.filtered = Math.min(verify.server.filtered + 1, 1e9);return;
   }
   const receiverKey=verifyKey(receiver);
   let first=null,matchCount=0;
   for(const token of verify.pending){
     const age=now-token.at;
     if(token.serverHandled||token.canceled||age<0||age>verify.ttlMs)continue;
     // token.scene is already number|null from expectCast.
     const remap=REMAP_SCENES.has(token.scene)&&token.id>=8001&&token.id<=8009&&id===8014;
     if(token.id!==id&&!remap)continue;
     if(token.targetKey&&receiverKey&&token.targetKey!==receiverKey)continue;
     token.serverHandled=true;if(!first)first=token;matchCount++;
     if(matchCount>1)token.serverAmbiguous=true;
   }
  if(!matchCount){verify.server.unexpected = Math.min(verify.server.unexpected + 1, 1e9);return;}
  verify.server.recent.push({at:now,id,seq:first?.seq??null,targetId:receiverKey||String(receiver??''),damage:amount,matches:matchCount});
  if(verify.server.recent.length>32)verify.server.recent.splice(0,16);
  // Several same-id pending casts can share one server hit marker. Dropping
  // the hit threw away the only authoritative damage sample and left every
  // pending token unverified. Attribute it to the oldest pending token (same
  // skill + target), flag the others as ambiguous, and still feed the damage
  // map. This changes telemetry/attribution only, never the cast or the hit.
  if(matchCount!==1){
    first.serverAmbiguous=true;
    verify.server.ambiguous = Math.min(verify.server.ambiguous + 1, 1e9);verify.server.attributedAmbiguous = Math.min(verify.server.attributedAmbiguous + 1, 1e9);
    first.attributedAmbiguous=true;
  }
  first.serverConfirmed=true;first.serverAt=now;
  verify.server.confirmed = Math.min(verify.server.confirmed + 1, 1e9);
   verify.server.byServerId[id] = Math.min((verify.server.byServerId[id] || 0) + 1, 1e9);
  // Feed the spatial damage map: this is the only authoritative per-cast damage
  // number, so the move-and-attack controller can learn which spot actually
  // produces more damage (and fewer misses) instead of orbiting blindly.
  try{W.KVPV_MOVE_ATTACK?.recordDamage?.(amount,id);}catch(_){}
 }
/* ---- [8] Hit watch: attachHit, syncHitWatch, onNativeCast ---- */
 function detachHit(){
   const bound=verify.hitWatch.target;verify.hitWatch.target=null;verify.hitWatch.attached=false;
   if(bound){try{bound.off?.(1012,verify.hitWatch.owner,onServerDamage);}catch(e){verify.lastError=String(e?.message??e).slice(0,160);}}
 }
 function attachHit(target){
   if(!target||verify.hitWatch.target===target)return;
   detachHit();
   if(typeof target.on!=='function'||typeof target.off!=='function')return;
   try{target.on(1012,verify.hitWatch.owner,onServerDamage);verify.hitWatch.target=target;verify.hitWatch.attached=true;}
   catch(e){verify.lastError=String(e?.message??e).slice(0,160);}
 }
 function syncHitWatch(){
   if(!S.enabled){detachHit();return;}
   const a=role();
   const combat=a?.getComponent?.(W._d?._Yct?._Het);
   attachHit(combat?.target??null);
 }

 function onNativeCast(targetId,skillId){
   if(!S.enabled||!owned())return;
   const id=Number(skillId);
   if(!Number.isSafeInteger(id)||id<=0)return;
   observeCast(targetId,id);
   const now=Date.now(),rawMap=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
   const mapId=Number.isSafeInteger(rawMap)&&rawMap>0?rawMap:null,mapKey=mapId===null?'unknown':String(mapId);
   let map=rotation.byMap.get(mapKey);
   if(!map){
     if(rotation.byMap.size>=32)rotation.byMap.delete(rotation.byMap.keys().next().value);
     map={mapId,casts:0,lastAt:0,lastSkill:null,repeatStreak:0,skills:Object.create(null),skillCount:0};
     rotation.byMap.set(mapKey,map);
   }
   map.casts = Math.min(map.casts + 1, 1e9);map.lastAt=now;
   map.repeatStreak=map.lastSkill===id?map.repeatStreak+1:1;
   map.lastSkill=id;
   if(map.skills[id]!==undefined)map.skills[id] = Math.min(map.skills[id] + 1, 1e9);
   else if(map.skillCount<64){map.skills[id]=1;map.skillCount++;}
   rotation.total = Math.min(rotation.total + 1, 1e9);rotation.lastAt=now;
   rotation.repeatStreak=rotation.lastMap===mapId&&rotation.lastSkill===id?rotation.repeatStreak+1:1;
   rotation.lastMap=mapId;rotation.lastSkill=id;
   rotation.recent.push({at:now,mapId,skillId:id});
   if(rotation.recent.length>64)rotation.recent.splice(0,16);
 }
/* ---- [9] scan + stop / start / status ---- */
 async function scan(){
   if(!S.enabled||S.busy)return;
   // Health watchdog (full-automation baseline): beat + drive peer restart.
   try{W.KVPV_BOT_MANAGER?.heartbeat?.('00-skill-async-observer.js');
     W.KVPV_BOT_MANAGER?.healthSweep?.();}catch(_){}
   sweepVerify();
   syncHitWatch();
   if(!owned()){S.reason='waiting_actor';detachRole();detachHit();return;}
   S.busy=true;
   try{
     // Never call selectSkill/combat/isCooldown here: native decisions are authoritative.
     const a=role();
     if(!a){S.reason='waiting_role';return;}
     attachRole(a);
     const selectorClass=W._d?._Yct?._Eet;
     if(!selectorClass){S.reason='waiting_selector_class';return;}
     const skills=a.getComponent?.(selectorClass);
     if(!skills){S.reason='waiting_skill_component';return;}
     const rtt=skills._rtt??[],wet=skills._wet??[],rowCount=rtt.length+wet.length;
     // Inventory rebuild ran every 1s scan even when native rows were
     // identical; signature on id:readyAt skips it. Signature is built in
     // one pass over _rtt+_wet without spreading/mapping/joining arrays;
     // the rebuild below is likewise single-pass per list (duplicate id:
     // last row wins, first insertion order kept, as with the old Map).
     let signature='';
     for(let i=0;i<rowCount;i++){
       const row=i<rtt.length?rtt[i]:wet[i-rtt.length];
       signature+=(i?'|':'')+(Array.isArray(row)?row[0]+':'+row[1]:'x');
     }
     if(signature!==scanSignature){
     const known=new Map();
     const addRow=__captureESMFunction((__esmLocal5=(row=>{if(Array.isArray(row))known.set(Number(row[0]),row);})),"");
     for(const row of rtt)addRow(row);
     for(const row of wet)addRow(row);
     const nativeSkills=[],nowMs=Date.now();
     for(const [id,row] of known){
       if(nativeSkills.length>=128)break;
       if(!Number.isSafeInteger(id)||id<=0)continue;
       const readyAt=Number(row[1]);
       nativeSkills.push({id,nativeReadyAt:Number.isFinite(readyAt)?readyAt:null,
         estimatedRemainingMs:Number.isFinite(readyAt)?Math.min(Math.max(0,readyAt-nowMs),86400000):null});
     }
     S.nativeSkills=nativeSkills;
     await Promise.resolve();
     if(!S.enabled||!owned())return;
     const now=Date.now();
     const skillRow=__captureESMFunction((__esmLocal6=(id=>{const row=known.get(id),readyAt=Number(row?.[1]);
       return {id,learned:!!row,nativeRowPresent:!!row,
         nativeReadyAt:row&&Number.isFinite(readyAt)?readyAt:null,
         estimatedRemainingMs:row&&Number.isFinite(readyAt)?Math.min(Math.max(0,readyAt-now),86400000):null};
     })),"");
     S.skills=ids.map(skillRow);
     scanSignature=signature;
     }
     S.checks = Math.min(S.checks + 1, 1e9);S.updatedAt=Date.now();S.reason='observed_native_skill_inventory';S.error='';
   }catch(e){S.error=String(e?.message??e).slice(0,160);S.reason='observer_error';}
   finally{S.busy=false;}
 }
__esmLocal3=scan;

 function stop(){S.enabled=false;if(S.timer!==null)(__getKVPV1()?.timers?.clearInterval??W.clearInterval)?.(S.timer);S.timer=null;detachRole();detachHit();}
__esmLocal7=stop;

 function start(){S.enabled=true;if(S.timer===null){const timers=__getKVPV1()?.timers,owner=timers?.setInterval?timers:W;const set=owner?.setInterval;if(typeof W.setInterval==='function'&&typeof set==='function')S.timer=set.call(owner,__captureESMFunction((__esmLocal9=(()=>{void scan();})),""),pollMs);else S.reason='waiting_timer_api';}void scan();return status();}
__esmLocal8=start;

 function status(){
   const maps=[];
   for(const [key,row] of rotation.byMap)maps.push({mapId:row.mapId,key,casts:row.casts,lastAt:row.lastAt,
     lastSkill:row.lastSkill,consecutiveSameSkill:row.repeatStreak,skills:{...row.skills}});
   return {enabled:S.enabled,actor,observerOnly:true,castsByObserver:0,pollMs,checks:S.checks,updatedAt:S.updatedAt,reason:S.reason,error:S.error,
   castVerification:verifyStatus(),companionLanes:companionLaneStatus(),
   skills:S.skills.slice(),nativeSkills:S.nativeSkills.slice(),rotation:{source:'native_actor_event_1039',serverOutcomeProven:false,
     casts:rotation.total,lastAt:rotation.lastAt,lastMap:rotation.lastMap,lastSkill:rotation.lastSkill,
     consecutiveSameSkill:rotation.repeatStreak,eventListenerAttached:!!rotation.role,error:rotation.error,
     maps,recent:rotation.recent.slice()}};}
__esmLocal10=status;

 // suiteStatus reads status() from 15 controllers; a monitor polling it
 // faster than 1s re-ran every controller's full status build each time.
 // Cache the whole snapshot for 1s; suiteStatus(true) forces a fresh read.
 let suiteCache=null,suiteCacheAt=0;
 function suiteStatus(force=false){
   const nowMs=Date.now();
   if(!force&&suiteCache&&nowMs-suiteCacheAt>=0&&nowMs-suiteCacheAt<1000)return suiteCache;
   const controllers={};
   let availableCount=0,errorCount=0;
   for(const [name,key,args] of suiteControllers){
     const controller=W[key],readStatus=controller?.status;
     if(typeof readStatus!=='function'){
       controllers[name]={available:false,status:null};
       continue;
     }
     availableCount++;
     try{
       controllers[name]={available:true,status:Reflect.apply(readStatus,controller,args),error:null};
     }catch(error){
       const message=String(error?.message??error).slice(0,160);
       if(message)errorCount++;
       controllers[name]={available:true,status:null,error:message};
     }
   }
   suiteCache={checkedAt:Date.now(),observer:status(),summary:{
     controllerCount:suiteControllers.length,
     availableCount,
     unavailableCount:suiteControllers.length-availableCount,
     errorCount
   },controllers};
   Object.freeze(suiteCache.summary);Object.freeze(suiteCache);
   suiteCacheAt=suiteCache.checkedAt;
   return suiteCache;
 }

/* ---- [10] KVPV_SKILL_CAST_VERIFY / KVPV_SKILL_ASYNC_OBSERVER / KVPV_COMBAT_VISUAL ---- */
 W.KVPV_SKILL_CAST_VERIFY=Object.freeze({expect:expectCast,cancel:cancelCast,track:trackCast,cast:castWithVerify,observe:observeCast,observeDamage:onServerDamage,status:verifyStatus,
   configureChain,chainGate,chainBegin,chainArm,chainStatus,resetChain});
 W.KVPV_SKILL_ASYNC_OBSERVER=Object.freeze({scan,start,stop,status,suiteStatus,
   // Freeze-heal only needs cast counters; full status copies skill arrays
   // and per-map rotation maps.
   statusLite:()=>({enabled:S.enabled,castVerification:{confirmed:verify.confirmed},
     companionLanes:companionLaneLite(),
     rotation:{casts:rotation.total,lastAt:rotation.lastAt}})});
 W.KVPV_COMBAT_VISUAL=Object.freeze({configure:configureVisual,status:visualStatus,enabled:visualEnabled,
   sync:syncVisualHook,start:startVisual,stop:stopVisual,sampleGovernor:sampleVisualGovernor});
 try{W.KVPV_BOT_MANAGER?.registerHealth?.({file:'00-skill-async-observer.js',staleMs:30000,
   check:()=>S.enabled,restart:()=>{S.busy=false;stop();start();}});}catch(_){}
 startVisual();
 start();
})),""))();
}
export {getKVPV_SKILL_ASYNC_OBSERVER} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_SKILL_ASYNC_OBSERVER(){return globalThis.KVPV_SKILL_ASYNC_OBSERVER;},
});