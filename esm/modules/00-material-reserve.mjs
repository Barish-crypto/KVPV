/* ===== KVPV SRC =====
 * Giữ vật phẩm không được phép tiêu.
 * Hàng nâng cấp gốc của game giữ danh sách được duyệt. Sender cũ của ngoại hình và đá nuôi bị tắt để controller cũ không gọi lại.
 * Chạy theo actor đang đăng nhập. Halt hoặc đổi nhân vật thì dừng.
 * Không mua thêm và không tự nâng các mục bị loại.
 */
import {getKVPV_BG_RESOURCES as __getKVPV0,getKVPV_FABAO_FAST as __getKVPV1,getKVPV_MATERIAL_RESERVE as __getKVPV2,getKVPV_SOUL_STONE_FAST as __getKVPV3,getKVPV_UPGRADES as __getKVPV4,getKVPV_V1 as __getKVPV5,getKVPV_V875 as __getKVPV6,getKVPV_V877 as __getKVPV7,getKVPV_V880 as __getKVPV8} from '../api.mjs';
export function call_KVPV_MATERIAL_RESERVE_apply(...args){const target=globalThis["KVPV_MATERIAL_RESERVE"];const fn=globalThis["KVPV_MATERIAL_RESERVE"]?.["apply"];if(typeof fn!=='function')throw Error("KVPV_MATERIAL_RESERVE.apply is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MATERIAL_RESERVE_start(...args){const target=globalThis["KVPV_MATERIAL_RESERVE"];const fn=globalThis["KVPV_MATERIAL_RESERVE"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_MATERIAL_RESERVE.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MATERIAL_RESERVE_stop(...args){const target=globalThis["KVPV_MATERIAL_RESERVE"];const fn=globalThis["KVPV_MATERIAL_RESERVE"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_MATERIAL_RESERVE.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MATERIAL_RESERVE_status(...args){const target=globalThis["KVPV_MATERIAL_RESERVE"];const fn=globalThis["KVPV_MATERIAL_RESERVE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_MATERIAL_RESERVE.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MATERIAL_RESERVE__handoff(...args){const target=globalThis["KVPV_MATERIAL_RESERVE"];const fn=globalThis["KVPV_MATERIAL_RESERVE"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_MATERIAL_RESERVE._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_5_1_0};
export {__esmLocal1 as local_owned_1};
export {__esmLocal2 as local_disable_2};
export {__esmLocal3 as local_apply_3};
export {__esmLocal4 as local_stop_4};
export {__esmLocal5 as local_status_5};
export {__esmLocal6 as local_start_6};
export {__esmLocal7 as local__handoff_7};
export function initialize(){
/* Upgrade policy: the native progression queue owns the approved upgrade list.
 * Legacy broad senders stay disabled so excluded appearance and feed-stone
 * categories cannot be restarted through older controllers.
 */
(__captureESMFunction((__esmLocal0=(() => {
 'use strict';
 const W=window,prev=__getKVPV2();
 prev?.stop?.();
 const actor=String(W.__KVPV_OWN_ACTOR_ID||'');
 const S={timer:null,applications:0,skipped:0,stops:0,lastApplyAt:0,lastFingerprint:null,disabledTotal:0};
 const owned=__captureESMFunction((__esmLocal1=(()=>!!actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");
 function disable(obj,keys){
   if(!obj||typeof obj!=='object')return;
   for(const key of keys??Object.keys(obj))
     if(obj[key]===true){obj[key]=false;S.disabledTotal++;}
     else if(typeof obj[key]==='boolean')obj[key]=false;
 }
__esmLocal2=disable;

 // Fingerprint of everything apply() would switch off. The 1s tick used to
 // call two foreign stop()s and rewrite six configs 86400 times a day even
 // when nothing had re-enabled; now a tick whose fingerprint is unchanged
 // (and younger than the 60s safety re-apply) only heartbeats. A legacy
 // sender flipping any watched boolean changes the fingerprint and is
 // switched off again on the very next tick.
 function fingerprint(){
   const parts=[];
   const grab=(obj,keys)=>{if(!obj||typeof obj!=='object'){parts.push('-');return;}
     for(const key of keys??Object.keys(obj))if(typeof obj[key]==='boolean')parts.push(key+'='+(obj[key]?1:0));};
   grab(__getKVPV4()?.config);
   grab(__getKVPV0()?.config?.enabled);
   grab(__getKVPV8()?.config,['autoWeapon','autoWing','autoArm']);
   grab(__getKVPV6()?.config,['autoFeed']);
   grab(__getKVPV7()?.config,['autoFeed']);
   parts.push(__getKVPV1()?'f1':'f0',__getKVPV3()?'s1':'s0');
   return parts.join('|');
 }
 function apply(){
   if(!owned())return false;
   try{W.KVPV_BOT_MANAGER?.heartbeat?.('00-material-reserve.js');
     W.KVPV_BOT_MANAGER?.healthSweep?.();}catch(_){}
   const now=Date.now(),fp=fingerprint();
   if(fp===S.lastFingerprint&&now-S.lastApplyAt<60000){S.skipped = Math.min(S.skipped + 1, 1e9);return true;}
   // Keep legacy broad senders disabled; approved progression runs through
   // KVPV_APPEARANCE_AUTO with an explicit per-category allow-list.
   __getKVPV1()?.stop?.();
   __getKVPV3()?.stop?.('user_upgrade_disabled');
   S.stops = Math.min(S.stops + 2, 1e9);
   disable(__getKVPV4()?.config);
   disable(__getKVPV0()?.config?.enabled);
   disable(__getKVPV8()?.config,['autoWeapon','autoWing','autoArm']);
   disable(__getKVPV6()?.config,['autoFeed']);
   disable(__getKVPV7()?.config,['autoFeed']);
   S.lastFingerprint=fingerprint();
   S.lastApplyAt=now;
   S.applications = Math.min(S.applications + 1, 1e9);return true;
 }
__esmLocal3=apply;

 function stop(){if(S.timer!==null)(__getKVPV5()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}
__esmLocal4=stop;

 function status(){const isOwned=owned();return {active:isOwned&&S.timer!==null,owned:isOwned,actor,reason:isOwned?'legacy_upgrade_senders_disabled_allowlist_managed_by_native_queue':'actor_not_owned_or_halted',timerActive:S.timer!==null,applications:S.applications,skipped:S.skipped,stops:S.stops,disabledTotal:S.disabledTotal};}
__esmLocal5=status;

 function start(){if(S.timer===null){const schedule=__getKVPV5()?.timers?.setInterval??W.setInterval;if(typeof schedule==='function')S.timer=schedule(apply,1000);}apply();return status();}
__esmLocal6=start;

 W.KVPV_MATERIAL_RESERVE=Object.freeze({get active(){return owned()&&S.timer!==null;},apply,start,stop,status,_handoff:__captureESMFunction((__esmLocal7=(()=>({actor,saved:{}}))),"_handoff")});
 try{W.KVPV_BOT_MANAGER?.registerHealth?.({file:'00-material-reserve.js',staleMs:30000,
   check:()=>owned(),restart:()=>{stop();start();}});}catch(_){}
 if(owned())start();
})),""))();

}
export {getKVPV_MATERIAL_RESERVE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_MATERIAL_RESERVE(){return globalThis.KVPV_MATERIAL_RESERVE;},
});