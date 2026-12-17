/* ===== KVPV SRC =====
 * Trọng tài cảnh KVPV.core.scene.
 * Giữ và nhả lease để hai module không cùng chiếm một map. Có claim combat theo lane người chơi, lane đồng hành và lane di chuyển, kèm ưu tiên.
 * Module không sở hữu lane thì không được chọn skill, gửi đòn hoặc đổi tốc độ di chuyển.
 * Stage ownership tách riêng: resume ải và thí luyện không được giành stage.auto của nhau.
 * API này không tự khởi tạo đổi cảnh và không tự tạo timer riêng. rqEtScene
 * đi thẳng tới client: không giữ map, không chặn đổi map. Chỉ exit() mới xin
 * thoát phó bản, và chỉ khi caller đã xác định ải đóng băng (xem 09-modes).
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: trọng tài lease cảnh, 3 lane combat (player/companion/movement) và
 *   stage ownership. Không bọc rqEtScene. exit() chỉ là một lần xin thoát
 *   phó bản có kiểm tra native, dùng cho ải far-ring đóng băng.
 * Never: không RPC riêng, không timer riêng. Module không có lane thì không
 *   selectSkill, không combat, không đổi tốc độ di chuyển.
 * Watch: state.lease có ttl; combatDispatcher.lanes và stageOwnership.holders
 *   là hai bảng quyền riêng.
 * Debug: KVPV.core.scene.status() -> owner, canCombat, canDaily, canStage.
 * Trap: claim() hết hạn rất nhanh; quên withdraw() là lane bị nghẽn.
 */
import {getKVPV_CONFIRM_POPUPS as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_DAILY_TRIAL as __getKVPV2,getKVPV_EIGHT_FLOOR as __getKVPV3,getKVPV_FAR_SCOPE as __getKVPV4,getKVPV_HITRUN1 as __getKVPV5,getKVPV_MODE as __getKVPV6,getKVPV_TQ_SCOPE as __getKVPV7} from '../api.mjs';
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
export {__esmLocal1 as local_now_1};
export {__esmLocal2 as local_actorValid_2};
export {__esmLocal3 as local_dailyJob_3};
export {__esmLocal4 as local_hitrunRunning_4};
export {__esmLocal5 as local_stageState_5};
export {__esmLocal6 as local_lease_6};
export {__esmLocal7 as local_yieldStageForCombat_7};
export {__esmLocal8 as local_log_8};
export {__esmLocal9 as local_eightEntryReady_9};
export {__esmLocal10 as local_conflict_10};
export {__esmLocal11 as local_can_11};
export {__esmLocal12 as local_reason_12};
export {__esmLocal13 as local_acquire_13};
export {__esmLocal14 as local_renew_14};
export {__esmLocal15 as local_release_15};
export {__esmLocal16 as local_status_16};
export {__esmLocal17 as local_history_17};
export {__esmLocal18 as local_start_18};
export {__esmLocal19 as local_stop_19};
export {__esmLocal20 as local_status_20};

export function createCombatDispatcher({now=Date.now,context=()=>'',settleMs=250,ttlMs=1200}={}){
  if(typeof now!=='function'||typeof context!=='function'||
     !Number.isFinite(settleMs)||settleMs<0||
     !Number.isFinite(ttlMs)||ttlMs<settleMs)
    throw new TypeError('Invalid combat dispatcher options');

  let contextKey=null;
  const lanes=new Map();

  function laneFor(name){
    let lane=lanes.get(name);
    if(!lane){lane={candidates:new Map(),owner:null,ownerSince:0};lanes.set(name,lane);}
    return lane;
  }

  function refreshContext(){
    const next=String(context());
    if(next!==contextKey){contextKey=next;lanes.clear();}
  }

  function select(lane,at){
    for(const [sender,candidate]of lane.candidates)
      if(candidate.expiresAt<=at)lane.candidates.delete(sender);
    // Numeric scope priority decides first (a P2 module holding its map must
    // beat the P1 skill package there); module tier only breaks exact ties.
    const tierRank=sender=>globalThis.KVPV_BOT_MANAGER?.priorityOf?.(sender+'.js')??30;
    const winner=[...lane.candidates.entries()].sort((a,b)=>
      b[1].priority-a[1].priority||tierRank(a[0])-tierRank(b[0])||
      a[1].firstSeen-b[1].firstSeen||
      (a[0]<b[0]?-1:a[0]>b[0]?1:0))[0]?.[0]??null;
    if(winner!==lane.owner){lane.owner=winner;lane.ownerSince=at;}
    return winner;
  }

  function claim(sender,priority,channel='player'){
    if(typeof sender!=='string'||!/^[a-z0-9._-]{1,64}$/i.test(sender)||
       !Number.isSafeInteger(priority)||priority<0||priority>100||
       !['player','companion','movement','manual','speed'].includes(channel))
      return false; // fail-closed
    refreshContext();
    const at=now(),lane=laneFor(channel);select(lane,at);const previous=lane.candidates.get(sender);
    lane.candidates.set(sender,{priority,firstSeen:previous?.priority===priority?previous.firstSeen:at,expiresAt:at+ttlMs});
    const won=select(lane,at)===sender;
    if(!won&&!previous)lane.candidates.delete(sender);
    return won&&at-lane.ownerSince>=settleMs;
  }

  // Emergency preemption for deterministic far-ring recovery. The normal
  // claim() keeps its settle window so routine senders cannot flap ownership;
  // a recovery that already won the lane must not be told to wait 250ms while
  // the actor stands outside the 300..310 band.
  function forceClaim(sender,priority,channel='player'){
    if(typeof sender!=='string'||!/^[a-z0-9._-]{1,64}$/i.test(sender)||
       !Number.isSafeInteger(priority)||priority<0||priority>100||
       !['player','companion','movement','manual','speed'].includes(channel))
      return false; // fail-closed
    refreshContext();
    const at=now(),lane=laneFor(channel);select(lane,at);const previous=lane.candidates.get(sender);
    lane.candidates.set(sender,{priority,firstSeen:previous?.priority===priority?previous.firstSeen:at,expiresAt:at+ttlMs});
    const won=select(lane,at)===sender;
    if(!won&&!previous)lane.candidates.delete(sender);
    if(!won)return false;
    lane.ownerSince=at-settleMs;
    return true;
  }

  function withdraw(sender,channel='player'){
    if(typeof sender!=='string'||!['player','companion','movement','manual','speed'].includes(channel))
      return false; // fail-closed
    refreshContext();
    const lane=lanes.get(channel);
    if(!lane)return false;
    const removed=lane.candidates.delete(sender);
    select(lane,now());
    return removed;
  }

  function status(){
    refreshContext();
    const at=now(),result={context:contextKey,lanes:{}};
    for(const [name,lane]of lanes){
      select(lane,at);
      result.lanes[name]={
        owner:lane.owner,
        settlingMs:lane.owner===null?0:Math.max(0,settleMs-(at-lane.ownerSince)),
        candidates:[...lane.candidates.entries()].map(([sender,value])=>({
          sender,priority:value.priority,expiresInMs:Math.max(0,value.expiresAt-at)
        }))
      };
    }
    return result;
  }

  function reset(){contextKey=null;lanes.clear();}

  return Object.freeze({claim,forceClaim,withdraw,status,reset});
}

