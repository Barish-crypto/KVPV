/* ===== KVPV SRC =====
 * Tầm bảo Pháp Bảo bằng chìa đang có. KVPV_FABAO_TREASURE, id fabao_treasure_keys.
 * Lượt miễn phí hằng ngày loại 4 là chấm đỏ 261, do 01-red-dot-module.js gửi c_sendXunBao khi isFirst.
 * File này không gửi thêm lượt miễn phí và không mua chìa.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Khởi tạo + trạng thái S
 *   2. Đọc kho / panel (need, allowed, draw, warehouse, next, panel)
 *   3. Quan sát + probe + run (observe, signature, blocked, probe, run)
 *   4. sync / hasWork / stop
 *   5. KVPV_FABAO_TREASURE / KVPV_TREASURE_AUTO + api
 */
import {getKVPV_CONFIRM_POPUPS as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_FABAO_FAST as __getKVPV2,getKVPV_FABAO_TREASURE as __getKVPV3,getKVPV_FESTIVAL_FREE as __getKVPV4,getKVPV_FREE_TREASURE as __getKVPV5,getKVPV_PROGRESS_PLANNER as __getKVPV7,getKVPV_RED_DOT as __getKVPV8,getKVPV_V1 as __getKVPV10,getKVPV_V8 as __getKVPV11} from '../api.mjs';
export function call_KVPV_FABAO_TREASURE_sync(...args){const target=globalThis["KVPV_FABAO_TREASURE"];const fn=globalThis["KVPV_FABAO_TREASURE"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_FABAO_TREASURE.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FABAO_TREASURE_stop(...args){const target=globalThis["KVPV_FABAO_TREASURE"];const fn=globalThis["KVPV_FABAO_TREASURE"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_FABAO_TREASURE.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FABAO_TREASURE_hasWork(...args){const target=globalThis["KVPV_FABAO_TREASURE"];const fn=globalThis["KVPV_FABAO_TREASURE"]?.["hasWork"];if(typeof fn!=='function')throw Error("KVPV_FABAO_TREASURE.hasWork is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FABAO_TREASURE_registerType(...args){const target=globalThis["KVPV_FABAO_TREASURE"];const fn=globalThis["KVPV_FABAO_TREASURE"]?.["registerType"];if(typeof fn!=='function')throw Error("KVPV_FABAO_TREASURE.registerType is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FABAO_TREASURE_inspectType(...args){const target=globalThis["KVPV_FABAO_TREASURE"];const fn=globalThis["KVPV_FABAO_TREASURE"]?.["inspectType"];if(typeof fn!=='function')throw Error("KVPV_FABAO_TREASURE.inspectType is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FABAO_TREASURE_hasAnyWork(...args){const target=globalThis["KVPV_FABAO_TREASURE"];const fn=globalThis["KVPV_FABAO_TREASURE"]?.["hasAnyWork"];if(typeof fn!=='function')throw Error("KVPV_FABAO_TREASURE.hasAnyWork is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FABAO_TREASURE__probe(...args){const target=globalThis["KVPV_FABAO_TREASURE"];const fn=globalThis["KVPV_FABAO_TREASURE"]?.["_probe"];if(typeof fn!=='function')throw Error("KVPV_FABAO_TREASURE._probe is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FABAO_TREASURE__run(...args){const target=globalThis["KVPV_FABAO_TREASURE"];const fn=globalThis["KVPV_FABAO_TREASURE"]?.["_run"];if(typeof fn!=='function')throw Error("KVPV_FABAO_TREASURE._run is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FABAO_TREASURE_status(...args){const target=globalThis["KVPV_FABAO_TREASURE"];const fn=globalThis["KVPV_FABAO_TREASURE"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_FABAO_TREASURE.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_FABAO_TREASURE__handoff(...args){const target=globalThis["KVPV_FABAO_TREASURE"];const fn=globalThis["KVPV_FABAO_TREASURE"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_FABAO_TREASURE._handoff is not available");return Reflect.apply(fn,target,args);}
function __captureESMFunction(fn,name){
  if(fn.name!==name)Object.defineProperty(fn,"name",{value:name,configurable:true});
  return fn;
}
function __captureESMMethod(receiver,key,kind){
  let owner=receiver;
  while(owner!==null&&(typeof owner==="object"||typeof owner==="function")&&!Object.prototype.hasOwnProperty.call(owner,key))owner=Object.getPrototypeOf(owner);
  if(owner===null)return undefined;
  const descriptor=Object.getOwnPropertyDescriptor(owner,key);
  return kind==="get"?descriptor.get:kind==="set"?descriptor.set:descriptor.value;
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
let __esmLocal16;
let __esmLocal17;
let __esmLocal18;
let __esmLocal19;
let __esmLocal20;
let __esmLocal21;
let __esmLocal22;
let __esmLocal23;
let __esmLocal24;
let __esmLocal25;
let __esmLocal26;
let __esmLocal27;
let __esmLocal28;
let __esmLocal29;
let __esmLocal30;
let __esmLocal31;
let __esmLocal32;
let __esmLocal33;
let __esmLocal34;
let __esmLocal35;
export {__esmLocal0 as local_anonymous_5_1_0};
export {__esmLocal1 as local_allowed_1};
export {__esmLocal2 as local_itemKnown_2};
export {__esmLocal3 as local_anonymous_17_137_3};
export {__esmLocal4 as local_m_4};
export {__esmLocal5 as local_bag_5};
export {__esmLocal6 as local_ui_6};
export {__esmLocal7 as local_owned_7};
export {__esmLocal8 as local_need_8};
export {__esmLocal9 as local_allowed_9};
export {__esmLocal10 as local_draw_10};
export {__esmLocal11 as local_warehouse_11};
export {__esmLocal12 as local_anonymous_39_48_12};
export {__esmLocal13 as local_next_13};
export {__esmLocal14 as local_panel_14};
export {__esmLocal15 as local_safe_15};
export {__esmLocal16 as local_observe_16};
export {__esmLocal17 as local_anonymous_83_45_17};
export {__esmLocal18 as local_anonymous_83_61_18};
export {__esmLocal19 as local_anonymous_85_39_19};
export {__esmLocal20 as local_signature_20};
export {__esmLocal21 as local_anonymous_95_58_21};
export {__esmLocal22 as local_probe_22};
export {__esmLocal23 as local_run_23};
export {__esmLocal24 as local_anonymous_137_73_24};
export {__esmLocal25 as local_sync_25};
export {__esmLocal26 as local_hasWork_26};
export {__esmLocal27 as local_stop_27};
export {__esmLocal28 as local_registerType_28};
export {__esmLocal29 as local_inspectType_29};
export {__esmLocal30 as local_hasAnyWork_30};
export {__esmLocal31 as local_status_31};
export {__esmLocal32 as local_anonymous_182_207_32};
export {__esmLocal33 as local__handoff_33};
export {__esmLocal34 as local_probe_34};
export {__esmLocal35 as local_run_35};
/* ---- [1] Khởi tạo + trạng thái S ---- */
export function initialize(){




(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,old=__getKVPV3(),carry=old?._handoff?.();old?.stop?.('reload');

  const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=carry?.actor===actor,id='fabao_treasure_keys';

  const S={enabled:true,timer:null,pending:same?carry.pending:null,ownedPanel:same?carry.ownedPanel:false,

    requests:same?carry.requests:0,confirmed:same?carry.confirmed:0,nextOpen:0,reason:'waiting_goal',registered:false,lastError:''};

  const catalog=new Map([[4,{type:4,panel:113,name:'Pháp Bảo',allowed:__captureESMFunction((__esmLocal1=(()=>need())),"allowed"),itemKnown:__captureESMFunction((__esmLocal2=((id,known)=>(known?known.has(id):(__getKVPV2()?.inspect?.()??[]).some(__captureESMFunction((__esmLocal3=(x=>x.id===id)),"")))||W._et?.getTypeById?.(id)===6)),"itemKnown"),

    // inspect() rebuilds the whole Fabao list; warehouse() builds this set once
    // per call instead of re-inspecting for every warehouse row.
    knownIds:()=>{const ids=new Set();for(const x of __getKVPV2()?.inspect?.()??[])ids.add(x.id);return ids;}}]]);

  const m=__captureESMFunction((__esmLocal4=(()=>W._Ba?._ze?._Ve?.ins)),"m"),bag=__captureESMFunction((__esmLocal5=(()=>W._Ba?._Ic?._aQ?.ins)),"bag"),ui=__captureESMFunction((__esmLocal6=(()=>W._ft?._Y4n?.ins)),"ui");

  const owned=__captureESMFunction((__esmLocal7=(()=>actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");

/* ---- [2] Đọc kho / panel (need, allowed, draw, warehouse, next, panel) ---- */
  function need(){const p=__getKVPV7()?.inspect?.();return !!p?.goal&&p.remaining>0&&!p.selected;}
__esmLocal8=need;


  function allowed(type){return catalog.get(type)?.allowed?.()===true;}
__esmLocal9=allowed;


  function draw(type=4){const model=m(),condition=W._ft?._oZ?.ins?.getItemConditionByGrad?.(type,0),first=model?.isFirst?.(type),

    key=Number(condition?.[0]),cost=Number(condition?.[1]),count=Number(bag()?.getItemCountById?.(key));

    const free=first===true||first===1,known=(first===true||first===false||first===0||first===1)&&Number.isSafeInteger(key)&&key>0&&Number.isSafeInteger(cost)&&cost>0&&Number.isFinite(count)&&count>=0;

    return {type,ready:known&&model?.isFcOpenByType?.(type)===true&&typeof model?.c_sendXunBao==='function'&&(free||count>=cost),key,cost,count,free};

  }
__esmLocal10=draw;


  function warehouse(type=4){const rows=bag()?.getItemsByBagType?.(4),entry=catalog.get(type);

    if(!Array.isArray(rows)||typeof entry?.itemKnown!=='function')return [];

    const out=[];let known;

    for(const r of rows){if(!Array.isArray(r)||r[2]==null||!(Number(r[1])>0))continue;

      if(known===undefined)known=entry.knownIds?.()??null;

      if(entry.itemKnown(Number(r[0]),known??undefined)===true)out.push(r);}

    return out;

  }
__esmLocal11=warehouse;


  function next(){const list=[];

    for(const [type,entry] of catalog)if(entry.allowed?.()===true)list.push(type);

    // Carry the rows/draw snapshot so probe() does not rescan the same state.
    for(const type of list){const rows=warehouse(type);if(rows.length)return {type,kind:'withdraw',rows};}

    for(const type of list){const d=draw(type);if(d.ready)return {type,kind:'draw',draw:d};}

    return null;

  }
__esmLocal13=next;


  function panel(){const u=ui(),p=u?.getPanelById?.(114),Type=W._Ba?._ze?._rui;

    return typeof Type==='function'&&p instanceof Type&&u?.isOpened?.(114)&&p.parent&&p.visible!==false?p:null;

  }
__esmLocal14=panel;


  function safe(){if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return false;const d=__getKVPV1()?.quickState?.();if(!owned())return false;

    const ba=W._Ba,scene=W.KVPV?.core?.scene,hit=null;

    return ba?._$a?.SceneUtil?.isCommonScene===true&&ba?._$a?._yo?.ins?.isInMission!==true&&ba?._rJ?._O$?.ins?.isDead!==true&&

    (!d?.job||d.job==='rảnh'||d.job==='ranh')&&!(scene?.statusLite?.()??scene?.status?.())?.owner&&!(hit?.statusLite?.()??hit?.status?.(false))?.running;

  }
__esmLocal15=safe;


/* ---- [3] Quan sát + probe + run (observe, signature, blocked, probe, run) ---- */
  function observe(){const p=S.pending;if(!p)return;

    let done=false;

    if(p.kind==='draw'){

      const reply=m()?.xbRep,changed=reply&&reply!==p.reply&&Number(reply[0])===(p.type??4);

      if(changed&&Number(reply[1])!==0){S.reason='treasure_server_rejected_no_retry';return;}

      const d=draw(p.type??4);done=changed&&Number(reply[1])===0&&(p.free&&!d.free||!p.free&&d.count<=p.count-p.cost);

    }else{

      const rows=bag()?.getItemsByBagType?.(4);

      if(Array.isArray(rows)){const present=new Set(),b=bag();

        for(const r of rows)present.add(String(r?.[2]));

        done=p.uids.every(uid=>!present.has(uid))&&

          Object.entries(p.before).every(([id,n])=>Number(b?.getItemCountById?.(Number(id)))>=n+p.amount[id]);}

    }

    if(done){S.pending=null;S.confirmed++;S.reason='server_confirmed';}

    else S.reason=Date.now()-p.at>30000?'waiting_ack_no_retry':'waiting_server_ack';

  }
__esmLocal16=observe;


  function signature(rows){let out='[';

    for(let i=0;i<rows.length;i++){const r=rows[i];if(i)out+=',';

      out+='['+(JSON.stringify(r[0])??'null')+','+(JSON.stringify(r[1])??'null')+','+JSON.stringify(String(r[2]))+']';}

    return out+']';}
__esmLocal20=signature;


  const blocked=()=>__getKVPV5()?.busy?.()||__getKVPV4()?.busy?.()||!safe()||__getKVPV0()?.beforeTask?.()===true;

  function probe(){if(!S.enabled||!owned())return {ready:false};observe();

    if(S.pending||blocked())return {ready:false};

    const selected=next();if(!selected)return {ready:false};const {type}=selected;

    if(selected.kind==='withdraw')return {ready:!!panel(),type,kind:'withdraw',signature:type+'/'+signature(selected.rows)};

    const d=selected.draw,panelId=catalog.get(type).panel,u=ui(),p=u?.getPanelById?.(panelId);

    // Free daily draw (red 261) is owned by 01-red-dot-module; never
    // dispatch it here, only key draws once isFirst has cleared.
    return {...d,ready:d.ready&&!d.free&&u?.isOpened?.(panelId)===true&&p?._Qh===type&&!!p.parent&&p.visible!==false,kind:'draw',signature:JSON.stringify([type,d.key,d.cost,d.count,d.free])};

  }
__esmLocal22=probe;




  function run(before){const q=probe();if(!q.ready||q.signature!==before.signature||q.kind!==before.kind||q.type!==before.type)throw Error('Fabao treasure state changed');

    if(q.kind==='draw'){

      const model=m();

      S.pending={kind:'draw',type:q.type,at:Date.now(),reply:model?.xbRep,key:q.key,cost:q.cost,count:q.count,free:q.free};S.requests++;

      // Fixed single draw prevents checkbox multipliers and disables buy-shortfall.

      model.c_sendXunBao(0,q.free,false,q.type,false);

    }else{

      const p=panel(),native=W._Ba?._ze?._rui?.prototype?._lWn,rows=warehouse(q.type),before={},amount={},uids=[],model=m(),b=bag();

      if(typeof native!=='function'||p?._lWn!==native)throw Error('Warehouse handler changed');

      const capacity=W._Ba?._Ic?.BeiBaoTool?.canAddItemsAndTip?.(rows);

      if(capacity!==true&&capacity!==1)throw Error('Bag cannot receive Phap Bao');

      if(!Array.isArray(model?.selectArr))throw Error('Warehouse selection unavailable');

      for(const r of rows){before[r[0]]=Number(b.getItemCountById(r[0]));amount[r[0]]=(amount[r[0]]||0)+Number(r[1]);uids.push(String(r[2]));}

      S.pending={kind:'withdraw',type:q.type,at:Date.now(),uids,before,amount};S.requests++;

      model.selectArr.length=0;model.selectArr.push(...rows);native.call(p);

    }

  }
__esmLocal23=run;


/* ---- [4] sync / hasWork / stop ---- */
  function sync(){try{if(!S.enabled)return;if(!owned()){stop();return;}observe();if(S.pending)return;
    // Do not gate on red 261: it clears when the core claims the free
    // draw, which used to strand key draws and warehouse withdrawal.
    const selected=next();

    if(!selected){S.reason='no_authorized_free_or_key_work';if(S.ownedPanel&&panel()){ui().close?.(114);S.ownedPanel=false;}return;}
    if(selected.kind==='draw'&&selected.draw.free){S.reason='waiting_free_treasure_red_dot_core';return;}

    if(blocked()){S.reason='waiting_idle_or_popup';return;}

    const {type,kind}=selected;

    if(kind==='withdraw'&&Date.now()>=S.nextOpen&&!panel()){

      S.nextOpen=Date.now()+5000;const u=ui();if(u?.isOpened?.(114)!==true){S.ownedPanel=true;u?.open?.(114);}S.reason='opening_equipment_warehouse';return;}

    const panelId=catalog.get(type).panel;

    if(kind==='draw'&&Date.now()>=S.nextOpen){const u=ui();

      if(u?.isOpened?.(panelId)!==true){S.nextOpen=Date.now()+5000;u?.open?.(panelId,type);S.reason='opening_treasure_type_'+type;return;}

    }

    S.reason=kind==='withdraw'?'waiting_warehouse_claim_queue':'waiting_key_draw_queue';

  }catch(e){S.lastError=String(e);S.reason='error';}}
__esmLocal25=sync;


  function hasWork(){return S.enabled&&owned()&&(!!S.pending&&(S.pending.type??4)===4||need()&&(warehouse().length>0||draw().ready));}
__esmLocal26=hasWork;


  function stop(){S.enabled=false;if(S.timer!==null)(__getKVPV10()?.timers?.clearInterval??W.clearInterval)(S.timer);S.timer=null;if(S.registered)__getKVPV11()?.toggle?.(id,false);}
__esmLocal27=stop;


/* ---- [5] KVPV_FABAO_TREASURE / KVPV_TREASURE_AUTO + api ---- */
  W.KVPV_FABAO_TREASURE=Object.freeze({sync,stop,hasWork,registerType(d){
__esmLocal28=__captureESMMethod(this,"registerType","init");
if(![0,1,2,3].includes(d?.type)||!Number.isSafeInteger(d.panel)||typeof d.allowed!=='function'||typeof d.itemKnown!=='function')throw Error('Unverified treasure type');catalog.set(d.type,d);},

    inspectType:__captureESMFunction((__esmLocal29=(type=>({draw:draw(type),warehouse:warehouse(type).length}))),"inspectType"),

    hasAnyWork:__captureESMFunction((__esmLocal30=(()=>S.enabled&&owned()&&(!!S.pending||!!next()))),"hasAnyWork"),_probe:probe,_run:run,

    status:__captureESMFunction((__esmLocal31=(()=>{const categories=[];let main=null;

      for(const d of catalog.values()){const entry={type:d.type,name:d.name,allowed:allowed(d.type),draw:draw(d.type),warehouse:warehouse(d.type).length};

        categories.push(entry);if(d.type===4)main=entry;}

      return {enabled:S.enabled,actor,reason:S.reason,draw:main?main.draw:draw(),warehouse:main?main.warehouse:warehouse().length,pending:S.pending?.kind??null,requests:S.requests,confirmed:S.confirmed,categories,lastError:S.lastError,allowKNB:false};})),"status"),

    _handoff:__captureESMFunction((__esmLocal33=(()=>({actor,pending:S.pending,ownedPanel:S.ownedPanel,requests:S.requests,confirmed:S.confirmed}))),"_handoff")});

  W.KVPV_TREASURE_AUTO=__getKVPV3();

  const queue=__getKVPV11();if(queue?.register&&queue?.toggle){try{queue.register({id,name:'Tầm Bảo: dùng chìa miễn phí và lấy trang bị từ Kho',kind:'work',spend:'materials',verified:true,enabled:true,

      background:false,redIds:[261],hourlyLimit:60,cooldownMs:2000,probe:__captureESMFunction((__esmLocal34=(()=>__getKVPV3()?._probe()??{ready:false})),"probe"),run:__captureESMFunction((__esmLocal35=(p=>__getKVPV3()?._run(p))),"run")});

    }catch(e){if(!/Trung module ID|already exists/i.test(String(e)))throw e;}

    queue.toggle(id,true);S.registered=true;}

  S.timer=(__getKVPV10()?.timers?.setInterval??W.setInterval)(sync,500);sync();

})),""))();


}
export {getKVPV_FABAO_TREASURE} from '../api.mjs';
export {getKVPV_TREASURE_AUTO} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_FABAO_TREASURE(){return globalThis.KVPV_FABAO_TREASURE;},
  get KVPV_TREASURE_AUTO(){return globalThis.KVPV_TREASURE_AUTO;},
});