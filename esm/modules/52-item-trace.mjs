/* ===== KVPV SRC =====
 * Theo dõi túi thay đổi. KVPV_ITEM_TRACE.
 * Nghe thông báo túi gốc (5457 thêm/cập nhật, 5077 xóa, 5074/5078 seed),
 * ghi stack và history có giới hạn theo actor (tối đa 2000 stack, history
 * 80, status trả 16 mục gần nhất). Seed quét 15 loại túi, tối đa 2000 dòng
 * rồi đánh dấu partial. Chỉ chạy khi actor khớp và không bị halt toàn cục.
 * Không hook socket, không dùng vật phẩm, không replay gói; source code
 * chưa dịch, map/job chỉ là ngữ cảnh, không phải bằng chứng nguồn gốc.
 * Hot-reload mang stacks/history/serial theo actor qua _handoff.
 * Dọn 2026-12-26: wrapper dùng chung một lần tra global, state scalar thay
 * object S, seed/remove dùng một snapshot túi cho cả lượt (trước đây probe
 * lại chuỗi _Ba._Ic._aQ từng loại túi/từng stack khớp), remove quét bằng
 * forEach để khỏi cấp phát mảng entry cho tối đa 2000 stack, trim xóa
 * phần thừa trong một vòng iterator, owned kiểm tra halt rẻ trước khi
 * probe actor native, parse/record khỏi String()/slice thừa khi giá trị
 * đã là chuỗi ngắn. Behavior, giới hạn và hình dạng status/_handoff giữ
 * nguyên.
 */