export function createStageOwnership({now=Date.now,ttlMs=15000}={}){
  if(typeof now!=='function'||!Number.isFinite(ttlMs)||ttlMs<1000)
    throw new TypeError('Invalid stage ownership options');

  const holders=new Map();
  const validKey=value=>typeof value==='string'&&/^[a-z0-9._:-]{1,64}$/i.test(value);
  const leaseMs=value=>Number.isFinite(value)?Math.max(1000,Math.min(60000,value)):ttlMs;

  function live(key,at=now()){
    const holder=holders.get(key);
    if(!holder)return null;
    if(holder.until<=at){holders.delete(key);return null;}
    return holder;
  }

  function acquire(key,owner,duration=ttlMs){
    if(!validKey(key)||!validKey(owner))throw new TypeError('Invalid stage ownership key');
    const holder=live(key);
    if(holder&&holder.owner!==owner)return false;
    holders.set(key,{owner,until:now()+leaseMs(duration)});
    return true;
  }

  function renew(key,owner,duration=ttlMs){
    if(!validKey(key)||!validKey(owner))throw new TypeError('Invalid stage ownership key');
    const holder=live(key);
    if(!holder||holder.owner!==owner)return false;
    holder.until=now()+leaseMs(duration);
    return true;
  }

  function release(key,owner){
    if(!validKey(key)||!validKey(owner))throw new TypeError('Invalid stage ownership key');
    const holder=live(key);
    if(!holder||holder.owner!==owner)return false;
    holders.delete(key);
    return true;
  }

  function status(){
    const at=now();
    for(const [key,holder]of holders)if(holder.until<=at)holders.delete(key);
    return {holders:[...holders.entries()].map(([key,holder])=>({
      key,owner:holder.owner,expiresInMs:Math.max(0,holder.until-at)}))};
  }

  function reset(){holders.clear();}

  return Object.freeze({acquire,renew,release,status,reset});
}

// Splice-safe native hook chain (Abigail 2026-12-16 architecture fix).
// Legacy hooks captured `original` in a closure and restored only when they
// were still on top, so stopping modules out of install order either left a
// dead wrapper installed or resurrected the wrapper below it. Every hook
// installed here delegates through a mutable `below` link: removing a middle
// entry rewires the entry above it, and removing an entry buried under a
// foreign wrapper disables its handler (pass-through) instead of reviving it.
export function createHookChain(){
  const stacks=new WeakMap(); // obj -> Map(key -> entry[])
  const handles=new Map(); // owner -> Set({obj,key}) for status/removeAll
  const validOwner=value=>typeof value==='string'&&/^[a-z0-9._:-]{1,64}$/i.test(value);

  function stackFor(obj,key,create){
    let byKey=stacks.get(obj);
    if(!byKey){if(!create)return null;byKey=new Map();stacks.set(obj,byKey);}
    let stack=byKey.get(key);
    if(!stack){if(!create)return null;stack=[];byKey.set(key,stack);}
    return stack;
  }

  function install(obj,key,owner,handler){
    if(!obj||(typeof obj!=='object'&&typeof obj!=='function')||typeof key!=='string'||!key||
       !validOwner(owner)||typeof handler!=='function'||typeof obj[key]!=='function')
      return null;
    const stack=stackFor(obj,key,true);
    const existing=stack.find(entry=>entry.owner===owner&&entry.enabled);
    if(existing){existing.handler=handler;return existing.token;}
    const descriptor=Object.getOwnPropertyDescriptor(obj,key);
    if(descriptor&&('get'in descriptor||'set'in descriptor))return null; // accessor: below would go stale
    if(descriptor&&descriptor.configurable===false&&descriptor.writable!==true)return null;
    if(!stack.length)stack.originalDescriptor=descriptor??null;
    const entry={owner,handler,enabled:true,below:obj[key],token:null,wrapper:null};
    const wrapper=function(...args){
      if(!entry.enabled)return entry.below.apply(this,args);
      return entry.handler((...nextArgs)=>entry.below.apply(this,nextArgs),this,args);
    };
    try{
      Object.defineProperty(wrapper,'__KVPV_HOOK_OWNER',{value:owner});
      Object.defineProperty(wrapper,'__KVPV_HOOK_PARENT',{get:()=>entry.below});
      Object.defineProperty(obj,key,{configurable:true,writable:true,
        enumerable:descriptor?.enumerable??false,value:wrapper});
    }catch(_){return null;}
    entry.wrapper=wrapper;
    entry.token=Object.freeze({owner,key,remove:()=>remove(obj,key,owner)});
    stack.push(entry);
    return entry.token;
  }

  function remove(obj,key,owner){
    const stack=stackFor(obj,key,false);
    if(!stack)return false;
    const index=stack.findIndex(entry=>entry.owner===owner&&entry.enabled);
    if(index<0)return false;
    const entry=stack[index];
    entry.enabled=false; // buried under a foreign wrapper: pass through forever
    stack.splice(index,1);
    if(obj[key]!==entry.wrapper&&!stack.some(e=>e.wrapper===obj[key]))
      (stack.tombstones??=[]).push(entry);
    const above=stack[index];
    if(above)above.below=entry.below;
    else if(obj[key]===entry.wrapper){
      try{
        if(!stack.length&&stack.originalDescriptor)
          Object.defineProperty(obj,key,stack.originalDescriptor);
        else if(!stack.length&&index===0&&!stack.originalDescriptor)delete obj[key];
        else obj[key]=entry.below;
      }catch(_){try{obj[key]=entry.below;}catch(__){}}
    }
    if(!stack.length&&!stack.tombstones?.length)stacks.get(obj)?.delete(key);
    return true;
  }

  function status(obj,key){
    const stack=stackFor(obj,key,false)??[];
    return [...(stack.tombstones??[]),...stack].map(entry=>({owner:entry.owner,
      enabled:entry.enabled,top:obj[key]===entry.wrapper}));
  }

  function removeAll(owner){
    let removed=0;
    for(const entry of [...(handles.get(owner)??[])])
      if(remove(entry.obj,entry.token.key,owner))removed++;
    handles.delete(owner);
    return removed;
  }
  function owners(){
    return [...handles.entries()].map(([owner,set])=>({owner,
      hooks:[...set].filter(e=>e.enabled).length}));
  }

  return Object.freeze({install,remove,status,removeAll,owners});
}

