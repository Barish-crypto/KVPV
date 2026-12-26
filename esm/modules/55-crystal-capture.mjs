/* ===== KVPV SRC =====
 * Quan sát lệnh gốc trên map tinh thể theo actor của từng tab, trong cửa sổ session đã đặt.
 * Ghi record và error. Không gửi đòn, không replay.
 * Map tinh thể 2992, scene type 35, đánh theo tầm gốc và không ép vòng 310. Bộ đánh của map đó nằm ở đoạn 84-basic310 trong 07-skill-system.js.
 */
import {getKVPV_CRYSTAL_CAPTURE as __getKVPV0,getKVPV_V1 as __getKVPV1} from '../api.mjs';
export function call_KVPV_CRYSTAL_CAPTURE_status(...args){const target=globalThis["KVPV_CRYSTAL_CAPTURE"];const fn=target?.["status"];if(typeof fn!=='function')throw Error("KVPV_CRYSTAL_CAPTURE.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CRYSTAL_CAPTURE_stop(...args){const target=globalThis["KVPV_CRYSTAL_CAPTURE"];const fn=target?.["stop"];if(typeof fn!=='function')throw Error("KVPV_CRYSTAL_CAPTURE.stop is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_copy_1};
export {__esmLocal2 as local_anonymous_14_60_2};
export {__esmLocal3 as local_owned_3};
export {__esmLocal4 as local_stop_4};
export {__esmLocal5 as local_attach_5};
export {__esmLocal6 as local_filter_6};
export {__esmLocal7 as local_anonymous_22_22_7};
export {__esmLocal8 as local_fn_8};
export {__esmLocal9 as local_anonymous_32_139_9};
export {__esmLocal10 as local_sync_10};
export {__esmLocal11 as local_anonymous_50_128_11};
export {__esmLocal12 as local_status_12};
export {__esmLocal13 as local_anonymous_62_97_13};
export {__esmLocal14 as local_anonymous_66_53_14};
export {__esmLocal15 as local_anonymous_66_87_15};
export function initialize(){

/* Temporary native-call observation for the actor owning this tab. No sender/replay. */

(__captureESMFunction((__esmLocal0=(() => {

 'use strict';const W=window,actor=String(W.__KVPV_OWN_ACTOR_ID||'');

 // The capture session follows the configured main actor, which defaults to the
 // actor owning this tab. Other actors still publish an idle API so profile
 // application never reports "waiting_module_api"; the idle stub sends nothing.
 __getKVPV0()?.stop?.();if(actor!==String(W.KVPV_DAILY?.config?.tinhThanMainId||actor||'')){
  const idle=Object.freeze({status(){return {actor,active:false,until:0,hooks:[],map:null,records:[],errors:[],note:'capture session bound to another account; nothing attached'};},stop(){}});
  W.KVPV_CRYSTAL_CAPTURE=idle;
  return;
 }

 const key='__KVPV_CRYSTAL_CAPTURE_20261024_SESSION2',S=W[key]??(W[key]={until:Date.now()+900000,records:[],errors:[]});

 const hooks=[];let timer=null;

 // Method rosters and filters are fixed for the session: build them once
 // instead of allocating three arrays and five closures on every 1s sync.
 const ROOM_METHODS=['creSerAreRoom','startTeamBossCopy','agrInviUSARoom','joinSerAreRoom'];
 const TRIGRAM_METHODS=['TrigramCopySetAreaId','TrigramCopyCreateTowner','_run','setTrigramCopyAutoTower'];
 const MODEL_METHODS=['setTrigramCopyInfo','setSceneInfo'];
 const roomFilter=__captureESMFunction((__esmLocal11=(args=>Number(args[0]?.[0])===6)),"");
 const alwaysFilter=__captureESMFunction((__esmLocal6=(()=>true)),"filter");

 // Bounded deep copy of native args: arrays cap at 24 entries / depth 5,
 // strings at 200 chars, everything non-primitive becomes null. Loop form
 // avoids the slice()+map() pair and its per-array closure; holes stay holes.
 function copy(v,d=0){
  if(Array.isArray(v)){
   if(d>=5)return null;
   const n=v.length<24?v.length:24,out=new Array(n);
   for(let i=0;i<n;i++)if(i in v)out[i]=copy(v[i],d+1);
   return out;
  }
  const t=typeof v;
  return t==='number'||t==='boolean'?v:t==='string'?v.slice(0,200):null;
 }
 __esmLocal1=copy;

 function owned(){return String(W._Ba?._rJ?._O$?.ins?.actorId)===actor&&!W.__KVPV_UNIVERSAL_HALTED;}
 __esmLocal3=owned;

 function stop(){if(timer!==null)(__getKVPV1()?.timers?.clearInterval??W.clearInterval)(timer);timer=null;for(const h of hooks.splice(0))if(h.obj[h.name]===h.fn){if(h.descriptor)Object.defineProperty(h.obj,h.name,h.descriptor);else delete h.obj[h.name];}}
 __esmLocal4=stop;

 function attach(obj,name,direction,filter=alwaysFilter){
  if(!obj)return;
  for(let i=0;i<hooks.length;i++){const h=hooks[i];if(h.obj===obj&&h.name===name)return;}
  const native=Object.getPrototypeOf(obj)?.[name];if(typeof native!=='function'||obj[name]!==native)return;
  const descriptor=Object.getOwnPropertyDescriptor(obj,name);
  const fn=__captureESMFunction((__esmLocal8=(function(...args){
   const now=Date.now();
   if(now<S.until&&owned()&&filter(args)){
    try{
     S.records.push({at:now,direction,method:name,args:copy(args)});
     if(S.records.length>48){
      let expendable=0;
      for(let i=0;i<S.records.length;i++)if(S.records[i].method==='setSceneInfo'){expendable=i;break;}
      S.records.splice(expendable,1);
     }
    }catch(e){S.errors.push(String(e));}
   }
   return native.apply(this,args);
  })),"fn");
  Object.defineProperty(obj,name,{value:fn,writable:true,configurable:true});hooks.push({obj,name,fn,descriptor});
 }
 __esmLocal5=attach;

 function sync(){if(!owned()||Date.now()>=S.until){stop();return;}
  try{
   const room=W._Ba?._cm?._u3t?.ins,trigram=W._Ba?._n4t?._oun?.ins,model=W._Ba?._n4t?._t4t?.ins;
   for(const name of ROOM_METHODS)attach(room,name,'outgoing_native',roomFilter);
   for(const name of TRIGRAM_METHODS)attach(trigram,name,'outgoing_native');
   for(const name of MODEL_METHODS)attach(model,name,'incoming_model');
  }catch(e){if(S.errors.length<8)S.errors.push(String(e));}
 }
 __esmLocal10=sync;

 function status(){sync();const m=W._Ba?._n4t?._t4t?.ins,cfg=W._ft?._Esi?.ins;
  const hookNames=new Array(hooks.length);
  for(let i=0;i<hooks.length;i++)hookNames[i]=hooks[i].name;
  // First 8 config rows only: read those values instead of materializing
  // Object.values() for the whole table and slicing it down.
  const types=[],osh=cfg?._Osh;
  if(osh){const keys=Object.keys(osh),n=keys.length<8?keys.length:8;for(let i=0;i<n;i++)types.push(copy(osh[keys[i]]));}
  const records=new Array(S.records.length);
  for(let i=0;i<S.records.length;i++){const r=S.records[i];records[i]={...r,args:copy(r.args)};}
  return {actor,active:Date.now()<S.until&&owned()&&hooks.length>0,until:S.until,hooks:hookNames,
   map:W._Ba?._$a?._yo?.ins?.intoSce?.[0],remainTimes:m?.remainTimes,curType:m?.curType,curWave:m?.curWare,
   types,records,errors:S.errors.slice(),
   note:'Decoded native method arguments/model updates; not raw network packets. No requests sent by capture.'};
 }
 __esmLocal12=status;

 W.KVPV_CRYSTAL_CAPTURE=Object.freeze({status,stop});sync();

 if(owned()&&Date.now()<S.until)timer=(__getKVPV1()?.timers?.setInterval??W.setInterval)(sync,1000);

})),""))();


}
export {getKVPV_CRYSTAL_CAPTURE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_CRYSTAL_CAPTURE(){return globalThis.KVPV_CRYSTAL_CAPTURE;},
});
