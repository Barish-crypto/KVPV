/* ===== KVPV SRC =====
 * Rương Đỉnh Cao, scene 14 tầng 9. KVPV_PEAK_CHEST.
 * Chọn NPC gốc, bấm panel nhặt thật, chờ ACK server. Mỗi rương một pending.
 * Tắt dinhCaoClaimTop của config daily để không nhận trùng bằng đường khác.
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_DAILY_CLOCK as __getKVPV1,getKVPV_PEAK_CHEST as __getKVPV2,getKVPV_V1 as __getKVPV3} from '../api.mjs';
export function call_KVPV_PEAK_CHEST_sync(...args){const target=globalThis.KVPV_PEAK_CHEST;const fn=target?.sync;if(typeof fn!=='function')throw Error("KVPV_PEAK_CHEST.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PEAK_CHEST_stop(...args){const target=globalThis.KVPV_PEAK_CHEST;const fn=target?.stop;if(typeof fn!=='function')throw Error("KVPV_PEAK_CHEST.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PEAK_CHEST_status(...args){const target=globalThis.KVPV_PEAK_CHEST;const fn=target?.status;if(typeof fn!=='function')throw Error("KVPV_PEAK_CHEST.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_PEAK_CHEST__handoff(...args){const target=globalThis.KVPV_PEAK_CHEST;const fn=target?._handoff;if(typeof fn!=='function')throw Error("KVPV_PEAK_CHEST._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_user_1};
export {__esmLocal2 as local_model_2};
export {__esmLocal3 as local_own_3};
export {__esmLocal4 as local_inside_4};
export {__esmLocal5 as local_day_5};
export {__esmLocal6 as local_expected_6};
export {__esmLocal7 as local_ack_7};
export {__esmLocal8 as local_tick_8};
export {__esmLocal9 as local_stop_9};
export {__esmLocal10 as local_status_10};
export {__esmLocal11 as local__handoff_11};
export function initialize(){

/* Peak scene14 floor9: native NPC selection -> real gather panel click -> server ACK. */

