/* ===== KVPV SRC =====
 * Linh Thú du ngoạn. KVPV_PET_TRAVEL, model _Q9._ttt, rpc _Q9._$dt.
 * Nhận chuyến đã về và cử lại bằng lượt sẵn có. Không mua lượt du lịch.
 * Pending theo từng id thú, chờ ACK rồi mới cử tiếp.
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_PET_TRAVEL as __getKVPV2,getKVPV_V1 as __getKVPV3} from '../api.mjs';
export function call_KVPV_PET_TRAVEL_sync(...args){const target=globalThis["KVPV_PET_TRAVEL"];const fn=globalThis["KVPV_PET_TRAVEL"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_PET_TRAVEL.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PET_TRAVEL_stop(...args){const target=globalThis["KVPV_PET_TRAVEL"];const fn=globalThis["KVPV_PET_TRAVEL"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_PET_TRAVEL.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PET_TRAVEL_status(...args){const target=globalThis["KVPV_PET_TRAVEL"];const fn=globalThis["KVPV_PET_TRAVEL"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_PET_TRAVEL.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PET_TRAVEL__handoff(...args){const target=globalThis["KVPV_PET_TRAVEL"];const fn=globalThis["KVPV_PET_TRAVEL"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_PET_TRAVEL._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal1 as local_m_1};
export {__esmLocal2 as local_r_2};
export {__esmLocal3 as local_own_3};
export {__esmLocal4 as local_safe_4};
export {__esmLocal5 as local_query_5};
export {__esmLocal6 as local_tick_6};
export {__esmLocal7 as local_anonymous_40_45_7};
export {__esmLocal8 as local_anonymous_40_78_8};
export {__esmLocal9 as local_anonymous_40_210_9};
export {__esmLocal10 as local_anonymous_40_271_10};
export {__esmLocal11 as local_anonymous_40_298_11};
export {__esmLocal12 as local_stop_12};
export {__esmLocal13 as local_status_13};
export {__esmLocal14 as local_anonymous_54_189_14};
export {__esmLocal15 as local__handoff_15};
export function initialize(){

/* Native Linh Thu Du Ngoan: claim completed trips and restart without purchases. */

