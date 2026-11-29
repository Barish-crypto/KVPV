/* ===== KVPV SRC =====
 * Mỗi lượt boss chỉ có 30 giây. Vào một lần bằng rqEtScene(2201, finishLv).
 * Hết 30 giây, hoặc bảng kết quả chuẩn bị gọi tầng kế, thì ra map bằng rqEtScene(0). Không gửi ToCh.
 * Server trả 133082 "Không thể vào bảo đồ nhiều lần" cho lần TzzV sau khi đã ra map. Không có lệnh client khác để vào lại, nên không gửi tiếp.
 * Chưa có tầng đã qua thì đứng ngoài.
 * Sự kiện lớn đang opening thì nhường: thoát và nhả lease, không mở tầng mới trong lúc hold.
 * Không tiêu KNB.
 */
import {getKVPV_CONFIRM_POPUPS as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_ENTRY_POLICY as __getKVPV2,getKVPV_EVENT_PRIORITY as __getKVPV3,getKVPV_HITRUN1 as __getKVPV4,getKVPV_MODE as __getKVPV5,getKVPV_QUEST_PRIORITY as __getKVPV6,getKVPV_RUNE_BOSS as __getKVPV7,getKVPV_V1 as __getKVPV8} from '../api.mjs';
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
export {__esmLocal0 as local_anonymous_7_1_0};
export {__esmLocal1 as local_model_1};
export {__esmLocal2 as local_arb_2};
export {__esmLocal3 as local_owned_3};
export {__esmLocal4 as local_current_4};
export {__esmLocal5 as local_common_5};
export {__esmLocal6 as local_release_6};
export {__esmLocal7 as local_reserve_7};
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

  const actor=String(W.__KVPV_OWN_ACTOR_ID||''),same=carry?.actor===actor,tag='rune-boss';

  const S={enabled:same?carry.enabled:true,timer:null,lease:false,stageAuto:null,focusPaused:false,

    pending:same?carry.pending:null,attempted:same?carry.attempted:null,nextAttempt:0,leaveAt:0,roundAt:0,
    repeatBlocked:same?carry.repeatBlocked===true:false,reason:'waiting',lastError:'',requests:same?carry.requests:0};
  const ROUND_MS=30000;
  function focusOff(){return W.KVPV_TQ_FOCUS?.blocks?.('PHU'+'_VAN')===true;}
  function pauseForFocus(){
    if(focusOff()){
      if(S.focusPaused===false)S.focusPaused=S.enabled;
      S.enabled=false;S.reason='tq_focus_off';release();return true;
    }
    return false;
  }

  const model=__captureESMFunction((__esmLocal1=(()=>W._Ba?._IH?._ZY?.inst)),"model"),arb=__captureESMFunction((__esmLocal2=(()=>W.KVPV?.core?.scene)),"arb");

  const owned=__captureESMFunction((__esmLocal3=(()=>!!actor&&actor===String(W._Ba?._rJ?._O$?.ins?.actorId??'')&&!W.__KVPV_UNIVERSAL_HALTED)),"owned");

  const current=__captureESMFunction((__esmLocal4=(()=>Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]))),"current");

  const common=__captureESMFunction((__esmLocal5=(()=>W._Ba?._$a?.SceneUtil?.isCommonScene===true&&W._Ba?._$a?._yo?.ins?.isInMission!==true)),"common");

  function release(){

    if(S.lease&&arb()?.status?.().tag===tag)arb()?.release?.('combat');S.lease=false;

    const stage=W._Ba?._Co?._Mo?.ins;if(owned()&&S.stageAuto===true&&stage?.auto===false&&!__getKVPV3()?.hold?.())stage.auto=true;

    S.stageAuto=null;

  }
__esmLocal6=release;


  function reserve(){

    const a=arb(),l=a?.status?.(),job=__getKVPV1()?.quickState?.()?.job;

    if(!a||l?.owner&&l.tag!==tag||job&&job!=='rảnh'&&job!=='ranh'||__getKVPV4()?.status?.(false)?.running)return false;

    const stage=W._Ba?._Co?._Mo?.ins;

    if(S.stageAuto===null)S.stageAuto=stage?.auto===true;if(stage?.auto===true)stage.auto=false;

    if(!a.acquire('combat',tag)){release();return false;}S.lease=true;return true;

  }
