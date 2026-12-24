/* ===== KVPV SRC =====
 * Một cửa gọi kiểu đánh boss, rồi giao cho 09-modes.
 * Không tự chọn target và không tự gửi skill. Mode và engine combat mới là người đánh.
 */
import {getKVPV_BOSS_UNIFIED as __getKVPV0,getKVPV_FAR_SCOPE as __getKVPV1,getKVPV_MODE as __getKVPV2,getKVPV_SKILL_ASYNC_OBSERVER as __getKVPV3,getKVPV_V1 as __getKVPV4} from '../api.mjs';
export function call_KVPV_BOSS_UNIFIED_start(...args){const target=globalThis["KVPV_BOSS_UNIFIED"];const fn=globalThis["KVPV_BOSS_UNIFIED"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_BOSS_UNIFIED.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_UNIFIED_stop(...args){const target=globalThis["KVPV_BOSS_UNIFIED"];const fn=globalThis["KVPV_BOSS_UNIFIED"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_BOSS_UNIFIED.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_UNIFIED_tick(...args){const target=globalThis["KVPV_BOSS_UNIFIED"];const fn=globalThis["KVPV_BOSS_UNIFIED"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_BOSS_UNIFIED.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BOSS_UNIFIED_status(...args){const target=globalThis["KVPV_BOSS_UNIFIED"];const fn=globalThis["KVPV_BOSS_UNIFIED"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_BOSS_UNIFIED.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_valid_1};
export {__esmLocal2 as local_status_2};
export {__esmLocal3 as local_stop_3};
export {__esmLocal4 as local_tick_4};
export {__esmLocal5 as local_start_5};
export {__esmLocal6 as local_anonymous_34_108_6};
export function initialize(){
/* Unified boss-combat entry point, staged migration.
 * One dispatcher, legacy compatibility is explicitly controlled, no second sender.
 * Default remains passive until validated, preserving active game instances. */
(__captureESMFunction((__esmLocal0=(() => {
 'use strict';
 const strRaw=v=>String(v);
 const nowMs=()=>Date.now();
 const minNum=(a,b)=>Math.min(a,b);
 const isFn=v=>typeof v==='function';
 const freezeObj=v=>Object.freeze(v);
 const clearTimer=t=>{const owner=__getKVPV4()?.timers?.clearInterval?__getKVPV4().timers:W;owner?.clearInterval?.(t);};
 const setTimer=(fn,ms)=>{const owner=__getKVPV4()?.timers?.setInterval?__getKVPV4().timers:W;return hasTimer()&&isFn(owner?.setInterval)?owner.setInterval(fn,ms):null;};
 const throwErr=m=>{throw Error(m);};
 const hasOwn=(o,k)=>Object.hasOwn(o,k);
 const copyObj=o=>({...o});
 const errStr=e=>strRaw(e?.message??e);
 const hasTimer=()=>isFn(W.setInterval);
 const combatIns=()=>W._Ba?._rJ?._O$?.ins;
 const liveActorId=()=>strRaw(combatIns()?.actorId??'');
 const halted=()=>W.__KVPV_UNIVERSAL_HALTED===true;
 const ownActorId=()=>strRaw(W.__KVPV_OWN_ACTOR_ID??'');
 const curScene=()=>Number(W._Ba?._$a?.SceneUtil?.curScene);
 const W=window,previous=__getKVPV0();previous?.stop?.();
 const actor=ownActorId();
 const S={enabled:false,mode:'OFF',reason:'awaiting_explicit_activation',timer:null,cycles:0,lastError:'',modeOwned:false,modeRestarts:0,lastRestartAt:0};
 const valid=__captureESMFunction((__esmLocal1=(()=>!!actor&&liveActorId()===actor&&!halted())),"valid");
 const modes=freezeObj({BOSS:'BOSS'});
 const pvpOwners=['KVPV_LE_HOI_KHU_THU','KVPV_STRONGEST_TEAM','KVPV_HONOR_TARGET'];
 function activePvpOwner(){
   try{
     const owner=W.KVPV?.core?.scene?.combat?.status?.()?.lanes?.player?.owner;
     if(owner)return 'combat-dispatch:'+strRaw(owner);
   }catch(_){__getKVPV4()?.diagnostics?.record?.(_);return 'combat-dispatch-unavailable';}
   for(const name of pvpOwners){
     const owner=W[name];if(!isFn(owner?.status))continue;
     try{
       const state=owner.statusLite?.()??owner.status(false);
       if(state?.running===true||state?.active===true||state?.phase==='ACTIVE'||
          state?.enabled===true&&state?.inside===true)return name;
     }catch(_){__getKVPV4()?.diagnostics?.record?.(_);return name;}
   }
   return '';
 }
 function status(){const out=copyObj(S);out.timer=S.timer!==null;out.actor=actor;out.singleSender=true;out.observer=__getKVPV3()?.status?.()??null;return out;}
 // Cheap poll surface: status() spreads S and pulls the observer's full
 // status on every call; pollers only need enabled/mode/reason.
 function statusLite(){return {enabled:S.enabled,mode:S.mode,reason:S.reason,
   timer:S.timer!==null,modeOwned:S.modeOwned,modeRestarts:S.modeRestarts,lastError:S.lastError};}
__esmLocal2=status;

 function stop(){
   S.enabled=false;S.mode='OFF';
   if(S.timer!==null){clearTimer(S.timer);S.timer=null;}
   // Stop the native mode this module started, or boss combat keeps
   // running after unified stops. Only when we started it: initialize()
   // calls previous.stop(), and a bare stop() must not kill a KVPV_MODE
   // that daily/map-sync started independently.
   if(S.modeOwned){S.modeOwned=false;
     try{__getKVPV2()?.stop?.();}catch(e){S.lastError=errStr(e);}}
   S.reason='stopped';return status();
 }
__esmLocal3=stop;

 function tick(){
   if(!S.enabled)return;
   // Bounded error backoff: an uncaught throw here repeated every
   // 250ms poll; escalate 1s->30s cap, reset after 60s clean.
   if(S.errorRetryAt&&nowMs()<S.errorRetryAt)return;
   try{ tickInner(); }
   catch(e){ S.lastError=errStr(e); S.reason='error';
     S.errorStreak=(Number(S.errorStreak)||0)+1;
     S.errorRetryAt=nowMs()+minNum(30000,1000*2**minNum(S.errorStreak-1,5)); }
 }
 function tickInner(){
   if(S.errorRetryAt&&nowMs()-S.errorRetryAt>60000){S.errorStreak=0;S.errorRetryAt=0;}
   // Pause on actor mismatch, keep the timer; resume when it reads back.
   if(!valid()){S.reason='waiting_actor';return;}
   S.cycles++;
   // All native casts remain under exactly one existing combat coordinator.
   // Never call native combat() from an observer or secondary module.
   const mode=(__getKVPV2()?.statusLite?.()??__getKVPV2()?.status?.(false));
   if(mode?.mode==='OFF'){
     // Owned mode died under us (scope exit, external stop): restart it on
     // an escalating cadence instead of waiting_native_mode forever. A mode
     // we do not own is never restarted here.
     const now=nowMs(),gap=minNum(60000,5000*2**minNum(S.modeRestarts,4));
     if(S.modeOwned&&now-S.lastRestartAt>=gap){
       S.lastRestartAt=now;
       try{
         const started=__getKVPV2()?.start?.(modes[S.mode]??'BOSS');
         if(started?.mode===(modes[S.mode]??'BOSS')){S.modeRestarts++;S.reason='native_mode_restarted';return;}
         S.lastError=strRaw(started?.reason??started?.lastError??'restart_failed');
       }catch(e){S.lastError=errStr(e);}
     }
     S.reason='waiting_native_mode';
   }
   else S.reason='native_single_owner_'+strRaw(mode?.mode??'unknown');
 }
__esmLocal4=tick;

 function start(mode='BOSS'){
   if(!hasOwn(modes,mode))throwErr('Unknown unified boss combat mode');
   if(!valid())throwErr('Actor not ready');
   const scene=curScene();
   const scope=__getKVPV1()?.status?.();
   if(scene===74){
     if(scope?.inside!==true||scope.kind!=='EXPEDITION'||!isFn(__getKVPV1()?.eligible))
       throwErr('Expedition scope is not authoritatively verified');
     const pvpOwner=activePvpOwner();
     if(pvpOwner)throwErr('Expedition combat yielded to active PvP owner: '+pvpOwner);
   }
   if(scope?.inside===true&&__getKVPV1()?.isFarRing?.(scope?.kind)===true)throwErr('Far ring owns the actor');
   if(!isFn(__getKVPV2()?.start))throwErr('Native combat coordinator missing');
   // A single transition, never activate multiple mode senders.
   // KVPV_MODE.start() reports failure in its status instead of throwing
   // (dead / scope-lock / actor not ready): only claim ownership when the
   // native mode actually came up, else stop() would later kill a mode
   // daily/map-sync started independently. A mode already running before
   // us is not ours to stop either.
   const before=(__getKVPV2()?.statusLite?.()??__getKVPV2()?.status?.(false))?.mode;
   const started=__getKVPV2().start(modes[mode]);
   const after=started?.mode??(__getKVPV2()?.statusLite?.()??__getKVPV2()?.status?.(false))?.mode;
   if(after!==modes[mode])throwErr('Native combat mode did not start: '+strRaw(started?.reason??started?.lastError??after??'unknown'));
   S.modeOwned=before!==modes[mode];
   S.mode=mode;S.enabled=true;S.reason='native_single_owner_'+mode;
   if(S.timer===null)S.timer=setTimer(__captureESMFunction((__esmLocal6=(()=>tick())),""),250);
   return status();
 }
__esmLocal5=start;

 W.KVPV_BOSS_UNIFIED=freezeObj({start,stop,tick,status,statusLite,legacyModes:modes});
})),""))();

}
export {getKVPV_BOSS_UNIFIED} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_BOSS_UNIFIED(){return globalThis.KVPV_BOSS_UNIFIED;},
});