(__captureESMFunction((__esmLocal0=(() => {

'use strict';const W=window,old=__getKVPV2(),c=old?._handoff?.();old?.stop?.();const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=c?.actor===actor;

const S={timer:null,pending:new Map(same?c.pending:[]),queries:new Set(same?c.queries:[]),last:-Infinity,starts:same?c.starts:0,claims:same?c.claims:0,confirmed:same?c.confirmed:0,reason:'waiting',error:''};

const m=__captureESMFunction((__esmLocal1=(()=>W._Ba?._Q9?._ttt?.ins)),"m"),r=__captureESMFunction((__esmLocal2=(()=>W._Ba?._Q9?._$dt?.ins)),"r");

const own=__captureESMFunction((__esmLocal3=(()=>actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"own");

const safe=__captureESMFunction((__esmLocal4=(()=>Date.now()>=Number(W.__KVPV_USER_UI_UNTIL||0)&&__getKVPV1()?.quickState?.()?.running===true&&!__getKVPV0()?.priority?.())),"safe");

function query(id,key){if(S.queries.has(key)||typeof r()?.getSpiritAnimalTravel!=='function')return;S.queries.add(key);if(S.queries.size>200)S.queries.delete(S.queries.values().next().value);r().getSpiritAnimalTravel([id]);}
__esmLocal5=query;


function tick(){try{

if(!own()||!m()||!r())return;const ids=W._ft?._vZ?.ins?.ids;if(!Array.isArray(ids))return;

for(const [id,p]of S.pending){
 const row=m().getPetInfos?.(id);
 if(row&&((p.kind==='start'&&row[3]===1&&Number(row[4])>p.end)||(p.kind==='claim'&&row[3]===0))){S.pending.delete(id);S.confirmed++;continue;}
 const age=Date.now()-p.at;
 if(age>=30000){S.pending.delete(id);S.reason='pending_timeout_no_retry';continue;}
 // Bucket the retry key by 10s so a lost query can be re-issued later instead
 // of being permanently blocked by a one-shot key.
 if(age>=10000)query(id,'pending/'+id+'/'+Math.floor(age/10000));
}

if(!safe()){S.reason='yield_user_or_disabled_daily';return;}if(Date.now()-S.last<1500)return;

for(const id of ids.slice(0,4)){const row=m().getPetInfos?.(id);if(!row){query(id,'initial/'+id);continue;}if(S.pending.has(id))continue;

if(row[3]===1){const server=Number(W._Sa?.svrTime);if(Number.isFinite(server)&&Number(row[4])<=server)query(id,'finished/'+id+'/'+row[4]);continue;}

if(row[3]===2&&typeof r().getTravelAward==='function'){S.pending.set(id,{kind:'claim',at:Date.now()});S.last=Date.now();S.claims++;r().getTravelAward([id]);S.reason='claim_completed_trip';return;}

const max=Number(m().maxPetNum);if(row[3]!==0||!Number.isInteger(row[6])||!Number.isFinite(max)||row[6]>=max)continue;

const table=W._ft?._sbt?.ins,available=Number(m().typeInfos?.(1)),reduce=Number(m().travelConsumeReduceValue??0);

if(!Number.isFinite(available)||!Number.isFinite(reduce)||reduce<0||reduce>100)continue;

// First two native destinations need no ticket; choose the cheapest affordable resource cost.

const routes=(table?.ids??[]).slice(0,2).map(__captureESMFunction((__esmLocal7=(x=>table.getCfgById?.(x))),"")).filter(__captureESMFunction((__esmLocal8=(x=>Array.isArray(x)&&Array.isArray(x[4])&&Number.isFinite(x[4][1])&&x[4][1]>=0&&![90140001,90140002].includes(Number(x[4][0])))),"")).map(__captureESMFunction((__esmLocal9=(x=>({row:x,cost:Math.floor(x[4][1]*(1-.01*reduce))}))),"")).filter(__captureESMFunction((__esmLocal10=(x=>x.cost<=available)),"")).sort(__captureESMFunction((__esmLocal11=((a,b)=>a.cost-b.cost)),""));

if(!routes.length||typeof r().travel!=='function')continue;

S.pending.set(id,{kind:'start',at:Date.now(),end:Number(row[4])||0});S.last=Date.now();S.starts++;r().travel([id,routes[0].row[0],0,false]);S.reason='start_without_ticket_or_speedup';return;

}

S.reason=S.pending.size?'waiting_ack_no_retry':'waiting_trip_completion_or_resources';

}catch(e){S.error=String(e.message||e);S.reason='error_no_retry';}}
__esmLocal6=tick;


function stop(){if(S.timer!==null)(__getKVPV3()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}
__esmLocal12=stop;


W.KVPV_PET_TRAVEL=Object.freeze({sync:tick,stop,status:__captureESMFunction((__esmLocal13=(()=>({enabled:true,reason:S.reason,lastError:S.error,starts:S.starts,claims:S.claims,confirmed:S.confirmed,pending:[...S.pending].map(__captureESMFunction((__esmLocal14=(([id,p])=>({id,kind:p.kind,at:p.at}))),"")),allowKNB:false}))),"status"),_handoff:__captureESMFunction((__esmLocal15=(()=>({actor,pending:[...S.pending],queries:[...S.queries].slice(-200),starts:S.starts,claims:S.claims,confirmed:S.confirmed}))),"_handoff")});

S.timer=(__getKVPV3()?.timers?.setInterval??W.setInterval)(tick,1500);tick();

})),""))();


}
export {getKVPV_PET_TRAVEL} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_PET_TRAVEL(){return globalThis.KVPV_PET_TRAVEL;},
});