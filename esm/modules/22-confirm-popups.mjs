/* ===== KVPV SRC =====
 * Bấm hộp xác nhận an toàn. KVPV_CONFIRM_POPUPS, chạy trước quick-use và trước task cảnh.
 * Chỉ bấm nút label khớp "dong y" và nút đang bật. Đọc nội dung hộp.
 * Chữ knb, nguyen bao, tien ngoc, kim cuong, yuanbao, ingot, nap tien, thanh toan, mua, tieu hao, tieu ton, phi (trừ mien phi), gia mua/ban, su dung vat pham thì để người chơi tự bấm, kể cả khi hộp ghi Chi tiêu 0. Label Đồng ý (-số lớn) là phí trong nút, không bấm (đếm ngược âm vài giây thì vẫn bấm). allowKNB=false, phí không rõ để manual.
 * Dung luyện: không chạy handler gốc (tự chọn cả đồ bậc cao); chỉ gửi c2sOneKeyFusion với đồ qua KVPV_SMELT_GUARD (bậc<=10, sao<=1), không có đồ an toàn thì đóng hộp. Hộp kết quả trận và lời mời tổ đội miễn phí khi đúng panel gốc. Poll 200 ms.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. Trạng thái S + cấu hình
 *   2. Xử lý ngắt kết nối (disconnectNotice, confirmDisconnect, detach)
 *   3. Luật đóng popup (mayClose, pushHistory, closeOnce, noteSkip)
 *   4. Lịch + attach + tick
 *   5. beforeTask()
 *   6. status / statusLite / summary / stop / start
 *   7. KVPV_CONFIRM_POPUPS
 */
