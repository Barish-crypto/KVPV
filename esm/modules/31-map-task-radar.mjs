/* ===== KVPV SRC =====
 * Radar nhiệm vụ trên mọi map. KVPV_MAP_TASK_RADAR.
 * Đọc scene hiện tại và task gốc, ghi snapshot, đếm scan, change, stall. Không chiếm combat và không giữ lease cảnh.
 * Executor sự kiện và daily vẫn là người làm. Radar không tự RPC, không tiêu tiền, không tự thoát map.
 *
 * KVPV_MAP_TASK_ROUTER là lớp điều phối đi sau radar: nhận diện map vật lý qua
 * KVPV_FAR_SCOPE (ba map tháp) hoặc currentID (map thường), rồi chỉ gọi các
 * controller đã có sẵn gate. Router không tự rqEtScene, không bỏ qua event,
 * manual policy, lease, user UI hay actor ownership.
 *
 * MỤC LỤC (đọc file theo thứ tự này):
 *   1. KVPV_MAP_TASK_RADAR: khởi tạo, đọc cảnh, priority, tick
 *   2. KVPV_MAP_TASK_ROUTER: routeGate, routes, register / unregister
 *   3. Bộ chạy: runHandler, runTower, runGeneric, dispatch
 *   4. routerStart / routerStop + api
 */
