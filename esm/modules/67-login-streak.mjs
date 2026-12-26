/* ===== KVPV SRC =====
 * Điểm danh chuỗi ngày. KVPV_LOGIN_STREAK.
 * Model sea_contue_login _k1, rpc _IY._WRt. Mốc nào gốc báo sẵn thì nhận một mốc, chờ state 2.
 * Không nhận mốc chưa tới và không mua bù ngày.
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_LOGIN_STREAK as __getKVPV1,getKVPV_V1 as __getKVPV2} from '../api.mjs';
export function call_KVPV_LOGIN_STREAK_sync(...args){const target=globalThis["KVPV_LOGIN_STREAK"];const fn=globalThis["KVPV_LOGIN_STREAK"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_LOGIN_STREAK.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LOGIN_STREAK_stop(...args){const target=globalThis["KVPV_LOGIN_STREAK"];const fn=globalThis["KVPV_LOGIN_STREAK"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_LOGIN_STREAK.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LOGIN_STREAK_status(...args){const target=globalThis["KVPV_LOGIN_STREAK"];const fn=globalThis["KVPV_LOGIN_STREAK"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_LOGIN_STREAK.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_LOGIN_STREAK__handoff(...args){const target=globalThis["KVPV_LOGIN_STREAK"];const fn=globalThis["KVPV_LOGIN_STREAK"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_LOGIN_STREAK._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_ns_1};
export {__esmLocal2 as local_m_2};
export {__esmLocal3 as local_r_3};
export {__esmLocal4 as local_own_4};
export {__esmLocal5 as local_tick_5};
export {__esmLocal6 as local_anonymous_26_89_6};
export {__esmLocal7 as local_stop_7};
export {__esmLocal8 as local_status_8};
export {__esmLocal9 as local__handoff_9};
export function initialize(){

/* Free consecutive-login reward milestones: native ready state -> single claim -> state2 ACK. */