(__captureESMFunction((__esmLocal0=(() => {

'use strict';const W=window,old=__getKVPV2(),c=old?._handoff?.();old?.stop?.();

const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=c?.actor===actor;

const S={enabled:true,timer:null,pending:same?c.pending:null,claimed:new Set(same?c.claimed:[]),lastSelect:-Infinity,clicks:same?c.clicks:0,confirmed:same?c.confirmed:0,reason:'waiting_floor9',error:'',listening:false};

// `claimed` is only set by the 5038 ACK, so a pending row that never gets one used
// to block the floor-9 chest for the whole day. Drop it and let the panel guards
// above re-decide; a second click on a still-valid panel is guarded natively.
const PENDING_ACK_TIMEOUT_MS=20000;

const cfg=__getKVPV0()?.config,prior=cfg?.dinhCaoClaimTop;if(cfg)cfg.dinhCaoClaimTop=false;

const user=__captureESMFunction((__esmLocal1=(()=>W._Ba?._rJ?._O$?.ins)),"user"),model=__captureESMFunction((__esmLocal2=(()=>W._Ba?._K_t?._Z7t?.ins)),"model");

const own=__captureESMFunction((__esmLocal3=(()=>actor&&actor===String(user()?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"own");

const inside=__captureESMFunction((__esmLocal4=(()=>Number(W._Ba?._$a?._yo?.ins?.intoSce?.[3])===9&&Number(W._ft?._po?.ins?.getCfgById?.(Number(W._C?._Mn?._Cn?.currentID))?.[7])===14)),"inside");

const day=__captureESMFunction((__esmLocal5=(()=>__getKVPV1()?.key?.()??new Date(Date.now()+7200000).toISOString().slice(0,10))),"day");

function expected(){const rank=Number(W._Ba?._CP?._n2t?.ins?.scenePromote?.[2]),rows=W._ft?._wHt?.ins?.getCfgByLevel?.(9)?.[8];if(!Number.isFinite(rank)||!Array.isArray(rows))return 0;for(let i=rows.length-1;i>=0;i--){const row=rows[i];if(Array.isArray(row)&&rank>=Number(row[0])){const n=Number(row[1]);return Number.isSafeInteger(n)&&n>0?n:0;}}return 0;}
__esmLocal6=expected;


const observer={};

function ack(){const p=S.pending;if(!S.enabled||!p||!own()||!inside()||String(model()?.tNpcId)!==p.id)return;S.claimed.add(p.key);S.pending=null;S.confirmed++;S.reason='server_gather_confirmed';}
__esmLocal7=ack;


function tick(){try{

if(!S.enabled||!own())return;

if(!S.listening&&typeof W._Sa?.notify?.on==='function'){const prev=W.__KVPV_LISTENER_61;if(prev)try{W._Sa.notify.off?.(5038,prev.observer,prev.ack);}catch(_ ){}W.__KVPV_LISTENER_61={observer,ack};W._Sa.notify.on(5038,observer,ack);S.listening=true;} // lane11 r17 hot-reload leak

if(!inside()){S.reason='waiting_floor9';return;}

const key=day()+'/peak-floor9';if(S.claimed.has(key)){S.reason='already_confirmed';return;}

const now=Date.now();if(S.pending){if(now-Number(S.pending.at||0)>PENDING_ACK_TIMEOUT_MS){S.pending=null;S.reason='ack_timeout_will_retry';return;}S.reason='waiting_server_ack_no_retry';return;}

const u=user();if(u?.isDead!==false){S.reason='waiting_revive';return;}

const occ=expected();if(!occ){S.reason='waiting_rank_chest_config';return;}

const m=model();if(m?.gathering===true){S.reason='native_gathering';return;}

const manager=W._ft?._Y4n?.ins,id=m?.tNpcId;

if(manager?.isOpened?.(166)===true){const panel=manager.getPanelById?.(166);

 if(panel?.parent&&panel.visible!==false&&String(panel._lhi)===String(id)&&typeof panel._tci==='function'&&Number(panel._sci)!==1&&Number(W._C?._Ba?.instance?.getRole?.(id)?.property?.get?.('occ'))===occ){

  if(!S.listening){S.reason='waiting_ack_observer';return;}

  S.pending={key,id:String(id),occ,at:now};S.clicks++;S.reason='clicked_native_gather';panel._tci();return;

 }

}

if(now-S.lastSelect>=5000&&typeof u?.selectTar==='function'){S.lastSelect=now;u.selectTar(3,occ);}

S.reason='moving_to_chest_waiting_native_panel';

}catch(e){S.error=String(e.message||e);S.reason='error_no_retry';}}
__esmLocal8=tick;


function stop(){S.enabled=false;if(S.timer!==null)(__getKVPV3()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;if(S.listening)W._Sa?.notify?.off?.(5038,observer,ack);S.listening=false;if(cfg&&cfg.dinhCaoClaimTop===false)cfg.dinhCaoClaimTop=prior;}
__esmLocal9=stop;


W.KVPV_PEAK_CHEST=Object.freeze({sync:tick,stop,status:__captureESMFunction((__esmLocal10=(()=>{const inn=inside();return {enabled:S.enabled,inside:inn,reason:S.reason,lastError:S.error,pending:S.pending,clicks:S.clicks,confirmed:S.confirmed,expectedNpcType:inn?expected():null};})),"status"),_handoff:__captureESMFunction((__esmLocal11=(()=>({actor,pending:S.pending,claimed:[...S.claimed],clicks:S.clicks,confirmed:S.confirmed}))),"_handoff")});

S.timer=(__getKVPV3()?.timers?.setInterval??W.setInterval)(tick,30000);tick();
 try{W.KVPV_RED_DOT_BUS?.subscribe?.(tick);}catch(_ ){} // red-dot-driven wake (Abigail 2026-12-25); 30s timer is resync fallback only

})),""))();


}
export {getKVPV_PEAK_CHEST} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_PEAK_CHEST(){return globalThis.KVPV_PEAK_CHEST;},
});