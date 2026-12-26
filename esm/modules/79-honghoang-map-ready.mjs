/* ===== KVPV SRC =====
 * Chuẩn bị dữ liệu map Hồng Hoang cho Daily. KVPV_HONG_MAP_READY.
 * Khi config.enableHongHoang và scene gốc có mặt, cung cấp scene đã kiểm cho bộ phân giải map của daily.
 * Không RPC, không đánh, không nhận thưởng, không tự chuyển cảnh.
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_HONG_MAP_READY as __getKVPV1,getKVPV_V1 as __getKVPV2} from '../api.mjs';
export function call_KVPV_HONG_MAP_READY_start(...args){const target=globalThis["KVPV_HONG_MAP_READY"];const fn=target?.["start"];if(typeof fn!=='function')throw Error("KVPV_HONG_MAP_READY.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_HONG_MAP_READY_stop(...args){const target=globalThis["KVPV_HONG_MAP_READY"];const fn=target?.["stop"];if(typeof fn!=='function')throw Error("KVPV_HONG_MAP_READY.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_HONG_MAP_READY_sync(...args){const target=globalThis["KVPV_HONG_MAP_READY"];const fn=target?.["sync"];if(typeof fn!=='function')throw Error("KVPV_HONG_MAP_READY.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_HONG_MAP_READY_status(...args){const target=globalThis["KVPV_HONG_MAP_READY"];const fn=target?.["status"];if(typeof fn!=='function')throw Error("KVPV_HONG_MAP_READY.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_HONG_MAP_READY__handoff(...args){const target=globalThis["KVPV_HONG_MAP_READY"];const fn=target?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_HONG_MAP_READY._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_3_1_0};
export {__esmLocal1 as local_owned_1};
export {__esmLocal2 as local_tick_2};
export {__esmLocal3 as local_anonymous_19_58_3};
export {__esmLocal4 as local_anonymous_19_118_4};
export {__esmLocal5 as local_status_5};
export {__esmLocal6 as local_stop_6};
export {__esmLocal7 as local_start_7};
export {__esmLocal8 as local__handoff_8};
export function initialize(){
(__captureESMFunction((__esmLocal0=(()=>{'use strict';
const W=window,actor=String(W.__KVPV_OWN_ACTOR_ID||''),old=__getKVPV1();
old?.stop?.();
const S={timer:null,enabled:true,resolved:0,reason:'waiting',checks:0};
// Actor rỗng / đã halt thì chặn ngay, khỏi leo chuỗi native mỗi tick.
const owned=__captureESMFunction((__esmLocal1=(()=>!!actor&&!W.__KVPV_UNIVERSAL_HALTED&&String(W._Ba?._rJ?._O$?.ins?.actorId??'')===actor)),"owned");

// Quét bảng scene một vòng duy nhất thay cho values→filter→map→Set→spread:
// trả id khi đúng một map type-17, ngược lại trả -(số id phân biệt) để tick
// dựng reason ambiguous. Set chỉ cấp phát khi đã thấy id thứ hai khác id đầu.
function scanHongMaps(table){
 let id=0,count=0,seen=null;
 for(const r of Object.values(table)){
  if(!Array.isArray(r)||Number(r[7])!==17)continue;
  const mapId=Number(r[0]);
  if(!(mapId>0))continue;
  if(count===0){id=mapId;count=1;}
  else if(mapId!==id){
   if(!seen)seen=new Set([id]);
   if(!seen.has(mapId)){seen.add(mapId);count++;}
  }
 }
 return count===1?id:-count;
}
__esmLocal3=scanHongMaps;

// Timer qua KVPV_V1 (governor) nếu có, không thì timer gốc của window.
function timerFn(name){return __getKVPV2()?.timers?.[name]??W[name];}
__esmLocal4=timerFn;

function tick(){
 if(!owned())return;
 S.checks++;
 const c=__getKVPV0()?.config;
 if(!c||c.enableHongHoang!==true){S.reason='waiting_daily_scene';return;}
 const scene=W._ft?._po?.ins;
 if(!scene){S.reason='waiting_daily_scene';return;}
 if(Number(c.hongHoangMap)>0){S.reason='existing_manual_map';return;}
 const table=scene._gh;
 if(!table||typeof table!=='object'){S.reason='native_scene_cfg_unavailable';return;}
 const scan=scanHongMaps(table);
 if(scan<=0){S.reason='ambiguous_native_maps_'+(-scan);return;}
 if(scene.getCfgById?.(scan)?.[7]!==17){S.reason='map_cfg_not_confirmed';return;}
 c.hongHoangMap=scan;
 S.resolved=scan;S.reason='native_unique_map_ready';
}
__esmLocal2=tick;

function status(){return {enabled:S.enabled,reason:S.reason,map:S.resolved,checks:S.checks,configuredMap:Number(__getKVPV0()?.config?.hongHoangMap??0)};}
__esmLocal5=status;

function stop(){S.enabled=false;if(S.timer!=null)timerFn('clearInterval')?.(S.timer);S.timer=null;}
__esmLocal6=stop;

function start(){S.enabled=true;if(S.timer==null)S.timer=timerFn('setInterval')?.(tick,3000);tick();return status();}
__esmLocal7=start;

W.KVPV_HONG_MAP_READY=Object.freeze({start,stop,sync:tick,status,_handoff:__captureESMFunction((__esmLocal8=(()=>({actor}))),"_handoff")});
if(owned())start();
})),""))();

}
export {getKVPV_HONG_MAP_READY} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_HONG_MAP_READY(){return globalThis.KVPV_HONG_MAP_READY;},
});