import {getKVPV_BOSS_TEAM as __getKVPV0,getKVPV_DAILY as __getKVPV1,getKVPV_EVENT_PRIORITY as __getKVPV3,getKVPV_FOUR_SCANS as __getKVPV4,getKVPV_MAP_TASK_RADAR as __getKVPV5,getKVPV_QUEST_GOALS as __getKVPV6,getKVPV_V1 as __getKVPV7} from '../api.mjs';
export function call_KVPV_MAP_TASK_RADAR_start(...args){const target=globalThis["KVPV_MAP_TASK_RADAR"];const fn=globalThis["KVPV_MAP_TASK_RADAR"]?.["start"];if(typeof fn!=='function')throw Error("KVPV_MAP_TASK_RADAR.start is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MAP_TASK_RADAR_stop(...args){const target=globalThis["KVPV_MAP_TASK_RADAR"];const fn=globalThis["KVPV_MAP_TASK_RADAR"]?.["stop"];if(typeof fn!=='function')throw Error("KVPV_MAP_TASK_RADAR.stop is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MAP_TASK_RADAR_tick(...args){const target=globalThis["KVPV_MAP_TASK_RADAR"];const fn=globalThis["KVPV_MAP_TASK_RADAR"]?.["tick"];if(typeof fn!=='function')throw Error("KVPV_MAP_TASK_RADAR.tick is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MAP_TASK_RADAR_status(...args){const target=globalThis["KVPV_MAP_TASK_RADAR"];const fn=globalThis["KVPV_MAP_TASK_RADAR"]?.["status"];if(typeof fn!=='function')throw Error("KVPV_MAP_TASK_RADAR.status is not available");return Reflect.apply(fn,target,args);}
export function call_KVPV_MAP_TASK_RADAR__handoff(...args){const target=globalThis["KVPV_MAP_TASK_RADAR"];const fn=globalThis["KVPV_MAP_TASK_RADAR"]?.["_handoff"];if(typeof fn!=='function')throw Error("KVPV_MAP_TASK_RADAR._handoff is not available");return Reflect.apply(fn,target,args);}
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
export {__esmLocal0 as local_anonymous_3_1_0};
export {__esmLocal1 as local_owned_1};
export {__esmLocal2 as local_map_2};
export {__esmLocal3 as local_read_3};
export {__esmLocal4 as local_anonymous_23_101_4};
export {__esmLocal5 as local_priority_5};
export {__esmLocal6 as local_tick_6};
export {__esmLocal7 as local_anonymous_54_13_7};
export {__esmLocal8 as local_stop_8};
export {__esmLocal9 as local_start_9};
export {__esmLocal10 as local_status_10};
export {__esmLocal11 as local__handoff_11};
/* ---- [1] KVPV_MAP_TASK_RADAR: khởi tạo, đọc cảnh, priority, tick ---- */
export function initialize(){
/* Cross-map task radar: observes native state on every scene without taking combat or scene ownership.
 * Event/daily executors remain authoritative; no unsolicited RPC, spending or scene exits. */
(__captureESMFunction((__esmLocal0=(()=>{
 'use strict';
 const W=window,old=__getKVPV5(),carry=old?._handoff?.();old?.stop?.();
 const actor=String(W.__KVPV_OWN_ACTOR_ID??'');
 const S={enabled:true,timer:null,busy:false,scans:carry?.scans??0,changes:carry?.changes??0,map:null,lastAt:0,reason:'waiting',error:'',snapshot:null,
   priority:'idle',stalled:false,stalls:carry?.stalls??0,lastProgressAt:Date.now(),signature:null,
   completed:carry?.completed??0,events:carry?.events??0,missed:carry?.missed??0,
   history:carry?.history?.slice(-60)??[],lastEvent:null,dispatches:0};
 const owned=__captureESMFunction((__esmLocal1=(()=>!!actor&&String(W._Ba?._rJ?._O$?.ins?.actorId??'')===actor&&W.__KVPV_UNIVERSAL_HALTED!==true)),"owned");
 const map=__captureESMFunction((__esmLocal2=(()=>Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]))),"map");
 function read(){
  const m=map(),task=W._Ba?._zIt?._FIt?.ins?.taskInfo;
  const job=__getKVPV1()?.quickState?.()??null;
  const ev=(__getKVPV3()?.statusLite?.()??__getKVPV3()?.status?.())??null;
  const quest=(__getKVPV6()?.statusLite?.()??__getKVPV6()?.status?.())??null;
  const free=(__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.())??null;
  const scene=(W.KVPV?.core?.scene?.statusLite?.()??W.KVPV?.core?.scene?.status?.())??null;
  return {map:Number.isFinite(m)?m:null,task:Array.isArray(task)?{id:task[0]??null,state:task[1]??null}:null,
   daily:job?{job:job.job??null,step:job.step??null}:null,
   event:ev?{reason:ev.reason??null}:null,quest:quest?{reason:quest.reason??null}:null,
   freeScans:free?{enabled:free.enabled,counts:Object.fromEntries(Object.entries(free.lanes??{}).map(__captureESMFunction((__esmLocal4=(([k,v])=>[k,v.count??0])),"")))}:null,
   owner:scene?{tag:scene.tag??null}:null};
 }
__esmLocal3=read;

 function priority(next){
  if(__getKVPV0()?.priority?.())return 'boss_team';
  if(next.owner?.tag)return 'scene_owner';
  if(next.daily?.job&&next.daily.job!=='rảnh'&&next.daily.job!=='ranh')
   return 'daily_running';
  if(next.quest?.reason&&next.quest.reason!=='waiting_task')return 'quest';
  return 'free_tasks_or_stage';
 }
__esmLocal5=priority;

 function tick(){
  if(!S.enabled||S.busy)return;
  if(!owned()){S.reason='waiting_actor';return;}
  S.busy=true;
  try{
   const next=read();const changed=next.map!==S.map;
   if(changed){S.map=next.map;S.changes++;}
   const now=Date.now(),signature=next.map+'|'+next.task+'|'+(next.daily?.job??'')+'|'+(next.daily?.step??'');
   if(S.signature!==signature){S.signature=signature;S.lastProgressAt=now;S.stalled=false;
     S.history.push({at:now,event:'progress',map:next.map,job:next.daily?.job??null});
     if(S.history.length>60)S.history.shift();
   }else if(now-S.lastProgressAt>=60000&&!S.stalled){
     S.stalled=true;S.stalls++;
     S.history.push({at:now,event:'stalled_60s',map:next.map,job:next.daily?.job??null});
     if(S.history.length>60)S.history.shift();
   }
   // Count only ACK-confirmed completions from the independent native scan executors.
   const confirmed=Object.values((__getKVPV4()?.statusLite?.()??__getKVPV4()?.status?.())?.lanes??{})
     .reduce(__captureESMFunction((__esmLocal7=((sum,row)=>sum+(Number(row?.confirmed)||0))),""),0);
   if(Number.isFinite(confirmed)&&confirmed>S.completed)S.completed=confirmed;
   const event=next.event?.reason;
   if(event&&event!=='waiting'&&event!==S.lastEvent){S.events++;S.lastEvent=event;}
   if(changed){S.history.push({at:now,event:'map_change',map:next.map});if(S.history.length>60)S.history.shift();}
   S.priority=priority(next);S.snapshot=next;S.scans++;S.lastAt=now;
   S.reason=S.stalled?'stalled_observation_no_unsafe_retry':changed?'map_changed_observed':'observing_any_map';
   S.error='';
   // Monitoring is deliberately non-invasive. The router only wakes controllers
   // that already own their own gates; it never performs a scene RPC itself.
   W.KVPV_MAP_TASK_ROUTER?.dispatch?.({map:next.map});
  }catch(e){S.error=String(e?.message??e);S.reason='reader_error';}
  finally{S.busy=false;}
 }
__esmLocal6=tick;

 function stop(){S.enabled=false;if(S.timer!==null){
  const owner=__getKVPV7()?.timers?.clearInterval?__getKVPV7().timers:W;
  owner?.clearInterval?.(S.timer);S.timer=null;
 }}
__esmLocal8=stop;

 function start(){S.enabled=true;if(S.timer!==null)return status();
  if(typeof W.setInterval!=='function')return status();
  const owner=__getKVPV7()?.timers?.setInterval?__getKVPV7().timers:W;
  if(typeof owner?.setInterval!=='function')return status();
  S.timer=owner.setInterval(tick,1000);tick();return status();
 }
__esmLocal9=start;

 function status(){return {enabled:S.enabled,actor,scans:S.scans,map:S.map,mapChanges:S.changes,lastAt:S.lastAt,
  priority:S.priority,stalled:S.stalled,stalls:S.stalls,lastProgressAt:S.lastProgressAt,
  stats:{completed:S.completed,eventsObserved:S.events,missedConfirmed:S.missed,scans:S.scans,mapChanges:S.changes,stalls:S.stalls},
  history:S.history.slice(-20),reason:S.reason,error:S.error,snapshot:S.snapshot,readOnly:true,allowKNB:false,
  note:'Read-only cross-map coordination: native executors retain dispatch and ACK; no fabricated completion or forced recovery.'};}
__esmLocal10=status;

 W.KVPV_MAP_TASK_RADAR=Object.freeze({start,stop,tick,status,
  _handoff:__captureESMFunction((__esmLocal11=(()=>({actor,scans:S.scans,changes:S.changes,stalls:S.stalls,completed:S.completed,
   events:S.events,missed:S.missed,history:S.history.slice(-60)}))),"_handoff")});

 // Map-aware router. The physical map is the route key, but every action below
 // delegates to a controller that already owns its own event/manual/ACK gates.
 const FAR_ROUTE_KINDS=Object.freeze(['THIEN'+'_QUAN','LINH'+'_LUNG','PHU'+'_VAN']);
 const FAR_ROUTE_FILES=Object.freeze({
  ['THIEN'+'_QUAN']:'11-auto-tianquan.js',
  ['LINH'+'_LUNG']:'17-linh-lung-th.js',
  ['PHU'+'_VAN']:'25-rune-boss.js'
 });
 // An acknowledged route still skips all entry gates, but a controller that
 // stopped on its own must be re-armed or the actor stands at the far ring
 // with no caster. Never re-run entry gates on this recovery path.
 const SAME_KEY_REARM_MS=3000;
 const oldRouter=W.KVPV_MAP_TASK_ROUTER,carryRouter=oldRouter?._handoff?.();
/* ---- [2] KVPV_MAP_TASK_ROUTER: routeGate, routes, register / unregister ---- */
 const R={enabled:carryRouter?.enabled!==false,
  cooldownMs:Number.isFinite(carryRouter?.cooldownMs)?Math.max(0,Math.min(60000,carryRouter.cooldownMs)):1000,
  timer:null,busy:false,key:carryRouter?.key??null,lastAt:Number(carryRouter?.lastAt)||0,
  route:carryRouter?.route??null,reason:carryRouter?.reason??'waiting',
  dispatches:Number(carryRouter?.dispatches)||0,blocked:Number(carryRouter?.blocked)||0,
  errors:Number(carryRouter?.errors)||0,lastError:'',
  history:Array.isArray(carryRouter?.history)?carryRouter.history.slice(-40):[],
  handlers:Object.create(null),suppressed:new Set(Array.isArray(carryRouter?.suppressed)?carryRouter.suppressed:[])};
 function routerNote(action,reason,extra={}){
  R.history.push({at:Date.now(),action,reason,...extra});
  if(R.history.length>40)R.history.shift();
 }
 function moduleEnabled(file){
  const modules=(W.KVPV_DESKTOP_CONTROL?.statusLite?.()??W.KVPV_DESKTOP_CONTROL?.status?.())?.modules;
  if(!modules||typeof modules!=='object')return true;
  return modules[file]===true;
 }
 function routeGate(){
  if(!R.enabled)return 'router_disabled';
  if(!owned())return 'waiting_actor';
  if(W._Ba?._rJ?._O$?.ins?.isDead===true||Date.now()<Number(W.__KVPV_USER_UI_UNTIL||0))return 'waiting_user_or_revive';
  return null;
 }
 function routeKey(value){
  if(value===null||value===undefined||value==='')return null;
  const raw=String(value);
  if(raw==='map:*')return raw;
  if(raw.startsWith('map:')){const n=Number(raw.slice(4));return Number.isFinite(n)&&n>0?'map:'+n:null;}
  if(raw.startsWith('scope:')){const kind=raw.slice(6);return FAR_ROUTE_KINDS.includes(kind)||kind==='OUTSIDE'?'scope:'+kind:null;}
  const n=Number(raw);return Number.isFinite(n)&&n>0?'map:'+n:null;
 }
 function routes(){return Object.entries(R.handlers).map(([key,spec])=>({key,type:spec.type,handler:spec.type==='global'?spec.handler:'function'}));}
 function register(value,handler){
  const key=routeKey(value);if(!key)throw Error('Map route key required');
  const spec=typeof handler==='function'?{type:'function',handler}:
   typeof handler==='string'&&/^[A-Za-z_$][\w$]*\.[A-Za-z_$][\w$]*$/.test(handler)?{type:'global',handler}:null;
  if(!spec)throw Error('Map route handler must be a function or Global.method');
  R.handlers[key]=spec;R.reason='route_registered:'+key;return routes();
 }
 function unregister(value){const key=routeKey(value);if(key)delete R.handlers[key];return routes();}
 function suppress(value){
  const kind=String(value??'');if(!FAR_ROUTE_KINDS.includes(kind))throw Error('Unknown far-ring route');
  R.suppressed.add(kind);R.reason='route_suppressed';return routerStatus();
 }
 function unsuppress(value){R.suppressed.delete(String(value??''));return routerStatus();}
 function configure(config={}){
  if(config.enabled!==undefined){
   if(typeof config.enabled!=='boolean')throw Error('Router enabled must be boolean');
   R.enabled=config.enabled;
  }
  if(config.cooldownMs!==undefined){
   const ms=Number(config.cooldownMs);
   if(!Number.isFinite(ms)||ms<0||ms>60000)throw Error('Router cooldownMs must be 0..60000');
   R.cooldownMs=ms;
  }
  return routerStatus();
 }
/* ---- [3] Bộ chạy: runHandler, runTower, runGeneric, dispatch ---- */
 function runHandler(spec,context){
  if(!spec)return null;
  if(spec.type==='function')return spec.handler(context);
  const [globalName,method]=spec.handler.split('.'),target=W[globalName],fn=target?.[method];
  if(typeof fn!=='function')throw Error('Route controller unavailable: '+spec.handler);
  return fn.call(target,context);
 }
 function runTower(scope){
  const kind=String(scope?.kind??'');
  if(R.suppressed.has(kind))return {action:'none',reason:'route_suppressed'};
  const file=FAR_ROUTE_FILES[kind];
  if(!file)return {action:'none',reason:'unknown_far_scope'};
  if(!moduleEnabled(file))return {action:'none',reason:'module_disabled_in_profile'};
  try{
   if(kind==='THIEN'+'_QUAN'){
    const control=W.KVPV_TQ_AUTO_CONTROL;
    if(typeof control?.start!=='function')return {action:'none',reason:'tq_controller_unavailable'};
    if(control.status?.()?.requested===true)return {action:'already_active',reason:'tq_requested'};
    control.start();return {action:'tq_start',reason:'tq_armed'};
   }
   if(kind==='LINH'+'_LUNG'){
    const tower=W.KVPV_LINHLUNG_TH;
    if(typeof tower?.start!=='function')return {action:'none',reason:'linh_lung_controller_unavailable'};
    const state=tower.status?.()??{},mode=String((W.KVPV_MODE?.statusLite?.()??W.KVPV_MODE?.status?.(false))?.mode??'OFF');
    if(state.manualStopped===true)return {action:'none',reason:'tower_manually_stopped'};
    if(state.enabled===true&&mode!=='OFF')return {action:'already_active',reason:'tower_active'};
    tower.start();return {action:'linh_lung_start',reason:'tower_armed'};
   }
   const rune=W.KVPV_RUNE_BOSS;
   if(typeof rune?.start!=='function')return {action:'none',reason:'phu_van_controller_unavailable'};
   if(rune.status?.()?.enabled===true){rune.sync?.();return {action:'rune_sync',reason:'rune_already_enabled'};}
   rune.start();return {action:'rune_start',reason:'rune_armed'};
  }catch(error){R.errors++;R.lastError=String(error?.message??error);return {action:'error',reason:'controller_error'};}
 }
 function needsSameKeyRecovery(key){
  const kind=key.startsWith('scope:')?key.slice(6):'';
  if(!FAR_ROUTE_KINDS.includes(kind)||R.suppressed.has(kind))return false;
  if(Date.now()-R.lastAt<SAME_KEY_REARM_MS)return false;
  try{
   if(kind==='LINH'+'_LUNG'){
    const state=W.KVPV_LINHLUNG_TH?.status?.()??{},
      mode=String((W.KVPV_MODE?.statusLite?.()??W.KVPV_MODE?.status?.(false))?.mode??'OFF');
    return state.manualStopped!==true&&(state.enabled!==true||mode==='OFF');
   }
   if(kind==='THIEN'+'_QUAN')
    return (W.KVPV_TQ_AUTO_CONTROL?.statusLite?.()??W.KVPV_TQ_AUTO_CONTROL?.status?.())?.requested!==true;
   return (W.KVPV_RUNE_BOSS?.status?.()?.enabled??false)!==true;
  }catch(_){return false;}
 }
 function runGeneric(context){
  const specific=R.handlers['map:'+context.map],wildcard=R.handlers['map:*'],handler=specific??wildcard;
  if(handler){
   try{runHandler(handler,context);return {action:'route_handler',reason:'handled',detail:specific?'map:'+context.map:'map:*'};}
   catch(error){R.errors++;R.lastError=String(error?.message??error);return {action:'error',reason:'route_handler_error'};}
  }
  const calls=[];
  if(moduleEnabled('29-quest-goals.js')&&typeof W.KVPV_QUEST_GOALS?.sync==='function'){
   W.KVPV_QUEST_GOALS.sync();calls.push('KVPV_QUEST_GOALS.sync');
  }
  if(moduleEnabled('31-four-async-scans.js')&&typeof W.KVPV_FOUR_SCANS?.refreshOpportunities==='function'){
   W.KVPV_FOUR_SCANS.refreshOpportunities();calls.push('KVPV_FOUR_SCANS.refreshOpportunities');
  }
  if(!calls.length)return {action:'none',reason:'no_verified_executor'};
  return {action:'generic_sync',reason:'controllers_synced',detail:calls.join(',')};
 }
 function routerStatus(){
  return {enabled:R.enabled,cooldownMs:R.cooldownMs,busy:R.busy,key:R.key,lastAt:R.lastAt,route:R.route,
   reason:R.reason,dispatches:R.dispatches,blocked:R.blocked,errors:R.errors,lastError:R.lastError,
   routes:routes(),history:R.history.slice(-20),allowKNB:false,readOnly:false,
   note:'Map-aware dispatch only to already-gated controllers; no RPC, no spending, no scene lease.'};
 }
 function dispatch(options={}){
  if(R.busy)return routerStatus();
  const now=Date.now();
  let scope=options.scope;
  if(scope===undefined)try{scope=W.KVPV_FAR_SCOPE?.status?.()??null;}catch(_){scope=null;}
  const map=Number.isFinite(options.map)?Number(options.map):Number(W._C?._Mn?._Cn?.currentID??W._Ba?._$a?._yo?.ins?.intoSce?.[0]);
  const inside=scope?.inside===true,kind=inside?String(scope?.kind??''):'OUTSIDE';
  const key=FAR_ROUTE_KINDS.includes(kind)?'scope:'+kind:routeKey(map)??'map:none';
  // Once a map/scope has been acknowledged, skip every later radar tick for
  // that same key. The only exception is a bounded re-arm when the controller
  // stopped by itself: that is not an entry re-check, so event/manual/actor/UI
  // gates stay untouched. force:true remains the explicit full re-dispatch.
  if(options.force!==true&&key===R.key){
   if(!needsSameKeyRecovery(key)){R.reason='already_entered';return routerStatus();}
   R.busy=true;
   try{
    const result=runTower(scope);
    R.lastAt=now;R.dispatches++;R.reason='same_key_rearm:'+String(result?.reason??'dispatched');
    routerNote('same_key_rearm',R.reason,{key});
   }catch(error){R.errors++;R.lastError=String(error?.message??error);R.reason='router_error';routerNote('error',R.lastError,{key});}
   finally{R.busy=false;}
   return routerStatus();
  }
  const gate=routeGate();
  if(gate){R.reason=gate;R.blocked++;routerNote('blocked',gate,{key});return routerStatus();}
  R.busy=true;
  try{
   const result=FAR_ROUTE_KINDS.includes(kind)?runTower(scope):
    runGeneric({map:Number.isFinite(map)?map:null,scope,kind,snapshot:W.KVPV_MAP_TASK_RADAR?.status?.()?.snapshot??null});
   if(result?.action!=='none'&&result?.action!=='error')R.key=key;
   R.lastAt=now;R.route={key,kind,map:Number.isFinite(map)?map:null,floor:scope?.floor??null};
   R.dispatches++;R.reason=result?.reason??'dispatched';R.lastError='';
   routerNote(result?.action??'dispatch',R.reason,{key,detail:result?.detail??null});
  }catch(error){R.errors++;R.lastError=String(error?.message??error);R.reason='router_error';routerNote('error',R.lastError,{key});}
  finally{R.busy=false;}
  return routerStatus();
 }
/* ---- [4] routerStart / routerStop + api ---- */
 function routerStart(){R.enabled=true;W.KVPV_MAP_TASK_RADAR?.start?.();return routerStatus();}
 function routerStop(){R.enabled=false;return routerStatus();}
 W.KVPV_MAP_TASK_ROUTER=Object.freeze({start:routerStart,stop:routerStop,dispatch,register,unregister,
  suppress,unsuppress,configure,status:routerStatus,routes,
  _handoff:()=>({enabled:R.enabled,cooldownMs:R.cooldownMs,key:R.key,lastAt:R.lastAt,route:R.route,
   reason:R.reason,dispatches:R.dispatches,blocked:R.blocked,errors:R.errors,
   history:R.history.slice(-40),suppressed:[...R.suppressed]})});
 start();
})),""))();

}
export {getKVPV_MAP_TASK_RADAR} from '../api.mjs';
export const api=Object.freeze({
  get KVPV_MAP_TASK_RADAR(){return globalThis.KVPV_MAP_TASK_RADAR;},
  get KVPV_MAP_TASK_ROUTER(){return globalThis.KVPV_MAP_TASK_ROUTER;},
});