/* ===== KVPV SRC =====
 * Trọng tài cảnh KVPV.core.scene.
 * Giữ và nhả lease để hai module không cùng chiếm một map. Có claim combat theo lane người chơi, lane đồng hành và lane di chuyển, kèm ưu tiên.
 * Module không sở hữu lane thì không được chọn skill, gửi đòn hoặc đổi tốc độ di chuyển.
 * Stage ownership tách riêng: resume ải và thí luyện không được giành stage.auto của nhau.
 * API này không tự khởi tạo đổi cảnh và không tự tạo timer riêng; nó chỉ bọc
 * rqEtScene để giữ map khi một việc đã xong và đang chờ (TQ/LL/PV đã clear
 * chờ wave mới, hoặc cooldown 3 giờ của Thần Thú vô hạn). Khi đang đánh hoặc
 * ở map thường không can thiệp vào lệnh đổi map.
 */
/* ===== READ THIS FIRST (contributor notes) =====
 * Owns: trọng tài lease cảnh, 3 lane combat (player/companion/movement) và
 *   stage ownership. Chỉ bọc rqEtScene để GIỮ map khi việc đã xong và đang chờ
 *   wave/cooldown; không đuổi một trận đang đánh. KVPV_SCENE_ENTRY_GUARD.exit()
 *   là lối thoát có kiểm guard, chỉ được gọi khi module khác xác nhận đơ cast.
 * Never: không RPC riêng, không timer riêng. Module không có lane thì không
 *   selectSkill, không combat, không đổi tốc độ di chuyển.
 * Watch: state.lease có ttl; sceneEntry.holds là Map các hold có nguồn;
 *   combatDispatcher.lanes và stageOwnership.holders là hai bảng quyền riêng.
 * Debug: KVPV.core.scene.status() -> owner, canCombat, canDaily, canStage;
 *   KVPV_SCENE_ENTRY_GUARD.status() -> locked, reason, holds.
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
    const winner=[...lane.candidates.entries()].sort((a,b)=>
      b[1].priority-a[1].priority||a[1].firstSeen-b[1].firstSeen||
      (a[0]<b[0]?-1:a[0]>b[0]?1:0))[0]?.[0]??null;
    if(winner!==lane.owner){lane.owner=winner;lane.ownerSince=at;}
    return winner;
  }

  function claim(sender,priority,channel='player'){
    if(typeof sender!=='string'||!/^[a-z0-9._-]{1,64}$/i.test(sender)||
       !Number.isSafeInteger(priority)||priority<0||priority>100||
       !['player','companion','movement'].includes(channel))
      throw new TypeError('Invalid combat sender claim');
    refreshContext();
    const at=now(),lane=laneFor(channel),previous=lane.candidates.get(sender);
    lane.candidates.set(sender,{priority,firstSeen:previous?.priority===priority?previous.firstSeen:at,expiresAt:at+ttlMs});
    return select(lane,at)===sender&&at-lane.ownerSince>=settleMs;
  }

  // Emergency preemption for deterministic far-ring recovery. The normal
  // claim() keeps its settle window so routine senders cannot flap ownership;
  // a recovery that already won the lane must not be told to wait 250ms while
  // the actor stands outside the 300..310 band.
  function forceClaim(sender,priority,channel='player'){
    if(typeof sender!=='string'||!/^[a-z0-9._-]{1,64}$/i.test(sender)||
       !Number.isSafeInteger(priority)||priority<0||priority>100||
       !['player','companion','movement'].includes(channel))
      throw new TypeError('Invalid combat sender claim');
    refreshContext();
    const at=now(),lane=laneFor(channel),previous=lane.candidates.get(sender);
    lane.candidates.set(sender,{priority,firstSeen:previous?.priority===priority?previous.firstSeen:at,expiresAt:at+ttlMs});
    if(select(lane,at)!==sender)return false;
    lane.ownerSince=at-settleMs;
    return true;
  }

  function withdraw(sender,channel='player'){
    if(typeof sender!=='string'||!['player','companion','movement'].includes(channel))
      throw new TypeError('Invalid combat sender withdrawal');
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

  // Every module (engine, daily, red dots, events, Beast Island, ...) reaches
  // the same native rqEtScene. Never reject a map swap just because a far-ring
  // or dungeon scope exists. A hold may only come from a settled/done state:
  // a cleared far-ring waiting for its next wave, or any event/dungeon whose
  // own status reports a cooldown/backoff/waiting-entry window. Holds are
  // named so several events can finish without clobbering one another, and
  // release independently when each cycle is ready again.
  const sceneEntry={installed:false,locked:false,reason:'',until:0,
    denied:0,lastReason:'',lastTarget:null,history:[],holds:new Map()};
  const AUTO_HOLD_SOURCES=Object.freeze([
    'KVPV_BEAST_ISLAND','KVPV_CROSSSERVER_ACHIEVEMENTS','KVPV_DAILY',
    'KVPV_DAILY_TRIAL','KVPV_EIGHT_CHEST','KVPV_EIGHT_FLOOR','KVPV_EVENTS9',
    'KVPV_EVENTS13','KVPV_EVENTS24','KVPV_EVENTS25','KVPV_EVENT_PRIORITY',
    'KVPV_FESTIVAL_FREE','KVPV_FOUR_WORSHIP','KVPV_FREE_DAILY_BAG',
    'KVPV_FREE_DAILY_SIGN','KVPV_GUILD_BOSS','KVPV_IDLE_DAILY',
    'KVPV_LILIAN_TEAM_REWARDS','KVPV_LOGIN_STREAK','KVPV_MARRY_ARENA',
    'KVPV_MARRY_REWARDS','KVPV_MATHAN_RAGE','KVPV_MATHAN_SUMMON',
    'KVPV_PEAK_CHEST','KVPV_PEAK_COMPLETION','KVPV_QUIZ_AUTO',
    'KVPV_RUNE_BOSS','KVPV_SEASON_REWARDS','KVPV_SUMMON_BOSS',
    'KVPV_TIEN_DUYEN_DAI_CHIEN','KVPV_XIANFU_TASKS'
  ]);
  const autoSources=new Set(AUTO_HOLD_SOURCES);
  const SETTLED_HOLD_RE=/(cooldown|backoff|done|finished|completed|three_.*dead|waiting[_-]?(cycle|entry|round|cooldown|retry)|entry_backoff|infinite_cycle|đã xong|đã hạ|đã nhận|chờ \d+|hết hạn)/i;
  const HOLD_UNTIL_KEYS=['sceneHoldUntil','cooldownUntil','nextEntryAt','nextAttempt',
    'nextRetryAt','retryAt','pausedUntil','until','nextAt'];
  const HOLD_MS_KEYS=['sceneHoldInMs','cooldownMs','nextRetryInMs','retryInMs'];

  function scenarioConfig(){return W.KVPV_MODULE_SCENARIOS||null;}
  function configSources(){
    const cfg=scenarioConfig();
    const list=Array.isArray(cfg?.modules)?cfg.modules
      .filter(module=>module?.autoHold===true&&typeof module.global==='string')
      .map(module=>module.global):null;
    return list&&list.length?list:AUTO_HOLD_SOURCES;
  }
  function configModule(name){
    const cfg=scenarioConfig();
    return Array.isArray(cfg?.modules)?cfg.modules.find(module=>module?.global===name)||null:null;
  }
  function configSettledRe(moduleCfg){
    const cfg=scenarioConfig();
    const parts=[...(Array.isArray(cfg?.defaults?.settledReasons)?cfg.defaults.settledReasons:[]),
      ...(Array.isArray(moduleCfg?.settledReasons)?moduleCfg.settledReasons:[])];
    return parts.length?new RegExp(parts.join('|'),'i'):SETTLED_HOLD_RE;
  }
  function configUntilKeys(moduleCfg){
    const cfg=scenarioConfig();
    return [...(Array.isArray(cfg?.defaults?.deadlineKeys)?cfg.defaults.deadlineKeys:HOLD_UNTIL_KEYS),
      ...(Array.isArray(moduleCfg?.deadlinePaths)?moduleCfg.deadlinePaths:[])];
  }
  function configMsKeys(){
    const cfg=scenarioConfig();
    return Array.isArray(cfg?.defaults?.deadlineMsKeys)?cfg.defaults.deadlineMsKeys:HOLD_MS_KEYS;
  }
  function getPath(object,path){
    return String(path||'').split('.').reduce((value,key)=>value?.[key],object);
  }
  function sourceNames(){
    const set=new Set(configSources());
    for(const name of autoSources)set.add(name);
    return [...set];
  }

  function numberMs(value){const n=Number(value);return Number.isFinite(n)&&n>0?n:0;}
  function setHoldInternal(owner,reason,until=0){
    const key=String(owner||'manual');
    sceneEntry.holds.set(key,{owner:key,reason:String(reason||key),until:numberMs(until),at:Date.now()});
  }
  function clearHoldInternal(owner){sceneEntry.holds.delete(String(owner));}
  function publishHolds(){
    const t=Date.now();
    for(const [owner,hold] of sceneEntry.holds)if(hold.until&&t>=hold.until)sceneEntry.holds.delete(owner);
    const active=[...sceneEntry.holds.values()].sort((a,b)=>a.at-b.at);
    sceneEntry.locked=active.length>0;
    sceneEntry.reason=active.length?active[active.length-1].reason:'';
    sceneEntry.until=active.reduce((max,hold)=>Math.max(max,hold.until||0),0)||0;
    return active;
  }

  function holdState(owner,state,moduleCfg){
    if(!state||typeof state!=='object')return null;
    const explicit=state.sceneHold;
    if(explicit&&typeof explicit==='object'){
      if(explicit.active===false)return null;
      return {reason:String(explicit.reason||owner),until:numberMs(explicit.until)};
    }
    const text=[state.reason,state.lastReason,state.phase,state.status,state.diagnosis]
      .filter(Boolean).map(String).join(' ');
    if(!configSettledRe(moduleCfg).test(text))return null;
    const t=Date.now();
    let until=0;
    for(const key of configUntilKeys(moduleCfg)){
      const n=Number(getPath(state,key));
      if(Number.isFinite(n)&&n>t){until=n;break;}
    }
    if(!until){
      for(const key of configMsKeys()){
        const ms=Number(getPath(state,key));
        if(Number.isFinite(ms)&&ms>0){until=t+ms;break;}
      }
    }
    if(!until)return null;
    return {reason:String(state.reason||state.phase||state.status||owner),until};
  }

  function syncHold(owner,state){
    const detected=holdState(owner,state);
    if(detected)setHoldInternal(owner,detected.reason,detected.until);
    else clearHoldInternal(owner);
    return sceneEntryStatus();
  }
  function registerSource(name){
    const key=String(name||'');
    if(!/^KVPV_[A-Za-z0-9_]+$/.test(key))throw Error('Scene hold source must be a KVPV_* global');
    autoSources.add(key);
    return sceneEntryStatus();
  }
  function refreshAutoHolds(){
    for(const name of sourceNames()){
      const owner='source:'+name;
      const api=W[name];
      if(!api||typeof api.status!=='function'){clearHoldInternal(owner);continue;}
      let state=null;
      try{state=api.status();}catch(_){clearHoldInternal(owner);continue;}
      const detected=holdState(owner,state,configModule(name));
      if(detected)setHoldInternal(owner,name+':'+detected.reason,detected.until);
      else clearHoldInternal(owner);
    }
  }

  function lockScene(reason,options={}){
    const owner=String(options?.owner??reason??'manual');
    setHoldInternal(owner,reason,options?.until);
    return sceneEntryStatus();
  }
  function unlockScene(reason='manual'){
    const key=String(reason||'manual');
    if(key==='all'||key==='manual'){
      for(const owner of [...sceneEntry.holds.keys()]){
        if(!String(owner).startsWith('source:')&&owner!=='far_ring_done_waiting')clearHoldInternal(owner);
      }
    }else{
      for(const [owner,hold] of [...sceneEntry.holds]){
        if(owner===key||hold.reason===key||hold.reason.endsWith(':'+key))clearHoldInternal(owner);
      }
    }
    return sceneEntryStatus();
  }

  function autoDoneScope(){
    const far=__getKVPV4?.(),scope=far?.status?.()||{};
    if(scope.inside!==true||far?.isFarRing?.(scope.kind)!==true)return null;
    const mode=String(W.KVPV_MODE?.status?.(false)?.mode??'');
    const running=W.KVPV_TH300?.status?.(false)?.running===true;
    if(running||(mode&&mode!=='OFF'))return null;
    return 'far_ring_done_waiting';
  }

  function refreshAutoLock(){
    refreshAutoHolds();
    const auto=autoDoneScope();
    if(auto)setHoldInternal('far_ring_done_waiting',auto,0);
    else clearHoldInternal('far_ring_done_waiting');
    publishHolds();
  }

  function entryDecision(args){
    refreshAutoLock();
    if(!sceneEntry.locked)return {allow:true,reason:'not_locked'};
    // A cooldown hold only prevents swapping dungeons while still inside one.
    // Once back on a common map the actor is free to enter Yêu Vương or any
    // other task; the owning module still gates its own cooldown re-entry.
    if(scenarioConfig()?.defaults?.commonSceneBypass!==false&&
       W._Ba?._$a?.SceneUtil?.isCommonScene===true)
      return {allow:true,reason:'common_scene_allowed'};
    const target=Number(args?.[0]);
    if(!Number.isFinite(target))return {allow:true,reason:'no_target'};
    if(target===0)return {allow:true,reason:'exit_allowed'};
    const scope=__getKVPV4?.()?.status?.()||{};
    const current=Number(scope.current??W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
    if(Number.isFinite(current)&&target===current)return {allow:true,reason:'same_scope'};
    return {allow:false,reason:sceneEntry.reason||'scene_locked',
      target,current:Number.isFinite(current)?current:null,kind:String(scope.kind??'')};
  }

  function sceneEntryStatus(){
    refreshAutoLock();
    const active=publishHolds();
    return {installed:sceneEntry.installed,locked:sceneEntry.locked,reason:sceneEntry.reason,
      until:sceneEntry.until||null,denied:sceneEntry.denied,
      lastReason:sceneEntry.lastReason,lastTarget:sceneEntry.lastTarget,
      scenarioVersion:scenarioConfig()?.version??null,
      holds:active.map(hold=>({owner:hold.owner,reason:hold.reason,until:hold.until||null}))};
  }

  function installSceneEntryGuard(){
    const root=W._Ba?._sst?._Cht?.inst;
    if(!root||typeof root.rqEtScene!=='function'||root.__KVPV_SCENE_ENTRY_GUARD===true)
      return sceneEntryStatus();
    const original=root.rqEtScene;
    const guarded=function(...args){
      const decision=entryDecision(args);
      if(!decision.allow){
        sceneEntry.denied++;sceneEntry.lastReason=decision.reason;sceneEntry.lastTarget=decision.target;
        sceneEntry.history.push({at:now(),...decision});
        if(sceneEntry.history.length>opts.maxHistory)sceneEntry.history.shift();
        return false;
      }
      return original.apply(this,args);
    };
    Object.defineProperty(guarded,'__KVPV_SCENE_ENTRY_GUARD',{value:true,enumerable:false,configurable:false});
    try{root.rqEtScene=guarded;sceneEntry.installed=true;}catch(_){sceneEntry.installed=false;}
    return sceneEntryStatus();
  }

  // Explicit, guarded map exit for automation recovery. It goes through the
  // same rqEtScene wrapper as every other scene change, so a settled hold can
  // still deny it. Callers must decide *when* an exit is legitimate; this
  // function only sends the one native exit request and reports the result.
  function requestSceneExit(reason='auto'){
    const rpc=W._Ba?._sst?._Cht?.inst;
    if(typeof rpc?.rqEtScene!=='function')return {ok:false,reason:'rpc_unavailable'};
    const decision=entryDecision([0,1]);
    if(decision.allow===false)return {ok:false,reason:decision.reason};
    try{return {ok:rpc.rqEtScene(0,1)!==false,reason:String(reason||'auto')};}
    catch(error){return {ok:false,reason:String(error?.message||error)};}
  }

  W.KVPV_SCENE_ENTRY_GUARD=Object.freeze({status:sceneEntryStatus,decision:entryDecision,
    lock:lockScene,unlock:unlockScene,sync:syncHold,registerSource,
    exit:requestSceneExit,install:installSceneEntryGuard,sources:AUTO_HOLD_SOURCES});
  installSceneEntryGuard();

  

  function actorValid(){

    if(W.__KVPV_UNIVERSAL_HALTED)return false;

    if(!initialActor)return true; // permits offline isolated tests

    try{return String(_Ba?._rJ?._O$?.ins?.actorId??'')===initialActor;}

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
    if(hold&&!(eight&&hold.key==='tranh_ba_dinh_cao'))return 'upcoming event '+hold.key+' ('+hold.time+')';

    if(who==='combat'){

      if(j)return 'daily job '+j;

      const controlledStage=(__getKVPV4()??__getKVPV7())?.inside?.()===true&&!!__getKVPV6()?.status?.(false)?.pendingTianQuanMode;

      if((s.auto||s.inside)&&!controlledStage)return 'native Tu Vuot';

      if(l&&l.who!==who)return 'reserved by '+l.who;

    }else if(who==='stage'){

      if(j)return 'daily job '+j;

      if(hitrunRunning())return 'HitRun active';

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

    renew(who){
__esmLocal14=__captureESMMethod(this,"renew","init");
if(who==='stage'&&yieldStageForCombat())return false;const l=lease();if(!l||l.who!==who)return false;l.until=now()+opts.leaseMs;return true;},

    release(who){
__esmLocal15=__captureESMMethod(this,"release","init");
const l=lease();if(l?.who===who){state.lease=null;return true;}return false;},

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