__esmLocal7=reserve;


  function leaveClearedFloor(){
    const now=Date.now();
    if(now-(S.leaveAt||0)<3000)return;
    S.leaveAt=now;S.roundAt=0;S.reason='round_30s';
    try{W._Ba?._sst?._Cht?.inst?.rqEtScene?.(0);}catch(e){S.lastError=String(e);}
  }

  // The result countdown calls rqEnterNextLvl (ToCh, no floor) when it hits 0.
  // A boss round is only 30 seconds, so that call must leave instead of advancing.
  function guardNativeNext(){
    const rpc=W._Ba?._sst?._Cht?.inst;
    if(!rpc||typeof rpc.rqEnterNextLvl!=='function'||rpc.rqEnterNextLvl.__kvpvRuneReplay===true)return;
    const nativeNext=rpc.rqEnterNextLvl;
    function guarded(...args){
      if(S.enabled&&current()===2201){S.reason='blocked_native_next';leaveClearedFloor();return;}
      return nativeNext.apply(this,args);
    }
    guarded.__kvpvRuneReplay=true;
    rpc.rqEnterNextLvl=guarded;
  }

  function resultWantsNext(){
    const Result=W._Ba?._sst?._EVn,manager=W._ft?._Y4n?.ins;
    if(typeof Result!=='function'||typeof manager?.isOpened!=='function')return false;
    for(const raw of Object.keys(manager.openTable||manager._H$t||{})){
      const id=Number(raw);
      if(manager.isOpened(id)!==true)continue;
      const panel=manager.getPanelById?.(id)||manager.getDialogById?.(id);
      if(panel instanceof Result&&panel._pVn===true&&panel.visible!==false&&panel.destroyed!==true)return true;
    }
    return false;
  }

  // ReqEnterSceneReply shows this code. The client has no second enter command.
  function watchEnterReply(){
    const rpc=W._Ba?._sst?._Cht?.inst;
    if(!rpc||typeof rpc._U4t!=='function'||rpc._U4t.__kvpvRuneReply===true)return;
    const nativeReply=rpc._U4t;
    function guarded(packet){
      if(Number(packet?.[0])===133082){
        S.repeatBlocked=true;S.pending=null;S.reason='server_blocks_repeat_entry';release();
      }
      return nativeReply.apply(this,arguments);
    }
    guarded.__kvpvRuneReply=true;
    rpc._U4t=guarded;
  }

  function tick(){if(__getKVPV2()?.manual===true)return;try{
    guardNativeNext();
    watchEnterReply();
    if(pauseForFocus())return;
    if(!S.enabled)return;

    if(!owned()){stop();return;}

    const eventHold=__getKVPV3()?.hold?.();
    if(eventHold){
      if(eventHold.phase==='opening'&&current()===2201&&!common()&&Date.now()-(S.eventExitAt||0)>=15000){
        S.eventExitAt=Date.now();S.pending=null;
        try{W._Ba?._$a?._Gr?.ins?.exitDungeon?.();}catch(_){}
      }
      release();S.reason='yield_event_'+(eventHold.key||'');return;
    }

    if(__getKVPV0()?.beforeTask?.()===true){S.reason='priority_popup';return;}

    const finished=Number(model()?.finishLv),next=Number(model()?.currLv);

    if(!Number.isSafeInteger(finished)||finished<0||!Number.isSafeInteger(next)||next!==finished+1){S.reason='waiting_server_progress';return;}

    const replay=next-1;

    if(current()===2201&&!common()){

      if(!S.roundAt)S.roundAt=Date.now();

      if(S.pending)S.pending.entered=true;

      if(S.lease)arb()?.renew?.('combat');

      if(resultWantsNext()||Date.now()-S.roundAt>=ROUND_MS){leaveClearedFloor();return;}

      S.reason='hitrun_far_combat';return;

    }

    S.roundAt=0;

    if(S.pending){

      const clearedAlready=S.pending.floor<=finished;

      if(!clearedAlready&&common()&&finished>=S.pending.floor){S.pending=null;release();S.reason='floor_confirmed';}

      else if(clearedAlready&&common()&&S.pending.entered){
        S.pending=null;S.repeatBlocked=true;release();
        S.reason='server_blocks_repeat_entry';return;
      }

      else if(common()&&S.pending.entered){S.pending=null;release();S.reason='floor_not_passed';return;}

      else if(Date.now()-S.pending.at>25000){
        // Entry ACK never arrived. Clear both locks so this floor can be retried
        // after a cooldown instead of blocking progression forever.
        const floorPending=S.pending.floor;
        S.pending=null;
        if(S.attempted===floorPending)S.attempted=null;
        S.nextAttempt=Date.now()+5000;release();
        S.reason='entry_ack_timeout_no_retry';return;
      }
      else {S.reason='entering';if(S.lease)arb()?.renew?.('combat');return;}

    }

    if(!common()){release();S.reason='other_activity';return;}

    if(__getKVPV6()?.blocks?.('rune_boss')){release();S.reason='priority_quest';return;}

    if(W._Ba?._rJ?._O$?.ins?.isDead===true){S.reason='waiting_revive';return;}

    if(S.repeatBlocked){release();S.reason='server_blocks_repeat_entry';return;}

    if(replay<1){release();S.reason='no_cleared_floor';return;}

    const cfg=W._ft?._wZ?.ins?.getCfgByLv?.(replay);

    if(!cfg){release();S.reason='all_floors_completed_or_missing_config';return;}

    if(Number(cfg[0])!==replay){S.reason='invalid_floor_config';return;}

    if(S.attempted===replay){release();S.reason='floor_already_attempted';return;}

    if(Date.now()<S.nextAttempt){S.reason='entry_backoff';return;}

    const rpc=W._Ba?._sst?._Cht?.inst;

    if(typeof rpc?.rqEtScene!=='function'||rpc.checkEnterScene?.(2201,false)!==true){S.reason='native_entry_not_ready';return;}

    if(!reserve()){S.reason='scene_reserved';return;}

    S.pending={floor:replay,at:Date.now(),entered:false};S.attempted=replay;S.requests++;

    S.reason='entering';rpc.rqEtScene(2201,replay);

  }catch(e){S.lastError=String(e);S.reason='error';release();__getKVPV8()?.diagnostics?.record?.(e);}}
