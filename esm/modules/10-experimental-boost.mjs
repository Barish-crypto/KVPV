/* ===== KVPV SRC =====
 * Tăng tốc di chuyển phía client để thử. Tùy chọn opt-in gmSpeed (setRoleSpeed)
 * và timeScale (Laya.timer.scale toàn client, mặc định 1 = tắt).
 * Server chưa xác nhận chấp nhận tốc độ này. Không đổi skill, không đổi hồi chiêu server.
 * Tắt hoặc tháo khi ra khỏi phạm vi thử.
 */
import {getKVPV_EXPERIMENTAL_BOOST as __getKVPV0,getKVPV_V1 as __getKVPV1} from '../api.mjs';
export function call_KVPV_EXPERIMENTAL_BOOST_start(...args){const target=globalThis["KVPV_EXPERIMENTAL_BOOST"];const fn=globalThis["KVPV_EXPERIMENTAL_BOOST"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_EXPERIMENTAL_BOOST.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EXPERIMENTAL_BOOST_stop(...args){const target=globalThis["KVPV_EXPERIMENTAL_BOOST"];const fn=globalThis["KVPV_EXPERIMENTAL_BOOST"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_EXPERIMENTAL_BOOST.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EXPERIMENTAL_BOOST_status(...args){const target=globalThis["KVPV_EXPERIMENTAL_BOOST"];const fn=globalThis["KVPV_EXPERIMENTAL_BOOST"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_EXPERIMENTAL_BOOST.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_EXPERIMENTAL_BOOST_sync(...args){const target=globalThis["KVPV_EXPERIMENTAL_BOOST"];const fn=globalThis["KVPV_EXPERIMENTAL_BOOST"]?.["sync"];if(typeof fn!=='function')throw Error("KVPV_EXPERIMENTAL_BOOST.sync is not available");return Reflect.apply(fn,target,args);}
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
let __esmLocal12;
let __esmLocal13;
let __esmLocal14;
let __esmLocal15;
export {__esmLocal0 as local_anonymous_4_1_0};
export {__esmLocal1 as local_ownActor_1};
export {__esmLocal2 as local_active_2};
export {__esmLocal3 as local_restoreMove_3};
export {__esmLocal4 as local_detach_4};
export {__esmLocal5 as local_attach_5};
export {__esmLocal6 as local_fn_6};
export {__esmLocal7 as local_clone_7};
export {__esmLocal8 as local_anonymous_56_59_8};
export {__esmLocal9 as local_anonymous_72_77_9};
export {__esmLocal10 as local_tick_10};
export {__esmLocal11 as local_status_11};
export {__esmLocal12 as local_anonymous_134_85_12};
export {__esmLocal13 as local_stop_13};
export {__esmLocal14 as local_start_14};
export {__esmLocal15 as local_sync_15};
export function initialize(){

/* Experimental CLIENT settings. Server cooldown and movement acceptance unverified. */

(__captureESMFunction((__esmLocal0=(() => {

  'use strict';

  const W=window;__getKVPV0()?.stop?.();

  const actor=String(W.__KVPV_OWN_ACTOR_ID||'');

  // Companion cooldown hooks are intentionally disabled: no verified native
  // property map exists for companion selectors, and hooking guessed ones risks
  // rewriting live cooldown rows. Movement speed remains the only active boost.
  const defs=Object.freeze({});

  const state={enabled:true,timer:null,move:null,hooks:new Map(),nextCompanionScan:0,lastError:'',gmOn:false,gmWarnAt:0,gmLogged:false,ts:null};

  const config={companionFactor:10,moveFactor:99,movementSyncMs:1000,companionScanMs:1000,clientWaitMs:{},gmSpeed:1000,timeScale:1};

  const ownActor=__captureESMFunction((__esmLocal1=(()=>actor&&String(W._Ba?._rJ?._O$?.ins?.actorId??'')===actor&&!W.__KVPV_UNIVERSAL_HALTED)),"ownActor");

  // User-approved global boost: independent of map and main-character mode.

  const active=__captureESMFunction((__esmLocal2=(()=>state.enabled&&ownActor()&&W._Ba?._rJ?._O$?.ins?.isDead!==true)),"active");

  

  function restoreMove(){const h=state.move;if(!h)return;

    if(h.obj.speed===h.applied)h.obj.speed=h.base;state.move=null;

  }
__esmLocal3=restoreMove;
  function restoreTimeScale(){const h=state.ts;if(!h)return;const timer=h.obj;if(timer.scale===h.applied)timer.scale=h.base;state.ts=null;}
  function applyTimeScale(){const timer=W.Laya?.timer;if(!timer)return;const want=Number(config.timeScale);if(!(want>1)){restoreTimeScale();return;}if(state.ts?.obj!==timer){restoreTimeScale();state.ts={obj:timer,base:Number(timer.scale)||1,applied:want};}state.ts.applied=want;if(timer.scale!==want)timer.scale=want;}


  function detach(key){const h=state.hooks.get(key);if(!h)return;

    if(h.obj._f7t===h.fn){if(h.descriptor)Object.defineProperty(h.obj,'_f7t',h.descriptor);else delete h.obj._f7t;}

    state.hooks.delete(key);

  }
__esmLocal4=detach;


  function attach(key,selector){

    const previous=state.hooks.get(key);if(previous?.obj===selector)return;

    detach(key);if(typeof selector?._f7t!=='function')return;

    const descriptor=Object.getOwnPropertyDescriptor(selector,'_f7t');if(descriptor&&!descriptor.configurable)return;

    const native=selector._f7t,h={obj:selector,descriptor,fn:null,ready:new Map(),selections:0,context:null,combat:null,lastAttempt:-Infinity,attempts:0,lastReason:'waiting_components'};

    h.fn=__captureESMFunction((__esmLocal6=(function(activeRows,commonRows,mode){

      if(!active()||this!==selector)return native.apply(this,arguments);

      const now=Date.now();

      const clone=__captureESMFunction((__esmLocal7=(rows=>!Array.isArray(rows)?rows:rows.map(__captureESMFunction((__esmLocal8=(row=>{

        if(!Array.isArray(row)||!Number.isSafeInteger(Number(row[0]))||!(Number(row[2])>0))return row;

        const id=Number(row[0]),copy=row.slice(),fixed=config.clientWaitMs[key];

        

        if(!h.ready.has(id))h.ready.set(id,Number(row[1])<=now?0:now+(fixed??((Number(row[1])-now)/config.companionFactor)));

        copy[1]=h.ready.get(id);copy[2]=fixed??Math.max(1,Number(row[2])/config.companionFactor);return copy;

      })),"")))),"clone");

      const a=clone(activeRows),b=clone(commonRows),id=native.call(this,a,b,mode);

      const row=[...(Array.isArray(a)?a:[]),...(Array.isArray(b)?b:[])].find(__captureESMFunction((__esmLocal9=(x=>Number(x?.[0])===Number(id))),""));

      if(Number(id)>0&&row){h.ready.set(Number(id),Math.max(now+1,Number(row[1])||now+Number(row[2])));h.selections++;}

      return id;

    })),"fn");

    Object.defineProperty(selector,'_f7t',{value:h.fn,configurable:true,writable:true,enumerable:!!descriptor?.enumerable});state.hooks.set(key,h);

  }
__esmLocal5=attach;


  

  function tick(forceCompanions=false){try{

    if(!active()){state.nextCompanionScan=0;restoreMove();restoreTimeScale();for(const k of [...state.hooks.keys()])detach(k);return;}

    const world=W._C?._Ba?.instance,role=world?.getRole?.(Number(actor))??world?.getRole?.(actor);

    if(!role){state.nextCompanionScan=0;restoreMove();restoreTimeScale();for(const k of [...state.hooks.keys()])detach(k);return;}

    applyTimeScale();
    // GM speed exploit (gmCommand('speed<N>') -> isGmSpeed(N,true)): sets _$ct and
    // _nut=true so the native speed setter ignores server speed updates. On by default (1000).
    if(config.gmSpeed>0){const sc=W._C?._Ba?.instance;state.gmOn=false;
      if(sc&&typeof sc.setRoleSpeed==='function'){try{sc.setRoleSpeed(Number(config.gmSpeed),true);state.gmOn=true;
        if(!state.gmLogged){state.gmLogged=true;console.info('[KVPV BOOST] gmSpeed applied',config.gmSpeed);}
      }catch(e){state.lastError=String(e?.message||e);}}
      if(state.gmOn){restoreMove();return;}
      const nowMs=Date.now();
      if(nowMs-state.gmWarnAt>=60000){state.gmWarnAt=nowMs;
        console.warn('[KVPV BOOST] gmSpeed chua ap duoc, fallback moveFactor',config.moveFactor,
          {setRoleSpeed:typeof sc?.setRoleSpeed,lastError:state.lastError});}
    }
    if(state.gmOn){state.gmOn=false;try{W._C?._Ba?.instance?.setRoleSpeed?.(400,false);}catch(_){}}
    const mover=role.getComponent?.(W._d?._Yct?._zet);

    if(state.move?.obj!==mover)restoreMove();

    if(mover){

      const h=state.move;

      if(!h||mover.speed!==h.applied){const base=Number(mover.speed);if(Number.isFinite(base)&&base>0)state.move={obj:mover,base,applied:base*config.moveFactor};}

      if(state.move)mover.speed=state.move.applied;

    }

    

    if(!forceCompanions&&Date.now()<state.nextCompanionScan)return;

    state.nextCompanionScan=Date.now()+config.companionScanMs;

    for(const [key,property] of Object.entries(defs)){

      const context=role.property?.get?.(property);

      const selector=context&&context!==role?context.getComponent?.(W._d?._Yct?._Eet):null;

      attach(key,selector===role.getComponent?.(W._d?._Yct?._Eet)?null:selector);

      const h=state.hooks.get(key);if(h){h.context=context;h.combat=context?.getComponent?.(W._d?._Yct?._Het);}

    }



  }catch(e){state.lastError=String(e?.message||e);}}
__esmLocal10=tick;


  

  function status(){return {experimental:true,enabled:state.enabled,active:!!active(),gmActive:!!state.gmOn,...config,clientWaitMs:{...config.clientWaitMs},

    movementApplied:!!state.move,timeScale:config.timeScale,timeScaleApplied:state.ts?.applied??null,layaTimerScale:W.Laya?.timer?.scale??null,companions:Object.fromEntries(Object.keys(defs).map(__captureESMFunction((__esmLocal12=(k=>[k,{hooked:state.hooks.has(k),selections:state.hooks.get(k)?.selections||0,combatAttempts:state.hooks.get(k)?.attempts||0,lastReason:state.hooks.get(k)?.lastReason??'not_attached'}])),""))),lastError:state.lastError,

    movementFactor:config.moveFactor,movementBase:state.move?.base??null,
    movementCurrent:state.move?.obj?.speed??null,serverAcceptedUnverified:true,
    note:'Client-side movement speed only; no companion skill cooldowns or server movement packets are modified.'};}
__esmLocal11=status;


  

  function stop(){state.enabled=false;if(state.timer!=null){(__getKVPV1()?.timers?.clearInterval??W.clearInterval)(state.timer);state.timer=null;}

    restoreMove();restoreTimeScale();for(const k of [...state.hooks.keys()])detach(k);if(state.gmOn){state.gmOn=false;try{W._C?._Ba?.instance?.setRoleSpeed?.(400,false);}catch(_){}}return status();}
__esmLocal13=stop;


  

  function start(){state.enabled=true;if(state.timer==null)state.timer=(__getKVPV1()?.timers?.setInterval??W.setInterval)(tick,config.movementSyncMs);tick(true);return status();}
__esmLocal14=start;


  function configure(patch){if(patch&&typeof patch==='object'&&'gmSpeed' in patch){const n=Number(patch.gmSpeed);config.gmSpeed=Number.isFinite(n)&&n>0?Math.min(2000,n):0;if(config.gmSpeed<=0){state.gmOn=false;try{W._C?._Ba?.instance?.setRoleSpeed?.(400,false);}catch(_){}}else if(state.enabled)tick(true);}if(patch&&typeof patch==='object'&&'timeScale' in patch){const n=Number(patch.timeScale);config.timeScale=Number.isFinite(n)&&n>1?Math.min(20,n):1;if(config.timeScale<=1)restoreTimeScale();else if(state.enabled)tick(true);}return status();}
  W.KVPV_EXPERIMENTAL_BOOST=Object.freeze({start,stop,status,configure,sync:__captureESMFunction((__esmLocal15=(()=>tick(true))),"sync")});start();

})),""))();


}
export {getKVPV_EXPERIMENTAL_BOOST} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_EXPERIMENTAL_BOOST(){return globalThis.KVPV_EXPERIMENTAL_BOOST;},
});