import {getKVPV_DAILY as __getKVPV0,getKVPV_ITEM_TRACE as __getKVPV1} from '../api.mjs';
function callItemTrace(method,args){
  const target=globalThis.KVPV_ITEM_TRACE;
  const fn=target?.[method];
  if(typeof fn!=='function')throw Error(`KVPV_ITEM_TRACE.${method} is not available`);
  return Reflect.apply(fn,target,args);
}
export function call_KVPV_ITEM_TRACE_stop(...args){return callItemTrace('stop',args);}
export function call_KVPV_ITEM_TRACE_status(...args){return callItemTrace('status',args);}
export function call_KVPV_ITEM_TRACE__handoff(...args){return callItemTrace('_handoff',args);}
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
export {__esmLocal1 as local_bag_1};
export {__esmLocal2 as local_owned_2};
export {__esmLocal3 as local_parse_3};
export {__esmLocal4 as local_seed_4};
export {__esmLocal5 as local_record_5};
export {__esmLocal6 as local_add_6};
export {__esmLocal7 as local_remove_7};
export {__esmLocal8 as local_trim_8};
export {__esmLocal9 as local_stop_9};
export {__esmLocal10 as local_status_10};
export {__esmLocal11 as local__handoff_11};
export function initialize(){

/* Read-only native inventory notifications; no socket interception, use or replay. */

(__captureESMFunction((__esmLocal0=(() => {

 'use strict';const W=window,old=__getKVPV1(),c=old?._handoff?.();old?.stop?.();

 const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=c?.actor===actor;

 let enabled=true,seeded=same?c.seeded:false,serial=same?c.serial:0,partial=same?c.partial:false,error='';

 const stacks=new Map(same?c.stacks:[]),history=same?c.history:[],owner={};

 const NOTE='Native client notifications only. Source codes are untranslated; map/job are context, not proof of origin. No server ownership guarantee.';

 const bag=__captureESMFunction((__esmLocal1=(()=>W._Ba?._Ic?._aQ?.ins)),"bag"),owned=__captureESMFunction((__esmLocal2=(()=>{if(!actor)return actor;if(W.__KVPV_UNIVERSAL_HALTED)return false;const id=W._Ba?._rJ?._O$?.ins?.actorId;return actor===(typeof id==='string'?id:String(id??''));})),"owned");

 function parse(item){if(!Array.isArray(item))return null;const id=Number(item[0]),count=Number(item[1]),rawUid=item[2],uid=typeof rawUid==='string'?rawUid:String(rawUid??'');return Number.isSafeInteger(id)&&id>0&&Number.isSafeInteger(count)&&count>=0&&uid.length>0&&uid.length<=50?{id,count,uid}:null;}
__esmLocal3=parse;


 function seed(){if(seeded||!owned())return;const b=bag();if(b?.isBagInited!==true)return;let n=0;

  for(let t=0;t<15;t++){const rows=b.getItemsByBagType?.(t);if(!Array.isArray(rows))continue;for(const item of rows){const r=parse(item);if(r)stacks.set(r.id+'/'+r.uid,r);if(++n>=2000){partial=true;break;}}if(n>=2000)break;}seeded=true;

 }
__esmLocal4=seed;


 function record(before,after,reason,event){

  if(before&&before.count===after.count)return;

  history.push({serial:++serial,at:Date.now(),id:after.id,uid:after.uid,before:before?.count??null,after:after.count,delta:before?after.count-before.count:null,sourceCode:typeof reason==='string'?(reason.length>80?reason.slice(0,80):reason):typeof reason==='number'?String(reason):null,event,map:Number(W._C?._Mn?._Cn?.currentID)||null,job:String(__getKVPV0()?.quickState?.()?.job??'').slice(0,60),evidence:'native_client_inventory_notification'});

  if(history.length>80)history.shift();

 }
__esmLocal5=record;


 function add(item,reason){try{if(!enabled||!owned())return;const r=parse(item);if(!r)return;const key=r.id+'/'+r.uid,before=stacks.get(key);record(before,r,reason,5457);stacks.set(key,r);if(stacks.size>2000)trim();}catch(e){error=String(e);}}
__esmLocal6=add;


 function remove(uid){try{if(!enabled||!owned())return;uid=String(uid);let b,bagProbed=false;

  stacks.forEach((before,key)=>{if(before.uid!==uid)return;if(!bagProbed){bagProbed=true;b=bag();}const item=b?.getItemByIdAndUid?.(before.id,uid),r=parse(item);

   // A UID lookup is bag-scoped: never associate a different item ID with this stack.

   if(r&&r.id!==before.id)return;

   if(!item&&typeof b?.getItemByIdAndUid!=='function')return;

   const after=r??{id:before.id,count:0,uid:before.uid};record(before,after,null,5077);if(after.count===0)stacks.delete(key);else stacks.set(key,after);

  });}catch(e){error=String(e);}}
__esmLocal7=remove;


 function trim(){let excess=stacks.size-2000;if(excess<=0)return;partial=true;for(const key of stacks.keys()){stacks.delete(key);if(--excess===0)break;}}
__esmLocal8=trim;


 function stop(){enabled=false;const n=W._Sa?.notify;n?.off?.(5457,owner,add);n?.off?.(5077,owner,remove);n?.off?.(5074,owner,seed);n?.off?.(5078,owner,seed);}
__esmLocal9=stop;


 const n=W._Sa?.notify;if(typeof n?.on==='function'&&typeof n?.off==='function'){n.on(5457,owner,add);n.on(5077,owner,remove);n.on(5074,owner,seed);n.on(5078,owner,seed);}seed();

 W.KVPV_ITEM_TRACE=Object.freeze({stop,status:__captureESMFunction((__esmLocal10=(()=>({enabled,seeded,partial,changes:serial,lastError:error,recent:history.slice(-16),note:NOTE}))),"status"),_handoff:__captureESMFunction((__esmLocal11=(()=>({actor,seeded,stacks:[...stacks],history,serial,partial}))),"_handoff")});

})),""))();


}
export {getKVPV_ITEM_TRACE} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_ITEM_TRACE(){return globalThis.KVPV_ITEM_TRACE;},
});
