/* ===== KVPV SRC =====
 * Một phiên mở túi hữu hạn, chỉ actor 10158939833447 và các stack đã quan sát.
 * Actor khác thì return ngay. Pending, confirmed, requests nằm ở __KVPV_BAG_OPEN_SESSION_20261025.
 * Không mở túi account khác và không lặp vô hạn.
 */
import {getKVPV_BAG_OPEN_SESSION as __getKVPV0} from '../api.mjs';
export function call_KVPV_BAG_OPEN_SESSION_stop(...args){const target=globalThis.KVPV_BAG_OPEN_SESSION;const fn=target?.stop;if(typeof fn!=='function')throw Error("KVPV_BAG_OPEN_SESSION.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_BAG_OPEN_SESSION_status(...args){const target=globalThis.KVPV_BAG_OPEN_SESSION;const fn=target?.status;if(typeof fn!=='function')throw Error("KVPV_BAG_OPEN_SESSION.status is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_tick_1};
export {__esmLocal2 as local_find_2};
export {__esmLocal3 as local_anonymous_40_35_3};
export {__esmLocal4 as local_anonymous_78_35_4};
export {__esmLocal5 as local_anonymous_78_69_5};
export {__esmLocal6 as local_stop_6};
export {__esmLocal7 as local_status_7};
export function initialize(){
(__captureESMFunction((__esmLocal0=(() => {
  const W=window,actor='10158939833447';
  const S=W.__KVPV_BAG_OPEN_SESSION_20261025??={pending:null,confirmed:0,requests:0,history:[],done:[],reason:'starting'};
  __getKVPV0()?.stop?.();
  const targets=[
    {id:30910001,uid:'10139231968102',initial:1},{id:30910002,uid:'10139231968101',initial:1},
    {id:30920003,uid:'10139231968100',initial:2},{id:30230002,uid:'10139231968099',initial:10},
    {id:30850010,uid:'10139231968105',initial:1},{id:30350008,uid:'10139231968103',initial:2},
    {id:30450008,uid:'10139231968104',initial:2},{id:31040002,uid:'10139231970411',initial:1}
  ];
  const byId=new Map();
  for(let i=0;i<targets.length;i++){
    const t=targets[i];
    t.key=t.id+'/'+t.uid;t.uidNum=Number(t.uid);byId.set(t.id,i);
  }
  let timer=null;
  const actorOk=()=>String(W._Ba?._rJ?._O$?.ins?.actorId)===actor;
  const rowMatches=__captureESMFunction((__esmLocal3=((r,id,uid)=>r[0]===id&&String(r[2])===uid)),"");
  const find=__captureESMFunction((__esmLocal2=((rows,id,uid)=>{
    for(const r of rows)if(rowMatches(r,id,uid))return r;
    return undefined;
  })),"find");
  const historyMatches=__captureESMFunction((__esmLocal4=((h,t)=>h.id===t.id&&h.uid===t.uid)),"");
  const addSpent=__captureESMFunction((__esmLocal5=((n,h)=>n+h.before-h.after)),"");
  function tick(){try{
    if(S.paused){stop();return;}
    if(!actorOk()||W.__KVPV_UNIVERSAL_HALTED){stop();return;}
    const ic=W._Ba?._Ic,bag=ic?._aQ?.ins,rows=bag?.getItemsByBagType?.(0);
    if(bag?.isBagInited!==true||!Array.isArray(rows)){S.reason='waiting_bag';return;}
    const now=Date.now();
    if(S.pending){
      const p=S.pending,item=find(rows,p.id,p.uid),count=item?item[1]:0;
      if(count<p.before){S.confirmed+=p.before-count;S.history.push({...p,after:count,confirmedAt:now});S.pending=null;}
      else{
        S.reason=now-p.at>10000?'no_inventory_ack_no_retry':'waiting_inventory_ack';
        if(S.reason==='no_inventory_ack_no_retry'){S.paused=true;stop();}
        return;
      }
    }
    if(W._Ba?._$a?.SceneUtil?.isCommonScene!==true||now<Number(W.__KVPV_USER_UI_UNTIL||0)){
      S.reason='waiting_idle';return;
    }
    const rpc=ic?._oJ?.instance,tool=ic?.BeiBaoTool;
    if(typeof rpc?.c2sUseBagItem!=='function'||typeof tool?.checkItemCanUseOrNotice!=='function'){S.reason='missing_native_api';return;}
    // Một lượt quét túi cho mọi target chưa done (row đầu tiên thắng như
    // find cũ); target đã done đánh dấu null để vòng dưới bỏ qua.
    const found=new Array(targets.length);
    let missing=0;
    for(let i=0;i<targets.length;i++){
      if(S.done.includes(targets[i].key))found[i]=null;else missing++;
    }
    if(missing)for(const r of rows){
      const i=byId.get(r[0]);
      if(i===undefined||found[i]!==undefined||String(r[2])!==targets[i].uid)continue;
      found[i]=r;
      if(--missing===0)break;
    }
    let spent=null;
    for(let i=0;i<targets.length;i++){
      const item=found[i];
      if(item===null)continue;
      const t=targets[i],key=t.key;
      if(!item||item[1]<=0){S.done.push(key);continue;}
      if(spent===null){
        spent=new Array(targets.length).fill(0);
        for(const h of S.history){
          const j=byId.get(h.id);
          if(j!==undefined&&historyMatches(h,targets[j]))spent[j]=addSpent(spent[j],h);
        }
      }
      if(spent[i]>=t.initial){S.done.push(key);continue;}
      if(tool.checkItemCanUseOrNotice(item,false)!==true){S.done.push(key);S.history.push({id:t.id,uid:t.uid,before:item[1],after:item[1],skipped:'native_not_usable'});continue;}
      // Economy gate even for this pre-approved finite session: a target
      // that turns out to be KNB/currency/manual-gift/protected never opens.
      const useGuard=W.KVPV_ITEM_USE_GUARD;
      if(typeof useGuard?.check!=='function'){S.reason='item_use_guard_missing';return;}
      const useVerdict=useGuard.check(t.id,null,t.uid);
      if(useVerdict?.blocked){S.done.push(key);S.history.push({id:t.id,uid:t.uid,before:item[1],after:item[1],skipped:useVerdict.reason||'item_use_blocked'});continue;}
      S.pending={id:t.id,uid:t.uid,before:item[1],at:now};S.requests++;S.reason='use_requested';
      rpc.c2sUseBagItem(t.uidNum,t.id,1);return;
    }
    S.reason='finished';stop();
  }catch(e){S.reason='error_no_retry';S.error=String(e.message);stop();}}
  __esmLocal1=tick;
  function stop(){if(timer!==null){try{(W.KVPV_V1?.timers?.clearInterval??W.clearInterval)(timer);}catch(_){}timer=null;}}
  __esmLocal6=stop;
  const status=()=>{
    let skipped=0;
    for(const h of S.history)if(h.skipped)skipped++;
    return{pending:S.pending?{...S.pending}:null,confirmed:S.confirmed,
      requests:S.requests,done:[...S.done],reason:S.reason,
      history:S.history.slice(-30).map(h=>({...h})),
      stats:{confirmed:S.confirmed,requests:S.requests,skipped,
        done:S.done.length,pending:!!S.pending}};
  };
  __esmLocal7=status;
  W.KVPV_BAG_OPEN_SESSION=Object.freeze({stop,status});
  if(!actorOk()){S.reason='actor_not_authorized';return;}
  timer=(W.KVPV_V1?.timers?.setInterval??W.setInterval)(tick,1000);
})),""))();
}
export {getKVPV_BAG_OPEN_SESSION} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_BAG_OPEN_SESSION(){return globalThis.KVPV_BAG_OPEN_SESSION;},
});
