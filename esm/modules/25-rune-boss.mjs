/* ===== KVPV SRC =====
 * Vào Phù Văn tầng kế (Abigail, 2026-12-21 chốt lại: KHÔNG tự động bật,
 * chỉ khi bấm nút overlay Phù Văn mới vào; trong map đứng cách boss 305).
 * Client panel goBtn: rqEtScene(2201, cfg[0]) với cfg=getCfgByLv(currLv),
 * currLv=finishLv+1, cfg[0]===currLv; hết cfg là tầng tối đa, không vào.
 * Vào khi cổng far-ring mở (quest xong hoặc stack đủ 3 ở 43), map
 * thường, không event/manual/dead/UI/halt; trong map hết quái thì xin
 * tầng kế sau settle. Server không cho quay lại tầng cũ. Sự kiện lớn
 * đang opening thì nhường: thoát, không mở tầng mới trong lúc hold.
 * Không tiêu KNB.
 */
import {getKVPV_CONFIRM_POPUPS as __getKVPV0,getKVPV_ENTRY_POLICY as __getKVPV2,getKVPV_EVENT_PRIORITY as __getKVPV3,getKVPV_MODE as __getKVPV5,getKVPV_RUNE_BOSS as __getKVPV7,getKVPV_V1 as __getKVPV8} from '../api.mjs';
export function call_KVPV_RUNE_BOSS_start(...args){const target=globalThis["KVPV_RUNE_BOSS"];const fn=globalThis["KVPV_RUNE_BOSS"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_RUNE_BOSS.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RUNE_BOSS_stop(...args){const target=globalThis["KVPV_RUNE_BOSS"];const fn=globalThis["KVPV_RUNE_BOSS"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_RUNE_BOSS.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RUNE_BOSS_sync(...args){const target=globalThis["KVPV_RUNE_BOSS"];const fn=globalThis["KVPV_RUNE_BOSS"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_RUNE_BOSS.sync is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RUNE_BOSS_status(...args){const target=globalThis["KVPV_RUNE_BOSS"];const fn=globalThis["KVPV_RUNE_BOSS"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_RUNE_BOSS.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_RUNE_BOSS__handoff(...args){const target=globalThis["KVPV_RUNE_BOSS"];const fn=globalThis["KVPV_RUNE_BOSS"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_RUNE_BOSS._handoff is not available");return Reflect.apply(fn,target,args);}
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
let __esmLocal3;
let __esmLocal4;
let __esmLocal5;
let __esmLocal8;
let __esmLocal9;
let __esmLocal10;
let __esmLocal11;
let __esmLocal12;
let __esmLocal13;
export {__esmLocal0 as local_anonymous_7_1_0};
export {__esmLocal1 as local_model_1};
export {__esmLocal3 as local_owned_3};
export {__esmLocal4 as local_current_4};
export {__esmLocal5 as local_common_5};
export {__esmLocal8 as local_tick_8};
export {__esmLocal9 as local_stop_9};
export {__esmLocal10 as local_start_10};
export {__esmLocal11 as local_get_enabled_11};
export {__esmLocal12 as local_status_12};
export {__esmLocal13 as local__handoff_13};
export function initialize(){






(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window,old=__getKVPV7(),carry=old?._handoff?.();old?.stop?.();

  const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=carry?.actor===actor;

  const S={enabled:false,timer:null,focusPaused:false,

    reason:'manual_overlay_required',lastError:'',requests:same?carry.requests:0,eventExitError:'',
    questFirstDeferred:same?carry.questFirstDeferred===true:false,questFirstReason:'',
    questFirstExitAt:0,questFirstExitError:'',questFirstLogAt:0,
    entries:0,lastEntryAt:0,entryFloor:0,entryBackoffUntil:0,emptySince:0};
  // Quest-first: unfinished quest/task/daily/free red/mail blocks arming
  // Phù Văn and any next floor. Already inside: finish the current live
  // fight, then exit/defer at safe settle/no target; never yank mid-boss.
  function questFirstGate(){
    let g=null;try{g=W.KVPV_CONTEXT_BRAIN?.farRingGate?.({kind:'PHU'+'_VAN'});}catch(_){g=null;}
    if(!g||g.allow!==true||g.decision!=='clear'){
      const out={allow:false,decision:String(g?.decision??'unknown'),
        reason:String(g?.reason||(g?'quest_first_unfinished_quest':'quest_first_gate_unavailable')),
        blocking:g?.blocking??null,deferred:g?.deferred??null,excluded:g?.excluded??null};
      S.questFirstDeferred=true;S.questFirstReason=out.reason;
      if(Date.now()-S.questFirstLogAt>=30000){S.questFirstLogAt=Date.now();
        console.warn('[KVPV QUEST-FIRST] Phù Văn deferred:',out.reason);}
      return out;
    }
    S.questFirstDeferred=false;S.questFirstReason='';
    return {allow:true,decision:'clear',reason:String(g.reason||'quest_first_clear')};
  }
  function liveMonsters(){
    const mo=W._Ba?._$a?._yo?.ins?.monsters;
    return mo?(Array.isArray(mo)?mo.length:Object.keys(mo).length):0;
  }
  function focusOff(){return W.KVPV_TQ_FOCUS?.blocks?.('PHU'+'_VAN')===true;}
  function pauseForFocus(){
    if(focusOff()){
      if(S.focusPaused===false)S.focusPaused=S.enabled;
      S.enabled=false;S.reason='tq_focus_off';return true;
    }
    return false;
  }

  const model=__captureESMFunction((__esmLocal1=(()=>W._Ba?._IH?._ZY?.inst)),"model");

  const owned=__captureESMFunction((__esmLocal3=(()=>!!actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");

  const current=__captureESMFunction((__esmLocal4=(()=>Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]))),"current");

  const common=__captureESMFunction((__esmLocal5=(()=>W._Ba?._$a?.SceneUtil?.isCommonScene===true&&W._Ba?._$a?._yo?.ins?.isInMission!==true)),"common");

  // Native entry, exactly the panel goBtn call: rqEtScene(2201, cfg[0])
  // where cfg=getCfgByLv(currLv) and cfg[0]===currLv. No cfg = max floor.
  // Bounded: one press per floor per 30s, exponential backoff on repeats
  // that never land inside, so a rejected entry cannot spam the RPC.
  function tryEnter(kind){
    const now=Date.now();
    if(now<S.entryBackoffUntil){S.reason='phu_van_entry_backoff';return true;}
    if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='dead';return true;}
    if(now<Number(W.__KVPV_USER_UI_UNTIL||0)){S.reason='manual_ui';return true;}
    const floor=Number(model()?.currLv);
    let cfg=null;
    try{cfg=W._ft?._wZ?.ins?.getCfgByLv?.(floor);}catch(_){}
    if(!Number.isSafeInteger(floor)||floor<=0||Number(cfg?.[0])!==floor){
      S.reason='phu_van_max_floor_or_no_cfg';return true;}
    if(S.entryFloor===floor&&now-S.lastEntryAt<30000){
      S.reason='phu_van_entry_pending';return true;}
    const rpc=W._Ba?._sst?._Cht?.inst;
    if(typeof rpc?.rqEtScene!=='function'){S.reason='phu_van_entry_rpc_unavailable';return true;}
    if(S.entryFloor===floor){
      // Same floor pressed again after 30s without landing: back off.
      S.entryBackoffUntil=now+Math.min(300000,30000*Math.pow(2,Math.min(4,S.entries)));
    }
    S.entryFloor=floor;S.lastEntryAt=now;S.entries++;S.requests++;
    try{rpc.rqEtScene(2201,floor);}
    catch(e){S.lastError=String(e);S.reason='phu_van_entry_error';return true;}
    S.reason=kind==='next_floor'?'phu_van_next_floor_pressed':'phu_van_entry_pressed';
    return true;
  }

  function tick(){if(__getKVPV2()?.manual===true)return;try{
    if(pauseForFocus())return;
    if(!S.enabled)return;

    // Pause, never stop: a transient unreadable actor id (map load / frame
    // reload) used to clear the timer and kill rune boss until reload.
    // Keep the timer, act on nobody, resume when the owned actor reads
    // back. A genuinely different actor latches __KVPV_UNIVERSAL_HALTED
    // (no clearing site), so owned() stays false and this module never
    // runs on that actor.
    if(!owned()){S.reason='waiting_actor';return;}

    const qf=questFirstGate();
    if(!qf.allow){
      if(current()===2201&&!common()){
        if(liveMonsters()>0){S.qfEmptySince=0;S.reason=qf.reason;return;}
        // Spawn lag right after entry reads as an empty floor; give the
        // boss 3s to appear before treating it as a safe settle exit.
        if(!S.qfEmptySince)S.qfEmptySince=Date.now();
        if(Date.now()-S.qfEmptySince<3000){S.reason='phu_van_spawn_grace';return;}
        // Safe settle/no target: exit and defer instead of next floor.
        if(Date.now()-(S.questFirstExitAt||0)>=15000){
          S.questFirstExitAt=Date.now();
          const exit=W._Ba?._$a?._Gr?.ins?.exitDungeon;
          if(typeof exit!=='function')S.questFirstExitError='exitDungeon_unavailable';
          else try{exit.call(W._Ba._$a._Gr.ins);S.questFirstExitError='';}
            catch(e){S.questFirstExitError=String(e?.message??e);}
        }
      }
      S.reason=qf.reason;return;
    }

    const eventHold=__getKVPV3()?.hold?.();
    if(eventHold){
      if(eventHold.phase==='opening'&&current()===2201&&!common()&&Date.now()-(S.eventExitAt||0)>=15000){
        S.eventExitAt=Date.now();
        // A refused exit used to vanish here: the 15s stamp was already set and the
        // reason below reads as a normal event yield, so a stuck actor looked fine.
        const exit=W._Ba?._$a?._Gr?.ins?.exitDungeon;
        if(typeof exit!=='function')S.eventExitError='exitDungeon_unavailable';
        else try{exit.call(W._Ba._$a._Gr.ins);S.eventExitError='';}catch(e){S.eventExitError=String(e?.message??e);}
      }
      S.reason='yield_event_'+(eventHold.key||'');return;
    }

    if(__getKVPV0()?.beforeTask?.()===true){S.reason='priority_popup';return;}

    if(current()===2201&&!common()){
      // Inside: combat owns the fight at the 305 ring. Once the floor is
      // empty and the model has advanced, ask for the next floor the same
      // way the panel goBtn does; an 800ms settle lets the server finishLv /
      // currLv setters land first.
      if(liveMonsters()>0){S.emptySince=0;S.reason='hitrun_far_combat';return;}
      if(!S.emptySince)S.emptySince=Date.now();
      if(Date.now()-S.emptySince<800){S.reason='phu_van_floor_settle';return;}
      if(tryEnter('next_floor'))return;
      return;
    }
    S.emptySince=0;
    if(!common()){S.reason='not_common_scene';return;}
    if(tryEnter('enter'))return;

  }catch(e){S.lastError=String(e);S.reason='error';__getKVPV8()?.diagnostics?.record?.(e);}}
__esmLocal8=tick;


  function stop(){S.enabled=false;S.focusPaused=false;const _h=W.__KVPV_TQ_FOCUS_ON_HOOKS;if(Array.isArray(_h))for(let i=_h.length-1;i>=0;i--)if(_h[i]?.__kvpvRuneBoss)_h.splice(i,1);if(S.timer!==null)(__getKVPV8()?.timers?.clearInterval??W.clearInterval)(S.timer);

    S.timer=null;__getKVPV5()?.syncMap?.();}
__esmLocal9=stop;


  // Manual-only (Abigail, 2026-12-21): chỉ phiên overlay Phù Văn (43)
  // mới bật được module này; init/reload/focus/map-radar tự gọi đều tắt.
  function manualSession(){
    try{return W.KVPV_CONTEXT_BRAIN?.manualFarStatus?.()?.kind==='PHU'+'_VAN';}
    catch(_){return false;}
  }
  function start(){if(!manualSession()){S.enabled=false;S.focusPaused=false;
      S.reason='manual_overlay_required';return W.KVPV_RUNE_BOSS?.status?.();}
    if(focusOff()){pauseForFocus();return;}
    S.enabled=true;S.focusPaused=false;
    const qf=questFirstGate();
    const finishing=current()===2201&&!common()&&liveMonsters()>0;
    if(qf.allow||finishing)__getKVPV5()?.armTianQuan?.();
    else S.reason=qf.reason;

    if(S.timer===null)S.timer=(__getKVPV8()?.timers?.setInterval??W.setInterval)(tick,250);tick();}
__esmLocal10=start;


  W.KVPV_RUNE_BOSS=Object.freeze({get enabled(){
__esmLocal11=__captureESMMethod(this,"enabled","get");
return S.enabled;},start,stop,sync:tick,

    status:__captureESMFunction((__esmLocal12=(()=>({enabled:S.enabled,focusPaused:S.focusPaused,focusOff:focusOff(),actor,reason:S.reason,lastReason:S.reason,questFirstDeferred:S.questFirstDeferred,questFirstReason:S.questFirstReason||null,questFirstExitError:S.questFirstExitError,pending:null,

      floor:Number(model()?.currLv),finished:Number(model()?.finishLv),requests:S.requests,entries:S.entries,lastEntryAt:S.lastEntryAt||null,lastError:S.lastError,eventExitError:S.eventExitError,

      goalDistance:305,recoveryEnabled:true,finishBossHpPct:2,allowKNB:false}))),"status"),

    _handoff:__captureESMFunction((__esmLocal13=(()=>({actor,enabled:S.enabled,requests:S.requests,questFirstDeferred:S.questFirstDeferred}))),"_handoff")});

  const hooks=Array.isArray(W.__KVPV_TQ_FOCUS_ON_HOOKS)?W.__KVPV_TQ_FOCUS_ON_HOOKS:(W.__KVPV_TQ_FOCUS_ON_HOOKS=[]);
  const focusHook=()=>{if(!focusOff()&&S.focusPaused){S.focusPaused=false;start();}};focusHook.__kvpvRuneBoss=true;for(let i=hooks.length-1;i>=0;i--)if(hooks[i]?.__kvpvRuneBoss)hooks.splice(i,1);
  if(hooks.indexOf(focusHook)<0)hooks.push(focusHook);
  if(S.enabled)start();

})),""))();


}
export {getKVPV_RUNE_BOSS} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_RUNE_BOSS(){return globalThis.KVPV_RUNE_BOSS;},
});