// Single writer for the native stage auto flag (model.auto). ~20 modules used
// to write it directly: activity pauses, Tian Quan maintain/rewrite, daily
// resume and exit cancels fought each other with no owner. Requests now carry
// owner + priority + ttl; a live higher/equal-priority holder denies a
// conflicting write with a named reason, the pause owner releases with its
// saved value, and `force` preserves the native rewrite-at-equality trigger.
export function createStageAutoGate({now=Date.now,canRestore=null,questGate=null,seedHolder=null}={}){
  if(typeof now!=='function')throw new TypeError('Invalid stage auto gate options');
  const validOwner=value=>typeof value==='string'&&/^[a-z0-9._:-]{1,64}$/i.test(value);
  let holder=null,expiredHolder=null,generation=0;
  // Quest-first hard gate (Abigail, 2026-12-17): unfinished quest/task/daily/
  // free red dot/mail blocks every Thiên Quan auto=true write, restore and
  // expiry-restore. Writes of false (pause/exit) always pass. The runtime
  // installer always injects questGate; it is only absent in isolated unit
  // construction. Missing/throwing brain at runtime fails closed.
  let lastQuestFirst=null,lastQuestFirstLogAt=0;
  function questFirst(){
    if(typeof questGate!=='function')return {allow:true,decision:'clear',reason:'quest_first_not_injected'};
    let g=null;
    try{g=questGate();}catch(_){g=null;}
    if(!g||g.allow!==true||g.decision!=='clear'){
      const out={allow:false,decision:String(g?.decision??'unknown'),
        reason:String(g?.reason||(g?'quest_first_unfinished_quest':'quest_first_gate_unavailable')),
        blocking:g?.blocking??null,deferred:g?.deferred??null,excluded:g?.excluded??null};
      lastQuestFirst=out;
      if(now()-lastQuestFirstLogAt>=30000){lastQuestFirstLogAt=now();
        try{console.warn('[KVPV QUEST-FIRST] stage-auto true denied:',out.reason);}catch(_){}}
      return out;
    }
    lastQuestFirst={allow:true,decision:'clear',reason:String(g.reason||'quest_first_clear'),
      blocking:g.blocking??null,deferred:g.deferred??null,excluded:g.excluded??null};
    return lastQuestFirst;
  }
  function clearNativeRetry(){
    // Native challenge schedules a 2s retry (_sgt) that re-sends the stage
    // map; a denied true-write must not leave that retry armed to drag the
    // actor back in. Same client-side cancel as requestSceneExit.
    try{const manager=globalThis._Ba?._Co?._Dit?.ins;
      if(manager&&typeof manager._sgt==='function')globalThis.Laya?.timer?.clear?.(manager,manager._sgt);}catch(_){}
  }
  if(seedHolder&&validOwner(seedHolder.owner)&&typeof seedHolder.value==='boolean'){
    holder={owner:seedHolder.owner,value:seedHolder.value,
      priority:Number.isFinite(seedHolder.priority)?seedHolder.priority:50,
      until:now()+Math.max(1000,Number(seedHolder.expiresInMs)||15000),
      generation:++generation,model:seedHolder.model??null,
      prevValue:seedHolder.value===false};
  }
  const live=()=>{
    if(holder&&holder.until<=now()){
      expiredHolder=holder;holder=null;
      // Orphan pause owners never release: on expiry with no successor,
      // restore the pre-pause value ourselves instead of leaving
      // model.auto=false forever. Manual-off/event holds still win via
      // canRestore, and a later explicit request overwrites anyway.
      const m=expiredHolder.model;
      if(m&&expiredHolder.value===false&&expiredHolder.prevValue===true&&m.auto===false&&
         (typeof canRestore!=='function'||canRestore(m,expiredHolder.owner)!==false)){
        const qf=questFirst();
        if(!qf.allow){expiredHolder.questFirstBlocked=qf.reason;clearNativeRetry();}
        else try{m.auto=true;expiredHolder.restoredOnExpiry=true;}catch(_){}
      }
    }
    return holder;
  };

  function request(model,owner,value,{priority=50,ttlMs=15000,force=false}={}){
    if(!model||typeof model!=='object'||!validOwner(owner)||typeof value!=='boolean')
      return {ok:false,reason:'invalid_stage_auto_request'};
    const prio=Number.isFinite(priority)?Math.max(0,Math.min(100,priority)):50;
    const ttl=Number.isFinite(ttlMs)?Math.max(1000,Math.min(600000,ttlMs)):15000;
    if(value===true){
      const qf=questFirst();
      if(!qf.allow){
        // Deny the entry/next-wave write and disarm any stale native auto +
        // scheduled challenge retry so the client cannot enter on its own.
        try{if(model.auto===true)model.auto=false;}catch(_){}
        clearNativeRetry();
        return {ok:false,reason:qf.reason,questFirst:qf,decision:qf.decision,
          blocking:qf.blocking,deferred:qf.deferred,excluded:qf.excluded};
      }
    }
    const current=live();
    if(current&&current.owner!==owner&&prio<=current.priority){
      // Same value: agree without stealing the holder, so the pause owner's
      // later release/restore still matches.
      if(current.value===value)return {ok:true,owner,value,changed:false,
        heldBy:current.owner,generation:current.generation};
      return {ok:false,reason:'stage_auto_held_by_'+current.owner,holder:current.owner,
        holderPriority:current.priority};
    }
    const changed=model.auto!==value;
    if(changed||force){try{model.auto=value;}catch(_){return {ok:false,reason:'stage_auto_write_error'};}}
    if(value===false)clearNativeRetry();
    holder={owner,value,priority:prio,until:now()+ttl,generation:++generation,model,prevValue:changed?!value:model.auto};expiredHolder=null;
    return {ok:true,owner,value,changed,generation,
      preempted:current&&current.owner!==owner?current.owner:null};
  }

  function release(owner,model,restoreValue){
    const current=live();
    // Holder expired during a long activity (>ttl): the pause owner is still
    // the only one who may restore, provided nobody else holds the gate now.
    if(!current&&holder===null&&expiredHolder?.owner===owner){
      const saved=expiredHolder;expiredHolder=null;
      if(model&&typeof restoreValue==='boolean'&&model.auto!==restoreValue&&
         (typeof canRestore!=='function'||canRestore(model,owner)!==false)){
        if(restoreValue===true&&!questFirst().allow){
          try{if(model.auto===true)model.auto=false;}catch(_){}
          clearNativeRetry();return true;
        }
        try{model.auto=restoreValue;}catch(_){return false;}
        if(restoreValue===false)clearNativeRetry();
      }
      return true;
    }
    if(!current||current.owner!==owner)return false;
    holder=null;expiredHolder=null;
    // A late restore must not resurrect auto over a manual-off / event hold
    // that arrived while this owner was pausing the stage, nor over the
    // quest-first hard gate. The release itself still succeeds.
    if(model&&typeof restoreValue==='boolean'&&model.auto!==restoreValue&&
       (typeof canRestore!=='function'||canRestore(model,owner)!==false)){
      if(restoreValue===true&&!questFirst().allow){
        try{if(model.auto===true)model.auto=false;}catch(_){}
        clearNativeRetry();return true;
      }
      try{model.auto=restoreValue;}catch(_){return false;}
      if(restoreValue===false)clearNativeRetry();
    }
    return true;
  }

  function status(){
    const current=live();
    const base=current?{holder:current.owner,value:current.value,priority:current.priority,
      expiresInMs:Math.max(0,current.until-now())}:{holder:null};
    // Cached only: status() must not call the brain (recursion/overhead).
    return {...base,questFirst:lastQuestFirst,
      lastReason:lastQuestFirst&&!lastQuestFirst.allow?lastQuestFirst.reason:null};
  }

  function reset(){holder=null;expiredHolder=null;}

  return Object.freeze({request,release,status,reset,questFirstGate:true});
}