import {getKVPV_CONFIRM_POPUPS as __getKVPV0,getKVPV_V1 as __getKVPV1} from '../api.mjs';
export function call_KVPV_CONFIRM_POPUPS_start(...args){const target=globalThis["KVPV_CONFIRM_POPUPS"];const fn=globalThis["KVPV_CONFIRM_POPUPS"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_CONFIRM_POPUPS.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CONFIRM_POPUPS_stop(...args){const target=globalThis["KVPV_CONFIRM_POPUPS"];const fn=globalThis["KVPV_CONFIRM_POPUPS"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_CONFIRM_POPUPS.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CONFIRM_POPUPS_status(...args){const target=globalThis["KVPV_CONFIRM_POPUPS"];const fn=globalThis["KVPV_CONFIRM_POPUPS"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_CONFIRM_POPUPS.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CONFIRM_POPUPS_sync(...args){const target=globalThis["KVPV_CONFIRM_POPUPS"];const fn=globalThis["KVPV_CONFIRM_POPUPS"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_CONFIRM_POPUPS.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CONFIRM_POPUPS_beforeTask(...args){const target=globalThis["KVPV_CONFIRM_POPUPS"];const fn=globalThis["KVPV_CONFIRM_POPUPS"]?.["beforeTask"];if(typeof fn!=='function')throw Error("KVPV_CONFIRM_POPUPS.beforeTask is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CONFIRM_POPUPS_setAll(...args){const target=globalThis["KVPV_CONFIRM_POPUPS"];const fn=globalThis["KVPV_CONFIRM_POPUPS"]?.["setAll"];if(typeof fn!=='function')throw Error("KVPV_CONFIRM_POPUPS.setAll is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_CONFIRM_POPUPS__handoff(...args){const target=globalThis["KVPV_CONFIRM_POPUPS"];const fn=globalThis["KVPV_CONFIRM_POPUPS"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_CONFIRM_POPUPS._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_8_1_0};
export {__esmLocal1 as local_ui_1};
export {__esmLocal2 as local_owned_2};
export {__esmLocal3 as local_norm_3};
export {__esmLocal4 as local_agree_4};
export {__esmLocal5 as local_detach_5};
export {__esmLocal6 as local_schedule_6};
export {__esmLocal7 as local_anonymous_32_111_7};
export {__esmLocal8 as local_attach_8};
export {__esmLocal9 as local_fn_9};
export {__esmLocal10 as local_tick_10};
export {__esmLocal11 as local_anonymous_70_69_11};
export {__esmLocal12 as local_anonymous_80_33_12};
export {__esmLocal13 as local_beforeTask_13};
export {__esmLocal14 as local_status_14};
export {__esmLocal15 as local_anonymous_196_64_15};
export {__esmLocal16 as local_anonymous_196_99_16};
export {__esmLocal17 as local_stop_17};
export {__esmLocal18 as local_start_18};
export {__esmLocal19 as local_setAll_19};
export {__esmLocal20 as local__handoff_20};
export function initialize(){







(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,old=__getKVPV0();let carry;try{carry=old?._handoff?.();}catch(_){}try{old?.stop?.();}catch(_){}

  let actor='';try{actor=String(W.__KVPV_OWN_ACTOR_ID||'');}catch(_){}try{if(carry&&carry.actor!==actor)carry=null;else if(carry){const c={actor};for(const k of ['confirmAll','disconnectAuto','generations','seen','closeSeen','skipSeen','skippedCloseMs','requests'])try{c[k]=carry[k];}catch(_){}carry=c;}}catch(_){carry=null;}
  // Cap carried maps at init: an older/corrupt bundle could hand over an
  // unbounded array; keep only the newest 200 entries (LRU tail).
  const carryMap=entries=>new Map(carry?.actor===actor&&Array.isArray(entries)?entries.slice(-200):[]);

/* ---- [1] Trạng thái S + cấu hình ---- */
  const S={enabled:true,confirmAll:carry?.actor===actor?carry.confirmAll!==false:true,timer:null,soon:null,hook:null,busy:false,lastPriorityScan:-Infinity,priorityUntil:0,gateCalls:0,gateHits:0,ticks:0,

    generations:carryMap(carry?.generations),seen:carryMap(carry?.seen),

    requests:carry?.actor===actor?carry.requests:0,skipCache:new Map(),closeSeen:carry?.actor===actor?carryMap(carry.closeSeen):new Map(),
    skipSeen:carry?.actor===actor?carryMap(carry.skipSeen):new Map(),
    skippedCloseMs:carry?.actor===actor&&Number.isFinite(carry.skippedCloseMs)?Math.min(30000,Math.max(0,carry.skippedCloseMs)):20000,
    reason:'starting',lastError:'',skipped:[],history:[],
    disconnectAuto:carry?.actor===actor?carry.disconnectAuto!==false:true};

  // Fixed ids polled first each tick, even if a manager omits them from
  // openTable (675 disconnect notice especially): isOpened is the fallback.
  const FIXED_IDS=Object.freeze([118,372,802,92,12,22,23,49,50,2013,1293,675]);
  const FIXED_SET=new Set(FIXED_IDS);
  // Permanent HUD panels (live log + native unclose list): opening one
  // never needs a popup tick wake.
  const HUD_IDS=new Set([1,2,3,4,5,6,28,692]);

  const ui=__captureESMFunction((__esmLocal1=(()=>{try{return W.KVPV_NATIVE?.panelManager()??W._ft?._Y4n?.ins;}catch{return null;}})),"ui");

  const owned=__captureESMFunction((__esmLocal2=(()=>{try{return actor&&String((W.KVPV_NATIVE?.user()??W._Ba?._rJ?._O$?.ins)?.actorId??'')===actor&&!W.__KVPV_UNIVERSAL_HALTED;}catch{return false;}})),"owned");

  // Short strings (button labels, titles) repeat every tick for every
  // panel; cache their normalization. Long content is never cached.
  const normCache=new Map();
  const norm=text=>{
    const raw=String(text??'');
    if(raw.length<=64){
      const hit=normCache.get(raw);
      if(hit!==undefined)return hit;
      const value=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').trim().toLowerCase();
      if(normCache.size>=64)normCache.delete(normCache.keys().next().value);
      normCache.set(raw,value);
      return value;
    }
    return raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').trim().toLowerCase();
  };

  // Parenthesized figure is normally a countdown, which overshoots
  // negative live ("Dong y (-1)" on the failure popup, 2026-12-15);
  // a large negative figure is a cost baked into the button label and
  // is rejected in tick() before any agree click (lane 20 safety).
  const agree=__captureESMFunction((__esmLocal4=(button=>button&&button.visible!==false&&button.disabled!==true&&button.gray!==true&&/^(?:dong y|ok)\s*(?:\(\s*-?\d+(?:\.\d+)?\s*s?\s*\))?$/.test(norm(button.label)))),"agree");
/* ---- [2] Xử lý ngắt kết nối (disconnectNotice, confirmDisconnect, detach) ---- */
  const disconnectNotice=(id,title,content)=>{const heading=norm(title);const body=norm(content);return S.disconnectAuto===true&&id===675&&(!heading||/nhac nho/.test(heading))&&/^ngat ket noi voi server\s*!?\s*$/.test(body);};
  function confirmDisconnect(panel){const id=675,button=panel?.okBtn;
    if(!panel||panel.destroyed===true||panel.visible===false||!panel.parent||!agree(button)||typeof button.event!=='function')return false;
    const generation=S.generations.get(id)||0,seen=S.seen.get(id);
    if(seen?.panel===panel&&seen.generation===generation&&!(Date.now()-(seen.at||0)>2000&&((seen.tries||1)<5||Date.now()-(seen.at||0)>30000)))return false;
    capSet(S.seen,id,{panel,generation,at:Date.now(),tries:(seen?.panel===panel&&seen.generation===generation?(seen.tries||1)+1:1)});
    S.requests++;S.reason='disconnect_relogin_requested';
    pushHistory({at:Date.now(),id,kind:'disconnect_relogin'});
    try{button.event('click');}catch(e){S.lastError=String(e?.message||e);return false;}S.priorityUntil=Date.now()+10;schedule();return true;}

  function detach(){const h=S.hook;try{if(h&&h.obj.open===h.fn){if(h.descriptor)Object.defineProperty(h.obj,'open',h.descriptor);else delete h.obj.open;}}catch(_){}S.hook=null;}
__esmLocal5=detach;


  // Freeze guard (Abigail 2026-12-18, tab treo luon): schedule(0) plus a
  // close branch whose panel re-opens (or whose close() is a no-op) is an
  // unbounded 0ms tick loop on the game main thread. Floor the wake at
  // 50ms and rate-limit repeat closes of the same panel to 1/s; the 200ms
  // poll still catches a genuinely re-opened panel.
/* ---- [3] Luật đóng popup (mayClose, pushHistory, closeOnce, noteSkip) ---- */
  function mayClose(id){return true;}
  // Dedupe (not a blocking guard): the explicit-close branches below had no
  // seen-tracking, so a close() that is async or a no-op re-entered tick via
  // schedule(0) and closed the same showing unboundedly on the main thread.
  // Same panel+generation is retried on the agree/showcase cadence (>2s, up
  // to 5 tries, then >30s); a genuinely re-opened panel bumps its generation
  // through the open hook and closes immediately again.
  // Map.set on an existing key does not refresh insertion order, so the
  // size>200 eviction could drop an actively-used panel (generation reset
  // to 0, dedupe collision). Delete+set makes eviction true LRU.
  function pushHistory(entry){
    S.history.push(entry);
    if(S.history.length>60)S.history.shift();
  }
  function capSet(map,key,value){
    if(map.has(key))map.delete(key);
    map.set(key,value);
    if(map.size>200)map.delete(map.keys().next().value);
  }
  function closeOnce(id,panel){panel=panel??null;const generation=S.generations.get(id)||0,seen=S.closeSeen.get(id);
    if(seen?.panel===panel&&seen.generation===generation&&
      !(Date.now()-(seen.at||0)>2000&&((seen.tries||1)<5||Date.now()-(seen.at||0)>30000)))return false;
    capSet(S.closeSeen,id,{panel,generation,at:Date.now(),tries:seen?.panel===panel&&seen.generation===generation?(seen.tries||1)+1:1});
    return true;}
  // Full-automation baseline (Abigail 2026-12-20): a skipped popup must not
  // hang waiting for a human. Dwell gives the owning module/player a chance
  // to handle it; the same showing still skipped after skippedCloseMs is
  // closed (declined) — never agreed, so no spend and no no-touch upgrade.
  // User-UI window and an explicit disconnectAuto=false are respected.
  function noteSkip(manager,id,panel,generation,reason,urgent){
    const now=Date.now(),prev=S.skipSeen.get(id);
    // Native WinMgr.open on an already-open panel only re-params it, but our
    // hook bumps generation each call; keying dwell on generation let spam
    // re-open evade the dwell close forever. Continuous observation (gap
    // <5s between ticks noting the same panel) keeps the dwell; a long
    // gap means it closed and genuinely re-showed, dwell restarts. Reason
    // is not part of the key: re-paraming content so the skip reason
    // alternates (money -> no-touch -> ...) reset the dwell every flip
    // and evaded the close forever.
    const since=prev?.panel===panel&&now-(prev.lastAt||0)<5000?prev.since:now;
    capSet(S.skipSeen,id,{panel,generation,reason,since,lastAt:now});
    // Native confirm dialog countdown (param[9]) auto-clicks ok at zero:
    // a skipped paid/unverified box with "Dong y(n)" must be declined now,
    // not after the dwell, or the game spends by itself.
    const countdown=/\(\s*\d+(?:\.\d+)?\s*s?\s*\)\s*$/.test(String(panel?.okBtn?.label??''));
    if(!urgent&&!countdown&&now-since<S.skippedCloseMs)return false;
    if(id===675&&S.disconnectAuto!==true)return false;
    if(now<Number(W.__KVPV_USER_UI_UNTIL||0))return false;
    const cancel=panel?.cancelBtn;
    const canCancel=cancel&&cancel.visible!==false&&cancel.disabled!==true&&cancel.gray!==true&&typeof cancel.event==='function';
    if(!canCancel&&typeof manager?.close!=='function')return false;
    if(!closeOnce(id,panel))return false;
    // Decline via cancelBtn when visible: native close() runs the close
    // handler (_sBn), cancel runs p_no — the actual refusal path.
    if(canCancel){
      try{cancel.event('click');}catch(e){S.lastError=String(e?.message||e);try{manager.close(id);}catch(_){}}
      S.reason='skipped_panel_cancelled';
      pushHistory({at:now,id,kind:'skipped_panel_cancel',skipReason:reason,dwellMs:now-since,countdown});
    }else{
      manager.close(id);S.reason='skipped_panel_closed';
      pushHistory({at:now,id,kind:'skipped_panel_close',skipReason:reason,dwellMs:now-since,countdown});
    }
    S.requests++;
    S.priorityUntil=now+10;schedule();return true;}
/* ---- [4] Lịch + attach + tick ---- */
  function schedule(){if(!S.enabled||S.soon!==null)return;try{S.soon=(__getKVPV1()?.timers?.setTimeout??W.setTimeout)(__captureESMFunction((__esmLocal7=(()=>{S.soon=null;tick();})),""),50);}catch(e){S.soon=null;S.lastError=String(e?.message||e);}}
__esmLocal6=schedule;


  function attach(manager){
    // The no-touch guard (02-scene) also wraps manager.open. Each side used
    // to see the other's wrapper as "not mine" and re-wrap it, growing an
    // unbounded wrapper chain until every open() blew the call stack
    // (live RangeError 2026-12-19, _iAh.wrapped <-> _iAh.fn). If our hook is
    // anywhere in the __KVPV_ORIGINAL chain, it is already installed.
    if(S.hook?.obj===manager){
      // Top of chain unchanged since last verified walk: skip re-walking
      // it every tick. A new wrapper on top changes identity and re-walks.
      if(manager?.open===S.hook.topSeen)return;
      const visited=new Set();let depth=0;
      for(let f=manager?.open;f&&depth++<32&&!visited.has(f);f=f.__KVPV_ORIGINAL){visited.add(f);
        if(f===S.hook.fn){S.hook.topSeen=manager.open;return;}}
      if(depth>=32||visited.has(manager?.open?.__KVPV_ORIGINAL)){S.hook.topSeen=manager.open;S.lastError='open_chain_cycle';return;}
    }

    detach();if(typeof manager?.open!=='function')return;
    // Re-inject root cause (live stack overflow 2026-12-22): a fresh module
    // instance has S.hook=null, so it wrapped again while the previous
    // instance's popup hook stayed buried in the chain. Every hot-reload
    // added one more recursive layer (each with its own depth counter, so
    // the depth guard never fired) until open() overflowed. Splice out
    // every stale popup hook from the chain before wrapping exactly once.
    {const seen=new Set();let parent=null,f=manager.open,guard=0;
     while(f&&guard++<10000&&!seen.has(f)){seen.add(f);const next=f.__KVPV_ORIGINAL;
       if(f.__KVPV_POPUP_HOOK){if(parent)parent.__KVPV_ORIGINAL=next;
         else try{Object.defineProperty(manager,'open',{value:next,writable:true,configurable:true});}catch(_){}}
       else parent=f;
       f=next;}
     if(typeof manager.open!=='function')return;}

    const descriptor=Object.getOwnPropertyDescriptor(manager,'open');if(descriptor&&!descriptor.configurable)return;

    const native=manager.open,fn=__captureESMFunction((__esmLocal9=(function(id,...args){
      S.openDepth=(S.openDepth||0)+1;
      try{if(S.openDepth>16){S.lastError='open_reentrancy_break';return undefined;}
        const result=native.call(this,id,...args),key=Number(id);
        capSet(S.generations,key,(S.generations.get(key)||0)+1);if(!HUD_IDS.has(key))schedule();return result;
      }finally{S.openDepth--;}
    })),"fn");

    fn.__KVPV_ORIGINAL=native;fn.__KVPV_POPUP_HOOK=true;
    Object.defineProperty(manager,'open',{value:fn,writable:true,configurable:true,enumerable:!!descriptor?.enumerable});S.hook={obj:manager,fn,descriptor,topSeen:fn};

  }
__esmLocal8=attach;


  function tick(){if(!S.enabled||S.busy)return false;S.busy=true;S.ticks++;try{

    const manager=ui();try{attach(manager);}catch(e){S.lastError=String(e?.message||e);}S.skipped=[];
    // One table scan per tick shared by all loops. Native isOpened(id) is
    // exactly openTable[id].isOpen, so build the open set once instead of
    // re-calling isOpened in every branch loop.
    let table;try{table=manager?.openTable||manager?._H$t||{};}catch(e){S.lastError=String(e?.message||e);table={};}
    const openIds=Object.keys(table).map(Number);
    const openSet=new Set(openIds.filter(id=>{try{const entry=table[id];
      return entry&&'isOpen' in entry?entry.isOpen===true:manager?.isOpened?.(id)===true;}
      catch(e){S.lastError=String(e?.message||e);return false;}}));
    // Lane 14 record-only discovery: strange panel ids after a game update
    // are journaled (throttled in the core), never opened/clicked here.
    try{for(const id of openIds)W.KVPV_LEARNING?.discover('panel',String(id));}catch(_){}
    for(const id of FIXED_IDS){try{if(!openSet.has(id)&&manager?.isOpened?.(id)===true)openSet.add(id);}catch(e){S.lastError=String(e?.message||e);}}
    // One ordered list shared by all branch loops: fixed ids first, then
    // the rest of the open table. Replaces three per-tick Set+spread builds.
    const orderedIds=[];
    for(const id of FIXED_IDS)if(openSet.has(id))orderedIds.push(id);
    for(const id of openIds)if(openSet.has(id)&&!FIXED_SET.has(id))orderedIds.push(id);

    if(!owned()){const panel=openSet.has(675)?(manager.getPanelById?.(675)||manager.getDialogById?.(675)):null;
      if(panel&&disconnectNotice(675,panel.title??panel.titleTxt?.text??'',panel.contentTxt?.innerHTML??panel.contentTxt?.text??panel.content)&&confirmDisconnect(panel))return true;
      stop();S.reason='actor_or_session_changed';return;}

    

    if(openSet.has(118)&&mayClose(118)&&typeof manager.close==='function'&&!(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))&&closeOnce(118,manager.getPanelById?.(118)||manager.getDialogById?.(118))){

      try{manager.close(118);}catch(e){S.lastError=String(e?.message||e);}S.requests++;S.reason='first_recharge_closed';

      pushHistory({at:Date.now(),id:118,kind:'first_recharge_close'});

      S.priorityUntil=Date.now()+10;schedule();return true;

    }

    

    

    // Online-reward panel 31 (okBtn is ad button, not close) and one-key
    // congratulation panel 212: close explicitly, respecting user UI.
    if(typeof manager?.close==='function'&&!(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)))
      for(const id of [31,212,96]){
        if(!openSet.has(id)||!mayClose(id))continue;
        const panel=manager.getPanelById?.(id)||manager.getDialogById?.(id);
        if(id===31&&typeof W._Ba?._s6t?._XWn==='function'&&!(panel instanceof W._Ba._s6t._XWn))continue;
        if(id===96&&typeof W._Ba?._d6t?._MBn==='function'&&!(panel instanceof W._Ba._d6t._MBn))continue;
        if(!closeOnce(id,panel))continue;
        try{manager.close(id);}catch(e){S.lastError=String(e?.message||e);continue;}S.requests++;S.reason=id===96?'offline_profit_panel_closed':'online_reward_panel_closed';
        pushHistory({at:Date.now(),id,kind:'online_reward_panel_close'});
        S.priorityUntil=Date.now()+10;schedule();return true;
      }

    const quickBuyClasses=[W._Ba?._LJ?._eBi,W._Ba?._LJ?._fBi].filter(__captureESMFunction((__esmLocal11=(c=>typeof c==='function')),""));

    if(quickBuyClasses.length&&typeof manager?.close==='function'&&!(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0)))

      for(const id of orderedIds){

        if(!openSet.has(id))continue;

        const panel=manager.getDialogById?.(id)||manager.getPanelById?.(id);

        if(!quickBuyClasses.some(__captureESMFunction((__esmLocal12=(c=>panel instanceof c)),""))||!panel.parent||panel.visible===false||!mayClose(id)||!closeOnce(id,panel))continue;

        try{manager.close(id);}catch(e){S.lastError=String(e?.message||e);continue;}S.requests++;S.reason='quick_buy_closed';

        pushHistory({at:Date.now(),id,kind:'quick_buy_close'});

        S.priorityUntil=Date.now()+10;schedule();return true;

      }

    // Native shared activation showcase (window 92): outside click calls close().

    // Applies to CoBao and the other cosmetic/item activation variants of this class.

    const Showcase=W._Ba?._Ytt?._yti;

    if(typeof Showcase==='function'&&typeof Showcase.prototype.close==='function')

      for(const id of orderedIds){

        if(!openSet.has(id))continue;

        const panel=manager.getPanelById?.(id)||manager.getDialogById?.(id);

        if(!(panel instanceof Showcase)||panel.close!==Showcase.prototype.close||panel.closeOnSide!==true||

          !panel.parent||panel.visible===false||panel.destroyed===true)continue;

        const generation=S.generations.get(id)||0,seen=S.seen.get(id);

        if(seen?.panel===panel&&seen.generation===generation&&!(Date.now()-(seen.at||0)>2000&&((seen.tries||1)<5||Date.now()-(seen.at||0)>30000)))continue;

        capSet(S.seen,id,{panel,generation,at:Date.now(),tries:(seen?.panel===panel&&seen.generation===generation?(seen.tries||1)+1:1)});

        S.requests++;S.reason='activation_showcase_closed';

        pushHistory({at:Date.now(),id,kind:'activation_showcase_close'});

        try{panel.close();}catch(e){S.lastError=String(e?.message||e);continue;}S.priorityUntil=Date.now()+10;schedule();return true;

      }

    // 675 must be polled even while the actor matches: the !owned() branch below
    // only covers a foreign session, and a manager that omits 675 from openTable
    // used to leave the disconnect notice unconfirmed on the active actor.
    for(const id of orderedIds){

      if(!openSet.has(id))continue;

      let panel,button;try{panel=manager.getPanelById?.(id)||manager.getDialogById?.(id);button=panel?.okBtn;}
      catch(e){S.lastError=String(e?.message||e);continue;}

      if(!panel||panel.destroyed===true||panel.visible===false||!panel.parent)continue;
      // Empty ok label (icon-only / locale change) on native generic 12:
      // still evaluate content; paid/no-touch checks below protect money.
      if(!agree(button)&&!(id===12&&typeof panel._aBn==='function'&&
        (!String(button?.label??'').trim()||/\(\s*\d+(?:\.\d+)?\s*s?\s*\)\s*$/.test(String(button?.label??''))||norm(button?.label)==='tao moi'))&&
        ![22,23,49,50,2013,1293].includes(id))continue;

      const generation=S.generations.get(id)||0,seen=S.seen.get(id);
      let rawContent;try{rawContent=[panel.contentTxt?.innerHTML,panel.contentTxt?.text,panel.content,panel.title,
        panel.titleTxt?.text,panel.tittle2?.text,panel.tipsTxt?.text].filter(Boolean).join(' ');}
      catch(e){S.lastError=String(e?.message||e);continue;}
      let skipHash=5381;for(let i=0;i<rawContent.length;i++)skipHash=((skipHash<<5)+skipHash+rawContent.charCodeAt(i))|0;
      const skipSig=rawContent.length+':'+skipHash+':'+(panel._oBn?.method?.name||'')+':'+norm(button?.label).replace(/\d+/g,'#'),cachedSkip=S.skipCache.get(id);
      const countdownUrgent=()=>{const cd=Number(norm(button.label).match(/\(\s*(\d+(?:\.\d+)?)\s*s?\s*\)/)?.[1]||0);return cd>0&&cd<=60;};
      // Same panel+generation+content still open >2s after our attempt:
      // retry bounded. Content changed (safe box re-paramed into a paid
      // box, same generation) must re-evaluate immediately, not dedupe.
      if(seen?.panel===panel&&seen.generation===generation&&seen.sig===skipSig&&
        !(Date.now()-(seen.at||0)>2000&&((seen.tries||1)<5||Date.now()-(seen.at||0)>30000)))continue;
      if(cachedSkip&&cachedSkip.panel===panel&&cachedSkip.generation===generation&&cachedSkip.sig===skipSig){S.skipped.push({id,reason:cachedSkip.reason,title:cachedSkip.title||''});noteSkip(manager,id,panel,generation,cachedSkip.reason,countdownUrgent());continue;}
      const skipTitle=String(panel.titleTxt?.text||panel.tittle2?.text||panel.title||'')
        .replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,40);
      const rememberSkip=reason=>{capSet(S.skipCache,id,{panel,generation,sig:skipSig,reason,title:skipTitle});S.skipped.push({id,reason,title:skipTitle});noteSkip(manager,id,panel,generation,reason,countdownUrgent());};
      const content=norm(rawContent);
      // Reward-choice panels are never auto-agreed, even with Chi tiêu 0.
      if(id===138||id===1766){rememberSkip('no_touch_reward_choice_panel');continue;}
      if(id===903||id===904||id===905){rememberSkip('auction_panel_blocked');continue;}
      // Invite/confirm into a no-touch dungeon (incl. phó server / phó bản
      // Linh Thú / Thú Cưỡi variants) is never auto-agreed.
      const noTouchInvite=/(?:than binh|thoi trang|linh duc|linh ti|phi phong)/.test(content)&&
          /(?:pho|server|hu khong)/.test(content)||
        /(?:pho ban|pho server)[^a-z0-9]*(?:linh thu|thu cuoi|ngu thu)|(?:linh thu|thu cuoi|ngu thu)[^a-z0-9]*(?:pho ban|pho server|hu khong)/.test(content);
      if(noTouchInvite&&id!==675){rememberSkip('no_touch_scene_invite');continue;}
      // Reward-choice popup (choose upgrade stone, default Linh Dực live):
      // never auto-agree; X-close semantics are the user's, claim already
      // committed server-side before the popup appeared.
      // Abigail 2026-12-25: stones still on the server (sweep/result
      // reward listing, unclaimed) must be claimable -- only stones
      // already in the client bag are no-touch. A mere "da tang cap" /
      // "phi phong" mention in a reward listing is NOT a choice; block
      // only an actual choose-one decision.
      const noTouchChoice=/chon.*da|da.*tu chon|tu chon.*da|chon 1|chon mot/.test(content)||
        /(?:than binh|thoi trang|linh duc|linh ti|phi phong|boi duong linh thu|boi duong ngu thu)/.test(content)&&
        /chon/.test(content);
      if(noTouchChoice&&id!==675){rememberSkip('no_touch_reward_choice');continue;}

      // Native battle-result family (client): 22 win (_EVn), 23 lose
      // (_Rzn, the failure default), 49/50/2013 mode results, 1293 win/lose.
      // Recognizing only 22 left the failure popup skipped as
      // unverified_action_cost forever while its countdown looped.
      const sst=W._Ba?._sst;
      const ResultClasses=[sst?._EVn,sst?._Rzn,sst?._qqn,sst?._Kqn,sst?._Xqn]
        .filter(c=>typeof c==='function'&&typeof c.prototype.close==='function');
      const nativeResult=ResultClasses.some(c=>panel instanceof c&&panel.close===c.prototype.close);

      const result=id===1293||nativeResult;

      // "Mien phi" (free) must not trip the standalone "phi" (fee)
      // check; every other fee/currency/item-cost phrasing blocks,
      // even next to an explicit "Chi tieu 0" (lane 20 safety).
      const paidScan=content.replace(/\bmien phi\b/g,'');
      const paidText=/\b(knb|nguyen bao|tien ngoc|kim cuong|yuanbao|ingot|nap tien|thanh toan|mua|tieu hao|tieu ton|chi phi|phi|so tien|tong tien|gia mua|gia ban)\b/.test(paidScan)||
        /\d+\s*(dong|vang|xu)\b/.test(paidScan)||
        /\d+\s*k\b/.test(paidScan)||
        /\bgia\s*[:]?\s*\d/.test(paidScan)||
        /\bton\s*[:]?\s*\d/.test(paidScan)||
        /\bcan\s*[:]?\s*\d/.test(paidScan)||
        /\bnop\s*[:]?\s*\d/.test(paidScan)||
        /\bban\s*[:]?\s*\d/.test(paidScan)||
        /\bgui\s*[:]?\s*\d/.test(paidScan)||
        /\btru\s*[:]?\s*\d/.test(paidScan)||
        /\bdat\s*[:]?\s*\d/.test(paidScan)||
        /\bcuoc\s*[:]?\s*\d/.test(paidScan)||
        /\bvay\s*[:]?\s*\d/.test(paidScan)||
        /\bthue\s*[:]?\s*\d/.test(paidScan)||
        /\bgop\s*[:]?\s*\d/.test(paidScan)||
        /\btra\s*[:]?\s*\d/.test(paidScan)||
        /\bchuoc\s*[:]?\s*\d/.test(paidScan)||
        /\bcam\s*[:]?\s*\d/.test(paidScan)||
        /\blai\s*[:]?\s*\d/.test(paidScan)||
        /\bno\s*[:]?\s*\d/.test(paidScan)||
        /\bphat\s*[:]?\s*\d/.test(paidScan)||
        /\bkhoa\s*[:]?\s*\d/.test(paidScan)||
        /\bmo\s*[:]?\s*\d/.test(paidScan)||
        /\bgia han\s*[:]?\s*\d/.test(paidScan)||
        /\bnang cap\s*[:]?\s*\d/.test(paidScan)||
        /\bkich hoat\s*[:]?\s*\d/.test(paidScan)||
        /\bdang ky\s*[:]?\s*\d/.test(paidScan)||
        /\bbao danh\s*[:]?\s*\d/.test(paidScan)||
        /\bthach dau\s*[:]?\s*\d/.test(paidScan)||
        /\bquyet toan\s*[:]?\s*\d/.test(paidScan)||
        /\bcam ket\s*[:]?\s*\d/.test(paidScan)||
        /\bbo sung\s*[:]?\s*\d/.test(paidScan)||
        /\bduy tri\s*[:]?\s*\d/.test(paidScan)||
        /\bvan hanh\s*[:]?\s*\d/.test(paidScan)||
        /\bphuc hoi\s*[:]?\s*\d/.test(paidScan)||
        /\bsua chua\s*[:]?\s*\d/.test(paidScan)||
        /\bbao tri\s*[:]?\s*\d/.test(paidScan)||
        /\bcap nhat\s*[:]?\s*\d/.test(paidScan)||
        /\bcai dat\s*[:]?\s*\d/.test(paidScan)||
        /\bthiet lap\s*[:]?\s*\d/.test(paidScan)||
        /\bkhoi tao\s*[:]?\s*\d/.test(paidScan)||
        /\bthanh lap\s*[:]?\s*\d/.test(paidScan)||
        /\bgiai the\s*[:]?\s*\d/.test(paidScan)||
        /\broi bang\s*[:]?\s*\d/.test(paidScan)||
        /\broi doi\s*[:]?\s*\d/.test(paidScan)||
        /\btruc xuat\s*[:]?\s*\d/.test(paidScan)||
        /\bcam doan\s*[:]?\s*\d/.test(paidScan)||
        /\bthe chap\s*[:]?\s*\d/.test(paidScan)||
        /\bbao lanh\s*[:]?\s*\d/.test(paidScan)||
        /\bky quy\s*[:]?\s*\d/.test(paidScan)||
        /\bdat coc\s*[:]?\s*\d/.test(paidScan)||
        /\btien coc\s*[:]?\s*\d/.test(paidScan)||
        /\btra coc\s*[:]?\s*\d/.test(paidScan)||
        /\bmat coc\s*[:]?\s*\d/.test(paidScan)||
        /\bhoan coc\s*[:]?\s*\d/.test(paidScan)||
        /\bthu coc\s*[:]?\s*\d/.test(paidScan)||
        /\bdong coc\s*[:]?\s*\d/.test(paidScan)||
        /\bky coc\s*[:]?\s*\d/.test(paidScan)||
        /\bnop coc\s*[:]?\s*\d/.test(paidScan)||
        /\bgui coc\s*[:]?\s*\d/.test(paidScan)||
        /\btra truoc\s*[:]?\s*\d/.test(paidScan)||
        /\bung truoc\s*[:]?\s*\d/.test(paidScan)||
        /\btam ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhoan ung\s*[:]?\s*\d/.test(paidScan)||
        /\brut ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnop ung\s*[:]?\s*\d/.test(paidScan)||
        /\btra ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthu ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdong ung\s*[:]?\s*\d/.test(paidScan)||
        /\bky ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgui ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnhan ung\s*[:]?\s*\d/.test(paidScan)||
        /\bmat ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhoan tra ung\s*[:]?\s*\d/.test(paidScan)||
        /\btra het ung\s*[:]?\s*\d/.test(paidScan)||
        /\btat ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthanh ly ung\s*[:]?\s*\d/.test(paidScan)||
        /\bxoa ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhuy ung\s*[:]?\s*\d/.test(paidScan)||
        /\bduyet ung\s*[:]?\s*\d/.test(paidScan)||
        /\btu choi ung\s*[:]?\s*\d/.test(paidScan)||
        /\bchap nhan ung\s*[:]?\s*\d/.test(paidScan)||
        /\bxac nhan ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdong y ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthong qua ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphe duyet ung\s*[:]?\s*\d/.test(paidScan)||
        /\bchap thuan ung\s*[:]?\s*\d/.test(paidScan)||
        /\bung thuan ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthuan ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnhat tri ung\s*[:]?\s*\d/.test(paidScan)||
        /\btan thanh ung\s*[:]?\s*\d/.test(paidScan)||
        /\bung ho ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphu hoa ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhuong ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdap ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthich ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btien ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btuong ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdoi ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bsong ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphoi ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhop ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\blien ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bket ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgiao ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnhuong ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bchuyen ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bban ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bmua ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthue ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bcam ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bluu ky ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\brut ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btat ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhuy ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bduyet ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bchap nhan ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btu choi ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bxac nhan ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdong y ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthong qua ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphe duyet ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bchap thuan ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bung thuan ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthuan ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnhat tri ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btan thanh ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bung ho ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphu hoa ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhuong ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdap ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthich ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btien ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btuong ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdoi ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bsong ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphoi ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhop ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\blien ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bket ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgiao ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnhuong ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bchuyen ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bban ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bmua ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthue ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bcam ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgui ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnhan ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btra ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthu ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdong ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bmo ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bkhoa ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgia han ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnang cap ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bkich hoat ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdang ky ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bbao danh ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthach dau ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bquyet toan ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bcam ket ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bbo sung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bduy tri ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bvan hanh ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphuc hoi ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bsua chua ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bbao tri ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bcap nhat ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bcai dat ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthiet lap ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bkhoi tao ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthanh lap ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgiai the ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\broi bang ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\broi doi ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btruc xuat ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bcam doan ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthe chap ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bbao lanh ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bky quy ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdat coc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btien coc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btra coc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bmat coc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhoan coc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthu coc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdong coc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bky coc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnop coc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgui coc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btra truoc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bung truoc ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btam ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhoan ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\brut ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnop ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btra ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthu ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdong ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bky ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgui ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnhan ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bmat ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhoan tra ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btra het ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btat ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthanh ly ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bxoa ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhuy ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bduyet ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btu choi ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bchap nhan ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bxac nhan ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdong y ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthong qua ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphe duyet ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bchap thuan ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bung thuan ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthuan ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnhat tri ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btan thanh ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bung ho ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphu hoa ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhuong ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdap ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthich ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btien ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btuong ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdoi ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bsong ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphoi ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhop ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\blien ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bket ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgiao ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnhuong ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bchuyen ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bban ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bmua ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthue ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bcam ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdong ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bky ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgui ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnhan ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bmat ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bhoan ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\brut ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnop ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\btra ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthu ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bmo ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bkhoa ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bgia han ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bnang cap ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bkich hoat ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bdang ky ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bbao danh ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bthach dau ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bquyet toan ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bcam ket ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bbo sung ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bduy tri ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bvan hanh ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bphuc hoi ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bsua chua ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bbao tri ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bcap nhat ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bcai dat ung ung ky gui ung ung\s*[:]?\s*\d/.test(paidScan)||
        /\bsu dung (vat pham|dao cu|the|lenh|ve)\b/.test(paidScan);
      // Session rule: only an explicit "Chi tiêu 0" is free. Any positive
      // chi-tieu figure blocks, however harmless the popup otherwise looks.
      const spendMatch=content.match(/chi tieu\s*[:]?\s*([0-9][0-9.,]*)/);
      const spendAmount=spendMatch?Number(spendMatch[1].replace(/[.,]/g,'')):null;
      const explicitFree=spendAmount===0;

      if((paidText||spendAmount>0)&&!result){rememberSkip('potential_currency_cost');continue;}
      // Cost baked into the agree label: "Dong y (-100)". Countdown
      // overshoot is only a few seconds negative; result panels close
      // without agreeing, so they stay exempt.
      const labelCost=Number(norm(button.label).match(/\(\s*-\s*(\d+(?:\.\d+)?)\s*\)/)?.[1]||0);
      if(labelCost>10&&!result){rememberSkip('potential_currency_cost');continue;}
      // Positive figure: countdowns are small seconds; a large
      // positive number in the label is a price (lane 20 round 16).
      const labelPositive=Number(norm(button.label).match(/\(\s*(\d+(?:\.\d+)?)\s*\)/)?.[1]||0);
      if(labelPositive>60&&!result){rememberSkip('potential_currency_cost');continue;}
      const labelK=/\(\s*\d+(?:\.\d+)?\s*k\s*\)/.test(norm(button.label));
      if(labelK&&!result){rememberSkip('potential_currency_cost');continue;}

      const nativeGeneric=id===12&&typeof panel._aBn==='function';
      const stackError=id===12&&/maximum call stack|call stack size exceeded/.test(content)&&norm(button?.label)==='tao moi';
      const information=id===12&&(typeof panel._oBn?.run!=='function'||stackError);
      // Lời mời tổ đội / liên minh là hành động miễn phí. Vẫn nằm sau bộ lọc
      // paidText ở trên, nên mọi hộp có chữ KNB/mua/phí vẫn để người chơi tự bấm.
      const freeInvite=id===12&&nativeGeneric&&W._Ba?._$a?.SceneUtil?.isCommonScene===true&&(W.KVPV_NATIVE?.scene()??W._Ba?._$a?._yo?.ins)?.isInMission!==true&&
        /\b(?:moi ban|xin vao|vao to doi|to doi|trung thanh|tinh than|gia nhap|tham gia)\b/.test(content);
      const disconnect=disconnectNotice(id,panel.title??panel.titleTxt?.text??'',panel.contentTxt?.innerHTML??panel.contentTxt?.text??panel.content??panel.contentTxt?.text);

      

      

      

      const bag=W._Ba?._Ic?._aQ?.ins,handler=panel._oBn;

      const fusion=id===12&&

        typeof bag?.quickOneKeyFusion==='function'&&handler?.method===bag.quickOneKeyFusion&&handler?.caller===bag&&typeof handler?.run==='function';

      // Dung Luyện popup (bag full): the native handler smelts the whole
      // auto-selected list incl. high-tier gear, so never run it raw.
      // Press it safely instead: send only guard-eligible rows
      // (Bậc<=10, sao<=1, protect list) via the same RPC the smelt lanes
      // use, then close the box. No eligible rows / unverifiable
      // selection => just dismiss, so the box stops blocking/reappearing.
      if(fusion){
        const guard=W.KVPV_SMELT_GUARD,rpc=W._Ba?._Ic?._oJ?.instance;
        let ids=[];
        try{const rows=typeof bag.getCanFusionItems==='function'?bag.getCanFusionItems():null;
          if(Array.isArray(rows)&&typeof guard?.filter==='function')
            ids=guard.filter(rows).map(r=>r[2]).filter(v=>v!=null);
        }catch(e){ids=[];}
        capSet(S.seen,id,{panel,generation,sig:skipSig,at:Date.now(),tries:(seen?.panel===panel&&seen.generation===generation?(seen.tries||1)+1:1)});
        let pressed=false;
        if(ids.length&&typeof rpc?.c2sOneKeyFusion==='function'){rpc.c2sOneKeyFusion(ids);pressed=true;}
        try{if(typeof manager.close==='function')manager.close(id);
        else if(typeof panel.close==='function')panel.close();}catch(e){S.lastError=String(e?.message||e);}
        S.requests++;S.reason=pressed?'fusion_guard_pressed':'fusion_no_eligible_dismissed';
        pushHistory({at:Date.now(),id,kind:pressed?'fusion_guard':'fusion_dismissed',count:ids.length});
        S.priorityUntil=Date.now()+10;schedule();return true;
      }
      if(!information&&!result&&!disconnect&&!freeInvite&&!explicitFree){rememberSkip('unverified_action_cost');continue;}

      if(!nativeGeneric&&typeof button.event!=='function'&&!(result&&typeof panel.close==='function'))continue;

      if(disconnect){if(confirmDisconnect(panel))return true;continue;}
      capSet(S.seen,id,{panel,generation,sig:skipSig,at:Date.now(),tries:seen?.panel===panel&&seen.generation===generation?(seen.tries||1)+1:1});
      const kind=freeInvite?'free_invite':information?'information':result?'battle_result':'confirmation';
      S.requests++;S.reason='native_agree_requested';pushHistory({at:Date.now(),id,kind});

      try{if(nativeGeneric)panel._aBn();else if(result&&typeof panel.close==='function')panel.close();else button.event('click');}
      catch(e){S.lastError=String(e?.message||e);continue;}

      S.priorityUntil=Date.now()+10;schedule();return true; 

    }

    S.reason=S.skipped.length?'waiting_confirmation_scope':'waiting_popup';

  }catch(e){S.lastError=String(e?.message||e);S.reason='error';}finally{S.busy=false;}return false;}
__esmLocal10=tick;


  

  

/* ---- [5] beforeTask() ---- */
  function beforeTask(){
    // Halt is checked first and never cached; inside the 10ms priority
    // window the answer is already true, so 66 callers skip owned().
    try{if(!S.enabled||W.__KVPV_UNIVERSAL_HALTED)return false;}catch{return false;}
    S.gateCalls++;
    const now=Date.now();
    if(now<S.priorityUntil){S.gateHits++;return true;}
    if(now-S.lastPriorityScan>=200){S.lastPriorityScan=now;
      if(owned()&&tick()===true)return true;} // 200ms scan shared by callers
    return now<S.priorityUntil;}
__esmLocal13=beforeTask;


  // Cached by the fields that can change between reads: monitor polls
  // status() and copying 60 history + skipped objects each time was churn.
  let statusCache=null;
/* ---- [6] status / statusLite / summary / stop / start ---- */
  function status(){
    const last=S.history[S.history.length-1];
    if(statusCache&&statusCache.skipped===S.skipped&&
       statusCache.skippedLength===S.skipped.length&&
       statusCache.historyLength===S.history.length&&statusCache.last===last&&
       statusCache.reason===S.reason&&statusCache.requests===S.requests&&statusCache.gateCalls===S.gateCalls&&statusCache.tickBucket===Math.floor(S.ticks/10)&&
       statusCache.enabled===S.enabled&&statusCache.confirmAll===S.confirmAll&&
       statusCache.disconnectAuto===S.disconnectAuto&&
       statusCache.skippedCloseMs===S.skippedCloseMs&&
       statusCache.lastError===S.lastError)return statusCache.value;
    const value={enabled:S.enabled,priority:'before_scene_tasks_and_quick_use',confirmAll:S.confirmAll,disconnectAuto:S.disconnectAuto,allowKNB:false,unknownCosts:'close_after_dwell',skippedCloseMs:S.skippedCloseMs,asynchronous:true,pollMs:200,requests:S.requests,gateCalls:S.gateCalls,gateHits:S.gateHits,ticks:S.ticks,
      reason:S.reason,lastError:S.lastError,
      // dwellMs: real waiting age per skipped box, so the 20s dwell
      // constant can be tuned from live data instead of assumed.
      skipped:S.skipped.map(x=>Object.freeze({...x,
        dwellMs:Math.max(0,Date.now()-(S.skipSeen.get(x.id)?.since??Date.now()))})),
      history:S.history.map(x=>Object.freeze({...x}))};
    // Planner signal (lane 21 consumer): popup rank 10 blocks scene/quick
    // use until dwell-close; etaMs = longest remaining dwell among skipped.
    value.planner=Object.freeze({rank:10,blocking:value.skipped.length>0,
      action:value.skipped.length?'close_after_dwell':'none',
      etaMs:value.skipped.length?Math.max(200,...value.skipped.map(x=>
        Math.max(0,S.skippedCloseMs-x.dwellMs))):0,
      ids:Object.freeze(value.skipped.map(x=>x.id))});
    // Cached value is shared across reads: freeze so a caller mutating
    // value.history/skipped cannot corrupt later reads.
    Object.freeze(value.skipped);Object.freeze(value.history);Object.freeze(value);
    statusCache={skipped:S.skipped,skippedLength:S.skipped.length,
      historyLength:S.history.length,last,reason:S.reason,requests:S.requests,gateCalls:S.gateCalls,tickBucket:Math.floor(S.ticks/10),
      enabled:S.enabled,confirmAll:S.confirmAll,disconnectAuto:S.disconnectAuto,
      skippedCloseMs:S.skippedCloseMs,lastError:S.lastError,value};
    return value;}
__esmLocal14=status;
  // Cheap read for context heartbeat: no history/skipped object copies.
  // Cached by skipped-array identity+length: tick replaces S.skipped each
  // run, so a hit means nothing changed since the last read.
  let liteCache=null;
  function statusLite(){
    if(liteCache&&liteCache.skipped===S.skipped&&liteCache.length===S.skipped.length&&
       liteCache.reason===S.reason&&liteCache.requests===S.requests&&
       liteCache.enabled===S.enabled&&liteCache.disconnectAuto===S.disconnectAuto&&liteCache.ticks===S.ticks)
      return liteCache.value;
    const liteEta=S.skipped.length?Math.max(200,...S.skipped.map(x=>{
      const dwell=Math.max(0,Date.now()-(S.skipSeen.get(x.id)?.since??Date.now()));
      return Math.max(0,S.skippedCloseMs-dwell);})):0;
    const value={enabled:S.enabled,reason:S.reason,requests:S.requests,ticks:S.ticks,gateHits:S.gateHits,gateCalls:S.gateCalls,
      disconnectAuto:S.disconnectAuto,
      skipped:Object.freeze(S.skipped.slice(0,8).map(x=>x.id+':'+x.reason)),
      planner:Object.freeze({rank:10,blocking:S.skipped.length>0,etaMs:liteEta})};
    Object.freeze(value);
    liteCache={skipped:S.skipped,length:S.skipped.length,reason:S.reason,
      requests:S.requests,enabled:S.enabled,disconnectAuto:S.disconnectAuto,ticks:S.ticks,value};
    return value;}
  // One bounded line for popup/monitor: state + waiting boxes with titles.
  let summaryCache=null;
  function summary(){
    if(summaryCache&&summaryCache.skipped===S.skipped&&
       summaryCache.length===S.skipped.length&&summaryCache.reason===S.reason&&
       summaryCache.requests===S.requests&&summaryCache.enabled===S.enabled&&summaryCache.gateCalls===S.gateCalls&&summaryCache.tickBucket===Math.floor(S.ticks/10))
      return summaryCache.value;
    const wait=S.skipped.slice(0,4)
      .map(x=>{try{return x.id+':'+x.reason+(x.title?' ('+x.title+')':'')+
        ' '+Math.floor(Math.max(0,Date.now()-(S.skipSeen.get(x.id)?.since??Date.now()))/1000)+'s';}catch(_){return '?';}}).join(', ');
    const value=('popup '+(S.enabled?S.reason:'stopped')+' · requests '+S.requests+
      (S.gateCalls?' · gate '+S.gateHits+'/'+S.gateCalls:'')+(S.ticks?' · tick '+S.ticks+' act '+Math.round(S.requests/S.ticks*100)+'%':'')+
      (wait?' · chờ: '+wait+' · eta '+Math.ceil(Math.max(...S.skipped.map(x=>
        Math.max(0,S.skippedCloseMs-Math.max(0,Date.now()-(S.skipSeen.get(x.id)?.since??Date.now())))))/1000)+'s':' · không chờ')).slice(0,240);
    summaryCache={skipped:S.skipped,length:S.skipped.length,reason:S.reason,
      requests:S.requests,enabled:S.enabled,gateCalls:S.gateCalls,tickBucket:Math.floor(S.ticks/10),value};
    return value;}


  function stop(){S.enabled=false;if(S.timer!==null){try{(__getKVPV1()?.timers?.clearInterval??W.clearInterval)(S.timer);}catch(_){}S.timer=null;}

    if(S.soon!==null){(__getKVPV1()?.timers?.clearTimeout??W.clearTimeout)(S.soon);S.soon=null;}detach();S.reason='stopped';return status();}
__esmLocal17=stop;


  function start(){S.enabled=true;if(S.timer===null)try{S.timer=(__getKVPV1()?.timers?.setInterval??W.setInterval)(tick,200);}catch(e){S.timer=null;S.lastError=String(e?.message||e);}schedule();return status();}
__esmLocal18=start;


/* ---- [7] KVPV_CONFIRM_POPUPS ---- */
  W.KVPV_CONFIRM_POPUPS=Object.freeze({start,stop,status,statusLite,summary,sync:schedule,beforeTask,
    configure(config={}){if(!config||typeof config!=='object'||Array.isArray(config))throw Error('Confirm popups config must be an object');let da,ms;try{da=config.disconnectAuto;ms=config.skippedCloseMs;}catch(e){throw Error('Confirm popups config unreadable');}if(da!==undefined&&typeof da!=='boolean')throw Error('Confirm popups disconnectAuto must be boolean');if(ms!==undefined){ms=Number(ms);if(!Number.isFinite(ms)||ms<0||ms>30000)throw Error('Confirm popups skippedCloseMs must be 0..30000');}if(da!==undefined){S.disconnectAuto=da;S.skipCache.clear();}if(ms!==undefined)S.skippedCloseMs=ms;schedule();return status();},

    setAll(value){
__esmLocal19=__captureESMMethod(this,"setAll","init");
S.confirmAll=value===true;S.skipCache.clear();schedule();return status();},

    _handoff:__captureESMFunction((__esmLocal20=(()=>{try{return {actor,confirmAll:S.confirmAll,disconnectAuto:S.disconnectAuto,generations:[...S.generations],seen:[...S.seen],closeSeen:[...S.closeSeen],skipSeen:[...S.skipSeen],skippedCloseMs:S.skippedCloseMs,requests:S.requests};}catch(_){return {actor};}})),"_handoff")});start();

})),""))();


}
export {getKVPV_CONFIRM_POPUPS} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_CONFIRM_POPUPS(){return globalThis.KVPV_CONFIRM_POPUPS;},
});