__esmLocal8=tick;


  function stop(){S.enabled=false;if(S.timer!==null)(__getKVPV8()?.timers?.clearInterval??W.clearInterval)(S.timer);

    S.timer=null;release();__getKVPV5()?.syncMap?.();}
__esmLocal9=stop;


  function start(){if(focusOff()){pauseForFocus();return;}
    S.enabled=true;S.focusPaused=false;__getKVPV5()?.armTianQuan?.();

    if(S.timer===null)S.timer=(__getKVPV8()?.timers?.setInterval??W.setInterval)(tick,1000);tick();}
__esmLocal10=start;


  W.KVPV_RUNE_BOSS=Object.freeze({get enabled(){
__esmLocal11=__captureESMMethod(this,"enabled","get");
return S.enabled;},start,stop,sync:tick,

    status:__captureESMFunction((__esmLocal12=(()=>({enabled:S.enabled,focusPaused:S.focusPaused,focusOff:focusOff(),actor,reason:S.reason,pending:S.pending?{...S.pending}:null,

      floor:Number(model()?.currLv),finished:Number(model()?.finishLv),replayFloor:Number(model()?.finishLv),roundMs:ROUND_MS,repeatBlocked:S.repeatBlocked===true,requests:S.requests,lastError:S.lastError,

      goalDistance:302,recoveryEnabled:true,finishBossHpPct:2,allowKNB:false}))),"status"),

    _handoff:__captureESMFunction((__esmLocal13=(()=>({actor,enabled:S.enabled,pending:S.pending?{...S.pending}:null,attempted:S.attempted,repeatBlocked:S.repeatBlocked===true,requests:S.requests}))),"_handoff")});

  const hooks=Array.isArray(W.__KVPV_TQ_FOCUS_ON_HOOKS)?W.__KVPV_TQ_FOCUS_ON_HOOKS:(W.__KVPV_TQ_FOCUS_ON_HOOKS=[]);
  hooks.push(()=>{if(!focusOff()&&S.focusPaused){S.focusPaused=false;start();}});
  if(S.enabled)start();

})),""))();


}
export {getKVPV_RUNE_BOSS} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_RUNE_BOSS(){return globalThis.KVPV_RUNE_BOSS;},
});