export function initialize(){





/* V10.1: scene arbitration / independent core API. No game RPC or timers. */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window, NS=W.KVPV||(W.KVPV={});

  const initialActor=String(W.__KVPV_OWN_ACTOR_ID||'');

  const opts={enabled:true, leaseMs:4000, maxHistory:60};

  const state={lease:null, denied:0, grants:0, history:[]};

  const now=__captureESMFunction((__esmLocal1=(()=>Date.now())),"now");

  const combatDispatcher=createCombatDispatcher({
    now,
    context:()=>{
      const scope=__getKVPV4()?.status?.();
      return [
        String(W._Ba?._rJ?._O$?.ins?.actorId??initialActor),
        Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]),
        Number(W._Ba?._$a?._yo?.ins?.intoSce?.[0]),
        Number(W._Ba?._$a?.SceneUtil?.curScene),
        String(scope?.kind??''),
        String(scope?.current??''),
        String(scope?.floor??'')
      ].join(':');
    }
  });
  const stageOwnership=createStageOwnership({now,ttlMs:15000});
  W.KVPV_STAGE_OWNERSHIP=stageOwnership;
  // Hot-reload: a fresh bundle re-runs initialize(); keep the live chain/gate
  // so wrappers installed by the previous bundle stay removable and the
  // stage.auto holder is not forgotten mid-activity.
  if(!W.KVPV_HOOK_CHAIN)W.KVPV_HOOK_CHAIN=createHookChain();
  // A pre-quest-first gate from an older bundle has no farRingGate check and
  // is frozen, so it cannot be patched in place: replace it, seeding the
  // live holder so a pause owner can still release against the new gate.
  if(!W.KVPV_STAGE_AUTO||W.KVPV_STAGE_AUTO.questFirstGate!==true){
    let seedHolder=null;
    try{const old=W.KVPV_STAGE_AUTO?.status?.();
      if(old?.holder)seedHolder={...old,model:W._Ba?._Co?._Mo?.ins??null};}catch(_){}
    W.KVPV_STAGE_AUTO=createStageAutoGate({now,seedHolder,
      questGate:()=>W.KVPV_CONTEXT_BRAIN?.farRingGate?.(),
      canRestore:()=>W.KVPV_DESKTOP_CONTROL?.stageAllowed?.()!==false&&
        !W.KVPV_EVENT_PRIORITY?.hold?.()});
  }

  // Scene entry guard is gone. Native rqEtScene is not wrapped and nothing is
  // held. exit() is the only scene write here: one bounded request to leave the
  // current dungeon instance, always through the native checkEnterScene(0)
  // authority. It never enters a scene, never changes a map id and never runs
  // on its own timer.
  function sceneEntryStatus(){
    return {installed:false,locked:false,reason:'',until:null,denied:0,lastReason:'',lastTarget:null,holds:[]};
  }
  function entryDecision(){return {allow:true,reason:'not_locked'};}
  function lockScene(){return sceneEntryStatus();}
  function unlockScene(){return sceneEntryStatus();}
  function syncHold(){return sceneEntryStatus();}
  function registerSource(){return sceneEntryStatus();}
  function installSceneEntryGuard(){return sceneEntryStatus();}
  function requestSceneExit(reason,opts){
    try{
      const user=W._Ba?._rJ?._O$?.ins;
      if(W.__KVPV_UNIVERSAL_HALTED===true)return {ok:false,reason:'halted'};
      if(user?.isDead===true)return {ok:false,reason:'dead'};
      if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return {ok:false,reason:'user_ui'};
      if(W.KVPV_ENTRY_POLICY?.manual===true)return {ok:false,reason:'manual_entry_policy'};
      if(W.KVPV_EVENT_PRIORITY?.hold?.())return {ok:false,reason:'event_hold'};
      const scene=W._Ba?._$a?._yo?.ins;
      // Narrow exception: a type-35 Thiên Quan instance can lose its native
      // mission flag while the client still reports the common scene. The
      // normal `isInMission` gate must stay for every other caller; only the
      // TQ owner may ask to leave this verified broken state, and native
      // checkEnterScene(0) below still has the final authority.
      const tq=W.KVPV_TQ_SCOPE?.status?.();
      const commonStage=opts?.commonStage===true&&tq?.inside===true&&
        Number(tq?.type)===35&&W._Ba?._$a?.SceneUtil?.isCommonScene===true;
      if(scene?.isInMission!==true&&!commonStage)return {ok:false,reason:'not_in_mission'};
      const controller=W._Ba?._sst?._Cht?.inst;
      if(!controller||typeof controller.rqEtScene!=='function')return {ok:false,reason:'no_scene_controller'};
      const map=Number(W._C?._Mn?._Cn?.currentID??scene?.intoSce?.[0]);
      if(!(map>0))return {ok:false,reason:'no_map'};
      // Native challenge schedules a 2 s retry (_sgt) that re-sends cfg[0].
      // Left armed it drags the actor back into the same broken instance before
      // the exit lands, so the exit looks ignored. Cancel that retry and drop
      // the native auto flag first; both are client-side, no RPC.
      const model=W._Ba?._Co?._Mo?.ins,manager=W._Ba?._Co?._Dit?.ins;
      try{if(model?.auto===true)W.KVPV_STAGE_AUTO?.request?.(model,'02-scene-exit',false,{priority:100,ttlMs:60000});}catch(_){}
      try{if(manager&&typeof manager._sgt==='function')W.Laya?.timer?.clear?.(manager,manager._sgt);}catch(_){}
      // Native authority: 0 = leave the instance back to the common scene.
      // When the client refuses, the caller must not force anything.
      if(typeof controller.checkEnterScene==='function'&&controller.checkEnterScene(0,false)!==true)
        return {ok:false,reason:'native_denied'};
      controller.rqEtScene(0,1);
      return {ok:true,reason:String(reason||'requested'),map};
    }catch(error){return {ok:false,reason:'error:'+String(error?.message??error)};}
  }
  // Re-enter the SAME common map. This is the client's own recovery when a
  // common scene is stuck (native UI._EQi: if(model.funIsOpen) rqEtScene(model.mapId)),
  // and the only scene write that works where exit()/recover() are refused by
  // design. It never changes map id, never enters a dungeon, never clears
  // model.auto and never runs on its own timer: the caller must have verified
  // no progress for a long window. Throttled per map per tab session.
  const REENTER_KEY='kvpv.scene.reenter',REENTER_MS=180000;
  function reenterScene(reason,opts={}){
    try{
      if(W.__KVPV_UNIVERSAL_HALTED===true)return {ok:false,reason:'halted'};
      if(W._Ba?._rJ?._O$?.ins?.isDead===true)return {ok:false,reason:'dead'};
      if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return {ok:false,reason:'user_ui'};
      if(W.KVPV_ENTRY_POLICY?.manual===true)return {ok:false,reason:'manual_entry_policy'};
      if(W.KVPV_EVENT_PRIORITY?.hold?.())return {ok:false,reason:'event_hold'};
      if(W.document?.hidden===true)return {ok:false,reason:'hidden'};
      // Common maps only. A dungeon/stage re-entry would fight the native stage
      // model and 09-modes' exit ladder, so those owners keep that decision.
      if(W._Ba?._$a?.SceneUtil?.isCommonScene!==true)return {ok:false,reason:'not_common_scene'};
      // A broken far-ring instance can report as common scene; re-entering
      // it while quest-first blocked would be a Thiên Quan/Linh Lung/Phù
      // Văn entry bypass. Exit (above) stays allowed.
      const farScope=W.KVPV_FAR_SCOPE?.status?.();
      if(['THIEN_QUAN','LINH_LUNG','PHU_VAN'].includes(String(farScope?.kind??''))&&farScope?.inside===true){
        let g=null;try{g=W.KVPV_CONTEXT_BRAIN?.farRingGate?.();}catch(_){g=null;}
        if(!g||g.allow!==true||g.decision!=='clear')
          return {ok:false,reason:String(g?.reason||(g?'quest_first_unfinished_quest':'quest_first_gate_unavailable'))};
      }
      const controller=W._Ba?._sst?._Cht?.inst;
      if(!controller||typeof controller.rqEtScene!=='function')return {ok:false,reason:'no_scene_controller'};
      const map=Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
      if(!(map>0))return {ok:false,reason:'no_map'};
      if(opts?.map!==undefined&&Number(opts.map)!==map)return {ok:false,reason:'map_changed'};
      const store=W.sessionStorage,key=REENTER_KEY+':'+map;
      const last=Number(store?.getItem?.(key)||0);
      if(Number.isFinite(last)&&last>0&&Date.now()-last<REENTER_MS)return {ok:false,reason:'throttled'};
      // Native authority. A hard `false` blocks; an unavailable/undecidable
      // check must not, because rqEtScene itself validates the target map.
      if(typeof controller.checkEnterScene==='function'){
        let allowed;
        try{allowed=controller.checkEnterScene(map,false);}catch(_){allowed=undefined;}
        if(allowed===false)return {ok:false,reason:'native_denied'};
      }
      try{store?.setItem?.(key,String(Date.now()));}catch(_){}
      log('scene-reenter','scene',String(reason||'stuck')+' map '+map);
      controller.rqEtScene(map);
      return {ok:true,reason:String(reason||'stuck'),map};
    }catch(error){return {ok:false,reason:'error:'+String(error?.message??error)};}
  }
  // Last resort for a scene the client cannot leave. `exit()` above can return
  // ok:true on a request the server ACKs and then ignores, so the caller has to
  // verify the map; once it is verified-ignored the instance is unrecoverable
  // from the client. Live proof on the main actor: rqEtScene(0,1) sent and
  // answered, map stayed 2999 for 137 s at curWare 3/3 with zero monsters, and
  // ToCh, TdKN and model.auto were all refused too.
  // A page reload is NOT the fix here. This code runs in the game frame, so
  // W.location is kvpv-tjqy-center: reloading it dropped both accounts to
  // auth.choingay.vn and the top page had to re-drive the login. The game's own
  // recovery for a scene it cannot change is a relogin - its ReqEnterSceneReply
  // failure path calls exactly this - which reconnects the socket and re-syncs
  // the scene without destroying the document. Live: map 2021 -> 1009 / 2996
  // on the two accounts, _Ba still alive, no auth detour.
  // Bound it per tab session so a broken server cannot become a relogin loop.
  const STALL_RELOAD_KEY='kvpv.scene.stall.recover',STALL_RELOAD_MS=600000;
  // User-approved option A: a verified type-35 TQ instance with no matching
  // boss gets its own shorter throttle. It never loosens the 10-minute gate
  // for ordinary stalls, and only a caller that proved stageBossMatches=false
  // may ask for it.
  const BOSSLESS_KEY='kvpv.scene.stall.recover.bossless',BOSSLESS_MS=120000;
  function recoverStalledScene(reason,opts={}){
    try{
      if(W.__KVPV_UNIVERSAL_HALTED===true)return {ok:false,reason:'halted'};
      if(W._Ba?._rJ?._O$?.ins?.isDead===true)return {ok:false,reason:'dead'};
      if(Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return {ok:false,reason:'user_ui'};
      if(W.KVPV_ENTRY_POLICY?.manual===true)return {ok:false,reason:'manual_entry_policy'};
      if(W.KVPV_EVENT_PRIORITY?.hold?.())return {ok:false,reason:'event_hold'};
      if(W.document?.hidden===true)return {ok:false,reason:'hidden'};
      // A relogin tears down the socket, so it is the one recovery that can
      // look to the player like a spontaneous server disconnect. Only two
      // callers own a verified unrecoverable scene: a far-ring stage, and a
      // type-35 TQ instance the client mislabels common. A plain common map is
      // never a stalled scene - 11-auto-tianquan's common-stage exit can still
      // escalate from there, and doing so dropped a live actor out of the game.
      const common=W._Ba?._$a?.SceneUtil?.isCommonScene===true;
      const tq=W.KVPV_TQ_SCOPE?.status?.();
      const verifiedCommonStage=common&&tq?.inside===true&&Number(tq?.type)===35;
      if(common&&!verifiedCommonStage)return {ok:false,reason:'common_scene_not_stalled'};
      const bossless=opts?.bossless===true&&tq?.inside===true&&Number(tq?.type)===35&&
        tq?.stageBossMatches===false;
      const throttleKey=bossless?BOSSLESS_KEY:STALL_RELOAD_KEY;
      const throttleMs=bossless?BOSSLESS_MS:STALL_RELOAD_MS;
      // Never relogin while a fight is live: the exit watchdog can report a
      // swallowed request one tick before the owner reaches FIGHT.
      const hr=W.KVPV_HITRUN1?.status?.(false);
      if(hr?.running===true&&hr.phase==='FIGHT')return {ok:false,reason:'combat_active'};
      const main=W.Main?.instance;
      if(!main||typeof main.reloginHandler!=='function')return {ok:false,reason:'no_relogin_api'};
      const store=W.sessionStorage;
      const last=Number(store?.getItem?.(throttleKey)||0);
      if(Number.isFinite(last)&&last>0&&Date.now()-last<throttleMs)return {ok:false,reason:'throttled'};
      try{store?.setItem?.(throttleKey,String(Date.now()));}catch(_){}
      log('scene-stall','scene',String(reason||'stalled')+(bossless?'/bossless':''));
      main.reloginHandler();
      return {ok:true,reason:String(reason||'stalled')};
    }catch(error){return {ok:false,reason:'error:'+String(error?.message??error)};}
  }
  W.KVPV_SCENE_ENTRY_GUARD=Object.freeze({status:sceneEntryStatus,decision:entryDecision,
    lock:lockScene,unlock:unlockScene,sync:syncHold,registerSource,
    exit:requestSceneExit,reenter:reenterScene,recover:recoverStalledScene,install:installSceneEntryGuard,sources:[]});

  

  function actorValid(){

    if(W.__KVPV_UNIVERSAL_HALTED)return false;

    // Owner lock is immutable and is the authority for tab ownership. The
    // boot-time snapshot can be stale if this module initializes before the
    // prelude defines the lock; never adopt an actor that the lock rejects.
    const owner=String(W.__KVPV_OWN_ACTOR_ID??initialActor??'');

    if(!owner)return true; // permits offline isolated tests

    try{return String(_Ba?._rJ?._O$?.ins?.actorId??'')===owner;}

    catch(_){return false;}

  }
__esmLocal2=actorValid;


  

  function dailyJob(){

    try{const q=__getKVPV1()?.quickState?.();return q?.job&&q.job!=='rảnh'&&q.job!=='ranh'?String(q.job):null;}

    catch(_){return null;}

  }
__esmLocal3=dailyJob;


  

  function hitrunRunning(){

    try{return __getKVPV5()?.status?.(false)?.running===true;}

    catch(_){return false;}

  }
__esmLocal4=hitrunRunning;


  

  function stageState(){

    try{

      const m=_Ba?._Co?._Mo?.ins;

      const stageAuto=m?.auto===true;

      const current=Number(_Ba?._$a?._yo?.ins?.intoSce?.[0]);

      const stageMap=Number(_ft?._h$?.ins?.getCfgByLv?.(m?.curLv)?.[0]);

      const common=_Ba?._$a?.SceneUtil?.isCommonScene===true;

      return {auto:stageAuto,inside:!common&&Number.isFinite(stageMap)&&stageMap>0&&current===stageMap};

    }catch(_){return {auto:false,inside:false};}

  }
__esmLocal5=stageState;


  

  function lease(){if(state.lease&&state.lease.until<=now())state.lease=null;return state.lease;}
__esmLocal6=lease;


  function yieldStageForCombat(){

    const l=lease(),scope=__getKVPV4()?.status?.();
    return false;

  }
__esmLocal7=yieldStageForCombat;


  

  function log(event,who,why){

    state.history.push({time:now(),event,who,why});

    if(state.history.length>opts.maxHistory)state.history.shift();

  }
__esmLocal8=log;


  

  // Only a real, open Eight Floor window may outrank the overlapping
  // Tranh Ba Dinh Cao timetable reservation. Do NOT bypass actual scene
  // owners, an active Daily job, native stage combat, or server entry gates.
  function eightEntryReady(who,tag){
    if(who!=='combat'||tag!=='thien-the-8-tang')return false;
    try{
      const d=__getKVPV3()?.status?.();
      return d?.enabled===true&&d?.scheduled===true&&d?.open===true&&
        d?.unlocked===true&&d?.cooldownReady===true&&
        d?.inside===false&&d?.doneToday!==true&&
        W._Ba?._$a?.SceneUtil?.isCommonScene===true&&
        __getKVPV2()?.status?.()?.inFlight!==true;
    }catch(_){return false;}
  }
__esmLocal9=eightEntryReady;

  function conflict(who,tag=''){

    if(!actorValid())return 'actor/session unavailable';

    if(!opts.enabled)return 'core stopped';

    if(who==='combat')yieldStageForCombat();

    const j=dailyJob(),s=stageState(),l=lease(),eight=eightEntryReady(who,tag);

    

    

    if(tag!=='daily-trial'&&!j&&!hitrunRunning()&&!s.inside&&

       (!l||l.who!=='combat'||l.tag==='daily-trial')&&__getKVPV2()?.hasPriority?.()===true)

      return 'priority: daily trial';

    // V10.2: a reservation prevents NEW scene work only; never kicks an active fight.
    const hold=W.KVPV?.timeline?.reservation?.({atMs:now(),flags:__getKVPV1()?.config||null,forTask:who});
    // An upcoming event must not stop a far-ring boss fight that is already
    // live: HitRun would go OFF and the caster would sit with zero casts for
    // the whole 5-minute lead. Event priority still yields at opening time.
    const farScopeNow=__getKVPV4()?.status?.(),farKindNow=String(farScopeNow?.kind??'');
    const farBossNow=farScopeNow?.inside===true&&(farKindNow==='THIEN'+'_QUAN'||farKindNow==='LINH'+'_LUNG'||farKindNow==='PHU'+'_VAN');
    // The exemption below is for the LEAD-UP only. As written it exempted every
    // phase, so a live far-ring fight ignored the reservation even once the
    // window had opened - the exact opposite of the sentence above it ("event
    // priority still yields at opening time"), and the reason a timed event was
    // never entered while Thien Quan was being farmed. Keep the 5-minute lead
    // safe, hand the stage over the moment the window opens.
    const holdUpcoming=hold?.phase!=='opening';
    // Label the reason with the real phase: the old string said "upcoming" even
    // when the window was open, so status()/history could never show which
    // branch was taken. "opening event ..." is now observable proof that the
    // exemption stopped applying.
    if(hold&&!(eight&&hold.key==='tranh_ba_dinh_cao')&&!(who==='combat'&&farBossNow&&holdUpcoming))return (holdUpcoming?'upcoming':'opening')+' event '+hold.key+' ('+hold.time+')';
    // Same-who different-tag must not steal: 9 combat owners share who='combat'.
    if(l&&l.who===who&&tag&&l.tag&&l.tag!==String(tag)&&!(who==='stage'&&String(tag).startsWith('tq-auto')&&farBossNow))return 'reserved by '+who+'/'+l.tag;

    if(who==='combat'){

      // Linh Lung / Phù Văn already own the actor. A resumed Auto Daily job,
      // a leftover Tu Vượt flag, or a daily lease must not keep HitRun from
      // reaching FIGHT; that is the ring with zero casts.
      const farScope=farScopeNow,farKind=farKindNow;
      const farTower=farScope?.inside===true&&(farKind==='LINH'+'_LUNG'||farKind==='PHU'+'_VAN');

      if(j&&!farTower)return 'daily job '+j;

      const controlledStage=(__getKVPV4()??__getKVPV7())?.inside?.()===true&&!!__getKVPV6()?.status?.(false)?.pendingTianQuanMode;

      // stageState().inside already excludes common scenes, so in a common map
      // only a leftover native auto flag can satisfy this check. TQ auto-entry
      // sets that flag while waiting for a wave; treating the wait as busy
      // starved HitRun (canCombat:false) and left the actor parked with frozen
      // castAttempts. There is no native Tu Vuot scene to protect outside a
      // stage, so the flag must only deny combat inside one.
      const commonScene=W._Ba?._$a?.SceneUtil?.isCommonScene===true;
      if(!commonScene&&(s.auto||s.inside)&&!controlledStage&&!farTower)return 'native Tu Vuot';

      if(l&&l.who!==who&&!farTower)return 'reserved by '+l.who;

    }else if(who==='stage'){

      // Inside Thiên Quan the stage press is maintenance of an owned instance,
      // not a new navigation: HitRun is supposed to be fighting there and a
      // leftover daily job must not starve the final-wave rewrite.
      const tqInside=String(tag).startsWith('tq-auto')&&farBossNow&&farKindNow==='THIEN'+'_QUAN';
      if(j&&!tqInside)return 'daily job '+j;

      if(hitrunRunning()&&!tqInside)return 'HitRun active';

      if(l&&l.who!==who)return 'reserved by '+l.who;

    }else if(who==='daily'){

      if(hitrunRunning())return 'HitRun active';

      if(s.inside)return 'Tu Vuot scene';

      if(l&&l.who==='combat')return 'reserved by combat';

    }else return 'invalid owner';

    return null;

  }
__esmLocal10=conflict;


  const scene=Object.freeze({

    can:__captureESMFunction((__esmLocal11=((who)=>conflict(who)===null)),"can"),

    reason:__captureESMFunction((__esmLocal12=((who,tag='')=>conflict(who,tag))),"reason"),

    combat:Object.freeze({
      claim(sender,priority,channel='player'){
        return actorValid()&&opts.enabled&&combatDispatcher.claim(sender,priority,channel);
      },
      forceClaim(sender,priority,channel='player'){
        return actorValid()&&opts.enabled&&combatDispatcher.forceClaim(sender,priority,channel);
      },
      withdraw(sender,channel='player'){return combatDispatcher.withdraw(sender,channel);},
      status(){return combatDispatcher.status();}
    }),

    acquire(who,tag=''){
__esmLocal13=__captureESMMethod(this,"acquire","init");


      if(__getKVPV0()?.beforeTask?.()===true){state.denied++;log('denied',who,'priority: agree popup');return false;}

      const reason=conflict(who,tag);

      if(reason){state.denied++;log('denied',who,reason);return false;}

      state.lease={who,tag:String(tag),until:now()+opts.leaseMs};state.grants++;

      return true;

    },

    renew(who,tag){
__esmLocal14=__captureESMMethod(this,"renew","init");
if(who==='stage'&&yieldStageForCombat())return false;const l=lease();if(!l||l.who!==who||(tag&&l.tag&&l.tag!==String(tag)))return false;l.until=now()+opts.leaseMs;return true;},

    release(who,tag){
__esmLocal15=__captureESMMethod(this,"release","init");
const l=lease();if(l?.who===who&&(!tag||!l.tag||l.tag===String(tag))){state.lease=null;return true;}return false;},

    status(){
__esmLocal16=__captureESMMethod(this,"status","init");
const l=lease(),stage=stageState();return {

      owner:l?.who||null,tag:l?.tag||null,ttlMs:l?Math.max(0,l.until-now()):0,

      dailyJob:dailyJob(),combatRunning:hitrunRunning(),stage,

      denied:state.denied,grants:state.grants,

      canCombat:!conflict('combat'),canDaily:!conflict('daily'),canStage:!conflict('stage'),
      combatDispatch:combatDispatcher.status(),stageOwnership:stageOwnership.status()};},

    history:__captureESMFunction((__esmLocal17=(()=>state.history.slice())),"history")

  });

  NS.core=Object.freeze({version:'10.2.0',config:opts,scene,

    start(){
__esmLocal18=__captureESMMethod(this,"start","init");
opts.enabled=true;return this.status();},

    stop(){
__esmLocal19=__captureESMMethod(this,"stop","init");
opts.enabled=false;state.lease=null;combatDispatcher.reset();stageOwnership.reset();return this.status();},

    status(){
__esmLocal20=__captureESMMethod(this,"status","init");
return {version:'10.2.0',enabled:opts.enabled,scene:scene.status()};}

  });

})),""))();

  globalThis.KVPV_BOT_MANAGER?.register({id:'combat-dispatch',role:'combat-dispatch',owns:['dispatch.status'],
    capacity:1,minIntervalMs:120,handle:()=>{const status=globalThis.KVPV?.core?.scene?.combat?.status;
      return typeof status==='function'?{ok:true,status:status()}:{ok:false,reason:'unavailable'};}});

}
export const api=Object.freeze({
});