(__captureESMFunction((__esmLocal0=(() => {

'use strict';const W=window,old=__getKVPV1(),c=old?._handoff?.();old?.stop?.();const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=c?.actor===actor;

// enabled must start true: the red-dot wake commit gated tick on S.enabled
// and stop() clears it, but nothing ever set it, so the module silently
// never ticked while status() still reported enabled:true.
const S={enabled:true,timer:null,pending:new Map(same?c.pending:[]),sent:new Set(same?c.sent:[]),retries:new Map(same?c.retries:[]),confirmed:same?c.confirmed||0:0,requests:same?c.requests||0:0,lastQueryAt:0,last:-Infinity,reason:'waiting_model',error:''};

const ns=__captureESMFunction((__esmLocal1=(()=>W._Ba?.__1?.sea_contue_login)),"ns"),m=__captureESMFunction((__esmLocal2=(()=>ns()?._k1?.instance)),"m"),r=__captureESMFunction((__esmLocal3=(()=>W._Ba?._IY?._WRt?.ins)),"r"),keysOf=__captureESMFunction((__esmLocal6=(x=>Object.keys(x??{}))),"");

const own=__captureESMFunction((__esmLocal4=(()=>actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"own");

function tick(){try{

// Resolve namespace/model/rpc and the clock once per tick; the old tick
// re-probed m()/r()/ns() (and Date.now()) at every gate, row and claim.
if(!S.enabled||!own())return;
const namespace=ns(),model=namespace?._k1?.instance,rpc=r();
if(!model||!rpc)return;
const now=Date.now();

for(const [key,p]of S.pending){
if(model.getAwardState?.(p.act,p.id)===2){S.pending.delete(key);S.retries.delete(key);S.confirmed++;}
// Pending deadline: a lost claim ACK used to leave pending+sent locked for
// the session. After 60s drop pending and allow a bounded retry (the native
// state must still read ready=1 before any resend); exhaust the budget and
// the milestone stays sent-locked as before.
else if(now-Number(p.at||0)>60000){S.pending.delete(key);const n=(S.retries.get(key)||0)+1;S.retries.set(key,n);if(n<=2)S.sent.delete(key);S.reason='claim_ack_timeout_retry';}
}

const __q=__getKVPV0()?.quickState?.();if(!(__q?.running===true||__q?.owner==='red-dot')||now<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='yield_user_or_disabled_daily';return;}

if(now-S.last<2000)return;

// Dedupe act ids from both config tables in one pass, no flatMap/spread.
const seen=new Set(),acts=[];
for(const map of [namespace.FitActIdToDatas,namespace.FitActIdToDatasHQ])
for(const key of keysOf(map)){const act=Number(key);if(!seen.has(act)){seen.add(act);acts.push(act);}}

// A dropped initial query used to leave the module blind all session.
// Re-query at a bounded interval until the native model actually has state
// rows. Rows are read once per act and shared with the claim scan below
// (getStateList used to run up to 3x per act); the probe still stops at the
// first act with rows, later acts are fetched lazily by the scan.
const rowsByAct=new Array(acts.length);let hasState=false;
for(let i=0;i<acts.length;i++){const rows=model.getStateList?.(acts[i])??[];rowsByAct[i]=rows;
if(Array.isArray(rows)&&rows.length>0){hasState=true;break;}}
if(!hasState&&now-S.lastQueryAt>=30000&&typeof rpc.getFestivalContinuityLoginInfo==='function'){
 S.lastQueryAt=now;S.last=now;rpc.getFestivalContinuityLoginInfo();S.reason='querying_login_state';return;
}

const time=Number(W._Sa?.svrTime),actGate=W._Ba?._IY?._BY?.ins;
for(let i=0;i<acts.length;i++){const act=acts[i],end=Number(model.getEndTime?.(act));
// !(end>time) covers NaN end/time and end<=time; cheap checks run before
// the native getActIsOpen probe.
if(!(end>time)||actGate?.getActIsOpen?.(act)!==true)continue;

for(const row of rowsByAct[i]??(rowsByAct[i]=model.getStateList?.(act)??[])){const id=Number(row?.[0]);if(!Number.isSafeInteger(id)||id<=0||row?.[1]!==1)continue;
// Sent-lock check before the native award-state probe.
const key=act+'/'+end+'/'+id;if(S.sent.has(key)||model.getAwardState?.(act,id)!==1)continue;

if(typeof rpc.getFestivalContinuityLoginReward!=='function')return;S.sent.add(key);S.pending.set(key,{act,id,at:now});S.requests++;S.last=now;rpc.getFestivalContinuityLoginReward(id);S.reason='claim_ready_milestone';return;

}}

S.reason=S.pending.size?'waiting_server_state2_no_retry':'no_ready_milestone';

}catch(e){S.error=String(e.message||e);S.reason='error_no_retry';}}
__esmLocal5=tick;


function stop(){S.enabled=false;if(S.timer!==null)(__getKVPV2()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;}
__esmLocal7=stop;


W.KVPV_LOGIN_STREAK=Object.freeze({sync:tick,stop,status:__captureESMFunction((__esmLocal8=(()=>({enabled:S.enabled,reason:S.reason,lastError:S.error,requests:S.requests,confirmed:S.confirmed,pending:[...S.pending.values()],allowKNB:false}))),"status"),_handoff:__captureESMFunction((__esmLocal9=(()=>({actor,pending:[...S.pending],sent:[...S.sent].slice(-200),retries:[...S.retries].slice(-200),requests:S.requests,confirmed:S.confirmed}))),"_handoff")});

S.timer=(__getKVPV2()?.timers?.setInterval??W.setInterval)(tick,30000);tick();
 try{W.KVPV_RED_DOT_BUS?.subscribe?.(tick);}catch(_ ){} // red-dot-driven wake (Abigail 2026-12-25); tick guards itself, 30s timer is resync fallback only

})),""))();


}
export {getKVPV_LOGIN_STREAK} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_LOGIN_STREAK(){return globalThis.KVPV_LOGIN_STREAK;},
});